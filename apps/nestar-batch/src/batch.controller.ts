import { Controller, Get, Logger } from '@nestjs/common';
import { BatchService } from './batch.service';
import { Cron, Interval, Timeout } from '@nestjs/schedule';
import { BATCH_ROLLBACK, BATCH_TOP_AGENTS, BATCH_TOP_PROPERTIES } from './lib/config';

@Controller()
export class BatchController {
	private logger: Logger = new Logger('BatchController');

	constructor(private readonly batchService: BatchService) {}
	@Timeout(1000)
	handleTimeout() {
		this.logger.debug('BATCH SERVER READY!');
	}
	// Vaqt server soatidan olinadi. Server UTC da bo'lsa, bu Seulda 10:00 bo'ladi ({ timeZone: 'Asia/Seoul' } bilan hal qilinadi).
	// XATO : 3 ta job orasiga 20 soniya qo'yilgan, lekin rollback 20 soniyada tugashi kafolatlanmagan.
	// Rollback kechiksa yoki xato bersa, keyingi joblar rank'i 0 bo'lmaganlarni topmaydi va reyting eskicha qoladi.
	// To'g'risi: bitta cron ichida ketma-ket await qilish: rollback -> topProperties -> topAgents
	@Cron('00 00 01 * * *', { name: BATCH_ROLLBACK })
	public async batchRollback() {
		try {
			// XATO : logger bitta va u hamma joblarga umumiy, 'context' esa private maydon.
			// Bir job tugamasdan boshqasi boshlansa, birinchisining xatosi ikkinchisining nomi bilan chiqadi.
			// To'g'risi: this.logger.debug('EXECUTED!', BATCH_ROLLBACK)
			this.logger['context'] = BATCH_ROLLBACK;
			this.logger.debug('EXECUTED!');
			await this.batchService.batchRollback(); 
		} catch (err) {
			this.logger.error(err);
		}
	}
	@Cron('20 00 01 * * *', { name: BATCH_TOP_PROPERTIES })
	public async batchTopProperties() {
		try {
			this.logger['context'] = BATCH_TOP_PROPERTIES;
			this.logger.debug('EXECUTED!');
			await this.batchService.batchTopProperties();
		} catch (err) {
			this.logger.error(err);
		}
	}
	@Cron('40 00 01 * * *', { name: BATCH_TOP_AGENTS })
	public async batchTopAgents() {
		try {
			this.logger['context'] = BATCH_TOP_AGENTS;
			this.logger.debug('EXECUTED!');
			await this.batchService.batchTopAgents();
		} catch (err) {
			this.logger.error(err);
		}
	}
	/*
	@Interval(1000)
	handleInterval() {
		this.logger.debug('INTERVAL TEST');
	}
	*/

	@Get()
	getHello(): string {
		return this.batchService.getHello();
	}
}
