/**
 * The owner's marker colour (HANDOFF 2026-12): one per screen, behind the name,
 * the current tab or a selected option. It is the Page palette's marker; old
 * Pages get theirs through shared `resolvePagePalette` (docs/ref/18).
 */
import { Colors, PagePalettes } from '@/constants/Colors';
import type { PageAppearance } from '@/page/pageDesign';
import { usePageDesignStore } from '@/page/pageDesignStore';
import { resolvePagePalette } from '@solidarity/shared';

type PaletteKeys = Pick<PageAppearance, 'template' | 'background' | 'customBackground' | 'palette'>;

export function markerFor(appearance: PaletteKeys): string {
  return PagePalettes[resolvePagePalette(appearance)].marker;
}

/** An initial's disc has to stand off a cover painted in the same marker. */
export function counterMarker(marker: string): string {
  return marker === Colors.markerButter ? Colors.markerBlue : Colors.markerButter;
}

/** A steady colour for someone without a photo, from their name. */
export function markerForName(name: string): string {
  let sum = 0;
  for (const char of name.trim()) sum += char.codePointAt(0) ?? 0;
  return [Colors.markerBlue, Colors.markerButter, Colors.markerPink, Colors.markerGray][sum % 4] ?? Colors.markerGray;
}

/** The owner's marker, for the app's own chrome. */
export function useMarker(): string {
  return markerFor(usePageDesignStore((state) => state.design.appearance));
}
