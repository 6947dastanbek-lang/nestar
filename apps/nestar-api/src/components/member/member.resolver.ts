import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { MemberService } from './member.service';
import { AgentsInquiry, LoginInput, MemberInput, MembersInquiry } from '../../libs/dto/member/member.input';
import { Member, Members } from '../../libs/dto/member/member';
import { InternalServerErrorException, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/guards/auth.guard';
import { AuthMember } from '../auth/decorators/authMember.decorator';
import type { ObjectId } from 'mongoose';
import { Roles } from '../auth/decorators/roles.decorator';
import { MemberType } from '../../libs/enums/member.enum';
import { RolesGuard } from '../auth/guards/roles.guard';
import { MemberUpdate } from '../../libs/dto/member/member.update';
import { getSerialForImage, shapeIntoMongoObjectId, validMimeTypes } from '../../libs/config';
import { WithoutGuard } from '../auth/guards/without.guard';
import { Message } from '../../libs/enums/common.enum';
import { GraphQLUpload, FileUpload } from 'graphql-upload';
import { createWriteStream } from 'fs';

@Resolver()
export class MemberResolver {
	constructor(private readonly memberService: MemberService) {}

	@Mutation(() => Member)
	public async signup(@Args('input') input: MemberInput): Promise<Member> {
		console.log('Mutation: signup');
		return await this.memberService.signup(input);
	}

	@Mutation(() => Member)
	public async login(@Args('input') input: LoginInput): Promise<Member> {
		console.log('Mutation: login');
		return await this.memberService.login(input);
	}
	@UseGuards(AuthGuard)
	@Query(() => String)
	public async checkAuth(@AuthMember('memberNick') memberNick: string): Promise<string> {
		console.log('Query: checkAuth');
		console.log('memberNick:', memberNick);
		return `Hi ${memberNick}`;
	}
	@Roles(MemberType.USER, MemberType.AGENT)
	@UseGuards(RolesGuard)
	@Query(() => String)
	public async checkAuthRoles(@AuthMember() authMember: Member): Promise<string> {
		console.log('Query: checkAuthRoles');
		return `Hi ${authMember.memberNick}, you are ${authMember.memberType} (memberId: ${authMember._id})`;
	}
	//Authenticated(ADMIN,USER,AGENT)
	@UseGuards(AuthGuard)
	@Mutation(() => Member)
	public async updateMember(
		@Args('input') input: MemberUpdate,
		@AuthMember('_id') memberId: ObjectId,
	): Promise<Member> {
		console.log('Mutation: updateMember');
		delete input._id;
		return await this.memberService.updateMember(memberId, input);
	}
	@UseGuards(WithoutGuard)
	@Query(() => Member)
	public async getMember(@Args('memberId') input: string, @AuthMember('_id') memberId: ObjectId): Promise<Member> {
		console.log('Query: getMember');
		const targetId = shapeIntoMongoObjectId(input);
		return await this.memberService.getMember(memberId, targetId);
	}

	@UseGuards(WithoutGuard)
	@Query(() => Members)
	public async getAgents(@Args('input') input: AgentsInquiry, @AuthMember('_id') memberId: ObjectId): Promise<Members> {
		console.log('Query: getAgents');
		return await this.memberService.getAgents(memberId, input);
	}
	//🛑 125-dars (Like) YANGI: likeTargetMember mutation (faqat login qilganlar)
	@UseGuards(AuthGuard)
	@Mutation(() => Member)
	public async likeTargetMember(
		@Args('memberId') input: string,
		@AuthMember('_id') memberId: ObjectId,
	): Promise<Member> {
		console.log('Mutation: likeTargetMember');
		const likeRefId = shapeIntoMongoObjectId(input);
		return await this.memberService.likeTargetMember(memberId, likeRefId);
	}

	/** ADMIN **/
	@Roles(MemberType.ADMIN)
	// XATO (hali tuzatilmagan): token yaroqsiz yoki muddati o'tgan bo'lsa, verifyToken() ichidagi
	// jwtService.verifyAsync() o'zi xato tashlaydi -> 401/403 o'rniga umumiy server xatosi (500) qaytadi.
	@UseGuards(RolesGuard)
	@Query(() => Members)
	public async getAllMembersByAdmin(@Args('input') input: MembersInquiry): Promise<Members> {
		console.log('Query :getAllMembersByAdmin');
		return await this.memberService.getAllMembersByAdmin(input);
	}

	// Authorization: ADMIN
	@Roles(MemberType.ADMIN)
	@UseGuards(RolesGuard)
	@Mutation(() => Member)
	public async updateMemberByAdmin(@Args('input') input: MemberUpdate): Promise<Member> {
		console.log('Mutation: updateMemberByAdmin');
		return await this.memberService.updateMemberByAdmin(input);
	}

	/** IMAGE UPLOADER ✅ **/

	@UseGuards(AuthGuard) // Faqat login bo'lgan user rasm yuklay oladi
	@Mutation((returns) => String)
	public async imageUploader(
		@Args({ name: 'file', type: () => GraphQLUpload })
		{ createReadStream, filename, mimetype }: FileUpload, // Yuklanayotgan fayl oqimi va ma'lumotlari
		@Args('target') target: String, // Saqlanadigan ichki papka (masalan: 'member', 'property')
	): Promise<string> {
		console.log('Mutation: imageUploader');

		if (!filename) throw new InternalServerErrorException(Message.UPLOAD_FAILED); // Fayl nomi bo'lmasa xato
		const validMime = validMimeTypes.includes(mimetype); // Ruxsat etilgan rasm formatini tekshirish
		if (!validMime) throw new InternalServerErrorException(Message.PROVIDE_ALLOWED_FORMAT);

		const imageName = getSerialForImage(filename); // Faylga unikal nom yaratish
		const url = `uploads/${target}/${imageName}`; // Serverdagi saqlash yo'li
		const stream = createReadStream(); // Faylni o'qish oqimi

		// Oqimni diskdagi faylga yozish tugaguncha kutish
		const result = await new Promise((resolve, reject) => {
			stream
				.pipe(createWriteStream(url))
				.on('finish', async () => resolve(true))
				.on('error', () => reject(false));
		});
		if (!result) throw new InternalServerErrorException(Message.UPLOAD_FAILED);

		return url; // Saqlangan rasm URL manzilini qaytarish
	}

	@UseGuards(AuthGuard) // Faqat login bo'lgan user rasm yuklay oladi
	@Mutation((returns) => [String])
	public async imagesUploader(
		@Args('files', { type: () => [GraphQLUpload] })
		files: Promise<FileUpload>[], // Bir nechta fayllar massivi (har biri Promise)
		@Args('target') target: String, // Saqlanadigan ichki papka nomi
	): Promise<string[]> {
		console.log('Mutation: imagesUploader');

		const uploadedImages = [];
		// Har bir rasmni alohida async jarayonda parallel yuklash
		const promisedList = files.map(async (img: Promise<FileUpload>, index: number): Promise<Promise<void>> => {
			try {
				const { filename, mimetype, encoding, createReadStream } = await img; // Fayl ma'lumotlarini ochish

				const validMime = validMimeTypes.includes(mimetype); // Rasm formatini tekshirish
				if (!validMime) throw new InternalServerErrorException(Message.PROVIDE_ALLOWED_FORMAT);

				const imageName = getSerialForImage(filename); // Unikal nom yaratish
				const url = `uploads/${target}/${imageName}`; // Saqlash yo'li
				const stream = createReadStream();

				// Diskka stream orqali yozish
				const result = await new Promise((resolve, reject) => {
					stream
						.pipe(createWriteStream(url))
						.on('finish', () => resolve(true))
						.on('error', () => reject(false));
				});
				if (!result) throw new InternalServerErrorException(Message.UPLOAD_FAILED);

				uploadedImages[index] = url; // Tartib saqlanishi uchun index bo'yicha yozish
			} catch (err) {
				console.log('Error, file missing!'); // Bitta fayl xato bersa, qolganlari to'xtab qolmaydi
			}
		});

		await Promise.all(promisedList); // Barcha rasmlar yuklanib bo'lishini kutish
		return uploadedImages; // Yuklangan rasmlar URL massivini qaytarish
	}
}
