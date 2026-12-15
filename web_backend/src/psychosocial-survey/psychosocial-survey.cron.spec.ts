import { PsychosocialSurveyCronService } from './psychosocial-survey.cron';
import { PsychosocialSurveyService } from './psychosocial-survey.service';

describe('PsychosocialSurveyCronService', () => {
  it('closes due surveys at 01:00 Toronto schedule hook', async () => {
    const surveys = { closeDueSurveys: jest.fn().mockResolvedValue(2) };
    const cron = new PsychosocialSurveyCronService(
      surveys as unknown as PsychosocialSurveyService,
    );
    await cron.closeDueSurveys();
    expect(surveys.closeDueSurveys).toHaveBeenCalled();
  });
});