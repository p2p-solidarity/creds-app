import { useRef, useState, type ReactNode } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { BottomSheet } from '@/components/common/BottomSheet';
import { ConfirmDestructiveSheet } from '@/components/common/ConfirmDestructiveSheet';
import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedButton, ThemedChoiceChip, ThemedSurface, ThemedText, ThemedTextInput } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { useThemeColors } from '@/constants/useThemeColors';
import { useTranslation } from '@/i18n';
import { haptic } from '@/feedback/haptics';
import { isHttpsLinkUrl, normalizeLinkUrl } from '@/profile/linkUrl';
import {
  PAGE_BLOCK_CATALOG,
  MAX_PAGE_BLOCK_TITLE_LENGTH,
  MAX_PAGE_ITEM_PRICE_LENGTH,
  MAX_PAGE_ITEM_TITLE_LENGTH,
  MAX_PAGE_ITEMS_PER_BLOCK,
  blockHasCardSize,
  cardSizeOf,
  type PageBlock,
  type PageBlockItem,
  type PageBlockType,
} from '@/page/pageDesign';
import { preparePageDesign, usePageDesignStore } from '@/page/pageDesignStore';
import { useProGate } from '@/pro/useProGate';

import { CardSizePicker } from './CardSizePicker';
import { PageLivePreview, type PreviewBlockEditing } from './PageLivePreview';
import { isRenderableLinkUrl, uuid, type ProfileRecord } from '@solidarity/shared';

/** Blocks whose items show an image (`MediaTile` / thumbnails) — matches web `MEDIA_BLOCK_TYPES`. */
const MEDIA_BLOCK_TYPES: ReadonlySet<PageBlockType> = new Set(['portfolio', 'featured', 'video', 'shop']);

export interface ProfileSectionsListProps {
  /** The public projection the preview paints — the same record a visitor
   *  would resolve, not the owner's full one. */
  readonly previewRecord: ProfileRecord;
}

export function ProfileSectionsList({
  previewRecord,
}: ProfileSectionsListProps): ReactNode {
  const { t } = useTranslation();
  const status = usePageDesignStore((state) => state.status);
  const error = usePageDesignStore((state) => state.error);
  const design = usePageDesignStore((state) => state.design);
  const blocks = usePageDesignStore((state) => state.design.blocks);
  const moveBlock = usePageDesignStore((state) => state.moveBlock);
  const removeBlock = usePageDesignStore((state) => state.removeBlock);
  const { locked } = useProGate();
  const [editing, setEditing] = useState<PageBlock | null>(null);
  const [removing, setRemoving] = useState<PageBlock | null>(null);
  const movableBlocks = blocks.filter((block) => block.type !== 'links');

  /** Pro-only section on a lapsed plan: its controls go to the plan, never edit. */
  const proLocked = (block: PageBlock): boolean =>
    locked(PAGE_BLOCK_CATALOG.find((entry) => entry.type === block.type)?.pro ?? false);

  const blockEditing: PreviewBlockEditing = {
    onEdit: (block) => {
      if (proLocked(block)) openProSettings();
      else setEditing(block);
    },
    // A drop lands `destination` slots away; the store moves one step at a time.
    onMove: (block, destination) => {
      if (proLocked(block)) {
        openProSettings();
        return;
      }
      const from = movableBlocks.findIndex((candidate) => candidate.id === block.id);
      if (from < 0) return;
      const direction = destination < from ? 'up' : 'down';
      for (let step = 0; step < Math.abs(destination - from); step += 1) moveBlock(block.id, direction);
    },
    onRemove: (block) => { setRemoving(block); },
  };

  return (
    <View className="gap-3">
      {status === 'loading' ? (
        <ThemedSurface padded className="items-center gap-2">
          <ActivityIndicator color={Colors.primaryBlue} />
          <ThemedText variant="caption" tone="secondary">{t('pageDesign.loading')}</ThemedText>
        </ThemedSurface>
      ) : status === 'error' ? (
        <ThemedSurface padded className="gap-3" style={{ borderColor: Colors.destructive }}>
          <ThemedText variant="bodyMedium">{t('pageDesign.loadError')}</ThemedText>
          <ThemedText variant="caption" tone="secondary">{error ?? t('pageDesign.loadError')}</ThemedText>
          <ThemedButton
            label={t('mePage.retry')}
            variant="secondary"
            onPress={() => { void preparePageDesign(); }}
          />
        </ThemedSurface>
      ) : (
        <>
          {/* The blocks paint as visitors see them: a tap opens one, a long
              press drags it and a left swipe asks to remove it. */}
          <PageLivePreview
            record={previewRecord}
            blocks={blocks}
            appearance={design.appearance}
            variant="public"
            blocksOnly
            editing={blockEditing}
          />
        </>
      )}

      <PageBlockEditorSheet block={editing} onClose={() => { setEditing(null); }} onRemove={blockEditing.onRemove} />
      {removing !== null ? (
        <ConfirmDestructiveSheet
          title={t('pageDesign.removeSectionConfirmTitle', { title: removing.type === 'text' ? t('pageDesign.block.text') : removing.title })}
          confirmLabel={t('pageDesign.removeShort')}
          onConfirm={() => {
            removeBlock(removing.id);
            haptic('success');
          }}
          onClose={() => { setRemoving(null); }}
        />
      ) : null}
    </View>
  );
}

function openProSettings(): void {
  router.push('/settings/pro');
}

interface BlockEditorProps {
  readonly onClose: () => void;
  /** Asks, then removes; runs once the sheet has left. */
  readonly onRemove: (block: PageBlock) => void;
}

function PageBlockEditorSheet({ block, ...props }: BlockEditorProps & { readonly block: PageBlock | null }): ReactNode {
  if (block === null) return null;
  return <PageBlockEditorContent key={block.id} block={block} {...props} />;
}

/** One block as a bottom sheet over the Page (HANDOFF §3, Block): its name
 *  and 完成 on top, its fields, and 移除 at the end. */
function PageBlockEditorContent({ block, onClose, onRemove }: BlockEditorProps & { readonly block: PageBlock }): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  const updateBlock = usePageDesignStore((state) => state.updateBlock);
  const setBlockVisible = usePageDesignStore((state) => state.setBlockVisible);
  // Visibility applies at once, so it reads the live store, not the snapshot
  // the sheet opened with. Hiding is gone from the editor; this only lets a
  // section hidden by an older version come back.
  const visible = usePageDesignStore((state) => state.design.blocks.find((candidate) => candidate.id === block.id)?.visible ?? block.visible);
  const [title, setTitle] = useState(block.title);
  const [style, setStyle] = useState(block.style);
  const [size, setSize] = useState(cardSizeOf(block));
  const setBlockSize = usePageDesignStore((state) => state.setBlockSize);
  const [items, setItems] = useState<readonly PageBlockItem[]>(block.items);
  // A text section is just text: one box, each line one signed item (the
  // schema caps a line at 160 characters and a block at 24 items).
  const isText = block.type === 'text';
  const [text, setText] = useState(() => block.items.map((item) => item.title).join('\n'));
  const textLines = text.split('\n').map((line) => line.trim()).filter((line) => line.length > 0);
  const textError = textLines.length > MAX_PAGE_ITEMS_PER_BLOCK || textLines.some((line) => line.length > MAX_PAGE_ITEM_TITLE_LENGTH)
    ? t('pageDesign.textTooLong', { lines: MAX_PAGE_ITEMS_PER_BLOCK, chars: MAX_PAGE_ITEM_TITLE_LENGTH })
    : null;
  // Set by 完成 or 移除, so closing the sheet afterwards does not save again.
  const settled = useRef(false);
  const catalog = PAGE_BLOCK_CATALOG.find((entry) => entry.type === block.type);
  if (!catalog) return null;
  // A bare `instagram.com/x` becomes https:// like the link sheet does; what
  // still isn't an https address is flagged on its field instead of being
  // signed into a Page the schema would refuse at publish time.
  const addressOf = (value: string | undefined): string | undefined => {
    const trimmed = value?.trim() ?? '';
    return trimmed.length > 0 ? normalizeLinkUrl(trimmed) : undefined;
  };
  const addressError = (value: string | undefined): string | null => {
    const address = addressOf(value);
    return address === undefined || (isHttpsLinkUrl(address) && isRenderableLinkUrl(address)) ? null : t('pageDesign.itemAddressInvalid');
  };
  const titleError = (item: PageBlockItem): string | null =>
    item.title.trim().length === 0 && [item.url, item.media, item.price].some((value) => (value?.trim() ?? '').length > 0)
      ? t('pageDesign.itemTitleRequired')
      : null;
  const itemsValid = isText ? textError === null : items.every((item) => titleError(item) === null && addressError(item.url) === null && addressError(item.media) === null);
  const cleanedItems = isText
    ? textLines.map((line, index) => ({ id: block.items[index]?.id ?? `${block.id}-t${String(index)}`, title: line }))
    : items
    .filter((item) => item.title.trim().length > 0)
    .map((item) => {
      const url = addressError(item.url) === null ? addressOf(item.url) : undefined;
      const media = addressError(item.media) === null ? addressOf(item.media) : undefined;
      return {
        ...item,
        title: item.title.trim(),
        url,
        ...(item.price?.trim() ? { price: item.price.trim() } : { price: undefined }),
        media,
      };
    });
  // A text block has no heading on the Page; its first line names it in the
  // section list and satisfies the schema's required title.
  const savedTitle = isText
    ? (textLines[0]?.slice(0, MAX_PAGE_BLOCK_TITLE_LENGTH) ?? block.title)
    : title;
  const canSave = savedTitle.trim().length > 0 && itemsValid;
  const dirty = (!isText && title !== block.title) || style !== block.style || size !== cardSizeOf(block)
    || (isText
      ? text !== block.items.map((item) => item.title).join('\n')
      : JSON.stringify(items) !== JSON.stringify(block.items));
  const save = () => {
    updateBlock(block.id, { title: savedTitle, style, items: cleanedItems });
    setBlockSize(block.id, size);
  };
  return (
    <BottomSheet
      visible
      title={isText ? t('pageDesign.block.text') : block.title}
      actionDisabled={!canSave}
      onAction={(close) => {
        if (!canSave) return;
        settled.current = true;
        save();
        close();
      }}
      onClose={() => {
        // Swiped or tapped away: keep what is valid, like 完成; the Page is a
        // draft until Publish either way.
        if (!settled.current && dirty && canSave) save();
        onClose();
      }}>
      {(close) => (
        <>
          {visible ? null : (
            <ThemedButton
              label={t('pageDesign.showSection', { title: isText ? t('pageDesign.block.text') : block.title })}
              icon="eye"
              variant="secondary"
              fullWidth
              onPress={() => { setBlockVisible(block.id, true); }}
            />
          )}

          {catalog.styles.length > 1 ? (
            <View className="gap-2">
              <ThemedText variant="label" tone="tertiary">{t('pageDesign.style')}</ThemedText>
              <View className="flex-row flex-wrap gap-2">
                {catalog.styles.map((option) => (
                  <ThemedChoiceChip
                    key={option}
                    label={t(`pageDesign.style.${option}`)}
                    selected={style === option}
                    onPress={() => { setStyle(option); }}
                  />
                ))}
              </View>
            </View>
          ) : null}
          {blockHasCardSize(style) ? <CardSizePicker value={size} onChange={setSize} /> : null}
          {isText ? null : (
            <ThemedTextInput
              label={t('pageDesign.sectionTitle')}
              value={title}
              maxLength={MAX_PAGE_BLOCK_TITLE_LENGTH}
              onChangeText={setTitle}
              showClear
            />
          )}

          {isText ? (
            <ThemedTextInput
              accessibilityLabel={t('pageDesign.block.text')}
              value={text}
              onChangeText={setText}
              placeholder={t('pageDesign.textPlaceholder')}
              error={textError}
              multiline
            />
          ) : (
          <View className="gap-2">
            <ThemedText variant="label" tone="tertiary">
              {`${t('pageDesign.items')} ${items.length}/${MAX_PAGE_ITEMS_PER_BLOCK}`}
            </ThemedText>
            {items.map((item) => (
              <ThemedSurface key={item.id} padded className="gap-3">
                <View className="flex-row items-end gap-1">
                  <View className="flex-1">
                    <ThemedTextInput
                      label={t('pageDesign.itemTitle')}
                      value={item.title}
                      maxLength={MAX_PAGE_ITEM_TITLE_LENGTH}
                      error={titleError(item)}
                      onChangeText={(nextTitle) => {
                        setItems((current) => current.map((candidate) => candidate.id === item.id ? { ...candidate, title: nextTitle } : candidate));
                      }}
                      showClear
                    />
                  </View>
                  <PressableScale
                    haptic="tap"
                    onPress={() => { setItems((current) => current.filter((candidate) => candidate.id !== item.id)); }}
                    accessibilityRole="button"
                    accessibilityLabel={t('pageDesign.removeItem')}
                    style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                    <SfIcon name="trash" size={15} color={c.text2} />
                  </PressableScale>
                </View>
                <ThemedTextInput
                  kind="url"
                  label={t('pageDesign.itemUrl')}
                  value={item.url ?? ''}
                  error={addressError(item.url)}
                  onChangeText={(url) => {
                    setItems((current) => current.map((candidate) => candidate.id === item.id ? { ...candidate, url } : candidate));
                  }}
                  showClear
                />
                {MEDIA_BLOCK_TYPES.has(block.type) ? (
                  <ThemedTextInput
                    kind="url"
                    label={t('pageDesign.itemMedia')}
                    value={item.media ?? ''}
                    error={addressError(item.media)}
                    onChangeText={(media) => {
                      setItems((current) => current.map((candidate) => candidate.id === item.id ? { ...candidate, media } : candidate));
                    }}
                    showClear
                  />
                ) : null}
                {block.type === 'shop' ? (
                  <ThemedTextInput
                    label={t('pageDesign.itemPrice')}
                    value={item.price ?? ''}
                    maxLength={MAX_PAGE_ITEM_PRICE_LENGTH}
                    onChangeText={(price) => {
                      setItems((current) => current.map((candidate) => candidate.id === item.id ? { ...candidate, price } : candidate));
                    }}
                    showClear
                  />
                ) : null}
              </ThemedSurface>
            ))}
            {items.length < MAX_PAGE_ITEMS_PER_BLOCK ? (
              <ThemedButton
                label={t('pageDesign.addItem')}
                variant="dottedOutline"
                fullWidth
                onPress={() => { setItems((current) => [...current, { id: uuid(), title: '' }]); }}
              />
            ) : null}
          </View>
          )}
          <PressableScale
            haptic="tap"
            onPress={() => {
              settled.current = true;
              close(() => { onRemove(block); });
            }}
            accessibilityRole="button"
            style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' }}>
            <ThemedText variant="bodyLarge" style={{ color: c.destructive, fontWeight: '600' }}>{t('pageDesign.removeShort')}</ThemedText>
          </PressableScale>
        </>
      )}
    </BottomSheet>
  );
}
