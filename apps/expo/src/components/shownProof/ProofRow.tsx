/**
 * The row under the Present code (handoff §14): Page, or any mix of Human,
 * Age, Nationality, Sex and Name. Page stands alone; proofs combine.
 */
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { SHOWN_PROOF_KINDS, type ShownProofKind } from '@solidarity/shared';

import { PressableScale } from '@/components/common/PressableScale';
import { OwnAvatar } from '@/components/me/OwnAvatar';
import { ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { Radius } from '@/constants/radius';
import { useThemeColors } from '@/constants/useThemeColors';
import { useTranslation } from '@/i18n';

import { ProofGlyph } from './ProofGlyph';

const DISC = 44;
const RING = 56;

const LABEL: Readonly<Record<ShownProofKind, string>> = {
  human: 'shownProof.human',
  over18: 'shownProof.age',
  nationality: 'shownProof.nationality',
  sex: 'shownProof.sex',
  name: 'shownProof.name',
};

export function ProofRow({
  avatar,
  ownerName,
  chosen,
  available,
  ink,
  onPage,
  onToggle,
}: {
  readonly avatar: string | null;
  readonly ownerName: string;
  readonly chosen: readonly ShownProofKind[];
  readonly available: ReadonlySet<ShownProofKind>;
  /** The lettering colour of the ground under the row. */
  readonly ink: string;
  readonly onPage: () => void;
  readonly onToggle: (kind: ShownProofKind) => void;
}): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', width: '100%', maxWidth: 420, alignSelf: 'center', paddingHorizontal: 8 }}>
      <Item label={t('shownProof.page')} selected={chosen.length === 0} ink={ink} onPress={onPage}>
        <OwnAvatar avatar={avatar} displayName={ownerName} size={DISC} />
      </Item>
      {SHOWN_PROOF_KINDS.map((kind) => (
        <Item
          key={kind}
          label={t(LABEL[kind])}
          selected={chosen.includes(kind)}
          dimmed={!available.has(kind)}
          ink={ink}
          onPress={() => { onToggle(kind); }}>
          <View style={{ width: DISC, height: DISC, borderRadius: Radius.pill, backgroundColor: c.pageBg, borderWidth: 1, borderColor: c.divider, alignItems: 'center', justifyContent: 'center' }}>
            <ProofGlyph kind={kind} size={24} color={Colors.markerInk} />
          </View>
        </Item>
      ))}
    </View>
  );
}

function Item({
  label,
  selected,
  dimmed = false,
  ink,
  onPress,
  children,
}: {
  readonly label: string;
  readonly selected: boolean;
  readonly dimmed?: boolean;
  readonly ink: string;
  readonly onPress: () => void;
  readonly children: ReactNode;
}): ReactNode {
  return (
    // The column takes the width; the pressable sizes to its content.
    <View style={{ flex: 1, alignItems: 'center' }}>
    <PressableScale
      haptic="tap"
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled: dimmed }}
      style={{ alignItems: 'center', gap: 4, minWidth: 56, opacity: dimmed ? 0.4 : 1 }}>
      <View
        style={{
          width: RING,
          height: RING,
          borderRadius: Radius.pill,
          borderWidth: 2,
          borderColor: selected ? ink : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {children}
      </View>
      <ThemedText variant="bodySmall" numberOfLines={1} style={{ color: ink, fontWeight: selected ? '600' : '400' }}>{label}</ThemedText>
    </PressableScale>
    </View>
  );
}
