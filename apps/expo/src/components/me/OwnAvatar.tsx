/** The owner's photo (signed URL or device-only library photo), or the initial
 *  on the other marker colour. `size` is the disc's edge. */
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { Radius } from '@/constants/radius';
import { counterMarker, useMarker } from '@/page/marker';
import { resolveProfileAvatarSource } from '@/profile/avatar';
import { readLocalAvatarUri } from '@/profile/localAvatar';
import { getMmkv } from '@/storage/mmkv';

export function useOwnAvatarUrl(avatar: string | null): string | null {
  const [localAvatar, setLocalAvatar] = useState(readLocalAvatarUri);
  useFocusEffect(
    useCallback(() => {
      setLocalAvatar(readLocalAvatarUri());
      const subscription = getMmkv().addOnValueChangedListener((key) => {
        if (key === 'profile:local-avatar:v1') setLocalAvatar(readLocalAvatarUri());
      });
      return () => { subscription.remove(); };
    }, []),
  );
  return resolveProfileAvatarSource(avatar, localAvatar);
}

export function OwnAvatar({
  avatar,
  displayName,
  size,
  square = false,
}: {
  readonly avatar: string | null;
  readonly displayName: string;
  readonly size: number;
  /** The Page's square photo (`avatarShape`). */
  readonly square?: boolean;
}): ReactNode {
  const marker = useMarker();
  const url = useOwnAvatarUrl(avatar);
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [url]);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: square ? Radius.xs : Radius.pill,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: counterMarker(marker),
      }}>
      <ThemedText variant="headlineLarge" style={{ color: Colors.markerInk, fontSize: size * 0.4, lineHeight: size * 0.56 }}>
        {(Array.from(displayName.trim())[0] ?? '?').toUpperCase()}
      </ThemedText>
      {url !== null && !failed ? (
        <Image
          source={{ uri: url }}
          style={{ position: 'absolute', width: size, height: size }}
          contentFit="cover"
          cachePolicy="memory-disk"
          onError={() => { setFailed(true); }}
        />
      ) : null}
    </View>
  );
}
