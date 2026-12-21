export interface AppColors {
  bg: string;
  card: string;
  cardAlt: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primaryDark: string;
  accentBg: string;
  accentText: string;
  success: string;
  successBg: string;
  danger: string;
  amber: string;
  tabBar: string;
  inputBg: string;
}

export const LIGHT_COLORS: AppColors = {
  bg: '#F8F9FC',
  card: '#FFFFFF',
  cardAlt: '#F1F5F9',
  border: '#E2E8F0',
  text: '#0F172A',
  textMuted: '#64748B',
  primary: '#36338B',
  primaryDark: '#1E1B5E',
  accentBg: 'rgba(54, 51, 139, 0.08)',
  accentText: '#36338B',
  success: '#047857',
  successBg: '#ECFDF5',
  danger: '#E11D48',
  amber: '#D97706',
  tabBar: '#FFFFFF',
  inputBg: '#FFFFFF',
};

export const DARK_COLORS: AppColors = {
  bg: '#000000',
  card: '#0A0A0F',
  cardAlt: '#12121A',
  border: 'rgba(255, 255, 255, 0.14)',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  primary: '#4F46E5',
  primaryDark: '#3730A3',
  accentBg: 'rgba(99, 102, 241, 0.16)',
  accentText: '#A5B4FC',
  success: '#34D399',
  successBg: 'rgba(16, 185, 129, 0.14)',
  danger: '#FB7185',
  amber: '#FBBF24',
  tabBar: '#0A0A0F',
  inputBg: '#12121A',
};

export const COURSES_LIST = [
  'B.E. / B.Tech — Computer Science & Engineering',
  'B.E. / B.Tech — CSE (AIML)',
  'B.E. / B.Tech — AIML (AI & Machine Learning)',
  'B.E. / B.Tech — Information Science / IT',
  'B.E. / B.Tech — AI & Data Science',
  'B.E. / B.Tech — Electronics & Communication (ECE)',
  'B.E. / B.Tech — Mechanical Engineering',
  'B.E. / B.Tech — Civil Engineering',
  'M.Tech / M.E.',
  'BCA / MCA',
  'MBA / PGDM',
  'B.Sc / M.Sc',
  'B.Com / BBA',
  'Software Engineer / IT',
  'Product / Design / Analytics',
];

export const BUDGET_OPTIONS = [
  '₹6,000 – ₹9,000/mo',
  '₹9,000 – ₹15,000/mo',
  '₹15,000 – ₹22,000/mo',
  '₹22,000+/mo',
] as const;

export const FONTS = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
  mono: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_600SemiBold',
} as const;

export const LIFESTYLE_TAGS = [
  'Early Bird',
  'Night Owl',
  'Quiet Study',
  'Social',
] as const;
