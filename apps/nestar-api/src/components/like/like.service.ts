//🛑 (Like) like bosish/olib tashlash mantiqi shu yerda. Resolver yo'q, boshqa modullar shu service'ni chaqiradi.
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Like, MeLiked } from '../../libs/dto/like/like';
import { LikeInput } from '../../libs/dto/like/like.input';
import { T } from '../../libs/types/common';
import { Message } from '../../libs/enums/common.enum';
import { ObjectId } from 'mongoose';
import { OrdinaryInquiry } from '../../libs/dto/property/property.input';
import { Properties } from '../../libs/dto/property/property';
import { LikeGroup } from '../../libs/enums/like.enum';
import { lookupFavorite } from '../../libs/config';
import { PropertyStatus } from '../../libs/enums/property.enum';

@Injectable()
export class LikeService {
	constructor(@InjectModel('Like') private readonly likeModel: Model<Like>) {}

	//🛑 (Like) toggleLike: like bor bo'lsa o'chiradi (-1), yo'q bo'lsa yaratadi (+1). Qaytgan son statistikaga $inc qilinadi.
	public async toggleLike(input: LikeInput): Promise<number> {
		const search: T = { memberId: input.memberId, likeRefId: input.likeRefId },
			exist = await this.likeModel.findOne(search).exec();
		let modifier = 1;

		if (exist) {
			await this.likeModel.findOneAndDelete(search).exec();
			modifier = -1;
		} else {
			try {
				await this.likeModel.create(input);
			} catch (err) {
				console.log('Error, Service.model:', err.message);
				throw new BadRequestException(Message.CREATE_FAILED);
			}
		}

		console.log(`- Like modifier ${modifier} -`);
		return modifier;
	}

	//🛑 (Like) checkLikeExistence: getMember/getProperty/getBoardArticle da meLiked maydonini to'ldirish uchun.
	public async checkLikeExistence(input: LikeInput): Promise<MeLiked[]> {
		const { memberId, likeRefId } = input;
		const result = await this.likeModel.findOne({ memberId: memberId, likeRefId: likeRefId }).exec();
		return result ? [{ memberId: memberId, likeRefId: likeRefId, myFavorite: true }] : [];
	}

	//🟢 men like bosgan uylar. likes dan boshlanadi, har bir like'ga mos uy properties dan qo'shiladi.
	//🟢 $lookup va $unwind $facet dan OLDIN turadi: bazadan o'chirilgan uylar metaCounter hisobiga ham kirmasligi uchun.
	// XATO (ustoz kodi): propertyStatus tekshirilmagan. Egasi DELETE qilgan uy ham ro'yxatda chiqaveradi, getProperty esa uni topolmaydi (NO_DATA_FOUND).
	// Tuzatish: $unwind dan keyin { $match: { 'favoriteProperty.propertyStatus': { $ne: PropertyStatus.DELETE } } } qo'shish kerak.
	public async getFavoriteProperties(memberId: ObjectId, input: OrdinaryInquiry): Promise<Properties> {
		const { page, limit } = input;
		const match: T = { likeGroup: LikeGroup.PROPERTY, memberId: memberId };

		const data: T = await this.likeModel
			.aggregate([
				{ $match: match },
				{ $sort: { updatedAt: -1 } },
				{
					$lookup: {
						from: 'properties',
						localField: 'likeRefId',//like basilgan id
						foreignField: '_id',
						as: 'favoriteProperty',
					},
				},
				{ $unwind: '$favoriteProperty' },
				{ $match: { 'favoriteProperty.propertyStatus': { $ne: PropertyStatus.DELETE } } },///done ✅
				{
					$facet: {
						list: [
							{ $skip: (page - 1) * limit },
							{ $limit: limit },
							lookupFavorite,
							{ $unwind: '$favoriteProperty.memberData' },
						],
						metaCounter: [{ $count: 'total' }],
					},
				},
			])
			.exec();

		//🟢 aggregation likes hujjatlarini qaytaradi, map esa ularning ichidan faqat uy obyektini ajratib oladi
		const result: Properties = { list: [], metaCounter: data[0].metaCounter };
		result.list = data[0].list.map((ele) => ele.favoriteProperty);

		return result;
	}
}
