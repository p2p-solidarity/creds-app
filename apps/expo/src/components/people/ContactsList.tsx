import type { ReactNode } from 'react';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed';
import { personMetAt, personSearchText, personTags, type Person } from '@/people/person';

export interface ContactSection {
  /** `2026-12`, or '' for a person with no readable date. */
  readonly month: string;
  readonly entries: readonly Person[];
}

export type ContactListItem =
  | { readonly kind: 'header'; readonly key: string; readonly month: string }
  | { readonly kind: 'person'; readonly key: string; readonly person: Person };

/** Filter by search and tag, then group by the month each person was added,
 *  newest first. */
export function groupContactsByMonth(
  all: readonly Person[],
  query: string,
  tag: string | null,
): readonly ContactSection[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const dated = all
    .filter((person) => tag === null || personTags(person).includes(tag))
    .filter((person) => normalizedQuery.length === 0 || personSearchText(person).toLocaleLowerCase().includes(normalizedQuery))
    .map((person) => {
      const time = Date.parse(personMetAt(person));
      return { person, time: Number.isNaN(time) ? 0 : time };
    })
    .sort((a, b) => b.time - a.time || a.person.key.localeCompare(b.person.key));

  const sections: { month: string; entries: Person[] }[] = [];
  for (const { person, time } of dated) {
    const month = time === 0 ? '' : monthKey(new Date(time));
    const current = sections[sections.length - 1];
    if (current?.month === month) current.entries.push(person);
    else sections.push({ month, entries: [person] });
  }
  return sections;
}

/** Local calendar month: a contact met at 00:30 belongs to the user's month. */
function monthKey(date: Date): string {
  return `${String(date.getFullYear())}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function flattenContactSections(
  sections: readonly ContactSection[],
  showSectionHeaders: boolean,
): readonly ContactListItem[] {
  return sections.flatMap<ContactListItem>((section) => [
    ...(showSectionHeaders && section.month !== ''
      ? [{ kind: 'header' as const, key: `header:${section.month}`, month: section.month }]
      : []),
    ...section.entries.map<ContactListItem>((person) => ({ kind: 'person', key: person.key, person })),
  ]);
}

export function ContactSectionHeader({ month, language }: { readonly month: string; readonly language: string }): ReactNode {
  const [year, number] = month.split('-').map(Number);
  const title = new Date(year ?? 0, (number ?? 1) - 1, 1).toLocaleDateString(language, { year: 'numeric', month: 'long' });
  return (
    <View style={{ minHeight: 48, justifyContent: 'flex-end', paddingBottom: 8 }}>
      <ThemedText variant="label" tone="secondary" accessibilityRole="header" style={{ fontSize: 14 }}>
        {title}
      </ThemedText>
    </View>
  );
}
