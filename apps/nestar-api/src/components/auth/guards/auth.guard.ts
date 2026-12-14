import { BadRequestException, CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { Message } from '../../../libs/enums/common.enum';

/**
 * AuthGuard - foydalanuvchi tizimga kirganligini (login qilganligini) tekshiradi.
 *
 * Resolver yoki controller ustiga @UseGuards(AuthGuard) qo'yilganda,
 * so'rov handler'ga yetib borishidan OLDIN shu guard ishlaydi.
 * canActivate() true qaytarsa - so'rov davom etadi,
 * exception tashlasa yoki falsy qiymat qaytarsa - so'rov to'xtatiladi.
 */
@Injectable()
export class AuthGuard implements CanActivate {
	// AuthService - JWT tokenni tekshirish (verifyToken) uchun kerak
	constructor(private authService: AuthService) {}

	async canActivate(context: ExecutionContext | any): Promise<boolean> {
		console.info('--- @guard() Authentication [AuthGuard] ---');

		// Faqat GraphQL so'rovlari uchun ishlaydi
		if (context.contextType === 'graphql') {
			// GraphQL resolver argumentlari: [root, args, context, info]
			// 2-indeksdagi "context" ichidan Express request obyektini olamiz
			const request = context.getArgByIndex(2).req;

			// Header'dan "Authorization: Bearer <token>" qiymatini olamiz
			const bearerToken = request.headers.authorization;
			// Token umuman yuborilmagan bo'lsa - 400 xato
			if (!bearerToken) throw new BadRequestException(Message.TOKEN_NOT_EXIST);

			// "Bearer <token>" dan faqat <token> qismini ajratib olamiz
			const token = bearerToken.split(' ')[1],
				// Tokenni tekshirib, ichidagi member ma'lumotlarini (payload) olamiz
				authMember = await this.authService.verifyToken(token);
			// Token yaroqsiz yoki muddati o'tgan bo'lsa - 401 xato
			if (!authMember) throw new UnauthorizedException(Message.NOT_AUTHENTICATED);

			console.log('memberNick[auth] =>', authMember.memberNick);
			// Tasdiqlangan member'ni request.body ga biriktiramiz,
			// keyin @AuthMember() dekoratori orqali resolver ichida olinadi
			request.body.authMember = authMember;

			// Hammasi joyida - so'rovga ruxsat beriladi
			return true;
		}

		// description => http, rpc, gprs and etc are ignored
		// Eslatma: GraphQL bo'lmagan so'rovlarda hech narsa qaytarilmaydi (undefined),
		// NestJS buni false deb qabul qiladi va so'rov rad etiladi (403 Forbidden).
	}
}
