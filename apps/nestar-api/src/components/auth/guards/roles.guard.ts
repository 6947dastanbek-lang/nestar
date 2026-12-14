import { BadRequestException, CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthService } from '../auth.service';
import { Message } from '../../../libs/enums/common.enum';

@Injectable()
export class RolesGuard implements CanActivate {
	constructor(
		private reflector: Reflector,
		private authService: AuthService,
	) {}

	async canActivate(context: ExecutionContext | any): Promise<boolean> {
		const roles = this.reflector.get<string[]>('roles', context.getHandler());
		if (!roles) return true;

		console.info(`--- @guard() Authentication [RolesGuard]: ${roles} ---`);

		if (context.contextType === 'graphql') {
			const request = context.getArgByIndex(2).req;
			const bearerToken = request.headers.authorization;
			if (!bearerToken) throw new BadRequestException(Message.TOKEN_NOT_EXIST);

			const token = bearerToken.split(' ')[1],
				// XATO: token yaroqsiz/muddati o'tgan bo'lsa verifyToken() null qaytarmaydi,
				// jwtService.verifyAsync() xato tashlaydi -> pastdagi !authMember tekshiruviga
				// yetib bormaydi va 403 o'rniga 500 qaytadi.
				// Yechim: verifyToken() ichida try/catch qilib UnauthorizedException tashlash.
				//
				// Tuzatilgan versiya (auth.service.ts, hali qo'llanmagan):
				// public async verifyToken(token: string): Promise<Member> {
				// 	try {
				// 		const member = await this.jwtService.verifyAsync(token);
				// 		member._id = shapeIntoMongoObjectId(member._id);
				// 		return member;
				// 	} catch {
				// 		throw new UnauthorizedException(Message.NOT_AUTHENTICATED); // 401
				// 	}
				// }
				authMember = await this.authService.verifyToken(token),
				hasRole = () => roles.indexOf(authMember.memberType) > -1,
				hasPermission: boolean = hasRole();

			if (!authMember || !hasPermission) throw new ForbiddenException(Message.ONLY_SPECIFIC_ROLES_ALLOWED);

			console.log('memberNick[roles] =>', authMember.memberNick);
			request.body.authMember = authMember;
			return true;
		}

		// description => http, rpc, gprs and etc are ignored
	}
}
