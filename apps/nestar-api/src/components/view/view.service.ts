import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { View } from '../../libs/dto/view/view';
import { ViewInput } from '../../libs/dto/view/view.input';
import { T } from '../../libs/types/common';
//🟢 getVisitedProperties uchun importlar
import { ObjectId } from 'mongoose';
import { OrdinaryInquiry } from '../../libs/dto/property/property.input';
import { Properties } from '../../libs/dto/property/property';
import { ViewGroup } from '../../libs/enums/view.enum';
import { lookupVisit } from '../../libs/config';
import { PropertyStatus } from '../../libs/enums/property.enum';

@Injectable()
export class ViewService {
	constructor(@InjectModel('View') private readonly viewModel: Model<View>) {}

	public async recordView(input: ViewInput): Promise<View | null> {
		const viewExist = await this.checkViewExistence(input);
		if (!viewExist) {
			console.log('- New View Insert -');
			return await this.viewModel.create(input);
		} else return null;
	}

	private async checkViewExistence(input: ViewInput): Promise<View> {
		const { memberId, viewRefId } = input;
		const search: T = { memberId: memberId, viewRefId: viewRefId };
		return await this.viewModel.findOne(search).exec();
	}

	//🟢 men ko'rgan uylar. getFavoriteProperties nusxasi: likes o'rniga views, likeRefId o'rniga viewRefId.
	//🟢 $lookup va $unwind $facet dan OLDIN turadi: bazadan o'chirilgan uylar metaCounter hisobiga ham kirmasligi uchun.
	// XATO (ustoz kodi): propertyStatus tekshirilmagan. Egasi DELETE qilgan uy ham ro'yxatda chiqaveradi, getProperty esa uni topolmaydi (NO_DATA_FOUND).
	// Tuzatish: $unwind dan keyin { $match: { 'visitedProperty.propertyStatus': { $ne: PropertyStatus.DELETE } } } qo'shish kerak.
	// XATO (ustoz kodi): $sort updatedAt "oxirgi ko'rilgan birinchi" degan ma'noda, lekin recordView faqat BIRINCHI ko'rishda hujjat yaratadi
	// va qayta ko'rilganda updatedAt ni yangilamaydi. Shuning uchun tartib aslida "birinchi marta ko'rilgan vaqt" bo'yicha chiqadi.
	public async getVisitedProperties(memberId: ObjectId, input: OrdinaryInquiry): Promise<Properties> {
		const { page, limit } = input;
		const match: T = { viewGroup: ViewGroup.PROPERTY, memberId: memberId };

		const data: T = await this.viewModel
			.aggregate([
				{ $match: match },
				{ $sort: { updatedAt: -1 } },
				{
					$lookup: {
						from: 'properties',
						localField: 'viewRefId',
						foreignField: '_id',
						as: 'visitedProperty',
					},
				},
				{ $unwind: '$visitedProperty' },
				{
					$facet: {
						list: [
							{ $skip: (page - 1) * limit },
							{ $limit: limit },
							lookupVisit,
							{ $unwind: '$visitedProperty.memberData' },
							{ $match: { 'visitedProperty.propertyStatus': { $ne: PropertyStatus.DELETE } } },
						],
						metaCounter: [{ $count: 'total' }],
					},
				},
			])
			.exec();

		//🟢 aggregation views hujjatlarini qaytaradi, map esa ularning ichidan faqat uy obyektini ajratib oladi
		const result: Properties = { list: [], metaCounter: data[0].metaCounter };
		result.list = data[0].list.map((ele) => ele.visitedProperty);

		return result;
	}
}
