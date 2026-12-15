import { BadRequestException } from '@nestjs/common';
import {
  InspectionItemAnswerType,
} from './entities/inspection-template-item.entity';
import { inspectionHttpError } from './inspection.errors';

export type DraftItemInput = {
  answerType: InspectionItemAnswerType;
  minValue?: number | string | null;
  maxValue?: number | string | null;
  sortOrder: number;
};

export type DraftSectionInput = {
  sortOrder: number;
  items: DraftItemInput[];
};

function asNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

export function assertContiguousSortOrder(
  orders: number[],
  errorCode: 'INSPECTION_010' | 'INSPECTION_011',
): void {
  if (!orders.length) return;
  const sorted = [...orders].sort((a, b) => a - b);
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i] !== i) {
      throw new BadRequestException(inspectionHttpError(errorCode));
    }
  }
}

export function validateDraftItem(item: DraftItemInput): void {
  const min = asNumber(item.minValue);
  const max = asNumber(item.maxValue);
  if (
    item.answerType === InspectionItemAnswerType.PHOTO ||
    item.answerType === InspectionItemAnswerType.SIGNATURE
  ) {
    if (min !== null || max !== null) {
      throw new BadRequestException(inspectionHttpError('INSPECTION_009'));
    }
    return;
  }
  if (item.answerType === InspectionItemAnswerType.NUMBER) {
    if (min !== null && max !== null && min > max) {
      throw new BadRequestException(inspectionHttpError('INSPECTION_008'));
    }
  }
}

export function validateDraftSections(sections: DraftSectionInput[]): void {
  assertContiguousSortOrder(
    sections.map((s) => s.sortOrder),
    'INSPECTION_010',
  );
  for (const section of sections) {
    assertContiguousSortOrder(
      section.items.map((i) => i.sortOrder),
      'INSPECTION_011',
    );
    for (const item of section.items) {
      validateDraftItem(item);
    }
  }
}

export function countDraftItems(sections: DraftSectionInput[]): number {
  return sections.reduce((n, s) => n + s.items.length, 0);
}