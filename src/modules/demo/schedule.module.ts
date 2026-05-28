import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Interval,Timeout } from '@nestjs/schedule';
@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

	@Cron('2 * * * * *')
	handleCron() {
		console.log('task')
		this.logger.debug('Called when the current second is 45');
	}
	
	//@Cron('0 0 1 * * 0')
	// clearLog() {
	// 	//DELETE FROM SystemLogs WHERE Timestamp < DATEADD(day, -30, GETDATE());
	// 	this.logger.debug('日志清理');
	// }
	
	
	// @Interval(1000)
	// handleInterval() {
	//   console.log('Called every 10 seconds');
	// }
	
	// @Timeout(1000)
	// handleTimeout() {
	//   this.logger.debug('Called once after 1 seconds');
	// }
}