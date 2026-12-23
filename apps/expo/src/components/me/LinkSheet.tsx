/**
 * The two sheets a link opens. `LinkEditSheet` (editor) is the one place for a
 * link's title, account, visibility, verification, opening and removing it;
 * `LinkVerificationSheet` (Page view) shows what a verified link's check was.
 */
import { useState, type ReactNode } from 'react';
import { Linking, View } from 'react-native';

import { CredsMark } from '@/components/brand/CredsMark';
import { VerifiedArcs } from '@/components/brand/VerifiedArcs';
import { BottomSheet } from '@/components/common/BottomSheet';
import { ConfirmDestructiveSheet } from '@/components/common/ConfirmDestructiveSheet';
import { MarkerSegment } from '@/components/common/MarkerSegment';
import { MarkerText } from '@/components/common/MarkerText';
import { PressableScale } from '@/components/common/PressableScale';
import { BrandIcon } from '@/components/icons/BrandIcon';
import { ThemedButton, ThemedText, ThemedTextInput } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { Radius } from '@/constants/radius';
import { useThemeColors } from '@/constants/useThemeColors';
import { appAlert } from '@/feedback/appAlert';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { useMarker } from '@/page/marker';
import { brandIconForHost, linkDisplay } from '@/profile/linkPresentation';
import { isHttpsLinkUrl, linkInputModelFor } from '@/profile/linkUrl';
import type { LinkVisibility } from '@/profile/projection';
import { updateLink } from '@/profile/quickAddLink';
import { startLinkCheck } from '@/socialProof/checkJobs';
import type { ProfileLink, SocialTarget } from '@solidarity/shared';

import { detailsUrl, initialDraft } from './AddLinkSheet';
import { linkRowText } from './PageParts';
import type { LinkVerification } from './useLinkVerification';
import { formatDateTime } from '@/i18n/dateFormat';

export function useOpenLink(): (link: ProfileLink) => void {
  const { t } = useTranslation();
  return (link) => {
    void Linking.openURL(link.url).catch(() => {
      appAlert({ title: t('mePage.linkErrorTitle'), message: t('mePage.linkErrorMessage') });
    });
  };
}

export interface EditedLink {
  readonly index: number;
  readonly link: ProfileLink;
  readonly visibility: LinkVisibility;
  readonly verification: LinkVerification | null;
  readonly target: SocialTarget | null;
}

export function LinkEditSheet({ edited, onClose }: { readonly edited: EditedLink | null; readonly onClose: () => void }): ReactNode {
  // Keep the last link through the exit animation.
  const [shown, setShown] = useState(edited);
  if (edited !== null && edited !== shown) setShown(edited);
  if (shown === null) return null;
  return <LinkEditor key={`${String(shown.index)}-${shown.link.url}`} edited={shown} visible={edited !== null} onClose={onClose} />;
}

function LinkEditor({
  edited,
  visible,
  onClose,
}: {
  readonly edited: EditedLink;
  readonly visible: boolean;
  readonly onClose: () => void;
}): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  const openLink = useOpenLink();
  const { index, link, verification, target } = edited;
  const [draft, setDraft] = useState(() => initialDraft({ ...link, preset: null, visibility: edited.visibility }));
  const [saving, setSaving] = useState(false);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const input = linkInputModelFor(draft.preset);
  const url = detailsUrl(draft.preset, draft.input);
  const urlValid = isHttpsLinkUrl(url);
  const label = draft.label.trim();
  const dirty = label !== link.label.trim() || (urlValid && url !== link.url) || draft.visibility !== edited.visibility;

  const commit = (next: Parameters<typeof updateLink>[1], close: () => void) => {
    setSaving(true);
    void updateLink(index, next).then((saved) => {
      setSaving(false);
      if (!saved) {
        haptic('error');
        pushToast(t('meEdit.saveFailed'), 'error');
        return;
      }
      haptic('success');
      close();
    });
  };

  return (
    <BottomSheet
      visible={visible}
      title={linkRowText(link).title}
      onClose={onClose}
      actionDisabled={saving || !urlValid || label.length === 0}
      onAction={(close) => {
        if (!dirty) close();
        else commit({ link: { ...link, label, url }, visibility: draft.visibility }, close);
      }}>
      {(close) => (
        <>
          <ThemedTextInput
            label={t('linkSheet.title')}
            value={draft.label}
            onChangeText={(next) => { setDraft((current) => ({ ...current, label: next })); }}
            showClear
          />
          <ThemedTextInput
            kind={input.handle ? 'handle' : 'url'}
            mono={false}
            label={t(input.handle ? 'linkSheet.account' : 'linkSheet.address')}
            inlinePrefix={input.prefix}
            value={draft.input}
            onChangeText={(next) => { setDraft((current) => ({ ...current, input: next })); }}
            error={draft.input.trim().length > 0 && !urlValid ? t('profileLink.httpsOnly') : null}
            showClear
          />
          <View style={{ gap: 8 }}>
            <ThemedText variant="bodySmall" tone="secondary" style={{ fontSize: 14 }}>{t('linkSheet.showOn')}</ThemedText>
            <MarkerSegment
              options={[
                { value: 'public', label: t('mePage.publicPage') },
                { value: 'link-only', label: t('mePage.cardOnly') },
              ]}
              value={draft.visibility === 'private' ? null : draft.visibility}
              onChange={(visibility) => { setDraft((current) => ({ ...current, visibility })); }}
            />
          </View>
          {verification !== null || target !== null ? (
            <View className="flex-row items-center border-b border-t border-divider" style={{ minHeight: 56, gap: 12 }}>
              {verification?.state === 'verified' ? <CredsMark size={20} /> : null}
              <ThemedText variant="bodyMedium" style={{ flex: 1, fontSize: 16 }}>
                {t(verification === null ? 'linkSheet.unverified' : verification.state === 'verified' ? 'mePage.verified' : 'mePage.needsRecheck')}
              </ThemedText>
              {target !== null ? (
                <PressableScale
                  haptic="tap"
                  onPress={() => { close(() => { void startLinkCheck(target); }); }}
                  accessibilityRole="button"
                  accessibilityLabel={t('socialProof.verifyLink')}
                  style={{ minHeight: 44, justifyContent: 'center' }}>
                  <ThemedText variant="bodyMedium" style={{ color: c.primaryBlue, fontWeight: '600' }}>{t('socialProof.verifyLink')}</ThemedText>
                </PressableScale>
              ) : null}
            </View>
          ) : null}
          <View className="flex-row" style={{ gap: 10 }}>
            <View style={{ flex: 1 }}>
              <ThemedButton label={t('linkSheet.open')} variant="secondary" size="lg" fullWidth onPress={() => { openLink(link); }} />
            </View>
            <PressableScale
              fill
              haptic="warning"
              disabled={saving}
              onPress={() => {
                setConfirmingRemove(true);
              }}
              accessibilityRole="button"
              accessibilityLabel={t('meEdit.removeLink')}
              style={{ height: 52, alignItems: 'center', justifyContent: 'center' }}>
              <ThemedText variant="bodyMedium" style={{ fontSize: 16, color: Colors.destructive, fontWeight: '600' }}>
                {t('linkSheet.remove')}
              </ThemedText>
            </PressableScale>
          </View>
          {confirmingRemove ? (
            <ConfirmDestructiveSheet
              // eslint-disable-next-line @typescript-eslint/no-deprecated -- i18next 26.7 types resolve the `link` interpolation key to String.prototype.link
              title={t('meEdit.removeLinkTitle', { link: linkDisplay(link.label, link.url).text })}
              confirmLabel={t('linkSheet.remove')}
              onConfirm={() => { commit(null, close); }}
              onClose={() => { setConfirmingRemove(false); }}
            />
          ) : null}
        </>
      )}
    </BottomSheet>
  );
}

export function LinkVerificationSheet({
  shown,
  onClose,
}: {
  readonly shown: { readonly link: ProfileLink; readonly verification: LinkVerification } | null;
  readonly onClose: () => void;
}): ReactNode {
  const { t, i18n } = useTranslation();
  const marker = useMarker();
  const openLink = useOpenLink();
  const [kept, setKept] = useState(shown);
  if (shown !== null && shown !== kept) setKept(shown);
  if (kept === null) return null;
  const { link, verification } = kept;
  const row = linkRowText(link);
  return (
    <BottomSheet visible={shown !== null} title={row.title} actionLabel={t('common.close')} onClose={onClose}>
      <View className="items-center" style={{ gap: 6, paddingVertical: 8 }}>
        <VerifiedArcs size={108}>
          <View style={{ width: 84, height: 84, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: marker }}>
            <BrandIcon name={brandIconForHost(link.url)} size={38} color={Colors.markerInk} />
          </View>
        </VerifiedArcs>
        <ThemedText variant="titleLarge" numberOfLines={1} ellipsizeMode="middle" style={{ marginTop: 10 }}>{row.value ?? row.title}</ThemedText>
        <View style={{ alignSelf: 'center' }}><MarkerText marker={marker}>{t('mePage.verified')}</MarkerText></View>
      </View>
      <View className="border-b border-divider">
        <Fact label={t('linkSheet.method')} value={t(`linkSheet.method.${verification.method}`)} />
        {verification.checkedAt !== null ? (
          <Fact label={t('linkSheet.checkedAt')} value={formatDateTime(new Date(verification.checkedAt), i18n.language)} />
        ) : null}
      </View>
      <ThemedButton label={t('linkSheet.open')} size="lg" arrow fullWidth onPress={() => { openLink(link); }} />
    </BottomSheet>
  );
}

function Fact({ label, value }: { readonly label: string; readonly value: string }): ReactNode {
  return (
    <View className="flex-row items-center justify-between border-t border-divider" style={{ minHeight: 52, gap: 16 }}>
      <ThemedText variant="bodyMedium" tone="secondary">{label}</ThemedText>
      <ThemedText variant="bodyMedium" style={{ flex: 1, textAlign: 'right', fontWeight: '500' }}>{value}</ThemedText>
    </View>
  );
}
