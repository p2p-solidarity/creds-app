/**
 * PageAppearanceSheet — the editor's Style sheet: half height over the real
 * Page, which stays undimmed so every tap shows at once. Palette, font, icon
 * colour and footer, top to bottom (HANDOFF 2026-12 §5, docs/ref/18).
 *
 * Bold serif, Classic and the footer are Pro controls: a locked one is a
 * doorway to the plan, and never rewrites an appearance a subscriber already
 * applied, so a lapsed plan leaves a published Page as it is.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { BottomSheet } from '@/components/common/BottomSheet';
import { MarkerSegment } from '@/components/common/MarkerSegment';
import { MarkerText } from '@/components/common/MarkerText';
import { PressableScale } from '@/components/common/PressableScale';
import { ThemedSwitch, ThemedText, ThemedTextInput } from '@/components/themed';
import { Radius } from '@/constants/radius';
import { useThemeColors } from '@/constants/useThemeColors';
import { useTranslation } from '@/i18n';
import { faceHasWeights, usePageFontFamily } from '@/page/pageFonts';
import { useMarker } from '@/page/marker';
import { usePageDesignStore } from '@/page/pageDesignStore';
import { useProGate } from '@/pro/useProGate';
import {
  PAGE_FACES,
  PAGE_PALETTES,
  PRO_PAGE_FACES,
  resolvePageFace,
  resolvePagePalette,
  withPageFace,
  withPagePalette,
  type PageFace,
  type PagePalette as PagePaletteId,
} from '@solidarity/shared';

import { paletteOf } from './pagePreviewTheme';

const ignoreChange = (): void => undefined;

export function PageAppearanceSheet({
  visible,
  displayName,
  onClose,
}: {
  readonly visible: boolean;
  /** Each font previews the owner's own name. */
  readonly displayName: string;
  readonly onClose: () => void;
}): ReactNode {
  const { t } = useTranslation();
  return (
    <BottomSheet visible={visible} title={t('pageDesign.style.sheet')} onClose={onClose} maxHeight={0.56} dim={false}>
      {(close) => {
        // The plan opens once this sheet has left, or it would open behind it.
        const openPro = (): void => { close(() => { router.push('/settings/pro'); }); };
        return (
          <>
            <StyleGroup label={t('pageDesign.colors')}><PaletteControls /></StyleGroup>
            <StyleGroup label={t('pageDesign.fonts')}><FontControls displayName={displayName} faces={PAGE_FACES.filter((face) => !PRO_PAGE_FACES.includes(face))} columns={4} openPro={openPro} /></StyleGroup>
            <StyleGroup label={t('pageDesign.moreFonts')} pro><FontControls displayName={displayName} faces={PRO_PAGE_FACES} columns={3} openPro={openPro} /></StyleGroup>
            <StyleGroup label={t('pageDesign.icons')}><IconControls /></StyleGroup>
            <StyleGroup label={t('pageDesign.tab.footer')}><FooterControls openPro={openPro} /></StyleGroup>
          </>
        );
      }}
    </BottomSheet>
  );
}

function StyleGroup({ label, pro = false, children }: { readonly label: string; readonly pro?: boolean; readonly children: ReactNode }): ReactNode {
  const marker = useMarker();
  return (
    <View style={{ gap: 10 }}>
      <View className="flex-row items-center" style={{ gap: 8 }}>
        <ThemedText variant="bodySmall" tone="secondary" style={{ fontSize: 14 }}>{label}</ThemedText>
        {pro ? <MarkerText marker={marker} variant="caption">Pro</MarkerText> : null}
      </View>
      {children}
    </View>
  );
}

function PaletteControls(): ReactNode {
  const { t } = useTranslation();
  const appearance = usePageDesignStore((state) => state.design.appearance);
  const replaceAppearance = usePageDesignStore((state) => state.replaceAppearance);
  const current = resolvePagePalette(appearance);
  return (
    // All six in one row: they share the width, so none hides past the edge.
    <View className="flex-row" style={{ gap: 8 }}>
      {PAGE_PALETTES.map((palette) => (
        <PaletteSwatch
          key={palette}
          palette={palette}
          label={t(`pageDesign.palette.${palette}`)}
          selected={current === palette}
          onPress={() => {
            // The whole appearance: `palette` may have to go away.
            replaceAppearance(withPagePalette(appearance, palette));
          }}
        />
      ))}
    </View>
  );
}

function FontControls({
  displayName,
  faces,
  columns,
  openPro,
}: {
  readonly displayName: string;
  readonly faces: readonly PageFace[];
  /** Cells per row; a short row keeps the same cell width. */
  readonly columns: number;
  readonly openPro: () => void;
}): ReactNode {
  const { t } = useTranslation();
  const { designUnlocked } = useProGate();
  const appearance = usePageDesignStore((state) => state.design.appearance);
  const current = resolvePageFace(appearance.font);
  const sample = fontSample(displayName);
  return (
    <View className="flex-row" style={{ gap: 8 }}>
      {faces.map((face) => {
        const locked = PRO_PAGE_FACES.includes(face) && !designUnlocked;
        return (
          <FontOption
            key={face}
            face={face}
            sample={sample}
            label={t(`pageDesign.face.${face}`)}
            locked={locked}
            selected={face === current}
            onPress={() => {
              if (locked) openPro();
              else usePageDesignStore.getState().replaceAppearance(withPageFace(appearance, face));
            }}
          />
        );
      })}
      {Array.from({ length: Math.max(0, columns - faces.length) }, (_, index) => <View key={`spare-${String(index)}`} style={{ flex: 1 }} />)}
    </View>
  );
}

/** Up to three CJK characters or five letters, so a long sample never shrinks. */
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff]/u;
const CJK_SAMPLE_LENGTH = 3;
const LATIN_SAMPLE_LENGTH = 5;

/**
 * The owner's name, short enough to show each face at a readable size: the
 * first word ("Mira Lin" → "Mira"), its first five letters ("miralinmock" →
 * "miral"), and at most three characters of a CJK name ("林米拉").
 */
function fontSample(displayName: string): string {
  const first = displayName.trim().split(/\s+/u)[0] ?? '';
  if (first.length === 0) return 'creds';
  const chars = Array.from(first);
  const max = CJK.test(first) ? CJK_SAMPLE_LENGTH : LATIN_SAMPLE_LENGTH;
  return chars.slice(0, max).join('');
}

function FontOption({
  face,
  sample,
  label,
  locked,
  selected,
  onPress,
}: {
  readonly face: PageFace;
  readonly sample: string;
  readonly label: string;
  readonly locked: boolean;
  readonly selected: boolean;
  readonly onPress: () => void;
}): ReactNode {
  const c = useThemeColors();
  const family = usePageFontFamily(face);
  return (
    <PressableScale
      haptic="selection"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={locked ? `${label}, Pro` : label}
      accessibilityState={{ selected }}
      fill
      style={{ gap: 6 }}>
      <View
        style={{
          height: 60,
          paddingHorizontal: 6,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: Radius.field,
          borderWidth: selected ? 2 : 1,
          borderColor: selected ? c.primaryBlue : c.divider,
          backgroundColor: c.cardBg,
        }}>
        {/* A short sample at a size that shows the face; fontSample keeps it short. */}
        <ThemedText
          variant="titleMedium"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={family === undefined ? undefined : { fontFamily: family, ...(faceHasWeights(face) ? {} : { fontWeight: 'normal' as const }) }}>
          {sample}
        </ThemedText>
      </View>
      <ThemedText variant="bodySmall" numberOfLines={1}>{label}</ThemedText>
    </PressableScale>
  );
}

function IconControls(): ReactNode {
  const { t } = useTranslation();
  const icons = usePageDesignStore((state) => state.design.appearance.icons);
  const replaceAppearance = usePageDesignStore((state) => state.replaceAppearance);
  return (
    <MarkerSegment
      options={[
        { value: 'brand', label: t('pageDesign.icons.brand') },
        { value: 'mono', label: t('pageDesign.icons.mono') },
      ]}
      value={icons === 'mono' ? 'mono' : 'brand'}
      onChange={(next) => {
        const { icons: _dropped, ...rest } = usePageDesignStore.getState().design.appearance;
        replaceAppearance(next === 'mono' ? { ...rest, icons: 'mono' } : rest);
      }}
    />
  );
}

function FooterControls({ openPro }: { readonly openPro: () => void }): ReactNode {
  const { t } = useTranslation();
  const { designUnlocked } = useProGate();
  const appearance = usePageDesignStore((state) => state.design.appearance);
  const setAppearance = usePageDesignStore((state) => state.setAppearance);
  return (
    <>
      <View className="flex-row items-center justify-between">
        <ThemedText variant="bodyMedium">{t('pageDesign.showBrand')}</ThemedText>
        <ThemedSwitch
          value={appearance.showBrand}
          onValueChange={designUnlocked ? (showBrand) => { setAppearance({ showBrand }); } : openPro}
        />
      </View>
      <View className="flex-row items-center justify-between">
        <ThemedText variant="bodyMedium" className="flex-1 pr-3">{t('pageDesign.showNostr')}</ThemedText>
        <ThemedSwitch
          value={appearance.showNostr === true}
          onValueChange={(showNostr) => { setAppearance({ showNostr }); }}
        />
      </View>
      <ProTextField
        label={t('pageDesign.footerText')}
        value={appearance.footerText}
        maxLength={40}
        locked={!designUnlocked}
        onOpenPro={openPro}
        onChangeText={(footerText) => { setAppearance({ footerText }); }}
      />
    </>
  );
}

function ProTextField({
  label,
  value,
  placeholder,
  maxLength,
  locked,
  onOpenPro,
  onChangeText,
}: {
  readonly label: string;
  readonly value: string;
  readonly placeholder?: string;
  readonly maxLength?: number;
  readonly locked: boolean;
  readonly onOpenPro: () => void;
  readonly onChangeText: (value: string) => void;
}): ReactNode {
  if (!locked) {
    return (
      <ThemedTextInput
        label={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        maxLength={maxLength}
      />
    );
  }
  return (
    <PressableScale
      onPress={onOpenPro}
      accessibilityRole="button"
      accessibilityLabel={`${label}, Pro`}
      containerStyle={{ alignSelf: 'stretch' }}
      style={{ alignSelf: 'stretch' }}>
      <View pointerEvents="none">
        <ThemedTextInput
          label={label}
          value={value}
          onChangeText={ignoreChange}
          editable={false}
          placeholder={placeholder}
          maxLength={maxLength}
        />
      </View>
    </PressableScale>
  );
}

/** A palette as its ground with its marker stroke on it. */
function PaletteSwatch({
  palette: id,
  label,
  selected,
  onPress,
}: {
  readonly palette: PagePaletteId;
  readonly label: string;
  readonly selected: boolean;
  readonly onPress: () => void;
}): ReactNode {
  const c = useThemeColors();
  const palette = paletteOf(id);
  const [first = palette.cardBg, second = first, ...rest] = palette.stops;
  return (
    <PressableScale
      haptic="selection"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      fill
      style={{ alignItems: 'center', gap: 6 }}>
      <View
        style={{
          width: '100%',
          maxWidth: 56,
          aspectRatio: 1,
          padding: selected ? 2 : 1,
          borderRadius: Radius.button,
          borderWidth: selected ? 2 : 1,
          borderColor: selected ? c.primaryBlue : c.divider,
        }}>
        <LinearGradient colors={[first, second, ...rest]} style={{ flex: 1, borderRadius: Radius.field, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 28, height: 15, backgroundColor: palette.marker }} />
        </LinearGradient>
      </View>
      {/* A word per line, each shrunk to fit if it must: "Night Voyage" never ends in "…". */}
      <View style={{ alignSelf: 'stretch', alignItems: 'center' }}>
        {label.split(' ').map((word, index) => (
          <ThemedText
            key={`${word}-${String(index)}`}
            variant="bodySmall"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={{ textAlign: 'center', alignSelf: 'stretch' }}>
            {word}
          </ThemedText>
        ))}
      </View>
    </PressableScale>
  );
}
