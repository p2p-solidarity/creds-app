/**
 * VerifiedProfileView — the shared "here's the Verified Page we locally
 * verified" presentation. Used by both
 * `VerifiedPageResultSheet` (fresh scan result) and the People detail
 * screen (`app/people/profile/[did].tsx`, a persisted snapshot) so the two
 * never drift — both show the person's Page itself (`PageLivePreview`).
 *
 * When the page arrived through a live handle read, `handleBinding` carries
 * the fresh bidirectional gate verdict and is rendered separately: only an
 * exact `verified` result gets a filled green seal; declared/stale/revoked
 * remain visibly non-green.
 */
import { useMemo, type ReactNode } from 'react';
import { View } from 'react-native';

import { handleBadgeViewModel } from '@/badges/handleBadgeDisplay';
import { PageLivePreview } from '@/components/me/PageLivePreview';
import { ChipBase } from '@/components/people/personDetailSupport';
import { SelfCheckSection } from '@/components/scan/SelfCheckSection';
import { WitnessSection } from '@/components/scan/WitnessSection';
import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedSurface, ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { useTranslation } from '@/i18n';
import { createInitialPageDesign } from '@/page/pageDesign';
import type { VerifiedHandleBinding } from '@/scan/verifiedPageHandler';
import type { ProfileRecord } from '@solidarity/shared';

export interface VerifiedProfileViewProps {
  readonly record: ProfileRecord;
  readonly handleBinding?: VerifiedHandleBinding;
  /** A saved Page's creds.id name this phone checked both ways earlier
   *  (`VerifiedSnapshot.handle`); a live `handleBinding` wins. */
  readonly username?: string | null;
}

/** Opens on the person's Page exactly as visitors see it — their published
 *  design, or the default Page of their signed links when they never
 *  designed one — then the signature / handle chips and this phone's checks. */
export function VerifiedProfileView({ record, handleBinding, username = null }: VerifiedProfileViewProps): ReactNode {
  const design = useMemo(() => record.page ?? createInitialPageDesign(), [record.page]);
  return (
    <View style={{ gap: 16 }}>
      <PageLivePreview
        record={record}
        blocks={design.blocks}
        appearance={design.appearance}
        variant="public"
        handle={handleBinding?.handle ?? (username === null ? null : `@${username}`)}
      />

      <PageChecksCard record={record} handleBinding={handleBinding} />
    </View>
  );
}

/** What the signature covers, and what this phone found out about each claim. */
export function PageChecksCard({
  record,
  handleBinding,
  onFound,
}: {
  readonly record: ProfileRecord;
  readonly handleBinding?: VerifiedHandleBinding;
  readonly onFound?: (claims: readonly string[]) => void;
}): ReactNode {
  const { t } = useTranslation();
  return (
    <ThemedSurface variant="card" style={{ overflow: 'hidden' }}>
      <View className="flex-row flex-wrap items-center gap-2 px-4 py-3">
        <SfIcon name="checkmark.seal.fill" size={18} color={Colors.terminalGreen} />
        {/* Say WHAT the signature covers and whose key made it — a bare
            "signature valid" left people guessing which signature. */}
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText variant="bodyMedium">{t('verifiedPage.signatureValid')}</ThemedText>
          <ThemedText variant="caption" tone="tertiary" numberOfLines={3}>
            {t('verifiedPage.signatureValidDetail', { key: `…${record.did.slice(-6)}` })}
          </ThemedText>
        </View>
        {handleBinding ? <HandleBindingBadge binding={handleBinding} /> : null}
        {handleBinding !== undefined && (handleBinding.rebindGeneration ?? 0) >= 1 ? (
          <ReboundNotice reboundAt={handleBinding.reboundAt ?? null} />
        ) : null}
      </View>
      <WitnessSection record={record} onFound={onFound} />
      <SelfCheckSection record={record} />
    </ThemedSurface>
  );
}

/** G5: the name moved to a new key. A notice, not a downgrade — the new holder's
 *  binding is real, and a same-person recovery looks identical, so never say who. */
function ReboundNotice({ reboundAt }: { readonly reboundAt: number | null }): ReactNode {
  const { t, i18n } = useTranslation();
  return (
    <ThemedText variant="caption" tone="secondary" className="w-full">
      {reboundAt === null
        ? t('verifiedPage.handleRebound.undated')
        : t('verifiedPage.handleRebound', { date: new Date(reboundAt * 1_000).toLocaleDateString(i18n.language) })}
    </ThemedText>
  );
}

function HandleBindingBadge({ binding }: { readonly binding: VerifiedHandleBinding }): ReactNode {
  const { t } = useTranslation();
  const { state } = binding;
  // The page is on screen while the live two-way check still runs: grey, never a seal.
  const model =
    state === 'checking'
      ? { visual: 'checking' as const, labelKey: 'verifiedPage.handleBadge.checking' as const }
      : handleBadgeViewModel(state);
  const style = (() => {
    switch (model.visual) {
      case 'checking':
        return { icon: 'clock' as const, color: Colors.text3 };
      case 'verified':
        return { icon: 'checkmark.seal.fill' as const, color: Colors.terminalGreen };
      case 'declared':
        return { icon: 'checkmark.seal' as const, color: Colors.warning };
      case 'stale':
        return { icon: 'exclamationmark.triangle' as const, color: Colors.text3 };
      case 'revoked':
        return { icon: 'xmark.seal.fill' as const, color: Colors.destructive };
    }
  })();

  return (
    <ChipBase
      icon={style.icon}
      iconColor={style.color}
      labelColor={style.color}
      label={`${binding.handle} · ${t(model.labelKey)}`}
    />
  );
}
