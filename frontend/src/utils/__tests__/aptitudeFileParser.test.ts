import { describe, expect, it } from 'vitest';
import {
  APTITUDE_TEMPLATE_ROWS,
  parseAptitudeRows,
} from '@/utils/import/aptitudeFileParser';

describe('Aptitude CSV / Excel Questionnaire Parser', () => {
  it('parses all 6 formatted template rows with zero errors', () => {
    const result = parseAptitudeRows(APTITUDE_TEMPLATE_ROWS);

    expect(result.errors).toHaveLength(0);
    expect(result.questions).toHaveLength(6);
    expect(result.questions.map((q) => q.domain)).toEqual([
      'numerical',
      'logical',
      'verbal',
      'analytical',
      'scientific',
      'technical',
    ]);
    expect(result.questions[0].id).toBe('APT-NUM-101');
  });

  it('parses valid rows with flexible column names and domain aliases', () => {
    const result = parseAptitudeRows([
      {
        Domain: 'Numerical Aptitude',
        Question: 'What is 15% of 200?',
        option_a: '20',
        option_b: '25',
        option_c: '30',
        option_d: '35',
        correct_answer: 'C',
        difficulty: 'easy',
      },
      {
        domain: 'technical',
        prompt: 'Which tool measures electrical resistance?',
        a: 'Ammeter',
        b: 'Ohmmeter',
        c: 'Barometer',
        d: 'Thermometer',
        answer: 'b',
        status: 'active',
      },
    ]);

    expect(result.errors).toHaveLength(0);
    expect(result.questions).toHaveLength(2);
    expect(result.questions[0].domain).toBe('numerical');
    expect(result.questions[0].difficulty).toBe('foundational');
    expect(result.questions[0].correctOptionId).toBe('c');
    expect(result.questions[1].domain).toBe('technical');
    expect(result.questions[1].correctOptionId).toBe('b');
  });

  it('reports row-level validation errors while retaining valid rows', () => {
    const result = parseAptitudeRows([
      {
        domain: 'unknown_domain',
        prompt: 'Bad domain row',
        option_a: '1',
        option_b: '2',
        option_c: '3',
        option_d: '4',
        correct_answer: 'A',
      },
      {
        domain: 'logical',
        prompt: 'Missing answer key',
        option_a: '1',
        option_b: '2',
        option_c: '3',
        option_d: '4',
        correct_answer: 'Z',
      },
      {
        domain: 'verbal',
        prompt: 'Valid verbal question',
        option_a: 'Alpha',
        option_b: 'Beta',
        option_c: 'Gamma',
        option_d: 'Delta',
        correct_answer: 'A',
      },
    ]);

    expect(result.questions).toHaveLength(1);
    expect(result.errors).toHaveLength(2);
    expect(result.errors[0].rowNumber).toBe(2);
    expect(result.errors[1].rowNumber).toBe(3);
  });
});
