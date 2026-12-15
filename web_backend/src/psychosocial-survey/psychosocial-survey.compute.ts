import { computeDimensionIndex, ScoredAnswer } from './index';
import { PsyDimension } from './entities/psy-dimension.entity';
import { PsyQuestion } from './entities/psy-question.entity';
import { PsySurveyResponse } from './entities/psy-survey-response.entity';
import { PsySurveyAnswer } from './entities/psy-survey-answer.entity';

export type GroupKey = { kind: 'site' | 'team'; siteId: number | null; teamId: number | null };

export function groupKeyForResponse(
  response: PsySurveyResponse,
  groupBy: 'site' | 'team',
): string {
  if (groupBy === 'site') {
    return `site:${response.siteId ?? 'none'}`;
  }
  return `team:${response.teamId ?? 'none'}`;
}

export function parseGroupKey(key: string, groupBy: 'site' | 'team'): GroupKey {
  const [, id] = key.split(':');
  if (groupBy === 'site') {
    return { kind: 'site', siteId: id === 'none' ? null : Number(id), teamId: null };
  }
  return { kind: 'team', teamId: id === 'none' ? null : Number(id), siteId: null };
}

export function computeSurveyResults(params: {
  dimensions: PsyDimension[];
  questions: PsyQuestion[];
  answers: PsySurveyAnswer[];
  responses: PsySurveyResponse[];
  groupBy: 'site' | 'team';
  minGroupSize: number;
}): {
  suppressed: boolean;
  groups: Array<{
    group: GroupKey;
    suppressed: boolean;
    responseCount?: number;
    dimensions?: Array<{
      dimensionId: string;
      code: string;
      name: string;
      index?: number;
      responseCount?: number;
    }>;
  }>;
} {
  const { dimensions, questions, responses, answers, groupBy, minGroupSize } =
    params;
  const questionById = new Map(questions.map((q) => [q.id, q]));
  const answersByResponse = new Map<string, PsySurveyAnswer[]>();
  for (const a of answers) {
    const list = answersByResponse.get(a.responseId) ?? [];
    list.push(a);
    answersByResponse.set(a.responseId, list);
  }

  const responsesByGroup = new Map<string, PsySurveyResponse[]>();
  for (const r of responses) {
    const key = groupKeyForResponse(r, groupBy);
    const list = responsesByGroup.get(key) ?? [];
    list.push(r);
    responsesByGroup.set(key, list);
  }

  if (responses.length < minGroupSize) {
    return {
      suppressed: true,
      groups: [...responsesByGroup.keys()].map((key) => ({
        group: parseGroupKey(key, groupBy),
        suppressed: true,
      })),
    };
  }

  const groups = [...responsesByGroup.entries()].map(([key, groupResponses]) => {
    const suppressed = groupResponses.length < minGroupSize;
    if (suppressed) {
      return {
        group: parseGroupKey(key, groupBy),
        suppressed: true,
      };
    }
    const dimResults = dimensions.map((dim) => {
      const dimQuestions = questions.filter((q) => q.dimensionId === dim.id);
      const scored: ScoredAnswer[] = [];
      for (const resp of groupResponses) {
        const respAnswers = answersByResponse.get(resp.id) ?? [];
        for (const q of dimQuestions) {
          const ans = respAnswers.find((a) => a.questionId === q.id);
          if (ans) {
            scored.push({ value: ans.value, reverse: q.reverse });
          }
        }
      }
      const perResponseScores: ScoredAnswer[][] = groupResponses.map((resp) => {
        const respAnswers = answersByResponse.get(resp.id) ?? [];
        return dimQuestions
          .map((q) => {
            const ans = respAnswers.find((a) => a.questionId === q.id);
            return ans
              ? { value: ans.value, reverse: questionById.get(q.id)!.reverse }
              : null;
          })
          .filter(Boolean) as ScoredAnswer[];
      });
      const indices = perResponseScores
        .filter((a) => a.length === dimQuestions.length)
        .map((a) => computeDimensionIndex(a));
      const index =
        indices.length > 0
          ? Math.round(
              (indices.reduce((s, v) => s + v, 0) / indices.length) * 10,
            ) / 10
          : computeDimensionIndex(scored);
      return {
        dimensionId: dim.id,
        code: dim.code,
        name: dim.name,
        index,
        responseCount: groupResponses.length,
      };
    });
    return {
      group: parseGroupKey(key, groupBy),
      suppressed: false,
      responseCount: groupResponses.length,
      dimensions: dimResults,
    };
  });

  return { suppressed: false, groups };
}

export function signalsFromResults(params: {
  surveyId: string;
  dimensions: PsyDimension[];
  groups: ReturnType<typeof computeSurveyResults>['groups'];
  createdAt: number;
}): Array<{
  id: string;
  surveyId: string;
  dimensionId: string;
  hazardTypeId: string;
  groupKind: 'site' | 'team';
  siteId: number | null;
  teamId: number | null;
  indexValue: string;
  responseCount: number;
  createdAt: number;
}> {
  const out: Array<any> = [];
  for (const g of params.groups) {
    if (g.suppressed || !g.dimensions) continue;
    for (const d of g.dimensions) {
      const dim = params.dimensions.find((x) => x.id === d.dimensionId);
      if (!dim || d.index === undefined) continue;
      const threshold = Number(dim.adverseThreshold);
      if (d.index < threshold) continue;
      out.push({
        id: '',
        surveyId: params.surveyId,
        dimensionId: d.dimensionId,
        hazardTypeId: dim.hazardTypeId,
        groupKind: g.group.kind,
        siteId: g.group.siteId,
        teamId: g.group.teamId,
        indexValue: d.index.toFixed(1),
        responseCount: d.responseCount ?? g.responseCount ?? 0,
        createdAt: params.createdAt,
      });
    }
  }
  return out;
}