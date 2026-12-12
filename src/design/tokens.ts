/**
 * Design tokens. The look: chunky, rounded and tactile like a toy you can press, on a calm
 * warm-paper background. Saturated colour is reserved for bricks and roles (spec: Sensory
 * and accessibility UX standards). No gradients, no shadows that glow, no flashing.
 */
import type { AvatarColor, Role } from '@/domain/types';

export const color = {
  paper: '#FFF7E8',
  paperDeep: '#F6EAD2',
  dot: '#EFDFC0',
  card: '#FFFFFF',
  ink: '#2A2542',
  inkSoft: '#6A6485',
  inkFaint: '#A9A3BF',
  line: '#E7DCC6',
  white: '#FFFFFF',

  // Accent used for primary actions.
  go: '#46B98A',
  goDeep: '#2B8F66',
  warn: '#F6B93B',
  warnDeep: '#C98A12',
  stop: '#F0705A',
  stopDeep: '#C24A36',
  sky: '#4F9BE8',
  skyDeep: '#2F74BE',
  grape: '#8E7BE0',
  grapeDeep: '#6654B8',
  quiet: '#EFE6D3',
  quietDeep: '#D9CCB0',
} as const;

export interface Tone {
  face: string;
  deep: string;
  tint: string;
  onFace: string;
}

export const tone = {
  go: { face: color.go, deep: color.goDeep, tint: '#DDF3E9', onFace: color.white },
  sky: { face: color.sky, deep: color.skyDeep, tint: '#DEEBFA', onFace: color.white },
  warn: { face: color.warn, deep: color.warnDeep, tint: '#FDF0D2', onFace: color.ink },
  stop: { face: color.stop, deep: color.stopDeep, tint: '#FCE1DB', onFace: color.white },
  grape: { face: color.grape, deep: color.grapeDeep, tint: '#E8E3FA', onFace: color.white },
  quiet: { face: color.quiet, deep: color.quietDeep, tint: color.paperDeep, onFace: color.ink },
  ink: { face: color.ink, deep: '#14102A', tint: '#DCD9E6', onFace: color.white },
  card: { face: color.card, deep: color.line, tint: color.card, onFace: color.ink },
} satisfies Record<string, Tone>;

export type ToneName = keyof typeof tone;

export const roleTone: Record<Role, ToneName> = {
  engineer: 'sky',
  supplier: 'warn',
  builder: 'stop',
  leader: 'go',
};

/** Brick colours. `side` and `dark` shade the two visible side faces of the isometric view. */
export const brick = {
  red: { top: '#F0705A', side: '#D9573F', dark: '#B9432E', stud: '#F58A77' },
  blue: { top: '#4F9BE8', side: '#3A82CE', dark: '#2A68AD', stud: '#74B2F0' },
  yellow: { top: '#F9CB4B', side: '#E3AE28', dark: '#C08F15', stud: '#FBD873' },
  green: { top: '#56C08F', side: '#3CA576', dark: '#2A865D', stud: '#7AD0A8' },
  orange: { top: '#F59A4A', side: '#DC7E2C', dark: '#B9641B', stud: '#F8B073' },
  purple: { top: '#9A88E6', side: '#7F6CD0', dark: '#6553B0', stud: '#B2A4EE' },
  white: { top: '#FFFFFF', side: '#E2DEEC', dark: '#C9C4D8', stud: '#F3F1F8' },
  black: { top: '#4A4563', side: '#35304C', dark: '#252138', stud: '#5D5878' },
  brown: { top: '#B98056', side: '#9C673F', dark: '#7E502E', stud: '#C99670' },
  pink: { top: '#F48FB8', side: '#D67DA1', dark: '#B46988', stud: '#F6ABC9' },
  lime: { top: '#A6D94A', side: '#92BE41', dark: '#7AA036', stud: '#BCE277' },
  teal: { top: '#35B5B0', side: '#2E9F9A', dark: '#278582', stud: '#67C7C3' },
  sand: { top: '#E6CF9C', side: '#CAB689', dark: '#AA9973', stud: '#ECDBB4' },
  sky: { top: '#A8D8F4', side: '#93BED6', dark: '#7C9FB4', stud: '#BDE1F6' },
  mint: { top: '#B4E6CC', side: '#9ECAB3', dark: '#85AA96', stud: '#C6ECD8' },
  lavender: { top: '#CBBDF2', side: '#B2A6D4', dark: '#968BB3', stud: '#D8CDF5' },
  peach: { top: '#F9C3A0', side: '#DBAB8C', dark: '#B89076', stud: '#FAD2B7' },
  grey: { top: '#A7A9B8', side: '#9294A1', dark: '#7B7D88', stud: '#BDBEC9' },
  clear: { top: '#EAF6FB', side: '#CDD8DC', dark: '#ADB6B9', stud: '#EFF8FC' },
  clearBlue: { top: '#6EC1F2', side: '#60A9D4', dark: '#518EB3', stud: '#92D0F5' },
  clearRed: { top: '#F26D6D', side: '#D45F5F', dark: '#B35050', stud: '#F59191' },
  clearYellow: { top: '#F7DC55', side: '#D9C14A', dark: '#B6A23E', stud: '#F9E47F' },
  clearGreen: { top: '#6FD68F', side: '#61BC7D', dark: '#529E69', stud: '#93E0AB' },
  clearOrange: { top: '#F7A650', side: '#D99246', dark: '#B67A3B', stud: '#F9BC7B' },
} as const;

export type BrickColor = keyof typeof brick;
/** See-through colours, for windows, water and lights. */
export const isClear = (c: BrickColor) => c.startsWith('clear');

export const avatarBrick: Record<AvatarColor, BrickColor> = {
  blue: 'blue',
  yellow: 'yellow',
  red: 'red',
  green: 'green',
  purple: 'purple',
  orange: 'orange',
};

export const radius = { sm: 12, md: 18, lg: 26, xl: 36, pill: 999 } as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, huge: 48 } as const;

/** Depth of the pressable "lip" under chunky surfaces. */
export const lip = { sm: 4, md: 6, lg: 8 } as const;

export const font = {
  regular: 'BalooBhaijaan2_400Regular',
  medium: 'BalooBhaijaan2_500Medium',
  semibold: 'BalooBhaijaan2_600SemiBold',
  bold: 'BalooBhaijaan2_700Bold',
  black: 'BalooBhaijaan2_800ExtraBold',
} as const;

export const type = {
  display: { fontFamily: font.black, fontSize: 44, lineHeight: 54 },
  title: { fontFamily: font.black, fontSize: 30, lineHeight: 40 },
  heading: { fontFamily: font.bold, fontSize: 22, lineHeight: 30 },
  body: { fontFamily: font.medium, fontSize: 17, lineHeight: 26 },
  bodyBold: { fontFamily: font.bold, fontSize: 17, lineHeight: 26 },
  label: { fontFamily: font.bold, fontSize: 14, lineHeight: 20 },
  small: { fontFamily: font.medium, fontSize: 14, lineHeight: 20 },
  button: { fontFamily: font.black, fontSize: 19, lineHeight: 26 },
  giant: { fontFamily: font.black, fontSize: 64, lineHeight: 76 },
} as const;

export type TypeName = keyof typeof type;

/** Learner controls are at least this big (spec: 64 px, above the 44 px adult guideline). */
export const LEARNER_TARGET = 64;
export const ADULT_TARGET = 48;
export const MAX_WIDTH = 980;

/** Calm, short transitions only. */
export const motion = { press: 90, fade: 220 } as const;
