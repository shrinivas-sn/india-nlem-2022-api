import { COUNTS } from '../generated/counts.js';
import { GUIDES } from './guidesData.js';

export const PAGE_META = {
  home: {
    title: 'NLEM 2022 API | Essential Medicines Schedule I',
    description:
      `Keyless REST API indexing ${COUNTS.medicines} Schedule I medicines across ${COUNTS.sections} therapeutic sections and Primary/Secondary/Tertiary tiers.`,
  },
  docs: {
    title: 'API Docs | NLEM 2022 Essential Medicines API',
    description:
      'Endpoint reference, healthcare level filters (P/S/T), Schedule I serial lookup, and OpenAPI 3.1 specification.',
  },
  playground: {
    title: 'API Playground | NLEM 2022 API',
    description:
      'Interactive browser explorer for filtering NLEM 2022 Schedule I medicines by section, healthcare tier, and dosage form.',
  },
  guides: {
    title: 'Guides | NLEM 2022 Essential Medicines API',
    description:
      'Developer guides for filtering medicines by Primary/Secondary/Tertiary care levels and Schedule I sections.',
  },
  status: {
    title: 'Dataset Status | NLEM 2022 API',
    description:
      'Inspect Schedule I medicine and section counts, Gazette S.O. 5249(E) metadata, and live /health status checks.',
  },
  about: {
    title: 'About | NLEM 2022 Essential Medicines API',
    description:
      'Provenance of NPPA Gazette S.O. 5249(E), distinction from DPCO ceiling-price APIs, and medical reference disclaimer.',
  },
  notFound: {
    title: 'Page Not Found | NLEM 2022 API',
    description:
      'The requested route was not found on the NLEM 2022 Essential Medicines API portal. Browse Schedule I or docs.',
  },
};

export function metaForPath(pathname) {
  if (pathname === '/') return PAGE_META.home;
  if (pathname === '/docs') return PAGE_META.docs;
  if (pathname === '/playground') return PAGE_META.playground;
  if (pathname === '/guides') return PAGE_META.guides;
  if (pathname === '/status') return PAGE_META.status;
  if (pathname === '/about') return PAGE_META.about;
  if (pathname.startsWith('/guides/')) {
    const slug = pathname.slice('/guides/'.length);
    const guide = GUIDES.find((g) => g.id === slug);
    if (guide) {
      return {
        title: `${guide.shortTitle} | NLEM 2022 API`,
        description: guide.summary,
        guide,
      };
    }
  }
  return PAGE_META.notFound;
}
