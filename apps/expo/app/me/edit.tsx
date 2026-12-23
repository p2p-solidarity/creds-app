/**
 * Me › Edit — the Profile Record editor.
 * Edits `displayName` / `bio` / `links` plus the page photo. Library photos
 * stay device-only; a selected Bluesky photo is signed and published.
 *
 * Save flow: AddLinkSheet admits only secure, normalized URLs; the actual
 * submit goes through `useProfileStore().saveProfile()`, which re-validates
 * via `parseProfile` BEFORE ever calling the Face-ID-gated signer (see
 * `src/profile/store.ts`'s module doc) and returns a tagged Result this screen
 * surfaces via `showError` — never a native `Alert.alert`.
 *
 * No provisioned root key → an honest "需要先完成身份設定" state with a CTA
 * into the existing onboarding replay flow (`/onboarding?replay=1`, the
 * same route `settings/index.tsx`'s "Replay Onboarding" row uses — its
 * non-skippable `BackupStep` is what actually provisions the root key).
 * An explicit Save may derive the separate Nostr key when auto-publish is on;
 * mount and first paint never provision it.
 */
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { safeBack } from '@/navigation/safeBack';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmDestructiveSheet } from '@/components/common/ConfirmDestructiveSheet';
import { AvatarEditor } from '@/components/me/AvatarEditor';
import { AddLinkSheet, type LinkSheetValue } from '@/components/me/AddLinkSheet';
import { EditableLinksList } from '@/components/me/EditableLinksList';
import {
  focusedEditorMode,
  shouldReturnAfterFocusedCancel,
} from '@/components/me/focusedEditorReturn';
import { saveAndPublishProfile, type PublishChoice } from '@/components/me/saveAndPublishProfile';
import { useAvatarEditor, type ProfileCommitResult } from '@/components/me/useAvatarEditor';
import {
  LinkPageImportSheet,
  type LinkPageImportResult,
} from '@/components/profile/LinkPageImportSheet';
import { SettingsScreenTitle } from '@/components/settings/SettingsBlocks';
import { ThemedButton, ThemedSurface, ThemedText, ThemedTextInput } from '@/components/themed';
import { showError } from '@/feedback/appAlert';
import { confirmDialog } from '@/feedback/confirmDialog';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { hasRootKey } from '@/identity/rootKey';
import { isBiometricCancellation, prepareNostrClaimForSave } from '@/nostr/connectWizard';
import {
  getNostrPubkey,
  hasNostrKey,
  npubEncode,
  provisionFromRootMnemonic,
} from '@/nostr/userKey';
import { detectLinkFromUrl, linkPresetForEditableUrl, normalizeLinkUrl } from '@/profile/linkUrl';
import { linkDisplay } from '@/profile/linkPresentation';
import { PublishPreviewSheet } from '@/components/me/PublishPreviewSheet';
import {
  summarizeVisibility,
  type LinkVisibility,
  type VisibilitySummary,
} from '@/profile/projection';
import { clearProfileDraft, loadProfileDraft, saveProfileDraft } from '@/profile/profileDraft';
import { useProfileStore } from '@/profile/store';
import { usePreferences } from '@/settings/preferences';
import { uuid, type ProfileLink } from '@solidarity/shared';

interface EditableLink extends LinkSheetValue {
  readonly id: string;
}

type LinkSheetTarget =
  | { readonly kind: 'add' }
  | { readonly kind: 'edit'; readonly id: string }
  | null;

type CommitProfileOptions = PublishChoice;

function toEditableLink(link: ProfileLink, visibility: LinkVisibility): EditableLink {
  const detectedPreset = detectLinkFromUrl(link.url)?.preset ?? null;
  return {
    id: uuid(),
    label: link.label,
    url: link.url,
    preset: linkPresetForEditableUrl(detectedPreset, link.url),
    visibility,
  };
}

export default function MeEditScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { add, avatar, importLinks } = useLocalSearchParams<{
    readonly add?: string;
    readonly avatar?: string;
    readonly importLinks?: string;
  }>();
  const record = useProfileStore((s) => s.record);
  const recordJws = useProfileStore((s) => s.jws);
  const storeLinkVisibility = useProfileStore((s) => s.linkVisibility);
  const autoRepublish = usePreferences((s) => s.nostrAutoRepublish);
  // The preference is the user's explicit publishing opt-in. On a first
  // publish, Save provisions the Nostr key and adds its claim before signing;
  // subsequent saves follow the same silent republish path.
  const willAutoRepublish = autoRepublish;

  // Optimistic default — see `ProfileSummaryCard`'s doc for why (the common
  // case already has a provisioned root key; this flips to the honest
  // "needs setup" state only if a real check says otherwise).
  const [rootKeyPresent, setRootKeyPresent] = useState(true);
  const [nostrKeyPresent, setNostrKeyPresent] = useState(false);
  useEffect(() => {
    let cancelled = false;
    void hasRootKey().then((has) => {
      if (!cancelled) setRootKeyPresent(has);
    });
    void hasNostrKey().then((has) => {
      if (!cancelled) setNostrKeyPresent(has);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Set once a save lands (or the owner chose to leave), so leaving is no longer guarded. */
  const allowLeave = useRef(false);
  // Unsaved edits live on as a local draft: opening the editor again picks
  // them up where they were left, as long as the signed record is the one
  // the draft started from.
  const [restoredDraft] = useState(() => loadProfileDraft(recordJws));
  const [showDraftNotice, setShowDraftNotice] = useState(restoredDraft !== null);
  const [displayName, setDisplayName] = useState(restoredDraft?.displayName ?? record?.displayName ?? '');
  const [bio, setBio] = useState(restoredDraft?.bio ?? record?.bio ?? '');
  const [links, setLinks] = useState<readonly EditableLink[]>(() =>
    restoredDraft !== null
      ? restoredDraft.links.map((link) => ({ id: uuid(), ...link }))
      : (record?.links ?? []).map((link, i) => toEditableLink(link, storeLinkVisibility[i] ?? 'public'))
  );
  const [saving, setSaving] = useState(false);
  const [linktreeSheetOpen, setLinktreeSheetOpen] = useState(() => importLinks === '1');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [focusedMode, setFocusedMode] = useState(() => focusedEditorMode({ add, avatar }));
  const [hasDraftEdits, setHasDraftEdits] = useState(restoredDraft !== null);
  useEffect(() => {
    if (!hasDraftEdits || allowLeave.current) return;
    saveProfileDraft({
      base: recordJws,
      displayName,
      bio,
      links: links.map(({ label, url, preset, visibility }) => ({ label, url, preset, visibility })),
    });
  }, [hasDraftEdits, recordJws, displayName, bio, links]);
  const disableLeaveGuard = usePreventRemove(hasDraftEdits, ({ repeat }) => {
    const leave = (): void => {
      allowLeave.current = true;
      disableLeaveGuard();
      repeat();
    };
    if (allowLeave.current) {
      leave();
      return;
    }
    // The edits are already a draft on this phone, so leaving loses nothing.
    void confirmDialog({
      title: t('meEdit.unpublishedTitle'),
      message: t('meEdit.unpublishedMessage'),
      confirmLabel: t('meEdit.leaveKeepDraft'),
      cancelLabel: t('meEdit.keepEditing'),
    }).then((ok) => { if (ok) leave(); });
  });
  const discardDraft = (): void => {
    void confirmDialog({
      title: t('meEdit.discardDraftTitle'),
      message: t('meEdit.discardDraftMessage'),
      confirmLabel: t('meEdit.discardAction'),
      destructive: true,
    }).then((ok) => {
      if (!ok) return;
      clearProfileDraft();
      setDisplayName(record?.displayName ?? '');
      setBio(record?.bio ?? '');
      setLinks((record?.links ?? []).map((link, i) => toEditableLink(link, storeLinkVisibility[i] ?? 'public')));
      setHasDraftEdits(false);
      setShowDraftNotice(false);
    });
  };
  const [linkSheetTarget, setLinkSheetTarget] = useState<LinkSheetTarget>(() =>
    focusedMode === 'add' ? { kind: 'add' } : null
  );
  const editingLink =
    linkSheetTarget?.kind === 'edit'
      ? (links.find((link) => link.id === linkSheetTarget.id) ?? null)
      : null;

  const submitLinkSheet = (value: LinkSheetValue) => {
    if (linkSheetTarget?.kind === 'edit') {
      setLinks((prev) =>
        prev.map((link) => (link.id === linkSheetTarget.id ? { id: link.id, ...value } : link))
      );
    } else {
      setLinks((prev) => [...prev, { id: uuid(), ...value }]);
    }
    setHasDraftEdits(true);
    setFocusedMode(null);
    setLinkSheetTarget(null);
  };
  const [removingLinkId, setRemovingLinkId] = useState<string | null>(null);
  const removingLink = removingLinkId === null ? undefined : links.find((l) => l.id === removingLinkId);
  const removeLink = (id: string) => { setRemovingLinkId(id); };
  const reorderLink = (sourceIndex: number, destinationIndex: number) => {
    setHasDraftEdits(true);
    setLinks((prev) => {
      if (sourceIndex === destinationIndex) return prev;
      const next = [...prev];
      const [moved] = next.splice(sourceIndex, 1);
      if (!moved) return prev;
      next.splice(destinationIndex, 0, moved);
      return next;
    });
  };

  /** Merges CHECKED imported links into the editable rows, deduped against
   * what's already here by url — never a silent overwrite, never a second
   * copy of a link the user already has. The user still has to press the
   * normal Save (Face ID) below; this only edits local draft state. */
  const mergeImportedLinks = (result: LinkPageImportResult) => {
    const existingUrls = new Set(links.map((l) => l.url));
    const additions = result.links
      .filter((l) => !existingUrls.has(l.url))
      .map((l): EditableLink => {
        const detectedPreset = detectLinkFromUrl(l.url)?.preset ?? null;
        return {
          id: uuid(),
          label: l.label,
          url: l.url,
          preset: linkPresetForEditableUrl(detectedPreset, l.url),
          visibility: 'public',
        };
      });
    if (additions.length === 0) return;
    setHasDraftEdits(true);
    setLinks((prev) => [...prev, ...additions]);
    haptic('success');
    pushToast(t('meEdit.linktreeImportMerged', { count: additions.length }), 'success');
  };

  /** Links plus their per-link visibility, kept parallel by index — the
   * shape `saveProfile` persists while building the three signed projections. */
  const submitted = (): { links: ProfileLink[]; linkVisibility: LinkVisibility[] } => {
    return {
      links: links.map((link) => ({
        label: link.label.trim(),
        url: normalizeLinkUrl(link.url),
      })),
      linkVisibility: links.map((link) => link.visibility),
    };
  };

  const commitProfile = async (
    avatarOverride: string | null | undefined,
    options: CommitProfileOptions
  ): Promise<ProfileCommitResult> => {
    const { links: submittedLinks, linkVisibility } = submitted();
    let alsoKnownAs: readonly string[] | undefined;
    if (options.publishAfterSave && options.allowNostrProvisioning) {
      const preparedClaim = await prepareNostrClaimForSave(record?.alsoKnownAs ?? [], {
        hasKey: hasNostrKey,
        provision: provisionFromRootMnemonic,
        getPubkey: getNostrPubkey,
        encodeNpub: npubEncode,
      });
      if (!preparedClaim.ok) {
        if (isBiometricCancellation(preparedClaim.error)) return 'cancelled';
        haptic('error');
        showError({
          context: 'Me › Edit › Publish setup',
          summary: t('meEdit.publishSetupFailed'),
          error: new Error(preparedClaim.error),
        });
        return 'publishFailed';
      }
      alsoKnownAs = preparedClaim.value;
      setNostrKeyPresent(true);
    }

    return await saveAndPublishProfile(
      {
        displayName: displayName.trim(),
        bio: bio.trim(),
        links: submittedLinks,
        linkVisibility,
      },
      {
        ...(alsoKnownAs === undefined ? {} : { alsoKnownAs }),
        ...(avatarOverride === undefined ? {} : { avatar: avatarOverride }),
      },
      options,
      t,
    );
  };

  const avatarWillPublish = willAutoRepublish && nostrKeyPresent;
  const avatarEditor = useAvatarEditor({
    record,
    commitProfile: async (avatar) =>
      await commitProfile(avatar, {
        allowNostrProvisioning: false,
        publishAfterSave: avatarWillPublish,
      }),
    willPublish: avatarWillPublish,
    initiallyOpen: focusedMode === 'avatar',
    returnToMeOnFinish: shouldReturnAfterFocusedCancel(
      focusedMode === 'avatar' ? focusedMode : null,
      hasDraftEdits
    ),
  });

  /** Live count of how each link projects (public / link-only / private) —
   *  the honest source for the pre-publish preview. */
  const visibilitySummary = useMemo<VisibilitySummary>(() => {
    const { links: keptLinks, linkVisibility } = submitted();
    return summarizeVisibility(keptLinks, linkVisibility);
  }, [links]);

  const publicLinkLabels = useMemo(
    () => links.filter((link) => link.visibility === 'public').map((link) => link.label.trim()),
    [links]
  );

  const runSave = async () => {
    setSaving(true);
    try {
      const result = await commitProfile(undefined, {
        allowNostrProvisioning: true,
        publishAfterSave: willAutoRepublish,
      });
      if (result !== 'success' && result !== 'partialSuccess') return;

      haptic('success');
      pushToast(
        t(
          result === 'partialSuccess'
            ? 'meEdit.partiallyPublished'
            : willAutoRepublish
              ? 'meEdit.published'
              : 'meEdit.saved'
        ),
        'success'
      );
      allowLeave.current = true;
      clearProfileDraft();
      safeBack();
    } finally {
      setSaving(false);
    }
  };

  /** Save tap: preview only a real disclosure split. All-public saves publish
   * silently after the one biometric gate; link-only/private links still need
   * the existing explicit review before signing. */
  const handleSave = () => {
    const hasHidden = visibilitySummary.linkOnly > 0 || visibilitySummary.private > 0;
    if (hasHidden) {
      haptic('tap');
      setPreviewOpen(true);
      return;
    }
    void runSave();
  };

  const confirmFromPreview = () => {
    setPreviewOpen(false);
    void runSave();
  };

  if (!rootKeyPresent) {
    return (
      <View className="flex-1 bg-pageBg" style={{ paddingTop: insets.top }}>
        <SettingsScreenTitle
          title={t('meEdit.title')}
          leadingAction={{ icon: 'xmark', accessibilityLabel: t('common.cancel'), onPress: () => { safeBack(); } }}
        />
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
            paddingHorizontal: 32,
          }}>
          <ThemedText variant="bodyMedium" tone="secondary" style={{ textAlign: 'center' }}>
            {t('profileCard.needsIdentitySetup')}
          </ThemedText>
          <ThemedButton
            label={t('profileCard.setUpIdentity')}
            variant="primary"
            onPress={() => {
              router.push('/onboarding?replay=1');
            }}
          />
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-pageBg" style={{ paddingTop: insets.top }}>
      <SettingsScreenTitle
        title={t('meEdit.title')}
        leadingAction={{ icon: 'xmark', accessibilityLabel: t('common.cancel'), onPress: () => { safeBack(); } }}
      />

      <KeyboardAwareScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: insets.bottom + 48,
          gap: 24,
        }}
        keyboardShouldPersistTaps="handled"
        bottomOffset={16}>
        {showDraftNotice ? (
          <ThemedSurface variant="card" className="flex-row items-center gap-2" style={{ minHeight: 52, paddingHorizontal: 16, paddingVertical: 8 }}>
            <ThemedText variant="bodySmall" tone="secondary" style={{ flex: 1 }}>
              {t('meEdit.draftRestored')}
            </ThemedText>
            <ThemedButton label={t('meEdit.discardDraft')} variant="secondary" size="sm" onPress={discardDraft} />
          </ThemedSurface>
        ) : null}
        <AvatarEditor
          recordAvatar={record?.avatar ?? null}
          displayName={displayName}
          controller={avatarEditor}
        />
        <ThemedTextInput
          label={t('meEdit.displayName')}
          value={displayName}
          onChangeText={(value) => {
            setHasDraftEdits(true);
            setDisplayName(value);
          }}
          placeholder={t('meEdit.displayNamePlaceholder')}
        />
        <ThemedTextInput
          label={t('meEdit.bio')}
          value={bio}
          onChangeText={(value) => {
            setHasDraftEdits(true);
            setBio(value);
          }}
          placeholder={t('meEdit.bioPlaceholder')}
          multiline
        />

        <EditableLinksList
          links={links}
          onAdd={() => {
            setLinkSheetTarget({ kind: 'add' });
          }}
          onEdit={(id) => {
            setLinkSheetTarget({ kind: 'edit', id });
          }}
          onRemove={removeLink}
          onReorder={reorderLink}
          onImportLinktree={() => {
            setLinktreeSheetOpen(true);
          }}
        />

        <ThemedButton
          label={
            saving
              ? t(willAutoRepublish ? 'meEdit.savingAndPublishing' : 'meEdit.saving')
              : t(willAutoRepublish ? 'meEdit.saveAndPublish' : 'meEdit.save')
          }
          variant="primary"
          fullWidth
          loading={saving}
          onPress={() => {
            handleSave();
          }}
        />
        <ThemedText variant="caption" tone="secondary" style={{ textAlign: 'center' }}>
          {t(willAutoRepublish ? 'meEdit.publishHint' : 'meEdit.localSaveHint')}
        </ThemedText>
      </KeyboardAwareScrollView>

      <AddLinkSheet
        visible={linkSheetTarget !== null}
        initialLink={editingLink}
        onSubmit={submitLinkSheet}
        onClose={() => {
          const shouldReturn = shouldReturnAfterFocusedCancel(focusedMode, hasDraftEdits);
          setLinkSheetTarget(null);
          setFocusedMode(null);
          if (focusedMode === 'add' && shouldReturn) safeBack();
        }}
      />

      <LinkPageImportSheet
        visible={linktreeSheetOpen}
        title={t('meEdit.importFromLinktree')}
        confirmLabel={t('meEdit.linktreeImportConfirm')}
        onClose={() => {
          setLinktreeSheetOpen(false);
        }}
        onImport={mergeImportedLinks}
      />

      <PublishPreviewSheet
        visible={previewOpen}
        summary={visibilitySummary}
        publicLabels={publicLinkLabels}
        willPublish={willAutoRepublish}
        onConfirm={confirmFromPreview}
        onClose={() => {
          setPreviewOpen(false);
        }}
      />

      {removingLink !== undefined ? (
        <ConfirmDestructiveSheet
          // eslint-disable-next-line @typescript-eslint/no-deprecated -- i18next 26.7 types resolve the `link` interpolation key to String.prototype.link
          title={t('meEdit.removeLinkTitle', { link: linkDisplay(removingLink.label, removingLink.url).text })}
          confirmLabel={t('linkSheet.remove')}
          onConfirm={() => {
            const id = removingLink.id;
            setHasDraftEdits(true);
            setLinks((prev) => prev.filter((l) => l.id !== id));
          }}
          onClose={() => { setRemovingLinkId(null); }}
        />
      ) : null}
    </View>
  );
}
