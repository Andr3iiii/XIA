import { APTITUDE_DOMAINS, APTITUDE_DOMAIN_META } from '@/data/strands';
import type { BotPersona } from '@/data/botStudents';
import type {
  AptitudeDomain,
  AptitudeQuestion,
  InterestQuestion,
  PathwayPreference,
} from '@/types';

/**
 * Deterministic seeded PRNG (Mulberry32) so Grade 10 bot runs feel natural
 * yet remain reproducible when testing a specific run seed.
 */
function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Grade10BotBehaviorConfig {
  /** Enable realistic test fatigue during the final 25% of long exams (e.g., 100 items) */
  simulateFatigue: boolean;
  /** Enable occasional careless mistakes even on familiar domains */
  simulateCarelessSlips: boolean;
  /** Optional random seed offset (incrementing produces fresh human-like attempts) */
  runNonce: number;
}

export interface BotExamSimulationOutput {
  aptitudeAnswers: Record<string, string>;
  interestResponses: Record<string, number>;
  pathwayPreference: PathwayPreference;
  answeredCount: number;
  estimatedMinutes: number;
}

/**
 * Simulates an authentic Grade 10 student (15–16 years old) answering all active
 * aptitude items (e.g., 18 or 100 items), career interest statements, and pathway choices.
 *
 * Explicitly models human imperfection:
 * - Domain-specific strengths and weaknesses (not uniformly smart)
 * - Difficulty sensitivity (challenging items answered correctly less often)
 * - Late-exam fatigue on long questionnaires (last 25% of items)
 * - Careless slips and realistic 1-in-4 guessing on unknown items
 */
export function simulateGrade10BotExam(
  persona: BotPersona,
  aptitudeQuestions: AptitudeQuestion[],
  interestQuestions: InterestQuestion[],
  config: Grade10BotBehaviorConfig = {
    simulateFatigue: true,
    simulateCarelessSlips: true,
    runNonce: 1,
  }
): BotExamSimulationOutput {
  const rand = createSeededRandom(persona.botIndex * 7919 + config.runNonce * 104729);
  const activeAptitude = aptitudeQuestions.filter((q) => q.status === 'active');
  const activeInterest = interestQuestions.filter((q) => q.status === 'active');

  const aptitudeAnswers: Record<string, string> = {};
  const totalItems = activeAptitude.length;

  activeAptitude.forEach((question, index) => {
    const baseDomainSkill = persona.domainAccuracy[question.domain] ?? 0.55;

    const difficultyModifier =
      question.difficulty === 'foundational'
        ? 0.08
        : question.difficulty === 'challenging'
        ? -0.13
        : 0;

    // Realistic Grade 10 fatigue in the last quarter of a long test
    const progressRatio = totalItems > 1 ? index / (totalItems - 1) : 0;
    const fatiguePenalty =
      config.simulateFatigue && progressRatio > 0.7
        ? persona.fatigueDip * ((progressRatio - 0.7) / 0.3)
        : 0;

    // Occasional careless slip so bots don't behave like robotic calculators
    const slipPenalty = config.simulateCarelessSlips ? persona.carelessSlipRate : 0;

    const effectiveProb = Math.max(
      0.24,
      Math.min(0.92, baseDomainSkill + difficultyModifier - fatiguePenalty - slipPenalty)
    );

    const roll = rand();
    if (roll <= effectiveProb) {
      aptitudeAnswers[question.id] = question.correctOptionId;
    } else {
      // Pick a plausible wrong distractor among the remaining 3 options
      const wrongOptions = question.options.filter((o) => o.id !== question.correctOptionId);
      const picked = wrongOptions[Math.floor(rand() * wrongOptions.length)] ?? question.options[0];
      aptitudeAnswers[question.id] = picked.id;
    }
  });

  // Simulate realistic 1–5 Likert responses with natural ±1 human spread
  const interestResponses: Record<string, number> = {};
  activeInterest.forEach((item) => {
    const targetMean = persona.interestProfile[item.domain] ?? 3;
    const jitter = (rand() - 0.5) * 1.4; // natural student variation
    const likert = Math.max(1, Math.min(5, Math.round(targetMean + jitter)));
    interestResponses[item.id] = likert;
  });

  const pathwayPreference: PathwayPreference = {
    selectedPathwayIds: persona.isUndecided ? [] : [...persona.preferredPathways],
    primaryPathwayId: persona.isUndecided ? null : (persona.preferredPathways[0] ?? null),
    isUndecided: persona.isUndecided,
    personalReflection: persona.studentReflection,
    sportsActivityLevel: persona.sportsActivityLevel,
    updatedAt: new Date().toISOString(),
  };

  // Realistic simulated completion time (roughly 25–42 seconds per item)
  const estimatedMinutes = Math.max(
    8,
    Math.round((totalItems * (0.42 + rand() * 0.25)) + 5)
  );

  return {
    aptitudeAnswers,
    interestResponses,
    pathwayPreference,
    answeredCount: totalItems,
    estimatedMinutes,
  };
}

/**
 * Generates a balanced 100-item Grade 10 prototype aptitude question bank
 * (preserving existing active items and topping up cleanly to 100 active items)
 * so Master Admins can immediately stress-test all 10 bots on a 100-item exam.
 */
export function build100ItemAptitudeBank(
  existingQuestions: AptitudeQuestion[]
): AptitudeQuestion[] {
  const activeExisting = existingQuestions.filter((q) => q.status === 'active');
  if (activeExisting.length >= 100) {
    return existingQuestions;
  }

  const needed = 100 - activeExisting.length;
  const generated: AptitudeQuestion[] = [];
  const difficulties: AptitudeQuestion['difficulty'][] = [
    'foundational',
    'moderate',
    'challenging',
  ];

  for (let i = 0; i < needed; i += 1) {
    const domain: AptitudeDomain = APTITUDE_DOMAINS[i % APTITUDE_DOMAINS.length];
    const difficulty = difficulties[i % difficulties.length];
    const itemNum = activeExisting.length + i + 1;
    const item = createGeneratedItem(domain, itemNum, difficulty);
    generated.push(item);
  }

  return [...existingQuestions, ...generated];
}

function createGeneratedItem(
  domain: AptitudeDomain,
  num: number,
  difficulty: AptitudeQuestion['difficulty']
): AptitudeQuestion {
  const id = `apt-100-${domain.slice(0, 3)}-${String(num).padStart(3, '0')}`;
  const optionKeys: ('a' | 'b' | 'c' | 'd')[] = ['a', 'b', 'c', 'd'];
  const correctIdx = num % 4;
  const correctOptionId = optionKeys[correctIdx];

  if (domain === 'numerical') {
    const base = 120 + (num % 15) * 20;
    const pct = [10, 15, 20, 25][num % 4];
    const correctVal = Math.round(base * (1 + pct / 100));
    const vals = [correctVal - 20, correctVal - 10, correctVal, correctVal + 15];
    // Place correctVal at correctIdx
    const arranged = vals.filter((v) => v !== correctVal);
    arranged.splice(correctIdx, 0, correctVal);

    return {
      id,
      domain,
      prompt: `[Item #${num}] A Grade 10 project fund of PHP ${base} increases by ${pct}%. What is the updated total?`,
      options: [
        { id: 'a', label: 'A', text: `PHP ${arranged[0]}` },
        { id: 'b', label: 'B', text: `PHP ${arranged[1]}` },
        { id: 'c', label: 'C', text: `PHP ${arranged[2]}` },
        { id: 'd', label: 'D', text: `PHP ${arranged[3]}` },
      ],
      correctOptionId,
      difficulty,
      status: 'active',
      version: 'v1.0-100item-test',
    };
  }

  if (domain === 'logical') {
    const start = 2 + (num % 7);
    const step = 3 + (num % 5);
    const seq = [start, start + step, start + step * 2, start + step * 3];
    const answer = start + step * 4;
    const distractors = [answer - 2, answer + 2, answer + step];
    distractors.splice(correctIdx, 0, answer);

    return {
      id,
      domain,
      prompt: `[Item #${num}] Identify the next term in the logical sequence: ${seq.join(', ')}, ...`,
      options: [
        { id: 'a', label: 'A', text: String(distractors[0]) },
        { id: 'b', label: 'B', text: String(distractors[1]) },
        { id: 'c', label: 'C', text: String(distractors[2]) },
        { id: 'd', label: 'D', text: String(distractors[3]) },
      ],
      correctOptionId,
      difficulty,
      status: 'active',
      version: 'v1.0-100item-test',
    };
  }

  const domainTemplates: Record<
    Exclude<AptitudeDomain, 'numerical' | 'logical'>,
    { prompt: string; correct: string; wrongs: [string, string, string] }[]
  > = {
    verbal: [
      {
        prompt: 'Which word is closest in meaning to "CONCISE" in academic writing?',
        correct: 'Brief and clear',
        wrongs: ['Unnecessarily long', 'Uncertain and vague', 'Highly repetitive'],
      },
      {
        prompt: 'Complete the analogy: THERMOMETER : TEMPERATURE :: COMPASS : ________',
        correct: 'Direction',
        wrongs: ['Weight', 'Distance', 'Pressure'],
      },
      {
        prompt: 'Identify the sentence that maintains objective academic tone.',
        correct: 'The survey results indicate a moderate increase in participation.',
        wrongs: [
          'Everyone obviously knows this club is the absolute best.',
          'The results were super crazy and totally shocking.',
          'Nobody cares about surveys unless forced.',
        ],
      },
    ],
    analytical: [
      {
        prompt: 'If Group A averaged 84 across 4 quizzes and Group B averaged 88 across 4 quizzes, which conclusion is valid?',
        correct: 'Group B had a higher combined score total than Group A.',
        wrongs: [
          'Every student in Group B scored above 88.',
          'Group A had no scores above 85.',
          'Both groups had identical highest scores.',
        ],
      },
      {
        prompt: 'A school canteen sells 60 lunches on Monday and 75 on Tuesday. What is the percentage growth?',
        correct: '25% increase',
        wrongs: ['15% increase', '20% increase', '30% increase'],
      },
      {
        prompt: 'When comparing two study methods, why is keeping study hours equal important?',
        correct: 'To isolate the effect of the study method itself',
        wrongs: [
          'To ensure both groups score identically',
          'To eliminate the need for measuring outcomes',
          'To double the sample size automatically',
        ],
      },
    ],
    scientific: [
      {
        prompt: 'Which variable is intentionally changed by the researcher in a controlled experiment?',
        correct: 'Independent variable',
        wrongs: ['Dependent variable', 'Controlled constant', 'Random error'],
      },
      {
        prompt: 'What process allows green plants to convert sunlight into chemical energy?',
        correct: 'Photosynthesis',
        wrongs: ['Fermentation', 'Condensation', 'Osmosis'],
      },
      {
        prompt: 'If an object moves at a constant speed of 6 m/s for 15 seconds, how far does it travel?',
        correct: '90 meters',
        wrongs: ['45 meters', '75 meters', '105 meters'],
      },
    ],
    technical: [
      {
        prompt: 'In basic computer troubleshooting, which step should come before replacing hardware?',
        correct: 'Verify power, cable connections, and software settings',
        wrongs: [
          'Immediately buy a new motherboard',
          'Uninstall all user files first',
          'Ignore error messages and reboot repeatedly',
        ],
      },
      {
        prompt: 'In a parallel electrical circuit with two bulbs, what happens if one bulb burns out?',
        correct: 'The second bulb continues to light normally',
        wrongs: [
          'Both bulbs permanently shut off',
          'Battery voltage drops to zero immediately',
          'Circuit current becomes infinite',
        ],
      },
      {
        prompt: 'Which tool is best suited for tightening a hexagonal bolt accurately?',
        correct: 'Adjustable or socket wrench',
        wrongs: ['Needle-nose tweezers', 'Wood chisel', 'Paint scraper'],
      },
    ],
  };

  const pool = domainTemplates[domain];
  const tpl = pool[num % pool.length];
  const choices = [...tpl.wrongs];
  choices.splice(correctIdx, 0, tpl.correct);

  return {
    id,
    domain,
    prompt: `[Item #${num} • ${APTITUDE_DOMAIN_META[domain].shortLabel}] ${tpl.prompt}`,
    options: [
      { id: 'a', label: 'A', text: choices[0] },
      { id: 'b', label: 'B', text: choices[1] },
      { id: 'c', label: 'C', text: choices[2] },
      { id: 'd', label: 'D', text: choices[3] },
    ],
    correctOptionId,
    difficulty,
    status: 'active',
    version: 'v1.0-100item-test',
  };
}
