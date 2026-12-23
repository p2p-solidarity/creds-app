/** What the Page tab and its editor both need: the owner's records, the live
 *  address, the photo controller and the published design kept in step. */
import { useEffect, useState } from 'react';

import { useTranslation } from '@/i18n';
import { hasNostrKey } from '@/nostr/userKey';
import { preparePageDesign, usePageDesignStore } from '@/page/pageDesignStore';
import type { LinkVisibility } from '@/profile/projection';
import { useProfileStore } from '@/profile/store';
import { usePageAddressLive } from '@/profile/usePageAddressLive';
import { usePreferences } from '@/settings/preferences';
import type { ProfileRecord } from '@solidarity/shared';

import type { PublicPageShareSource } from './meProfileModel';
import { saveAndPublishProfile } from './saveAndPublishProfile';
import { useAvatarEditor, type AvatarEditorController } from './useAvatarEditor';

export interface OwnPage {
  /** Every link, private ones included — the owner's own view only. */
  readonly record: ProfileRecord;
  readonly jws: string;
  readonly linkVisibility: readonly LinkVisibility[];
  /** What the public address serves. */
  readonly publicRecord: ProfileRecord;
  readonly publicPage: PublicPageShareSource | null;
  /** Public + card-only links: what a QR or offline link may carry. */
  readonly shareRecord: ProfileRecord;
  readonly shareJws: string;
}

export function useOwnPage(): { readonly page: OwnPage | null; readonly addressLive: boolean; readonly avatarEditor: AvatarEditorController } {
  const { t } = useTranslation();
  const record = useProfileStore((state) => state.record);
  const jws = useProfileStore((state) => state.jws);
  const status = useProfileStore((state) => state.status);
  const linkVisibility = useProfileStore((state) => state.linkVisibility);
  // Falls back to the full record for a pre-T7 profile that has no cached
  // projection yet — safe, as such a profile has no private links.
  const shared = useProfileStore((state) => state.shared);
  const published = useProfileStore((state) => state.published);
  const addressLive = usePageAddressLive();
  const autoRepublish = usePreferences((state) => state.nostrAutoRepublish);
  const [nostrKeyPresent, setNostrKeyPresent] = useState(false);
  useEffect(() => {
    void hasNostrKey().then(setNostrKeyPresent);
  }, []);

  const willPublish = autoRepublish && nostrKeyPresent;
  const avatarEditor = useAvatarEditor({
    record,
    commitProfile: async (avatar) =>
      record
        ? await saveAndPublishProfile(
            { displayName: record.displayName, bio: record.bio, links: record.links, linkVisibility },
            { avatar },
            { publishAfterSave: willPublish, allowNostrProvisioning: false },
            t,
          )
        : 'saveFailed',
    willPublish,
  });

  const designStatus = usePageDesignStore((state) => state.status);
  const adoptPublishedPage = usePageDesignStore((state) => state.adoptPublishedPage);
  useEffect(() => {
    if (designStatus === 'loading') void preparePageDesign();
  }, [designStatus]);
  useEffect(() => {
    if (designStatus === 'ready' && record) adoptPublishedPage(record.page);
  }, [adoptPublishedPage, designStatus, record]);

  const page = status === 'ready' && record && jws
    ? {
        record,
        jws,
        linkVisibility,
        publicRecord: published?.record ?? record,
        publicPage: published ? { record: published.record, jws: published.jws } : null,
        shareRecord: shared?.record ?? record,
        shareJws: shared?.jws ?? jws,
      }
    : null;
  return { page, addressLive, avatarEditor };
}
