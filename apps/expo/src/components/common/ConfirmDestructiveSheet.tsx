/** Confirms one destructive action from the bottom: the question as the title,
 *  取消 on the right, one red button. No explanation under it. Mount it to
 *  open it. */
import { useState, type ReactNode } from 'react';

import { BottomSheet } from '@/components/common/BottomSheet';
import { ThemedButton } from '@/components/themed';
import { useTranslation } from '@/i18n';

export function ConfirmDestructiveSheet({
  title,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  readonly title: string;
  readonly confirmLabel: string;
  /** Runs after the sheet has left the screen. */
  readonly onConfirm: () => void;
  /** Runs when the sheet closes without confirming. */
  readonly onClose: () => void;
}): ReactNode {
  const { t } = useTranslation();
  const [pressed, setPressed] = useState(false);
  return (
    <BottomSheet visible title={title} actionLabel={t('common.cancel')} onClose={onClose}>
      {(close) => (
        <ThemedButton
          fullWidth
          size="lg"
          variant="destructiveFill"
          label={confirmLabel}
          disabled={pressed}
          onPress={() => {
            setPressed(true);
            close(onConfirm);
          }}
        />
      )}
    </BottomSheet>
  );
}
