import { Field, Int, ObjectType } from '@nestjs/graphql';
import type { ObjectId } from 'mongoose';
import { MemberAuthType, MemberStatus, MemberType } from '../../enums/member.enum';
import { MeLiked } from '../like/like';
import { MeFollowed } from '../follow/follow';

@ObjectType()
export class Member {
	@Field(() => String)
	_id: ObjectId;

	@Field(() => MemberType)
	memberType: MemberType;

	@Field(() => MemberStatus)
	memberStatus: MemberStatus;

	@Field(() => MemberAuthType)
	memberAuthType: MemberAuthType;

	@Field(() => String)
	memberPhone: string;
	@Field(() => String)
	memberNick: string;

	memberPassword?: string;
	@Field(() => String, { nullable: true })
	memberFullName?: string;

	@Field(() => String)
	memberImage: string;

	@Field(() => String, { nullable: true })
	memberAddress?: string;

	@Field(() => String, { nullable: true })
	memberDesc?: string;

	@Field(() => Int)
	memberProperties: number;

	@Field(() => Int)
	memberArticles: number;
	@Field(() => Int)
	memberFollowers: number;

	@Field(() => Int)
	memberFollowings: number;

	@Field(() => Int)
	memberPoints: number;

	@Field(() => Int)
	memberLikes: number;

	@Field(() => Int)
	memberViews: number;

	@Field(() => Int)
	memberComments: number;

	@Field(() => Int)
	memberRank: number;

	@Field(() => Int)
	memberWarnings: number;

	@Field(() => Int)
	memberBlocks: number;

	@Field(() => Date, { nullable: true })
	deletedAt?: Date;

	@Field(() => Date)
	createdAt: Date;

	@Field(() => Date)
	updatedAt: Date;

	@Field(() => String, { nullable: true })
	accessToken?: string;

	//🛑 125-dars (Like) + 126: meLiked va meFollowed maydonlari (faqat getMember da to'ldiriladi)
	/** from aggregation **/

	@Field(() => [MeLiked], { nullable: true })
	meLiked?: MeLiked[];

	@Field(() => [MeFollowed], { nullable: true })
	meFollowed?: MeFollowed[];
}
/**
 * TotalCounter - filtrga mos keladigan hujjatlarning umumiy soni.
 * MongoDB'dagi { $count: 'total' } bosqichi aynan { total: <son> } ko'rinishida natija beradi.
 */
@ObjectType()
export class TotalCounter {
	// Jami nechta hujjat topilgani (pagination'siz, umumiy son)
	@Field(() => Int, { nullable: true })
	total: number;
}

/**
 * Members - ro'yxat qaytaradigan API'lar (getAgents, getAllMembersByAdmin) uchun javob turi.
 * Service'dagi aggregate $facet natijasiga mos keladi:
 *   $facet: {
 *     list: [ $skip, $limit ],             -> joriy sahifadagi member'lar
 *     metaCounter: [ { $count: 'total' } ] -> umumiy son
 *   }
 * Frontend shu ikkisidan foydalanib sahifalashni (pagination) quradi:
 * masalan, sahifalar soni = Math.ceil(metaCounter[0].total / limit).
 */
@ObjectType()
export class Members {
	// Joriy sahifadagi member'lar (masalan, limit = 10 bo'lsa, ko'pi bilan 10 ta)
	@Field(() => [Member])
	list: Member[];

	// Massiv ko'rinishida, chunki $facet har bir maydonni doim massiv qilib qaytaradi.
	// Odatda bitta element bo'ladi: [{ total: 57 }].
	// Hech narsa topilmasa $count hech narsa chiqarmaydi va massiv bo'sh bo'ladi ([]),
	// shuning uchun nullable: true va frontend'da metaCounter[0]?.total ?? 0 deb o'qish kerak.
	@Field(() => [TotalCounter], { nullable: true })
	metaCounter: TotalCounter[];
}
