/**
 * Claims anyone can check themselves (creds-web #23): `dns:`, `github:@`
 * (public gist) and `mastodon:@`. This phone runs the same shared check the
 * website runs, every time the Page is shown — nothing is cached, so a
 * removed proof stops showing as verified. Unreachable is never a check mark.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { checkSelfClaim, selfCheckTargetForClaim, type ProfileRecord, type SelfCheckStatus, type SelfCheckTarget } from '@solidarity/shared';

import { atprotoBindingIO } from '@/atproto/bindingIo';
import { BrandIcon } from '@/components/icons/BrandIcon';
import type { BrandIconName } from '@/components/icons/brandGlyphs';
import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { useTranslation } from '@/i18n';
import { guardedPageFetch } from '@/oidc/proofVerifier';

type RowState = 'checking' | SelfCheckStatus;

const BRAND: Readonly<Record<SelfCheckTarget['kind'], BrandIconName>> = { dns: 'globe', github: 'github', mastodon: 'mastodon' };

function label(target: SelfCheckTarget): string {
  if (target.kind === 'dns') return target.domain;
  if (target.kind === 'github') return `@${target.user}`;
  return `@${target.user}@${target.host}`;
}

export function SelfCheckSection({ record }: { readonly record: ProfileRecord }): ReactNode {
  const { t } = useTranslation();
  const claims = record.alsoKnownAs.flatMap((claim) => {
    const target = selfCheckTargetForClaim(claim);
    return target === null ? [] : [{ claim, target }];
  });
  const claimKey = claims.map((c) => c.claim).join('|');
  const [states, setStates] = useState<Readonly<Record<string, RowState>>>({});

  useEffect(() => {
    let live = true;
    const list = claimKey === '' ? [] : claimKey.split('|');
    setStates(Object.fromEntries(list.map((c) => [c, 'checking' as const])));
    for (const claim of list) {
      void checkSelfClaim(claim, record.did, { fetch: guardedPageFetch, resolverIo: atprotoBindingIO }).then((status) => {
        if (live) setStates((prev) => ({ ...prev, [claim]: status }));
      });
    }
    return () => {
      live = false;
    };
  }, [claimKey, record.did]);

  if (claims.length === 0) return null;
  return (
    <>
      {claims.map(({ claim, target }) => {
        const state = states[claim] ?? 'checking';
        return (
          <View key={claim} className="flex-row items-center gap-3 px-4 py-3" style={{ borderTopWidth: 0.5, borderTopColor: Colors.divider }}>
            <BrandIcon name={BRAND[target.kind]} size={18} color={Colors.text2} />
            <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
              <ThemedText variant="bodyMedium" numberOfLines={1}>{label(target)}</ThemedText>
              <ThemedText variant="caption" tone={state === 'verified' || state === 'checking' ? 'tertiary' : 'error'} numberOfLines={2}>
                {t(`selfCheck.${state}`)}
              </ThemedText>
            </View>
            {state === 'verified' ? (
              <View accessible accessibilityLabel={t('selfCheck.verified')}>
                <SfIcon name="checkmark.circle.fill" size={18} color={Colors.terminalGreen} />
              </View>
            ) : null}
          </View>
        );
      })}
    </>
  );
}
