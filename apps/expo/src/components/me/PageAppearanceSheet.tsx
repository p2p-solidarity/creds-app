/**
 * PageAppearanceSheet — the editor's Style sheet: half height over the real
 * Page, which stays undimmed so every tap shows at once. Colours, background,
 * font and footer, top to bottom.
 *
 * The options are still the signed format's eight templates and five fonts; the
 * redesign's six palettes and six fonts need a new Page format that creds.id
 * and older apps can read first (HANDOFF 2026-12, build order 1).
 *
 * Fonts past the first two, the custom colour and the footer are Pro
 * controls: a locked one is a doorway to the plan, and never rewrites an
 * appearance a subscriber already applied.
 */
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { BottomSheet } from '@/components/common/BottomSheet';
import { PressableScale } from '@/components/common/PressableScale';
import { ThemedChoiceChip, ThemedSwitch, ThemedText, ThemedTextInput } from '@/components/themed';
import { Radius } from '@/constants/radius';
import { useThemeColors } from '@/constants/useThemeColors';
import { useTranslation } from '@/i18n';
import { markerFor } from '@/page/marker';
import {
  PAGE_BACKGROUND_IDS,
  PAGE_FONT_IDS,
  PAGE_TEMPLATE_IDS,
  type PageTemplateId,
} from '@/page/pageDesign';
import { usePageDesignStore } from '@/page/pageDesignStore';
import { useProGate } from '@/pro/useProGate';

import { TEMPLATE_NATIVE_BACKGROUND, fontFor, paletteFor } from './pagePreviewTheme';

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
      <StyleGroup label={t('pageDesign.colors')}><ThemeControls /></StyleGroup>
      <StyleGroup label={t('pageDesign.tab.wallpaper')}><WallpaperControls /></StyleGroup>
      <StyleGroup label={t('pageDesign.fonts')}><TextControls displayName={displayName} /></StyleGroup>
      <StyleGroup label={t('pageDesign.tab.footer')}><FooterControls /></StyleGroup>
    </BottomSheet>
  );
}

function StyleGroup({ label, children }: { readonly label: string; readonly children: ReactNode }): ReactNode {
  return (
    <View style={{ gap: 10 }}>
      <ThemedText variant="bodySmall" tone="secondary" style={{ fontSize: 14 }}>{label}</ThemedText>
      {children}
    </View>
  );
}

function ThemeControls(): ReactNode {
  const { t } = useTranslation();
  const appearance = usePageDesignStore((state) => state.design.appearance);
  const setAppearance = usePageDesignStore((state) => state.setAppearance);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
      {PAGE_TEMPLATE_IDS.map((template) => (
        <TemplateSwatch
          key={template}
          template={template}
          label={t(`pageDesign.template.${template}`)}
          selected={appearance.template === template}
          onPress={() => {
            // The template's own ground, so creds.id paints the template
            // rather than flattening it to an override.
            setAppearance({
              template,
              background: TEMPLATE_NATIVE_BACKGROUND[template],
              customBackground: null,
              ...(template === 'journal' ? { font: 'serif' as const } : {}),
            });
          }}
        />
      ))}
    </ScrollView>
  );
}

function WallpaperControls(): ReactNode {
  const { t } = useTranslation();
  const { designUnlocked, openUpgrade } = useProGate();
  const appearance = usePageDesignStore((state) => state.design.appearance);
  const setAppearance = usePageDesignStore((state) => state.setAppearance);
  return (
    <>
      <View className="flex-row flex-wrap gap-2">
        {PAGE_BACKGROUND_IDS.map((background) => (
          <ThemedChoiceChip
            key={background}
            label={t(`pageDesign.background.${background}`)}
            selected={appearance.background === background && appearance.customBackground === null}
            onPress={() => { setAppearance({ background, customBackground: null }); }}
          />
        ))}
      </View>
      <CustomColorInput
        appearance={appearance}
        locked={!designUnlocked}
        onOpenPro={openUpgrade}
        onChange={(customBackground) => { setAppearance({ customBackground }); }}
      />
    </>
  );
}

function TextControls({ displayName }: { readonly displayName: string }): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  const { designUnlocked, openUpgrade } = useProGate();
  const font = usePageDesignStore((state) => state.design.appearance.font);
  const setAppearance = usePageDesignStore((state) => state.setAppearance);
  const sample = displayName.trim().length > 0 ? displayName.trim() : 'creds.id';
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {PAGE_FONT_IDS.map((option, index) => {
        const locked = index > 1 && !designUnlocked;
        const selected = option === font;
        const label = t(`pageDesign.font.${option}`);
        const family = fontFor(option);
        return (
          <PressableScale
            key={option}
            haptic="selection"
            onPress={() => {
              if (locked) openUpgrade();
              else setAppearance({ font: option });
            }}
            accessibilityRole="button"
            accessibilityLabel={locked ? `${label}, Pro` : label}
            accessibilityState={{ selected }}
            style={{ width: 104, gap: 6 }}>
            <View
              style={{
                height: 60,
                paddingHorizontal: 8,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: Radius.field,
                borderWidth: selected ? 2 : 1,
                borderColor: selected ? c.primaryBlue : c.divider,
                backgroundColor: c.cardBg,
              }}>
              <ThemedText variant="titleMedium" numberOfLines={1} style={family === undefined ? undefined : { fontFamily: family }}>
                {sample}
              </ThemedText>
            </View>
            <ThemedText variant="bodySmall" numberOfLines={1}>{locked ? `${label} · Pro` : label}</ThemedText>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

function FooterControls(): ReactNode {
  const { t } = useTranslation();
  const { designUnlocked, openUpgrade } = useProGate();
  const appearance = usePageDesignStore((state) => state.design.appearance);
  const setAppearance = usePageDesignStore((state) => state.setAppearance);
  return (
    <>
      <View className="flex-row items-center justify-between">
        <ThemedText variant="bodyMedium">{t('pageDesign.showBrand')}</ThemedText>
        <ThemedSwitch
          value={appearance.showBrand}
          onValueChange={designUnlocked ? (showBrand) => { setAppearance({ showBrand }); } : openUpgrade}
          accessibilityHint={designUnlocked ? undefined : t('pageDesign.proControl')}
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
        hint={t('pageDesign.proControl')}
        locked={!designUnlocked}
        onOpenPro={openUpgrade}
        onChangeText={(footerText) => { setAppearance({ footerText }); }}
      />
    </>
  );
}

function CustomColorInput({
  appearance,
  locked,
  onOpenPro,
  onChange,
}: {
  readonly appearance: ReturnType<typeof usePageDesignStore.getState>['design']['appearance'];
  readonly locked: boolean;
  readonly onOpenPro: () => void;
  readonly onChange: (value: string | null) => void;
}): ReactNode {
  const { t } = useTranslation();
  return (
    <ProTextField
      label={t('pageDesign.customColor')}
      value={appearance.customBackground ?? ''}
      placeholder={t('pageDesign.colorPlaceholder')}
      maxLength={7}
      hint={t('pageDesign.proControl')}
      locked={locked}
      onOpenPro={onOpenPro}
      onChangeText={(next) => { onChange(next.length > 0 ? next : null); }}
    />
  );
}

function ProTextField({
  label,
  value,
  placeholder,
  maxLength,
  hint,
  locked,
  onOpenPro,
  onChangeText,
}: {
  readonly label: string;
  readonly value: string;
  readonly placeholder?: string;
  readonly maxLength?: number;
  readonly hint: string;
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
      accessibilityLabel={label}
      accessibilityHint={hint}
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
          hint={hint}
        />
      </View>
    </PressableScale>
  );
}

/** A template as its ground with its marker stroke on it. */
function TemplateSwatch({
  template,
  label,
  selected,
  onPress,
}: {
  readonly template: PageTemplateId;
  readonly label: string;
  readonly selected: boolean;
  readonly onPress: () => void;
}): ReactNode {
  const c = useThemeColors();
  const palette = paletteFor({
    template,
    font: 'sans',
    background: TEMPLATE_NATIVE_BACKGROUND[template],
    customBackground: null,
    showBrand: true,
    footerText: '',
  });
  const [first = palette.cardBg, second = first, ...rest] = palette.stops;
  return (
    <PressableScale
      haptic="selection"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      style={{ alignItems: 'center', gap: 6, width: 56 }}>
      <View
        style={{
          width: 56,
          height: 56,
          padding: selected ? 2 : 1,
          borderRadius: Radius.button,
          borderWidth: selected ? 2 : 1,
          borderColor: selected ? c.primaryBlue : c.divider,
        }}>
        <LinearGradient colors={[first, second, ...rest]} style={{ flex: 1, borderRadius: Radius.field, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 28, height: 15, backgroundColor: markerFor(template) }} />
        </LinearGradient>
      </View>
      <ThemedText variant="bodySmall" numberOfLines={1}>{label}</ThemedText>
    </PressableScale>
  );
}
