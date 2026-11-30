interface VenueRecord {
  type: string;
  venueAbbreviation: string;
  year: number;
}

export function venueLabel(record: VenueRecord): string {
  const { type, venueAbbreviation, year } = record;
  if (type !== 'conference' && type !== 'workshop') return venueAbbreviation;
  // Keep the conference edition searchable as a phrase across its volumes.
  if (venueAbbreviation.endsWith(' Findings'))
    return venueAbbreviation.replace(/ Findings$/, ` ${year} (Findings)`);
  return `${venueAbbreviation} ${year}`;
}

export function venueSearchTerms(record: {
  venue: string;
  year: number;
  venueAbbreviation?: string;
  venueLabel?: string;
}): string {
  return [
    `${record.venue} ${record.year}`,
    record.venueAbbreviation && `${record.venueAbbreviation} ${record.year}`,
    record.venueLabel
  ]
    .filter(Boolean)
    .join('\n');
}
