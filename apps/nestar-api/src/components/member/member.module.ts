import { Module } from '@nestjs/common';
import { MemberResolver } from './member.resolver';
import { MemberService } from './member.service';
import { MongooseModule } from '@nestjs/mongoose';
import MemberSchema from '../../schemas/Member.model';
import { AuthModule } from '../auth/auth.module';
import { ViewModule } from '../view/view.module';
//🛑 125-dars (Like) LikeService ishlatish uchun
import { LikeModule } from '../like/like.module';
//🛑 126-dars (Follow) meFollowed uchun Follow modeli
import FollowSchema from '../../schemas/Follow.model';

@Module({
	imports: [
		MongooseModule.forFeature([{ name: 'Member', schema: MemberSchema }]),
		//🛑 126-dars (Follow) FollowModule allaqachon MemberModule'ni import qiladi. Bu yerda FollowModule import qilinsa aylana (circular dependency) hosil bo'ladi.
		//🛑 Darsda forwardRef ko'rildi, lekin oxirida Follow modelini shu yerga to'g'ridan-to'g'ri ulash tanlandi.
		MongooseModule.forFeature([{ name: 'Follow', schema: FollowSchema }]),
		AuthModule,
		ViewModule,
		//🛑 125-dars (Like) LikeModule
		LikeModule,
	],
	providers: [MemberResolver, MemberService],
	exports: [MemberService],
})
export class MemberModule {}
