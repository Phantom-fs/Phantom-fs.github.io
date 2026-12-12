interface VenueRecord {
  type: string;
  venueAbbreviation: string;
  year: number;
}

export function venueWithYear(venue: string, year: number): string {
  return new RegExp(`\\b${year}\\b`).test(venue) ? venue : `${venue} ${year}`;
}

export function venueLabel(record: VenueRecord): string {
  const { type, venueAbbreviation, year } = record;
  if (type !== 'conference' && type !== 'workshop') return venueAbbreviation;
  // Keep the conference edition searchable as a phrase across its volumes.
  if (venueAbbreviation.endsWith(' Findings'))
    return venueAbbreviation.replace(/ Findings$/, ` ${year} (Findings)`);
  return venueWithYear(venueAbbreviation, year);
}

export function venueSearchTerms(record: {
  venue: string;
  year: number;
  venueAbbreviation?: string;
  venueLabel?: string;
}): string {
  return [
    venueWithYear(record.venue, record.year),
    record.venueAbbreviation &&
      venueWithYear(record.venueAbbreviation, record.year),
    record.venueLabel
  ]
    .filter(Boolean)
    .join('\n');
}
