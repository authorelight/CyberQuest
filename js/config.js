// Site-wide settings for CyberQuest Academy.
export const SITE = {
  name: 'CyberQuest Academy',
  short: 'CyberQuest',
  tagline: 'Master Cybersecurity & Ethical Hacking in a safe browser cyber range.',
  repoUrl: '',
  contentRoot: 'content',
  profileAvatar: 'public/assets/aistudio/WhatsApp_Image_2026-11-09_at_10.15.39_AM_f02c0f6c.jpeg',
  version: '2.0.0',
};

export const XP = {
  lesson: 10,
  exercise: 15,
  exerciseAfterSolution: 5,
  check: 3,
  quizPerQuestion: 5,
  quizPass: 20,
  gameLevel: 20,
  gameStar: 5,
  gameComplete: 50,
  module: 40,
};

export const RANKS = [
  { xp: 0, name: 'Recruit' },
  { xp: 120, name: 'Analyst' },
  { xp: 350, name: 'Responder' },
  { xp: 700, name: 'Investigator' },
  { xp: 1200, name: 'Defender' },
  { xp: 1900, name: 'Ethical Hacker' },
  { xp: 2800, name: 'Threat Hunter' },
  { xp: 3900, name: 'Security Architect' },
  { xp: 5200, name: 'CISO' },
];

export const QUOTE_TIMING = {
  firstMs: 30000,
  retryMs: 15000,
  typingMs: 12000,
  clickMs: 5000,
  scrollMs: 4000,
  workingMs: 30000,
  showMs: 9000,
  perCharMs: 80,
  maxShowMs: 20000,
  askedMs: 30000,
  keepRecent: 12,
  quietPlaces: /^#\/c\/[^/]+\/[^/]+\/(quiz|game)\/?$/,
};
