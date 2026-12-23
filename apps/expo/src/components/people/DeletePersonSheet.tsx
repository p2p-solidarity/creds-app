/** Delete one person from their detail screen: the name as the title, one red
 *  action. Mount it to open it. */
import type { ReactNode } from 'react';

import { ConfirmDestructiveSheet } from '@/components/common/ConfirmDestructiveSheet';
import { useTranslation } from '@/i18n';

export function DeletePersonSheet({
  name,
  onDelete,
  onClose,
}: {
  readonly name: string;
  /** Runs after the sheet has left the screen. */
  readonly onDelete: () => void;
  readonly onClose: () => void;
}): ReactNode {
  const { t } = useTranslation();
  return (
    <ConfirmDestructiveSheet
      title={t('peopleList.deleteNameTitle', { name })}
      confirmLabel={t('peopleList.delete')}
      onConfirm={onDelete}
      onClose={onClose}
    />
  );
}
