import { Injectable } from '@nestjs/common';
import { aiException } from './ai.errors';

export type CitationSourceText = {
  fullText: string;
  pageOffsets?: number[] | null;
};

export type CitationInput = {
  passage: string;
  page?: number | null;
};

const MIN_PASSAGE = 20;
const MAX_PASSAGE = 1000;

@Injectable()
export class AiCitationService {
  normalizePassage(passage: string): string {
    return passage.replace(/\s+/g, ' ').trim();
  }

  passageLengthOk(passage: string): boolean {
    const normalized = this.normalizePassage(passage);
    return normalized.length >= MIN_PASSAGE && normalized.length <= MAX_PASSAGE;
  }

  verify(input: CitationInput, source: CitationSourceText): string {
    const normalized = this.normalizePassage(input.passage);
    if (normalized.length < MIN_PASSAGE || normalized.length > MAX_PASSAGE) {
      throw aiException('AI_004');
    }
    const haystack = this.sourceHaystack(source, input.page ?? null);
    if (!haystack) {
      throw aiException('AI_004');
    }
    const needle = normalized.toLowerCase();
    if (!haystack.toLowerCase().includes(needle)) {
      throw aiException('AI_004');
    }
    return normalized;
  }

  private sourceHaystack(
    source: CitationSourceText,
    page: number | null,
  ): string | null {
    const full = source.fullText ?? '';
    if (!full.trim()) return null;
    if (page == null) {
      return full;
    }
    const offsets = source.pageOffsets;
    if (!offsets?.length) {
      return full;
    }
    const index = page - 1;
    if (index < 0 || index >= offsets.length) {
      return null;
    }
    const start = offsets[index];
    const end =
      index + 1 < offsets.length ? offsets[index + 1] : full.length;
    return full.slice(start, end);
  }
}