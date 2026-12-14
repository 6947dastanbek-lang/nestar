import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * @AuthMember() - custom parametr dekoratori.
 *
 * Guard (AuthGuard, RolesGuard va h.k.) tokenni tekshirib, member'ni
 * request.body.authMember ga yozib qo'yadi. Bu dekorator esa o'sha member'ni
 * olib, resolver/controller parametriga to'g'ridan-to'g'ri beradi.
 *
 * Ishlatilishi:
 *   @AuthMember() authMember: Member          -> butun member obyekti
 *   @AuthMember('_id') memberId: ObjectId     -> faqat member'ning _id maydoni
 */
export const AuthMember = createParamDecorator((data: string, context: ExecutionContext | any) => {
	let request: any;

	if (context.contextType === 'graphql') {
		// GraphQL so'rovi: resolver argumentlari [root, args, context, info],
		// 2-indeksdagi context ichidan Express request obyektini olamiz
		request = context.getArgByIndex(2).req;

		// Agar guard member'ni biriktirgan bo'lsa, unga Authorization header'ini
		// (Bearer token) ham qo'shib qo'yamiz - keyinchalik kerak bo'lsa ishlatish uchun
		if (request.body.authMember) {
			request.body.authMember.authorization = request.headers?.authorization;
		}
	}
	// GraphQL bo'lmasa (oddiy HTTP/REST) - request'ni odatiy usulda olamiz
	else request = context.switchToHttp().getRequest();

	// Guard tomonidan yozilgan member
	const member = request.body.authMember;

	// Member bor bo'lsa:
	//   - dekoratorga maydon nomi berilgan bo'lsa (masalan '_id') - faqat shu maydonni,
	//   - berilmagan bo'lsa - butun member obyektini qaytaramiz.
	// Member yo'q bo'lsa (guard ishlamagan yoki token yo'q) - null qaytadi.
	if (member) return data ? member?.[data] : member;
	else return null;
});
