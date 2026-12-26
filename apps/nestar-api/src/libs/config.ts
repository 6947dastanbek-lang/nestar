import * as path from 'path';
export const availableAgentSorts = ['createdAt', 'updatedAt', 'memberLikes', 'memberViews', 'memberRank'];
export const availableMemberSorts = ['createdAt', 'updatedAt', 'memberLikes', 'memberViews'];
export const availableOptions = ['propertyBarter', 'propertyRent'];
export const availablePropertySorts = [
	'createdAt',
	'updatedAt',
	'propertyLikes',
	'propertyViews',
	'propertyRank',
	'propertyPrice',
];
export const availableBoardArticleSorts = ['createdAt', 'updatedAt', 'articleLikes', 'articleViews'];
export const availableCommentSorts = ['createdAt', 'updatedAt'];
//IMAGE CONFIGURATION 🛑
import { ObjectId } from 'bson';
import { v4 as uuidv4 } from 'uuid';
//🟢 lookup funksiyalarining parametr turi uchun
import { T } from './types/common';
export const validMimeTypes = ['image/png', 'image/jpg', 'image/jpeg'];
export const getSerialForImage = (filename: string) => {
	const ext = path.parse(filename).ext;
	return uuidv4() + ext;
};
export const shapeIntoMongoObjectId = (target: any) => {
	return typeof target === 'string' ? new ObjectId(target) : target;
};
export const lookupMember = {
	$lookup: {
		from: 'members',
		localField: 'memberId',
		foreignField: '_id',
		as: 'memberData',
	},
};

//🛑 (Follow) followings ro'yxatida obuna bo'lingan odam ma'lumotini (followingData) olib keladi
export const lookupFollowingData = {
	$lookup: {
		from: 'members',
		localField: 'followingId',
		foreignField: '_id',
		as: 'followingData',
	},
};

//🛑 (Follow) followers ro'yxatida obuna bo'lgan odam ma'lumotini (followerData) olib keladi
export const lookupFollowerData = {
	$lookup: {
		from: 'members',
		localField: 'followerId',
		foreignField: '_id',
		as: 'followerData',
	},
};

//🟢 YANGI: ro'yxatdagi har bir element uchun "men buni like bosganmanmi?" (meLiked) ni likes dan olib keladi
//🟢  let = tashqi qiymatlarni pipeline ichiga uzatadi. $$nom = let dagi qiymat, $nom = likes hujjatidagi maydon.
//🟢  targetRefId = like bosilgan narsaning id si qaysi maydonda turishi. Odatda '$_id', follow ro'yxatlarida '$followingId' yoki '$followerId'.
//🟢  Login qilinmagan bo'lsa memberId null bo'ladi, hech narsa topilmaydi va meLiked: [] qaytadi.
// XATO (ustoz kodi, mayda): memberId: T deyilgan. T "istalgan obyekt" degani, shuning uchun TypeScript noto'g'ri obyekt berilsa ham ushlamaydi. To'g'risi: ObjectId turi.
export const lookupAuthMemberLiked = (memberId: T, targetRefId: string = '$_id') => {
	return {
		$lookup: {
			from: 'likes',
			let: {
				localLikeRefId: targetRefId,//get property
				localMemberId: memberId,//menin id
				localMyFavorite: true,
			},
			pipeline: [
				{
					$match: {
						$expr: {
							$and: [{ $eq: ['$likeRefId', '$$localLikeRefId'] }, { $eq: ['$memberId', '$$localMemberId'] }],
						},
					},
				},
				{
					$project: {
						_id: 0,
						memberId: 1,
						likeRefId: 1,
						myFavorite: '$$localMyFavorite',
					},
				},
			],
			as: 'meLiked',
		},
	};
};

//🟢  "men bu odamga obunamanmi?" (meFollowed) ni follows dan olib keladi
//🟢  followerId = men (login qilgan odam), followingId = tekshirilayotgan odam id si turgan maydon nomi ('$...')
interface LookupAuthMemberFollowed {
	followerId: T;
	followingId: string;
}

export const lookupAuthMemberFollowed = (input: LookupAuthMemberFollowed) => {
	const { followerId, followingId } = input;
	return {
		$lookup: {
			from: 'follows',
			let: {
				localFollowerId: followerId,
				localFollowingId: followingId,
				// XATO (ustoz kodi, faqat nom): yuqoridagi like funksiyasidan nusxa olingani uchun nomi localMyFavorite bo'lib qolgan.
				// Bu yerda gap obuna haqida, to'g'ri nom: localMyFollowing. Natijaga ta'siri yo'q.
				localMyFollowing: true,
			},
			pipeline: [
				{
					$match: {
						$expr: {
							$and: [{ $eq: ['$followerId', '$$localFollowerId'] }, { $eq: ['$followingId', '$$localFollowingId'] }],
						},
					},
				},
				{
					$project: {
						_id: 0,
						followerId: 1,
						followingId: 1,
						myFollowing: '$$localMyFollowing',
					},
				},
			],
			as: 'meFollowed',
		},
	};
};

//🟢 (getFavorites): uy egasining ma'lumotini uy obyekti ICHIGA (favoriteProperty.memberData) joylaydi
export const lookupFavorite = {
	$lookup: {
		from: 'members',
		localField: 'favoriteProperty.memberId',
		foreignField: '_id',
		as: 'favoriteProperty.memberData',
	},
};

//🟢 (getVisited): lookupFavorite bilan bir xil, faqat visitedProperty uchun
export const lookupVisit = {
	$lookup: {
		from: 'members',
		localField: 'visitedProperty.memberId',
		foreignField: '_id',
		as: 'visitedProperty.memberData',
	},
};
