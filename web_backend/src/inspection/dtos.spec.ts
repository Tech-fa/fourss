import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import {
  DraftSectionDto,
  UpdateDraftContentDto,
} from './dtos';
import { InspectionItemAnswerType } from './entities/inspection-template-item.entity';

describe('Inspection DTO validation (AC-4)', () => {
  it('accepts a draft with all five answer types', async () => {
    const dto = plainToInstance(UpdateDraftContentDto, {
      sections: [
        {
          title: 'Mixed',
          sortOrder: 0,
          items: [
            { prompt: 'OK', sortOrder: 0, answerType: InspectionItemAnswerType.OK_DEFICIENT_NA, guidance: 'g' },
            { prompt: 'Num', sortOrder: 1, answerType: InspectionItemAnswerType.NUMBER, minValue: 1, maxValue: 5, guidance: 'g' },
            { prompt: 'Text', sortOrder: 2, answerType: InspectionItemAnswerType.TEXT, guidance: 'g' },
            { prompt: 'Photo', sortOrder: 3, answerType: InspectionItemAnswerType.PHOTO, guidance: 'g' },
            { prompt: 'Sig', sortOrder: 4, answerType: InspectionItemAnswerType.SIGNATURE, guidance: 'g' },
          ],
        },
      ],
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    const section = dto.sections[0] as DraftSectionDto;
    expect(section.items).toHaveLength(5);
  });
});