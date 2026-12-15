import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PsychosocialSurveyService } from './psychosocial-survey.service';

@Injectable()
export class PsychosocialSurveyCronService {
  private readonly logger = new Logger(PsychosocialSurveyCronService.name);

  constructor(private readonly surveys: PsychosocialSurveyService) {}

  @Cron('0 1 * * *', { timeZone: 'America/Toronto' })
  async closeDueSurveys(): Promise<void> {
    try {
      const closed = await this.surveys.closeDueSurveys();
      if (closed > 0) {
        this.logger.log(`Closed ${closed} psychosocial survey(s) past closing date.`);
      }
    } catch (error) {
      this.logger.error('Psychosocial survey close cron failed', error?.stack || error);
    }
  }
}