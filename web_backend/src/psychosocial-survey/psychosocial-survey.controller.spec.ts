import { PsychosocialSurveyController } from './psychosocial-survey.controller';
import { PsychosocialSurveyService } from './psychosocial-survey.service';

function mockRes() {
  const res: Record<string, jest.Mock> = {};
  res.status = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res as unknown as import('express').Response;
}

describe('PsychosocialSurveyController', () => {
  let controller: PsychosocialSurveyController;
  let service: jest.Mocked<PsychosocialSurveyService>;

  beforeEach(() => {
    service = {
      listTemplates: jest.fn().mockResolvedValue([]),
      getTemplate: jest.fn().mockResolvedValue({ id: 't1' }),
      createTemplate: jest.fn().mockResolvedValue({ id: 't1' }),
      updateTemplate: jest.fn().mockResolvedValue({ id: 't1' }),
      deleteTemplate: jest.fn().mockResolvedValue({ id: 't1' }),
      copyTemplate: jest.fn().mockResolvedValue({ id: 't2' }),
      listSurveys: jest.fn().mockResolvedValue([]),
      listSignals: jest.fn().mockResolvedValue([]),
      getSurvey: jest.fn().mockResolvedValue({ id: 's1' }),
      createSurvey: jest.fn().mockResolvedValue({ id: 's1' }),
      updateSurvey: jest.fn().mockResolvedValue({ id: 's1' }),
      deleteSurvey: jest.fn().mockResolvedValue({ id: 's1' }),
      openSurvey: jest.fn().mockResolvedValue({ id: 's1' }),
      closeSurvey: jest.fn().mockResolvedValue({ id: 's1' }),
      getResults: jest.fn().mockResolvedValue({ groups: [] }),
      getMySurveys: jest.fn().mockResolvedValue([]),
      getSurveyQuestions: jest.fn().mockResolvedValue({ dimensions: [] }),
      submitResponse: jest.fn().mockResolvedValue({ id: 'r1' }),
    } as unknown as jest.Mocked<PsychosocialSurveyService>;
    controller = new PsychosocialSurveyController(service);
  });

  const req = { user: { id: 'u1', teamIds: [1] } };

  it('wires template and survey CRUD handlers to the service', async () => {
    const res = mockRes();
    await controller.listTemplates(res);
    await controller.getTemplate('t1', res);
    await controller.createTemplate({ name: 'x', dimensions: [] } as any, req, res);
    await controller.updateTemplate('t1', { name: 'x', dimensions: [] } as any, req, res);
    await controller.deleteTemplate('t1', res);
    await controller.copyTemplate('t1', req, res);
    await controller.listSurveys(req, res);
    await controller.getSurvey('s1', res);
    await controller.createSurvey({ title: 'x' } as any, req, res);
    await controller.updateSurvey('s1', { title: 'x' } as any, req, res);
    await controller.deleteSurvey('s1', res);
    expect(service.listTemplates).toHaveBeenCalled();
    expect(service.copyTemplate).toHaveBeenCalledWith('t1', req.user);
  });

  it('wires lifecycle, results, signals and respondent handlers', async () => {
    const res = mockRes();
    await controller.openSurvey('s1', req, res);
    await controller.closeSurvey('s1', req, res);
    await controller.getResults('s1', 'team', req, res);
    await controller.listSignals(undefined, undefined, undefined, res);
    await controller.mySurveys(req, res);
    await controller.surveyQuestions('s1', req, res);
    await controller.submitResponse('s1', { answers: [] } as any, req, res);
    expect(service.openSurvey).toHaveBeenCalledWith('s1', req.user);
    expect(service.submitResponse).toHaveBeenCalled();
  });
});