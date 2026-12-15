import { PsychosocialSurveyEmailHandler } from './psychosocial-survey.email-handler';
import { PsychosocialSurveyService } from './psychosocial-survey.service';

describe('PsychosocialSurveyEmailHandler', () => {
  it('sends invite emails through the survey service', async () => {
    const surveys = {
      sendSurveyInviteEmails: jest.fn().mockResolvedValue(undefined),
    };
    const handler = new PsychosocialSurveyEmailHandler(
      surveys as unknown as PsychosocialSurveyService,
    );
    await handler.handleSendSurveyEmails({ surveyId: 's1' });
    expect(surveys.sendSurveyInviteEmails).toHaveBeenCalledWith('s1');
  });
});