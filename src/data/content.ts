/**
 * All portfolio copy lives here, so content changes never touch components.
 * Only facts provided by the owner are used.
 */

export const SITE = {
  owner: 'Milica Palisaski',
  firstName: 'Milica',
  motto: 'Quality is never accidental.',
  label: 'Senior QA Engineer · Product-minded Quality',
  line: 'Senior QA Engineer. I test web, iOS and Android products before your users do.',
  headline: ['I don’t just find bugs.', 'I find what breaks the experience.'],
  supporting:
    'I test beyond the happy path, challenge assumptions, and look for the details that make digital products trustworthy.',
  intro:
    'I’m a Senior QA Engineer working across fintech, streaming and insurance products — from payment flows and APIs to UI automation and release readiness.',
} as const;

export interface ExperienceEntry {
  id: 'fintech' | 'fireside' | 'insurance';
  title: string;
  role: string;
  preview: string;
  tags: string[];
  topics: string[];
}

export const EXPERIENCE: ExperienceEntry[] = [
  {
    id: 'fintech',
    title: 'Big Stars (Trumia)',
    role: 'Senior QA Engineer',
    preview: 'Testing financial flows where precision, reliability, and trust matter.',
    tags: ['SEPA & SWIFT', 'FX conversion', 'GraphQL', 'MySQL'],
    topics: [
      'SEPA and SWIFT payments',
      'FX and currency conversion',
      'Multi-currency calculations and precision',
      'GraphQL APIs and microservices',
      'MySQL and third-party integrations',
      'Risk-based testing and release readiness',
    ],
  },
  {
    id: 'fireside',
    title: 'Fireside',
    role: 'QA Engineer',
    preview:
      'Building quality into a subscription-based streaming and interactive podcast experience.',
    tags: ['Jest', 'Playwright', 'iOS', 'Subscriptions'],
    topics: [
      'API automation framework built with Jest',
      'Playwright UI automation',
      'Subscription and paywall testing',
      'iOS application testing',
      'API coverage and test efficiency',
      'Product requirements and acceptance criteria',
    ],
  },
  {
    id: 'insurance',
    title: 'Thinksurance',
    role: 'QA Engineer',
    preview: 'Testing complex insurance workflows across web platforms.',
    tags: ['JavaScript', 'Node.js', 'Cypress', 'SuperTest'],
    topics: [
      'JavaScript and Node.js',
      'Cypress and SuperTest',
      'API and UI automation',
      'Test reporting and quality metrics',
    ],
  },
];

/** The personal side of the Mindset section. */
export const ABOUT_ME: { title: string; text: string }[] = [
  {
    title: 'I love learning new stuff.',
    text: 'New tool, new domain, new way to break things: I’m in. Curiosity does half of my job.',
  },
  {
    title: 'Good communication is the key.',
    text: 'It’s what makes a team successful. I ask early, explain clearly and keep bug reports free of drama.',
  },
  {
    title: 'I adapt easily.',
    text: 'New team, new stack or a sudden change of plan? I settle in quickly and keep things moving.',
  },
];

export const MINDSET: { statement: string; detail: string }[] = [
  {
    statement: 'The happy path is only the beginning.',
    detail: 'It proves the product can work. Everything around it shows whether it will.',
  },
  {
    statement: 'Every requirement has a question behind it.',
    detail: 'Before writing a test, I ask what the requirement assumes — and who it leaves out.',
  },
  {
    statement: 'A passing test does not always mean a working product.',
    detail: 'Green checks verify what we thought to check. I keep asking what we didn’t.',
  },
  {
    statement: 'I test the experience, not just the response.',
    detail: 'A correct 200 can still deliver a confusing screen, a slow flow or a broken promise.',
  },
  {
    statement: 'Risk determines where I look first.',
    detail: 'Money movement, data integrity and irreversible actions come before cosmetics.',
  },
];

export type SkillId = 'api' | 'ui' | 'sql' | 'automation' | 'debugging' | 'cicd' | 'ai';

export const SKILLS: { id: SkillId; name: string; summary: string; tech: string[] }[] = [
  {
    id: 'api',
    name: 'API Testing',
    summary: 'Contract, negative and edge-case coverage for services and integrations.',
    tech: ['GraphQL', 'Swagger', 'SuperTest', 'Jest'],
  },
  {
    id: 'ui',
    name: 'UI Testing',
    summary: 'End-to-end flows that follow how people actually use the product.',
    tech: ['Playwright', 'Cypress'],
  },
  {
    id: 'sql',
    name: 'SQL',
    summary: 'Verifying the data behind the screen, not just what the screen shows.',
    tech: ['SQL', 'MySQL'],
  },
  {
    id: 'automation',
    name: 'Test Automation',
    summary: 'Maintainable frameworks with readable tests and useful reports.',
    tech: ['JavaScript', 'Playwright', 'Jest', 'Cypress'],
  },
  {
    id: 'debugging',
    name: 'Debugging & Log Analysis',
    summary: 'Turning ‘it’s broken’ into a reproducible, well-located defect.',
    tech: [],
  },
  {
    id: 'cicd',
    name: 'CI/CD',
    summary: 'Tests that run where releases happen, with fast feedback.',
    tech: ['GitHub Actions', 'ESLint'],
  },
  {
    id: 'ai',
    name: 'AI-assisted QA',
    summary: 'Using AI to speed up test design and analysis — with human judgement on the result.',
    tech: [],
  },
];

export const SKILL_FILTERS: { id: SkillId | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'api', label: 'API' },
  { id: 'ui', label: 'UI' },
  { id: 'sql', label: 'SQL' },
  { id: 'automation', label: 'Automation' },
  { id: 'debugging', label: 'Debugging' },
  { id: 'cicd', label: 'CI/CD' },
  { id: 'ai', label: 'AI-assisted' },
];

export const CONTACT = {
  linkedin: { href: 'https://www.linkedin.com/in/milica-palisaski', label: 'linkedin.com/in/milica-palisaski' },
  github: { href: 'https://github.com/palisaskiMilica', label: 'github.com/palisaskiMilica' },
  email: { address: 'palisaskim@gmail.com' },
} as const;
