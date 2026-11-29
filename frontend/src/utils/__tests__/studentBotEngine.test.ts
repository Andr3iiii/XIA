import { describe, expect, it } from 'vitest';
import { INITIAL_APTITUDE_QUESTIONS } from '@/data/aptitudeQuestions';
import { INITIAL_INTEREST_QUESTIONS } from '@/data/interestQuestions';
import { BOT_DEMO_USERS, BOT_PERSONAS, BOT_STUDENT_RECORDS } from '@/data/botStudents';
import {
  build100ItemAptitudeBank,
  simulateGrade10BotExam,
} from '@/utils/testing/studentBotEngine';
import { calculateAptitudeResult, calculateInterestResult } from '@/utils/scoring/assessmentScoring';
import { generateMockRecommendation } from '@/utils/recommendations/mockRecommendationEngine';

describe('Grade 10 Student Bot Tester Engine', () => {
  it('provisions bot1.demobot..bot10.demobot plus blank undecided edge-case botidiot.demo with password bot123', () => {
    expect(BOT_PERSONAS).toHaveLength(11);
    expect(BOT_DEMO_USERS).toHaveLength(11);
    expect(BOT_STUDENT_RECORDS).toHaveLength(11);

    BOT_DEMO_USERS.slice(0, 10).forEach((user, idx) => {
      expect(user.username).toBe(`bot${idx + 1}.demobot`);
      expect(user.password).toBe('bot123');
      expect(user.role).toBe('student');
      expect(user.fullName.startsWith('Bot ')).toBe(false);
    });

    const idiotUser = BOT_DEMO_USERS[10];
    expect(idiotUser.username).toBe('botidiot.demo');
    expect(idiotUser.password).toBe('bot123');

    BOT_STUDENT_RECORDS.slice(0, 10).forEach((student) => {
      expect(student.interestResult).not.toBeNull();
      expect(student.pathwayPreference).not.toBeNull();
      expect(student.interestStatus).toBe('completed');
      expect(student.pathwayStatus).toBe('completed');
      expect(student.bio.length).toBeGreaterThan(20);
    });

    const idiotStudent = BOT_STUDENT_RECORDS[10];
    expect(idiotStudent.bio).toBe('');
    expect(idiotStudent.guardianName).toBe('');
    expect(idiotStudent.contactNumber).toBe('');
    expect(idiotStudent.interestStatus).toBe('not_started');
    expect(idiotStudent.interestResult).toBeNull();
    expect(idiotStudent.pathwayPreference?.isUndecided).toBe(true);
    expect(idiotStudent.pathwayPreference?.selectedPathwayIds).toEqual([]);
  });

  it('handles botidiot.demo blank/undecided guessing edge case honestly with exploratory alignment', () => {
    const bank100 = build100ItemAptitudeBank(INITIAL_APTITUDE_QUESTIONS);
    const idiotPersona = BOT_PERSONAS[10];
    const idiotRecord = BOT_STUDENT_RECORDS[10];

    // Before completing assessments: profile is incomplete
    const beforeRec = generateMockRecommendation(idiotRecord);
    expect(beforeRec.isCompleteProfile).toBe(false);

    // After random guessing across 100 items + low neutral interest
    const sim = simulateGrade10BotExam(idiotPersona, bank100, INITIAL_INTEREST_QUESTIONS, {
      simulateFatigue: true,
      simulateCarelessSlips: true,
      runNonce: 1,
    });
    const aptRes = calculateAptitudeResult(bank100, sim.aptitudeAnswers);
    const intRes = calculateInterestResult(INITIAL_INTEREST_QUESTIONS, sim.interestResponses);
    const afterRec = generateMockRecommendation({
      ...idiotRecord,
      aptitudeStatus: 'completed',
      interestStatus: 'completed',
      aptitudeResult: aptRes,
      interestResult: intRes,
    });
    expect(afterRec.isCompleteProfile).toBe(true);
    expect(afterRec.rankedStrands[0].alignmentBand).toBe('Exploratory Demo Alignment');
    expect(afterRec.rankedStrands[0].demoAlignmentScore).toBeLessThan(62);
  });

  it('expands the aptitude bank to 100 active items cleanly', () => {
    const bank100 = build100ItemAptitudeBank(INITIAL_APTITUDE_QUESTIONS);
    const active = bank100.filter((q) => q.status === 'active');
    expect(active).toHaveLength(100);
  });

  it('simulates realistic imperfect Grade 10 student scores across 100 items (not 100% robots)', () => {
    const bank100 = build100ItemAptitudeBank(INITIAL_APTITUDE_QUESTIONS);

    const scores = BOT_PERSONAS.map((persona) => {
      const sim = simulateGrade10BotExam(persona, bank100, INITIAL_INTEREST_QUESTIONS, {
        simulateFatigue: true,
        simulateCarelessSlips: true,
        runNonce: 1,
      });
      expect(sim.answeredCount).toBe(100);
      const res = calculateAptitudeResult(bank100, sim.aptitudeAnswers);
      return res.overallPercentage;
    });

    // No bot should be an unrealistic 100% perfectionist, and struggling bot9 < honor bot1
    expect(Math.max(...scores)).toBeLessThan(98);
    expect(Math.min(...scores)).toBeGreaterThan(20);
    expect(scores[0]).toBeGreaterThan(scores[8]);
  });
});
