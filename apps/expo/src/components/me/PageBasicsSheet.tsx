/**
 * The editor's Profile sheet: photo, name and bio in one place, one signature.
 * Photo shape and the main button are Page style: they join the draft and go
 * out with the next Publish, like the Style sheet.
 */
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { BottomSheet } from '@/components/common/BottomSheet';
import { MarkerSegment } from '@/components/common/MarkerSegment';
import { ThemedButton, ThemedText, ThemedTextInput } from '@/components/themed';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { usePageDesignStore } from '@/page/pageDesignStore';
import { saveBasics } from '@/profile/quickAddLink';
import { MAX_PAGE_BUTTON_TITLE_LENGTH, isRenderableLinkUrl } from '@solidarity/shared';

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
  const appearance = usePageDesignStore((state) => state.design.appearance);
  const replaceAppearance = usePageDesignStore((state) => state.replaceAppearance);
  const [buttonTitle, setButtonTitle] = useState(appearance.button?.title ?? '');
  const [buttonUrl, setButtonUrl] = useState(appearance.button?.url ?? '');
  const [saving, setSaving] = useState(false);
  const button = mainButton(buttonTitle, buttonUrl);
  // Each opening starts from what is signed now.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setName(displayName);
      setText(bio);
      setButtonTitle(appearance.button?.title ?? '');
      setButtonUrl(appearance.button?.url ?? '');
    }
  }

  return (
    <BottomSheet
      visible={visible}
      title={t('pageBasics.title')}
      onClose={onClose}
      actionDisabled={saving || name.trim().length === 0 || button === 'invalid'}
      onAction={(close) => {
        const { button: _dropped, ...rest } = usePageDesignStore.getState().design.appearance;
        replaceAppearance(button === null || button === 'invalid' ? rest : { ...rest, button });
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
          <View style={{ gap: 10 }}>
            <ThemedText variant="bodySmall" tone="secondary" style={{ fontSize: 14 }}>{t('pageBasics.photoShape')}</ThemedText>
            <MarkerSegment
              options={[
                { value: 'round', label: t('pageBasics.round') },
                { value: 'square', label: t('pageBasics.square') },
              ]}
              value={appearance.avatarShape === 'square' ? 'square' : 'round'}
              onChange={(shape) => {
                const { avatarShape: _dropped, ...rest } = usePageDesignStore.getState().design.appearance;
                replaceAppearance(shape === 'square' ? { ...rest, avatarShape: 'square' } : rest);
              }}
            />
          </View>
          <ThemedTextInput
            label={t('pageBasics.buttonTitle')}
            value={buttonTitle}
            onChangeText={setButtonTitle}
            placeholder={t('pageBasics.buttonTitlePlaceholder')}
            maxLength={MAX_PAGE_BUTTON_TITLE_LENGTH}
            showClear
          />
          <ThemedTextInput
            label={t('pageBasics.buttonUrl')}
            value={buttonUrl}
            onChangeText={setButtonUrl}
            placeholder="https://"
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
            hint={button === 'invalid' ? t('pageBasics.buttonInvalid') : undefined}
            showClear
          />
        </>
      )}
    </BottomSheet>
  );
}

/** Both empty: no button. One without the other, or not a web link: not yet. */
function mainButton(title: string, url: string): { readonly title: string; readonly url: string } | null | 'invalid' {
  const cleanTitle = title.trim();
  const rawUrl = url.trim();
  if (cleanTitle.length === 0 && rawUrl.length === 0) return null;
  const cleanUrl = /^[a-z][a-z0-9+.-]*:/iu.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  if (cleanTitle.length === 0 || rawUrl.length === 0 || !isRenderableLinkUrl(cleanUrl)) return 'invalid';
  return { title: cleanTitle, url: cleanUrl };
}
