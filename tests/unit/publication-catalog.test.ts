import { describe, expect, it } from 'vitest';
import { toCatalogPublication } from '../../src/lib/publications/catalog';

import { venueWithYear } from '../../src/lib/publications/venue';
describe('venue and edition', () => {
  it('shows the edition once even when it is part of the full venue name', () => {
    expect(venueWithYear('Interspeech 2026', 2026)).toBe('Interspeech 2026');
    expect(venueWithYear('EACL', 2026)).toBe('EACL 2026');
    expect(venueWithYear('Conference 2025 (Findings)', 2025)).toBe(
      'Conference 2025 (Findings)'
    );
  });
});

describe('catalog publication projection', () => {
  it('exposes only the fields rendered by the server-side catalog', () => {
    const rawPublication = {
      artifactAvailable: true,
      authors: [{ equalContribution: true, name: 'Farhan Sheth' }],
      detailPage: true,
      displayOrder: 1,
      hashtags: ['clinical-ai'],
      id: 'uc-prun',
      links: { paper: 'https://example.com/paper' },
      openAccess: false,
      primaryCategory: 'Healthcare & Clinical AI',
      rank: {
        evidenceUrl: 'https://example.com/rank',
        evidenceYear: 2026,
        system: 'CORE',
        value: 'A'
      },
      slug: 'uc-prun',
      status: 'published',
      title: 'Uc-PrUn',
      tldr: 'Calibrated unlearning.',
      type: 'journal',
      venue: 'ACM Transactions on Computing for Healthcare',
      venueAbbreviation: 'ACM HEALTH',
      year: 2026
    };

    expect(
      toCatalogPublication({ body: 'Full abstract.', data: rawPublication })
    ).toEqual({
      abstract: 'Full abstract.',
      authors: [{ equalContribution: true, name: 'Farhan Sheth' }],
      detailPage: true,
      displayOrder: 1,
      hashtags: ['clinical-ai'],
      id: 'uc-prun',
      links: { paper: 'https://example.com/paper' },
      primaryCategory: 'Healthcare & Clinical AI',
      rank: {
        evidenceUrl: 'https://example.com/rank',
        evidenceYear: 2026,
        system: 'CORE',
        value: 'A'
      },
      slug: 'uc-prun',
      status: 'published',
      title: 'Uc-PrUn',
      tldr: 'Calibrated unlearning.',
      venue: 'ACM Transactions on Computing for Healthcare',
      venueAbbreviation: 'ACM HEALTH',
      venueLabel: 'ACM HEALTH',
      year: 2026
    });
  });
});
