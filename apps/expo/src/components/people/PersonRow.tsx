/**
 * PersonRow — one row in Contacts, the same for a saved Page, a manual contact
 * or both merged. The two arcs mean a signed Page; an imported link page
 * (unsigned) says 「未驗證」 in its second line and never gets arcs.
 */
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { VerifiedArcs } from '@/components/brand/VerifiedArcs';
import { PressableScale } from '@/components/common/PressableScale';
import { BrandIcon } from '@/components/icons/BrandIcon';
import { SfIcon } from '@/components/icons/SfIcon';
import { contactSourceDescription } from '@/components/people/contactSource';
import { PageAvatar } from '@/components/people/PageAvatar';
import { ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { useThemeColors } from '@/constants/useThemeColors';
import { haptic } from '@/feedback/haptics';
import { useTranslation } from '@/i18n';
import { publicPagePath } from '@/onboarding/publicPageUsername';
import { useMarker } from '@/page/marker';
import { personAccountIcons, type Person } from '@/people/person';
import { linkDisplay } from '@/profile/linkPresentation';

const AVATAR_BOX = 50;
const MAX_ACCOUNT_ICONS = 3;

export interface PersonRowProps {
  readonly person: Person;
  readonly selectionMode: boolean;
  readonly selected: boolean;
  readonly onPress: () => void;
  readonly onLongPress: () => void;
}

export function PersonRow({ person, selectionMode, selected, onPress, onLongPress }: PersonRowProps): ReactNode {
  const c = useThemeColors();
  const subtitle = usePersonSubtitle(person);
  const icons = selectionMode ? [] : personAccountIcons(person, MAX_ACCOUNT_ICONS);
  return (
    <PressableScale
      onPress={onPress}
      onLongPress={() => {
        haptic('heavy');
        onLongPress();
      }}
      accessibilityRole={selectionMode ? 'checkbox' : 'button'}
      accessibilityLabel={subtitle ? `${person.name}, ${subtitle}` : person.name}
      accessibilityState={selectionMode ? { checked: selected } : undefined}
      className="flex-row items-center"
      style={{ minHeight: 70, gap: 12, borderTopWidth: 1, borderTopColor: c.divider }}>
      {selectionMode ? <SelectionCheck selected={selected} /> : null}
      <PersonAvatar person={person} size={AVATAR_BOX} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <ThemedText variant="bodyLarge" numberOfLines={1} style={{ fontSize: 16, lineHeight: 23, fontWeight: '500' }}>
          {person.name}
        </ThemedText>
        {subtitle ? (
          <ThemedText variant="bodySmall" tone="secondary" numberOfLines={1} style={{ fontSize: 14 }}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {icons.length > 0 ? (
        <View className="flex-row items-center" style={{ gap: 14 }}>
          {icons.map((icon) => <BrandIcon key={icon} name={icon} size={17} color={c.text2} />)}
        </View>
      ) : null}
    </PressableScale>
  );
}

/** `size` is the whole box; the picture inside it leaves room for the arcs, so
 *  rows with and without them line up. */
export function PersonAvatar({ person, size }: { readonly person: Person; readonly size: number }): ReactNode {
  const disc = Math.round(size * 0.82);
  if (person.page) {
    return (
      <VerifiedArcs size={size}>
        <PageAvatar avatar={person.page.record.avatar ?? null} displayName={person.name} size={disc} />
      </VerifiedArcs>
    );
  }
  return (
    <View className="items-center justify-center" style={{ width: size, height: size }}>
      {person.declared ? (
        <View className="items-center justify-center rounded-full bg-searchBg" style={{ width: disc, height: disc }}>
          <BrandIcon name={linkDisplay('', person.declared.sourceUrl).brand} size={20} color={Colors.text2} />
        </View>
      ) : (
        <PageAvatar avatar={null} displayName={person.name} size={disc} />
      )}
    </View>
  );
}

/** The Page address for a Page person, else what the user knows them by (title,
 *  company), else how a card-exchange contact arrived. Never a timestamp. */
export function usePersonSubtitle(person: Person): string | undefined {
  const { t } = useTranslation();
  if (person.declared) {
    return `${linkDisplay('', person.declared.sourceUrl).text} · ${t('peopleList.declaredBadge')}`;
  }
  if (person.username !== null) return publicPagePath(person.username);
  const contact = person.contact;
  if (!contact) return undefined;
  const work = [contact.title, contact.company].filter((v): v is string => !!v && v.trim().length > 0);
  if (work.length > 0) return work.join(' · ');
  return contact.source === 'Manual' || person.page ? undefined : contactSourceDescription(contact, t);
}

/** The square multi-select check. */
export function SelectionCheck({ selected }: { readonly selected: boolean }): ReactNode {
  const c = useThemeColors();
  const marker = useMarker();
  return (
    <View
      style={{
        width: 24,
        height: 24,
        borderRadius: 3,
        borderWidth: 1,
        borderColor: c.primaryBlue,
        backgroundColor: selected ? marker : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {selected ? <SfIcon name="checkmark" size={13} weight="semibold" color={Colors.markerInk} /> : null}
    </View>
  );
}
