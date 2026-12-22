import { Redirect } from 'expo-router';

import { AvatarEditorSheet } from '@/components/me/AvatarEditor';
import { PageEditor } from '@/components/me/PageEditor';
import { useOwnPage } from '@/components/me/useOwnPage';

/** The Page editor, opened from the Page tab's 編輯. */
export default function PageEditorScreen() {
  const { page, addressLive, avatarEditor } = useOwnPage();
  if (page === null) return <Redirect href="/(tabs)/me" />;
  return (
    <>
      <PageEditor page={page} addressLive={addressLive} onEditPhoto={avatarEditor.open} />
      <AvatarEditorSheet controller={avatarEditor} />
    </>
  );
}
