/** Pick tags for one person (their whole list) or add tags to several. */
import type { ReactNode } from 'react';

import { BottomSheet } from '@/components/common/BottomSheet';
import { TagEditor, useTagDraft } from '@/components/people/TagEditor';
import { useTranslation } from '@/i18n';

export function TagPeopleSheet({
  known,
  initial,
  onClose,
  onSave,
}: {
  /** Tags already used on someone, offered as one-tap choices. */
  readonly known: readonly string[];
  readonly initial: readonly string[];
  readonly onClose: () => void;
  readonly onSave: (tags: readonly string[]) => void;
}): ReactNode {
  const { t } = useTranslation();
  const tags = useTagDraft(initial);
  return (
    <BottomSheet
      visible
      title={t('peopleList.tags')}
      onClose={onClose}
      onAction={(close) => {
        const next = tags.commit();
        close(() => { onSave(next); });
      }}>
      <TagEditor tags={tags} known={known} />
    </BottomSheet>
  );
}
