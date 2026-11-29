import type { InterestQuestion } from '@/types';

/**
 * Proposed Career-Interest Prototype Questionnaire (5-point Likert Scale)
 * 7 Domains x 3 Items = 21 Statements
 */
export const INITIAL_INTEREST_QUESTIONS: InterestQuestion[] = [
  // Science and Research
  {
    id: 'int-sci-01',
    domain: 'science_research',
    statement: 'I enjoy discovering how natural phenomena and living systems work.',
    status: 'active',
    version: 'v1.0-proto',
  },
  {
    id: 'int-sci-02',
    domain: 'science_research',
    statement: 'I like designing experiments, testing hypotheses, and examining scientific evidence.',
    status: 'active',
    version: 'v1.0-proto',
  },
  {
    id: 'int-sci-03',
    domain: 'science_research',
    statement: 'I enjoy analyzing data and numbers to uncover measurable patterns.',
    status: 'active',
    version: 'v1.0-proto',
  },

  // Technology and Computing
  {
    id: 'int-tec-01',
    domain: 'technology_computing',
    statement: 'I enjoy solving technical problems involving computers, apps, or digital devices.',
    status: 'active',
    version: 'v1.0-proto',
  },
  {
    id: 'int-tec-02',
    domain: 'technology_computing',
    statement: 'I am interested in learning how software, websites, or automated systems are built.',
    status: 'active',
    version: 'v1.0-proto',
  },
  {
    id: 'int-tec-03',
    domain: 'technology_computing',
    statement: 'I like configuring hardware, troubleshooting networks, or exploring emerging tech tools.',
    status: 'active',
    version: 'v1.0-proto',
  },

  // Business and Entrepreneurship
  {
    id: 'int-bus-01',
    domain: 'business_entrepreneurship',
    statement: 'I am interested in running a business or managing an organization.',
    status: 'active',
    version: 'v1.0-proto',
  },
  {
    id: 'int-bus-02',
    domain: 'business_entrepreneurship',
    statement: 'I enjoy budgeting, tracking expenses, and evaluating financial decisions.',
    status: 'active',
    version: 'v1.0-proto',
  },
  {
    id: 'int-bus-03',
    domain: 'business_entrepreneurship',
    statement: 'I like planning marketing strategies, pitching products, and leading team projects.',
    status: 'active',
    version: 'v1.0-proto',
  },

  // Social and Helping Activities
  {
    id: 'int-soc-01',
    domain: 'social_helping',
    statement: 'I enjoy helping other people navigate personal, educational, or community challenges.',
    status: 'active',
    version: 'v1.0-proto',
  },
  {
    id: 'int-soc-02',
    domain: 'social_helping',
    statement: 'I am interested in teaching, mentoring classmates, or supporting public welfare initiatives.',
    status: 'active',
    version: 'v1.0-proto',
  },
  {
    id: 'int-soc-03',
    domain: 'social_helping',
    statement: 'I enjoy studying human behavior, society, history, and community issues.',
    status: 'active',
    version: 'v1.0-proto',
  },

  // Communication and Language
  {
    id: 'int-com-01',
    domain: 'communication_language',
    statement: 'I like expressing ideas clearly through essays, journalism, or creative writing.',
    status: 'active',
    version: 'v1.0-proto',
  },
  {
    id: 'int-com-02',
    domain: 'communication_language',
    statement: 'I enjoy participating in debates, presentations, and public speaking activities.',
    status: 'active',
    version: 'v1.0-proto',
  },
  {
    id: 'int-com-03',
    domain: 'communication_language',
    statement: 'I like reading critically, researching arguments, and discussing literature or current events.',
    status: 'active',
    version: 'v1.0-proto',
  },

  // Creative Arts and Design
  {
    id: 'int-cre-01',
    domain: 'creative_arts',
    statement: 'I enjoy creating visual designs, illustrations, photography, or digital layouts.',
    status: 'active',
    version: 'v1.0-proto',
  },
  {
    id: 'int-cre-02',
    domain: 'creative_arts',
    statement: 'I am drawn to music, theater, film production, or other expressive art forms.',
    status: 'active',
    version: 'v1.0-proto',
  },
  {
    id: 'int-cre-03',
    domain: 'creative_arts',
    statement: 'I enjoy imagining original concepts and turning them into aesthetic visual or media projects.',
    status: 'active',
    version: 'v1.0-proto',
  },

  // Practical and Hands-on Activities
  {
    id: 'int-pra-01',
    domain: 'practical_handson',
    statement: 'I enjoy working directly with tools, machinery, or physical equipment.',
    status: 'active',
    version: 'v1.0-proto',
  },
  {
    id: 'int-pra-02',
    domain: 'practical_handson',
    statement: 'I prefer learning through hands-on workshops, building prototypes, or practical demonstrations.',
    status: 'active',
    version: 'v1.0-proto',
  },
  {
    id: 'int-pra-03',
    domain: 'practical_handson',
    statement: 'I enjoy applied tasks such as culinary preparation, electrical assembly, crafting, or field work.',
    status: 'active',
    version: 'v1.0-proto',
  },
];
