/**
 * Corner radii and shadows by role (HANDOFF 2026-12): buttons and panels 6,
 * inputs and images 2, bottom sheets 16. Lists use 1px dividers, not cards, and
 * only the floating tab bar has a shadow.
 *
 *   button  every CTA, segmented control and icon button          6
 *   card    a bordered content card, link row, QR plate           6
 *   group   a muted settings group / grouped list                 6
 *   field   text inputs, inline code / marker chips               2
 *   xs      small inner pieces (segment thumb, tag)               2
 *   sheet   bottom sheets and modal panels                       16
 *   pill    chips, badges, avatars, dots — anything round       999
 *
 * NativeWind mirrors these as `rounded-button`, `rounded-card`, … (tailwind
 * config). A component never writes a bare number: a circle of a computed
 * size uses `pill`.
 */
import type { ViewStyle } from 'react-native';

import { Colors } from './Colors';

export const Radius = {
  button: 6,
  card: 6,
  group: 6,
  field: 2,
  xs: 2,
  sheet: 16,
  pill: 999,
} as const;

export type RadiusRole = keyof typeof Radius;

export type ShadowRole = 'avatar' | 'lift' | 'sheet' | 'tab';

const SHADOW_KEY = {
  avatar: 'shadowAvatar',
  lift: 'shadowLift',
  sheet: 'shadowSheet',
  tab: 'shadowTab',
} as const satisfies Record<ShadowRole, string>;

/** `boxShadow` for a role; reads through the Colors proxy so it follows light/dark. */
export function shadow(role: ShadowRole): Pick<ViewStyle, 'boxShadow'> {
  return { boxShadow: Colors[SHADOW_KEY[role]] };
}
