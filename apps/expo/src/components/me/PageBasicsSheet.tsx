/** The editor's Profile sheet: photo, name and bio in one place, one signature. */
import { useState, type ReactNode } from 'react';

import { BottomSheet } from '@/components/common/BottomSheet';
import { ThemedButton, ThemedTextInput } from '@/components/themed';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { saveBasics } from '@/profile/quickAddLink';

const BIO_MAX = 500;

export function PageBasicsSheet({
  visible,
  displayName,
  bio,
  onEditPhoto,
  onClose,
}: {
  readonly visible: boolean;
  readonly displayName: string;
  readonly bio: string;
  readonly onEditPhoto: () => void;
  readonly onClose: () => void;
}): ReactNode {
  const { t } = useTranslation();
  const [name, setName] = useState(displayName);
  const [text, setText] = useState(bio);
  const [saving, setSaving] = useState(false);
  // Each opening starts from what is signed now.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setName(displayName);
      setText(bio);
    }
  }

  return (
    <BottomSheet
      visible={visible}
      title={t('pageBasics.title')}
      onClose={onClose}
      actionDisabled={saving || name.trim().length === 0}
      onAction={(close) => {
        setSaving(true);
        void saveBasics({ displayName: name, bio: text }).then((saved) => {
          setSaving(false);
          if (!saved) {
            haptic('error');
            pushToast(t('meEdit.saveFailed'), 'error');
            return;
          }
          haptic('success');
          close();
        });
      }}>
      {(close) => (
        <>
          <ThemedTextInput label={t('pageBasics.name')} value={name} onChangeText={setName} showClear />
          <ThemedTextInput
            label={t('pageBasics.bio')}
            value={text}
            onChangeText={setText}
            placeholder={t('meEdit.bioPlaceholder')}
            maxLength={BIO_MAX}
            multiline
          />
          <ThemedButton label={t('meHome.editPhoto')} icon="camera" variant="secondary" size="lg" fullWidth onPress={() => { close(onEditPhoto); }} />
        </>
      )}
    </BottomSheet>
  );
}
