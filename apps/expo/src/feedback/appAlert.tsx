/**
 * appAlert + error-report sheet — themed replacement for `Alert.alert`.
 *
 * Why: RN's `Alert.alert` hands off to `UIAlertController` (iOS) /
 * `AlertDialog` (Android). Both are unstyled system chrome that clashes with
 * the app's tokens (the Android one is worse — grey rect, ALL-CAPS teal
 * buttons). We render our own so every popup is "ours".
 *
 * Two shapes, one queue (mirrors `confirmDialog`'s zustand-queue + Modal):
 *   • `appAlert({ title, message?, buttons? })` — info / multi-button, a
 *     bottom panel. Drop-in for the common `Alert.alert` calls.
 *   • `showError({ context, message, error?, code? })` — a bottom sheet that
 *     ABSORBS the error: shows a friendly summary, a collapsible technical
 *     trace, and a primary "Send report" action that emails the trace to
 *     err@creds.id (see `errorReport.ts`), plus "Copy details".
 *
 * For yes/no confirmations keep using `confirmDialog` — this module is for
 * acknowledgements, multi-choice prompts, and absorbed errors.
 *
 * Mount `<AppAlertOverlay />` once near the top of `_layout.tsx` (alongside
 * ToastOverlay / ConfirmDialogOverlay). Requests queue FIFO.
 */
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { create } from 'zustand';

import { PressableScale } from '@/components/common/PressableScale';
import { WindowOverlay } from '@/components/common/WindowOverlay';
import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedButton, ThemedSurface, ThemedText } from '@/components/themed';
import type { ButtonVariant } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { FeedbackSheet } from '@/feedback/FeedbackSheet';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import {
  buildErrorReport,
  copyErrorReport,
  sendErrorReport,
  type ErrorReportInput,
  type ResolvedErrorReport,
} from '@/feedback/errorReport';
import { MONO } from '@/constants/fonts';

export type AlertButtonStyle = 'default' | 'cancel' | 'destructive';

export interface AppAlertButton {
  readonly label: string;
  readonly style?: AlertButtonStyle;
  readonly onPress?: () => void;
}

interface AlertRequest {
  readonly id: number;
  readonly kind: 'info';
  readonly title: string;
  readonly message?: string;
  readonly buttons: readonly AppAlertButton[];
}

interface ErrorRequest {
  readonly id: number;
  readonly kind: 'error';
  /** Optional override; overlay falls back to the localized default. */
  readonly title?: string;
  readonly report: ResolvedErrorReport;
  readonly onClose?: () => void;
}

type Request = AlertRequest | ErrorRequest;

interface AlertStore {
  readonly queue: readonly Request[];
  readonly push: (req: Request) => void;
  readonly dismissHead: () => void;
}

let nextId = 1;

const useAlertStore = create<AlertStore>((set, get) => ({
  queue: [],
  push: (req) => { set((s) => ({ queue: [...s.queue, req] })); },
  dismissHead: () => {
    const head = get().queue[0];
    if (!head) return;
    set((s) => ({ queue: s.queue.slice(1) }));
  },
}));

export interface AppAlertOptions {
  readonly title: string;
  readonly message?: string;
  /** Defaults to a single "OK" button. */
  readonly buttons?: readonly AppAlertButton[];
}

/** Themed acknowledgement / multi-button popup. Replaces info `Alert.alert`. */
export function appAlert(opts: AppAlertOptions): void {
  useAlertStore.getState().push({
    id: nextId++,
    kind: 'info',
    title: opts.title,
    message: opts.message,
    // Empty → overlay renders a single localized "OK".
    buttons: opts.buttons ?? [],
  });
}

export interface ShowErrorOptions extends ErrorReportInput {
  /** Sheet title. Defaults to "Something went wrong". */
  readonly title?: string;
  readonly onClose?: () => void;
}

/**
 * Absorb an error into the themed report sheet instead of a native alert.
 * The sheet's primary action emails the trace to err@creds.id.
 */
export function showError(opts: ShowErrorOptions): void {
  useAlertStore.getState().push({
    id: nextId++,
    kind: 'error',
    title: opts.title,
    report: buildErrorReport(opts),
    onClose: opts.onClose,
  });
}

function variantFor(style: AlertButtonStyle | undefined, index: number): ButtonVariant {
  if (style === 'destructive') return 'destructive';
  // First button reads as the primary action.
  return index === 0 ? 'primary' : 'secondary';
}

function InfoCard({ req, onDone }: { readonly req: AlertRequest; readonly onDone: () => void }): ReactNode {
  const { t } = useTranslation();
  // The cancel button is the sheet's text action. A notice with no buttons has
  // only that action, reading OK.
  const cancel = req.buttons.find((b) => b.style === 'cancel');
  const buttons = req.buttons.filter((b) => b !== cancel);
  const leave = () => { cancel?.onPress?.(); onDone(); };
  return (
    <FeedbackSheet
      title={req.title}
      action={{ label: cancel?.label ?? t(buttons.length > 0 ? 'common.close' : 'alert.ok'), onPress: leave }}
      onDismiss={leave}>
      {req.message ? (
        <ThemedText variant="bodyMedium" tone="secondary">
          {req.message}
        </ThemedText>
      ) : null}
      {buttons.length > 0 ? (
        <View style={styles.actions}>
          {buttons.map((b, i) => (
            <ThemedButton
              key={`${b.label}-${String(i)}`}
              label={b.label}
              variant={variantFor(b.style, i)}
              fullWidth
              onPress={() => { b.onPress?.(); onDone(); }}
            />
          ))}
        </View>
      ) : null}
    </FeedbackSheet>
  );
}

function ErrorSheet({ req, onDone }: { readonly req: ErrorRequest; readonly onDone: () => void }): ReactNode {
  const { t } = useTranslation();
  const [showDetail, setShowDetail] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => { haptic('warning'); }, []);

  const onSend = async () => {
    setSending(true);
    try {
      const sent = await sendErrorReport(req.report);
      if (!sent) {
        await copyErrorReport(req.report);
        pushToast(t('error.report.mailUnavailable'), 'warning');
      }
    } finally {
      setSending(false);
      onDone();
    }
  };

  const onCopy = async () => {
    await copyErrorReport(req.report);
    pushToast(t('error.report.copied'), 'success');
  };

  const r = req.report;

  return (
    <FeedbackSheet
      title={req.title ?? t('error.report.title')}
      action={{ label: t('error.report.dismiss'), onPress: onDone }}
      onDismiss={onDone}>
      <ThemedText variant="bodyMedium" tone="secondary">
        {r.summary}
      </ThemedText>

      <PressableScale
        onPress={() => { setShowDetail((v) => !v); }}
        haptic="selection"
        accessibilityRole="button"
        accessibilityState={{ expanded: showDetail }}
        containerStyle={styles.detailToggleWrap}
        style={styles.detailToggle}
      >
        <SfIcon
          name={showDetail ? 'chevron.down' : 'chevron.right'}
          size={12}
          color={Colors.text3}
        />
        <ThemedText variant="caption" tone="secondary">
          {showDetail ? t('error.report.hideDetails') : t('error.report.showDetails')}
        </ThemedText>
      </PressableScale>

      {showDetail ? (
        <ThemedSurface variant="inset" style={styles.detailBox}>
          <ScrollView style={styles.detailScroll} nestedScrollEnabled>
            <ThemedText variant="caption" tone="secondary" style={styles.detailText}>
              {r.code ? `${r.code}\n` : ''}
              {r.detail || '(no further detail)'}
            </ThemedText>
          </ScrollView>
        </ThemedSurface>
      ) : null}

      <View style={styles.actions}>
        <ThemedButton
          label={sending ? t('error.report.opening') : t('error.report.sendReport')}
          variant="primary"
          fullWidth
          loading={sending}
          icon="paperplane.fill"
          onPress={() => { void onSend(); }}
        />
        <ThemedButton
          label={t('error.report.copy')}
          variant="secondary"
          fullWidth
          onPress={() => { void onCopy(); }}
        />
      </View>
    </FeedbackSheet>
  );
}

/** Mount once near the top of `_layout.tsx`. */
export function AppAlertOverlay(): ReactNode {
  const head = useAlertStore((s) => s.queue[0]);
  const dismissHead = useAlertStore((s) => s.dismissHead);

  const close = () => {
    if (head?.kind === 'error') head.onClose?.();
    dismissHead();
  };

  return (
    <WindowOverlay
      visible={head !== undefined}
      onRequestClose={close}
    >
      {head?.kind === 'error' ? (
        <ErrorSheet key={head.id} req={head} onDone={close} />
      ) : head?.kind === 'info' ? (
        <InfoCard key={head.id} req={head} onDone={close} />
      ) : null}
    </WindowOverlay>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: 10,
    paddingTop: 8,
  },
  detailToggleWrap: {
    alignSelf: 'flex-start',
  },
  detailToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
  },
  detailBox: {
    padding: 12,
  },
  detailScroll: {
    maxHeight: 180,
  },
  detailText: {
    fontFamily: MONO,
    lineHeight: 17,
  },
});
