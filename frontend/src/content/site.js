import { COUNTS } from '../generated/counts.js';
export const DEFAULT_SITE_URL = 'https://india-nlem-2022-api.vercel.app';

export const SITE_NAME = 'NLEM 2022 Essential Medicines API';
export const SITE_SHORT = 'NLEM 2022';
export const SITE_TAGLINE = `${COUNTS.medicines} Schedule I Essential Medicines across P/S/T Levels`;
export const DISPLAY_UPDATED = '6 December 2026';

export const ATTRIBUTION =
  'Data: National List of Essential Medicines 2022 (NPPA / Gazette S.O. 5249(E)). For reference only, not medical advice.';

export const NAV_LINKS = [
  { to: '/', label: 'Schedule I' },
  { to: '/docs', label: 'API Docs' },
  { to: '/playground', label: 'Playground' },
  { to: '/guides', label: 'Guides' },
  { to: '/status', label: 'Status' },
  { to: '/about', label: 'About' },
];
