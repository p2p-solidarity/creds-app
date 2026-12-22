/**
 * The picture a signed Page carries (`record.avatar`), or its initial.
 *
 * The URL comes from someone else's Page and this phone fetches it, so it goes
 * through the same https-only / no-private-IP guard as link checks
 * (`publicHttpsUrl`); anything else — a blob hash, http, a LAN address — and a
 * load failure all fall back to the initial.
 */
import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { Radius } from '@/constants/radius';
import { markerForName } from '@/page/marker';
import { publicHttpsUrl } from '@/profile/httpsOwnership';

export function PageAvatar({
  avatar,
  displayName,
  size,
  tint,
  square = false,
}: {
  readonly avatar: string | null;
  readonly displayName: string;
  readonly size: number;
  /** The disc behind the initial; default a steady colour from the name. */
  readonly tint?: string;
  /** The Page's square photo (`avatarShape`). */
  readonly square?: boolean;
}): ReactNode {
  const [failed, setFailed] = useState(false);
  const url = avatar === null || failed ? null : publicHttpsUrl(avatar);

  return (
    <View
      className="items-center justify-center overflow-hidden"
      style={{ width: size, height: size, borderRadius: square ? Radius.xs : Radius.pill, backgroundColor: tint ?? markerForName(displayName) }}>
      {url !== null ? (
        <Image
          source={{ uri: url.toString() }}
          style={{ width: size, height: size }}
          contentFit="cover"
          transition={120}
          accessibilityIgnoresInvertColors
          onError={() => {
            setFailed(true);
          }}
        />
      ) : (
        <ThemedText variant="titleMedium" style={{ color: Colors.markerInk, fontSize: size * 0.4, lineHeight: size * 0.56 }}>
          {initial(displayName)}
        </ThemedText>
      )}
    </View>
  );
}

function initial(displayName: string): string {
  const first = Array.from(displayName.trim())[0];
  return first === undefined ? '?' : first.toUpperCase();
}
