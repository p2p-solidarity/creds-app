/**
 * The owner's marker colour (HANDOFF 2026-12): one per screen, behind the name,
 * the current tab or a selected option. The signed Page still carries one of the
 * eight old templates, so the colour is read off the template with the design's
 * suggested old-to-new mapping; the Page itself is not rewritten.
 */
import { Colors } from '@/constants/Colors';
import type { PageTemplateId } from '@/page/pageDesign';
import { usePageDesignStore } from '@/page/pageDesignStore';

type MarkerToken = 'markerPink' | 'markerBlue' | 'markerButter' | 'markerGray';

const TEMPLATE_MARKER: Readonly<Record<PageTemplateId, MarkerToken>> = {
  cream: 'markerButter',
  journal: 'markerButter',
  sun: 'markerButter',
  ink: 'markerButter',
  night: 'markerButter',
  gradient: 'markerPink',
  mint: 'markerBlue',
  minimal: 'markerGray',
};

export function markerFor(template: PageTemplateId): string {
  return Colors[TEMPLATE_MARKER[template]];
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
  return markerFor(usePageDesignStore((state) => state.design.appearance.template));
}
