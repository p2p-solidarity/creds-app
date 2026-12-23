/** Delete one person from their detail screen: the name as the title, one red
 *  action. Mount it to open it. */
import { useState, type ReactNode } from 'react';

import { BottomSheet } from '@/components/common/BottomSheet';
import { ThemedButton } from '@/components/themed';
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
  const [pressed, setPressed] = useState(false);
  return (
    <BottomSheet
      visible
      title={t('peopleList.deleteNameTitle', { name })}
      actionLabel={t('common.cancel')}
      onClose={onClose}>
      {(close) => (
        <ThemedButton
          fullWidth
          size="lg"
          variant="destructiveFill"
          label={t('peopleList.delete')}
          disabled={pressed}
          onPress={() => {
            setPressed(true);
            close(onDelete);
          }}
        />
      )}
    </BottomSheet>
  );
}
