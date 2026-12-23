/**
 * PageAddSheet — the Page's one 新增 sheet: paste a link and the platform is
 * recognized, or pick a platform, or pick a block (Pro blocks last). Picking a
 * link, music or form closes it and opens that step in a full sheet, whose back
 * button returns here. Choices that leave the Page run after the sheet is gone,
 * so the next screen never slides in under one still leaving.
 */
import type { SFSymbol } from 'expo-symbols';
import { router } from 'expo-router';
import { useRef, useState, type ReactNode } from 'react';
import { Platform, ScrollView, View } from 'react-native';

import { BottomSheet } from '@/components/common/BottomSheet';
import { MarkerText } from '@/components/common/MarkerText';
import { ModalSheet } from '@/components/common/ModalSheet';
import { PressableScale } from '@/components/common/PressableScale';
import { BrandIcon } from '@/components/icons/BrandIcon';
import type { BrandIconName } from '@/components/icons/brandGlyphs';
import { SfIcon } from '@/components/icons/SfIcon';
import type { SheetClose } from '@/components/me/SlideUpSheet';
import { SettingsBlockRow } from '@/components/settings/SettingsBlocks';
import { ThemedText, ThemedTextInput } from '@/components/themed';
import { Radius } from '@/constants/radius';
import { useThemeColors } from '@/constants/useThemeColors';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { translate, useTranslation } from '@/i18n';
import { useMarker } from '@/page/marker';
import { MAX_PAGE_SECTIONS, PAGE_BLOCK_CATALOG, pageSectionCount, type PageBlockType } from '@/page/pageDesign';
import { usePageDesignStore } from '@/page/pageDesignStore';
import { classifyMediaUrl } from '@/page/richMedia';
import { brandIconForLink } from '@/profile/linkPresentation';
import type { LinkLabelPreset } from '@/profile/linkUrl';
import { applyPagePhoto, quickAddLink } from '@/profile/quickAddLink';
import { useProGate } from '@/pro/useProGate';

import { AddLinkFlow, detectPasted, type AddLinkOutcome, type LinkSheetValue } from './AddLinkSheet';
import { PageEmbedFlow, type EmbedKind } from './PageEmbedFlow';
import { linkRowText } from './PageParts';

type SectionType = Exclude<PageBlockType, 'links'>;

type Step =
  | { readonly kind: 'link'; readonly preset: LinkLabelPreset | null; readonly url: string | null }
  | { readonly kind: 'embed'; readonly embed: EmbedKind; readonly url: string | null };

type Tile = { readonly block: SectionType } | { readonly embed: EmbedKind };

const TILES: readonly { readonly tile: Tile; readonly icon: SFSymbol }[] = [
  { tile: { block: 'text' }, icon: 'text.alignleft' },
  { tile: { block: 'portfolio' }, icon: 'photo' },
  { tile: { block: 'featured' }, icon: 'star' },
  { tile: { block: 'video' }, icon: 'play.rectangle' },
  { tile: { embed: 'music' }, icon: 'music.note' },
  { tile: { embed: 'form' }, icon: 'list.bullet.clipboard' },
  { tile: { block: 'shop' }, icon: 'tag' },
  { tile: { block: 'booking' }, icon: 'calendar' },
  { tile: { block: 'leave-card' }, icon: 'person.text.rectangle' },
];

const PLATFORMS: readonly {
  readonly key: string;
  readonly icon: BrandIconName;
  readonly step: Step;
}[] = [
  { key: 'x', icon: 'x', step: { kind: 'link', preset: 'x', url: null } },
  { key: 'telegram', icon: 'telegram', step: { kind: 'link', preset: 'telegram', url: null } },
  { key: 'github', icon: 'github', step: { kind: 'link', preset: 'github', url: null } },
  { key: 'instagram', icon: 'instagram', step: { kind: 'link', preset: 'instagram', url: null } },
  { key: 'youtube', icon: 'youtube', step: { kind: 'link', preset: 'youtube', url: null } },
  { key: 'threads', icon: 'threads', step: { kind: 'link', preset: 'threads', url: null } },
  { key: 'linkedin', icon: 'linkedin', step: { kind: 'link', preset: 'linkedin', url: null } },
  { key: 'tiktok', icon: 'tiktok', step: { kind: 'link', preset: 'tiktok', url: null } },
  { key: 'spotify', icon: 'spotify', step: { kind: 'embed', embed: 'music', url: null } },
  { key: 'website', icon: 'globe', step: { kind: 'link', preset: 'website', url: null } },
];

export interface PageAddSheetProps {
  readonly visible: boolean;
  readonly onClose: () => void;
  readonly onImportLinks: () => void;
  readonly onAddProof: () => void;
}

export function PageAddSheet({ visible, onClose, onImportLinks, onAddProof }: PageAddSheetProps): ReactNode {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step | null>(null);
  // iOS cannot present one modal over another that is still leaving, so the
  // step opens once the menu is gone and the menu returns once the step is.
  const [stepOpen, setStepOpen] = useState(false);
  // Set while the menu leaves for a step, so its closing is not the end.
  const choosing = useRef(false);
  const done = () => {
    setStepOpen(false);
    setStep(null);
    onClose();
  };
  const toMenu = () => {
    setStepOpen(false);
    if (Platform.OS !== 'ios') setStep(null);
  };
  return (
    <>
      <BottomSheet
        visible={visible && step === null}
        title={t('pageAdd.title')}
        actionLabel={t('common.cancel')}
        maxHeight={0.9}
        onClose={() => {
          if (!choosing.current) onClose();
        }}>
        {(close) => (
          <MenuBody
            close={close}
            pick={(next) => {
              choosing.current = true;
              close(() => {
                choosing.current = false;
                setStep(next);
                setStepOpen(true);
              });
            }}
            onImportLinks={onImportLinks}
            onAddProof={onAddProof}
          />
        )}
      </BottomSheet>
      <ModalSheet visible={visible && stepOpen} onRequestClose={done} onDismiss={() => { setStep(null); }}>
        {step?.kind === 'link' ? (
          <AddLinkFlow
            initialLink={null}
            initialPreset={step.preset}
            initialUrl={step.url}
            onSave={saveLink}
            onUseAvatar={applyPagePhoto}
            onClose={done}
            onExit={toMenu}
          />
        ) : step?.kind === 'embed' ? (
          <PageEmbedFlow kind={step.embed} initialUrl={step.url} onBack={toMenu} onDone={done} />
        ) : null}
      </ModalSheet>
    </>
  );
}

/** Save a link at once (the Page tab's add-and-check flow). */
async function saveLink(link: LinkSheetValue): Promise<AddLinkOutcome> {
  const added = await quickAddLink({ label: link.label, url: link.url });
  if (added.ok) {
    haptic('success');
    return { kind: 'saved', ...added.value };
  }
  if (added.error === 'duplicate') pushToast(translate('meEdit.linkSheet.duplicate'), 'warning');
  else if (added.error === 'saveFailed') pushToast(translate('meEdit.saveFailed'), 'error');
  return { kind: 'failed' };
}

function MenuBody({
  close,
  pick,
  onImportLinks,
  onAddProof,
}: {
  readonly close: SheetClose;
  readonly pick: (step: Step) => void;
  readonly onImportLinks: () => void;
  readonly onAddProof: () => void;
}): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  const [input, setInput] = useState('');
  const trimmed = input.trim();
  const pasted = trimmed.includes('.') ? detectPasted(trimmed) : null;
  const media = pasted === null ? null : classifyMediaUrl(pasted.url);
  // Same row as the add-account sheet: platform name, then the handle.
  const pastedRow = pasted === null ? null : linkRowText({ label: '', url: pasted.url });
  const pickPasted = () => {
    if (pasted !== null) pick({ kind: 'link', preset: null, url: pasted.url });
  };

  return (
    <>
      <View style={{ gap: 14 }}>
        <ThemedTextInput
          value={input}
          onChangeText={setInput}
          kind="url"
          mono={false}
          label={t('pageAdd.tile.link')}
          placeholder="https://"
          showPaste
          showClear
          returnKeyType="go"
          onSubmitEditing={pickPasted}
        />
        {pasted !== null && pastedRow !== null ? (
          <View style={{ borderBottomWidth: 1, borderBottomColor: c.divider }}>
            <SettingsBlockRow
              leading={<BrandIcon name={brandIconForLink(pasted.label, pasted.url)} size={18} color={c.text1} />}
              title={pastedRow.title}
              trailingText={pastedRow.value ?? undefined}
              onPress={pickPasted}
            />
            {media !== null ? (
              <SettingsBlockRow
                icon="play.rectangle"
                title={t('pageAdd.embedPlayer')}
                onPress={() => { pick({ kind: 'embed', embed: 'music', url: pasted.url }); }}
              />
            ) : null}
          </View>
        ) : (
          <PlatformStrip pick={pick} />
        )}
      </View>
      {pasted === null ? (
        <>
          <BlockGrid close={close} pick={pick} />
          <View style={{ borderBottomWidth: 1, borderBottomColor: c.divider }}>
            <SettingsBlockRow
              leading={<BrandIcon name="linktree" size={18} color={c.text1} />}
              title={t('mePage.importLinktree')}
              onPress={() => { close(onImportLinks); }}
            />
            <SettingsBlockRow
              icon="checkmark.shield"
              title={t('pageAdd.tile.proof')}
              onPress={() => { close(onAddProof); }}
            />
          </View>
        </>
      ) : null}
    </>
  );
}

function PlatformStrip({ pick }: { readonly pick: (step: Step) => void }): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  return (
    <View style={{ borderWidth: 1, borderColor: c.divider, borderRadius: Radius.field, backgroundColor: c.cardBg, overflow: 'hidden' }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {PLATFORMS.map((platform, index) => (
          <PressableScale
            key={platform.key}
            haptic="tap"
            onPress={() => { pick(platform.step); }}
            accessibilityRole="button"
            accessibilityLabel={t(`pageAdd.platform.${platform.key}`)}
            style={{ width: 62, height: 54, alignItems: 'center', justifyContent: 'center', borderLeftWidth: index === 0 ? 0 : 1, borderLeftColor: c.divider }}>
            <BrandIcon name={platform.icon} size={20} color={c.text1} />
          </PressableScale>
        ))}
      </ScrollView>
    </View>
  );
}

function BlockGrid({ close, pick }: { readonly close: SheetClose; readonly pick: (step: Step) => void }): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  const marker = useMarker();
  const status = usePageDesignStore((state) => state.status);
  const count = usePageDesignStore((state) => pageSectionCount(state.design.blocks));
  const addBlock = usePageDesignStore((state) => state.addBlock);
  const { locked } = useProGate();
  const full = count >= MAX_PAGE_SECTIONS;
  const unavailable = status !== 'ready' || full;
  const note = status === 'loading'
    ? t('pageDesign.loading')
    : status === 'error'
      ? t('pageDesign.loadError')
      : full
        ? t('pageAdd.sectionsFull', { count: MAX_PAGE_SECTIONS })
        : null;

  const choose = (tile: Tile, label: string, proLocked: boolean): void => {
    if ('embed' in tile) {
      pick({ kind: 'embed', embed: tile.embed, url: null });
      return;
    }
    if (proLocked) {
      close(() => { router.push('/settings/pro'); });
      return;
    }
    if (addBlock(tile.block, label) !== null) {
      haptic('success');
      pushToast(t('pageAdd.addedToDraft'), 'success');
    }
    close();
  };

  return (
    <View style={{ gap: 10 }}>
      {note !== null ? <ThemedText variant="bodySmall" tone="secondary">{note}</ThemedText> : null}
      {[0, 3, 6].map((start) => (
        <View key={start} className="flex-row" style={{ gap: 10 }}>
          {TILES.slice(start, start + 3).map(({ tile, icon }) => {
            const label = 'embed' in tile ? t(`pageAdd.tile.${tile.embed}`) : t(`pageDesign.block.${tile.block}`);
            const pro = 'block' in tile && (PAGE_BLOCK_CATALOG.find((entry) => entry.type === tile.block)?.pro ?? false);
            const proLocked = locked(pro);
            return (
              <PressableScale
                key={label}
                fill
                haptic="tap"
                disabled={unavailable}
                onPress={() => { choose(tile, label, proLocked); }}
                accessibilityRole="button"
                accessibilityLabel={proLocked ? `${label}, Pro` : label}
                accessibilityState={{ disabled: unavailable }}
                style={{
                  flex: 1,
                  height: 88,
                  gap: 8,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: c.divider,
                  borderRadius: Radius.field,
                  backgroundColor: c.cardBg,
                  opacity: unavailable ? 0.4 : 1,
                }}>
                <SfIcon name={icon} size={21} color={c.text1} />
                <ThemedText variant="label" numberOfLines={1}>{label}</ThemedText>
                {proLocked ? (
                  <View style={{ position: 'absolute', top: 6, right: 6 }}><MarkerText marker={marker} variant="caption">Pro</MarkerText></View>
                ) : null}
              </PressableScale>
            );
          })}
        </View>
      ))}
    </View>
  );
}
