import { Logger } from '@nestjs/common';
import { OnGatewayInit, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { Server, WebSocket } from 'ws';

// XATO : 'transports' socket.io ning sozlamasi, 'secure' ham bu yerda hech narsa qilmaydi.
// Biz WsAdapter ishlatyapmiz, 'ws' kutubxonasi ikkalasini ham e'tiborsiz qoldiradi. @WebSocketGateway() yetarli edi.
@WebSocketGateway({ transports: ['websocket'], secure: false })
// XATO : handleConnection va handleDisconnect yozilgan, lekin faqat OnGatewayInit implement qilingan.
// Kod ishlaydi, chunki Nest metodni nomi bo'yicha topadi. Ammo nomda harf xatosi bo'lsa TypeScript aytmaydi.
// To'g'risi: implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
export class SocketGateway implements OnGatewayInit {
	private logger: Logger = new Logger('SocketEventsGateway');
	private summaryClient: number = 0; // hozir ulangan clientlar soni

	public afterInit(server: Server) {
		this.logger.debug(`WebSocket Server Initialized total: ${this.summaryClient}`);
	}

	
	// XATO : bu yerdagi WebSocket brauzerning global tipi, serverdagi client esa 'ws' kutubxonasiniki.
	// Shu sabab client.on(...), client.ping() kabi metodlar tipda ko'rinmaydi.
	// To'g'risi: import { Server, WebSocket } from 'ws';
	handleConnection(client: WebSocket, ...args: any[]) {
		this.summaryClient++;
		this.logger.verbose(`== Client connected total: ${this.summaryClient} ==`);
	}

	handleDisconnect(client: WebSocket) {
		this.summaryClient--;
		this.logger.error(`== Client disconnected left total: ${this.summaryClient} ==`);
	}

	@SubscribeMessage('message')
	public handleMessage(client: WebSocket, payload: any): string {
		return 'Hello world!';
	}
}
