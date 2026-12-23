/**
 * Page fonts (docs/ref/18): five faces are too large to bundle, so each is
 * fetched from creds.id the first time a Page needs it and kept on the device.
 * The files are built by airmeishi-web `scripts/page-fonts.py`; the website
 * serves the same glyphs, so a Page reads the same in both.
 *
 * Until a face is ready the Page shows the system font; a failed download
 * stays on the system font and tries again on the next launch.
 */
import * as Font from 'expo-font';
import { Directory, File, Paths } from 'expo-file-system';
import { useEffect } from 'react';
import { create } from 'zustand';

import type { PageFace } from '@solidarity/shared';

const FAMILY: Readonly<Record<Exclude<PageFace, 'sans'>, string>> = {
  serif: 'CredsSerif',
  heavy: 'CredsHeavy',
  rounded: 'CredsRounded',
  kai: 'CredsKai',
  classic: 'CredsClassic',
};

/** Bump when creds.id's files change, so a phone drops the copy it kept. 2: even line boxes. 3: Classic's Latin is EB Garamond. */
const FONT_VERSION = 3;
const cacheName = (face: PageFace): string => `${face}.v${FONT_VERSION}.ttf`;

/** Fonts are public static files; a dev build may point at a local creds.id. */
const FONT_ORIGIN = (__DEV__ ? process.env['EXPO_PUBLIC_PAGE_FONT_ORIGIN'] : undefined) ?? 'https://creds.id';

type FaceState = 'loading' | 'ready' | 'error';

const useFontStates = create<{ readonly states: Partial<Record<PageFace, FaceState>> }>(() => ({ states: {} }));

function setState(face: PageFace, state: FaceState): void {
  useFontStates.setState((now) => ({ states: { ...now.states, [face]: state } }));
}

/** Several Pages can ask for a face in the same frame; they share one download and one registration. */
const inFlight = new Map<PageFace, Promise<void>>();

function load(face: Exclude<PageFace, 'sans'>): Promise<void> {
  const running = inFlight.get(face);
  if (running !== undefined) return running;
  const task = loadOnce(face).finally(() => { inFlight.delete(face); });
  inFlight.set(face, task);
  return task;
}

async function loadOnce(face: Exclude<PageFace, 'sans'>): Promise<void> {
  const family = FAMILY[face];
  if (Font.isLoaded(family)) {
    setState(face, 'ready');
    return;
  }
  setState(face, 'loading');
  try {
    const folder = new Directory(Paths.document, 'page-fonts');
    if (!folder.exists) folder.create({ intermediates: true });
    const file = new File(folder, cacheName(face));
    if (!file.exists || file.size === 0) {
      for (const old of folder.list()) {
        if (old instanceof File && old.name.startsWith(`${face}.`)) old.delete();
      }
      const partial = new File(folder, `${cacheName(face)}.part`);
      if (partial.exists) partial.delete();
      await File.downloadFileAsync(`${FONT_ORIGIN}/fonts/page/${face}.ttf`, partial);
      await partial.move(file);
    }
    await Font.loadAsync({ [family]: file.uri });
    setState(face, 'ready');
  } catch (error) {
    // A cached file that will not load is dropped so the next launch fetches it again.
    const cached = new File(Paths.document, 'page-fonts', cacheName(face));
    if (cached.exists && !Font.isLoaded(family)) cached.delete();
    console.warn('[page-fonts] face unavailable', face, error instanceof Error ? error.message : 'unknown');
    setState(face, 'error');
  }
}

/** The face's family once it is on the device; `undefined` (system font) until then. */
export function usePageFontFamily(face: PageFace): string | undefined {
  const state = useFontStates((now) => now.states[face]);
  useEffect(() => {
    if (face !== 'sans' && state === undefined) void load(face);
  }, [face, state]);
  return face === 'sans' || state !== 'ready' ? undefined : FAMILY[face];
}

/** Single-weight faces must not be drawn bold (handoff §5). */
export function faceHasWeights(face: PageFace): boolean {
  return face === 'sans' || face === 'serif' || face === 'heavy';
}
