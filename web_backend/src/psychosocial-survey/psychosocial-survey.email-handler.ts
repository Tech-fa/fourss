import { Injectable, Logger } from '@nestjs/common';
import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { Events, getListening } from '../queue/queue-constants';
import { Public } from '../util/constants';
import { PsychosocialSurveyService } from './psychosocial-survey.service';

@Injectable()
export class PsychosocialSurveyEmailHandler {
  private readonly logger = new Logger(PsychosocialSurveyEmailHandler.name);

  constructor(private readonly surveys: PsychosocialSurveyService) {}

  @RabbitSubscribe(getListening(Events.SEND_SURVEY_EMAILS))
  @Public()
  async handleSendSurveyEmails(data: { surveyId: string }) {
    try {
      await this.surveys.sendSurveyInviteEmails(data.surveyId);
    } catch (error) {
      this.logger.error('Failed to send survey emails', error);
      throw error;
    }
  }
}