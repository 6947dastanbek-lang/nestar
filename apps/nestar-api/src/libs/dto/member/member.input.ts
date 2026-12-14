import { Field, InputType, Int } from '@nestjs/graphql';
import { IsIn, IsNotEmpty, IsOptional, Length, Min } from 'class-validator';
import { MemberAuthType, MemberStatus, MemberType } from '../../enums/member.enum';
import { availableAgentSorts, availableMemberSorts } from '../../config';
import { Direction } from '../../enums/common.enum';

@InputType()
export class MemberInput {
	@IsNotEmpty()
	@Length(3, 12)
	@Field(() => String)
	memberNick: string;

	@IsNotEmpty()
	@Length(5, 12)
	@Field(() => String)
	memberPassword: string;

	@IsNotEmpty()
	@Field(() => String)
	memberPhone: string;

	@IsOptional()
	@Field(() => MemberType, { nullable: true })
	memberType?: MemberType;

	@IsOptional()
	@Field(() => MemberAuthType, { nullable: true })
	memberAuthType?: MemberAuthType;
}
@InputType()
export class LoginInput {
	@IsNotEmpty()
	@Length(3, 12)
	@Field(() => String)
	memberNick: string;

	@IsNotEmpty()
	@Length(5, 12)
	@Field(() => String)
	memberPassword: string;
}
/**
 * AISearch (Agents Inquiry Search) - agentlarni qidirish filtri.
 * Export qilinmagan: faqat AgentsInquiry ichida ishlatiladi.
 */
@InputType()
class AISearch {
	// memberNick bo'yicha qidiruv matni (service'da $regex, katta-kichik harf farqsiz)
	@IsOptional()
	@Field(() => String, { nullable: true })
	text?: string;
}

/**
 * AgentsInquiry - getAgents API'si uchun input (pagination + saralash + qidiruv).
 * Oddiy foydalanuvchilar agentlar ro'yxatini ko'rishi uchun.
 */
@InputType()
export class AgentsInquiry {
	// Nechanchi sahifa (1 dan boshlanadi). Service'da: $skip = (page - 1) * limit
	@IsNotEmpty() //PAGINATION✅
	@Min(1)
	@Field(() => Int)
	page: number;

	// Bitta sahifada nechta element. Service'da: $limit = limit
	@IsNotEmpty() //PAGINATION✅
	@Min(1)
	@Field(() => Int)
	limit: number;

	// Qaysi maydon bo'yicha saralash. Faqat config'dagi availableAgentSorts ruxsat etiladi
	// (createdAt, updatedAt, memberLikes, memberViews, memberRank).
	// Berilmasa service 'createdAt' ni ishlatadi.
	@IsOptional() //SORTING✅
	@IsIn(availableAgentSorts)
	@Field(() => String, { nullable: true })
	sort?: string;

	// Saralash yo'nalishi: ASC (o'sish) yoki DESC (kamayish). Berilmasa - DESC.
	@IsOptional() //SORTING✅
	@Field(() => Direction, { nullable: true })
	direction?: Direction;

	// Qidiruv filtri - majburiy, lekin bo'sh obyekt ({}) yuborish mumkin
	@IsNotEmpty() //CATIGORYA✅
	@Field(() => AISearch)
	search: AISearch;
}

/**
 * MISearch (Members Inquiry Search) - admin uchun member'larni filtrlash.
 * Barcha maydonlar ixtiyoriy: berilganlari bo'yicha filtr qo'llanadi.
 */
@InputType()
class MISearch {
	// Status bo'yicha filtr: ACTIVE / BLOCK / DELETE
	@IsOptional()
	@Field(() => MemberStatus, { nullable: true })
	memberStatus?: MemberStatus;

	// Turi bo'yicha filtr: USER / AGENT / ADMIN
	@IsOptional()
	@Field(() => MemberType, { nullable: true })
	memberType?: MemberType;

	// memberNick bo'yicha qidiruv matni
	@IsOptional()
	@Field(() => String, { nullable: true })
	text?: string;
}

/**
 * MembersInquiry - getAllMembersByAdmin API'si uchun input.
 * AgentsInquiry bilan bir xil tuzilish, farqi: admin barcha member'larni
 * (har qanday status va turdagi) ko'ra oladi va kengroq filtrga ega (MISearch).
 */
@InputType()
export class MembersInquiry {
	// Nechanchi sahifa (1 dan boshlanadi)
	@IsNotEmpty()
	@Min(1)
	@Field(() => Int)
	page: number;

	// Bitta sahifadagi elementlar soni
	@IsNotEmpty()
	@Min(1)
	@Field(() => Int)
	limit: number;

	// Saralash maydoni - faqat availableMemberSorts ichidagilar
	// (createdAt, updatedAt, memberLikes, memberViews)
	@IsOptional()
	@IsIn(availableMemberSorts)
	@Field(() => String, { nullable: true })
	sort?: string;

	// Saralash yo'nalishi: ASC yoki DESC
	@IsOptional()
	@Field(() => Direction, { nullable: true })
	direction?: Direction;

	// Admin filtri - majburiy, bo'sh obyekt ({}) bo'lsa hamma member'lar qaytadi
	@IsNotEmpty()
	@Field(() => MISearch)
	search: MISearch;
}
