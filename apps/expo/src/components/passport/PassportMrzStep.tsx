/**
 * PassportMrzStep — typing the details by hand, or correcting a camera read.
 *
 * Date entry: user types YYYY/MM/DD (auto-formatted). Stored on the draft
 * as the MRZ-native YYMMDD because the BAC/PACE key derivation hashes that
 * 6-char string verbatim; only the displayed century comes from
 * passport/pipeline.mrzDate (expiry and birth use different rules).
 */
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { PressableScale } from '@/components/common/PressableScale';
import { ThemedButton, ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { textFont } from '@/constants/fonts';
import { useTranslation } from '@/i18n';
import { mrzDate, type MrzDateKind, type PassportMRZDraft } from '@/passport/pipeline';

/** Convert raw digit input → display `YYYY/MM/DD` (truncates >8 digits). */
function formatYyyyMmDd(digits: string): string {
  const d = digits.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 4) return d;
  if (d.length <= 6) return `${d.slice(0, 4)}/${d.slice(4)}`;
  return `${d.slice(0, 4)}/${d.slice(4, 6)}/${d.slice(6)}`;
}

/** Display `YYYY/MM/DD` → MRZ-native YYMMDD (last 6 digits). */
function toMrzYyMmDd(display: string): string {
  const digits = display.replace(/\D/g, '');
  if (digits.length !== 8) return digits.slice(-6); // partial; validator will catch
  return digits.slice(2);
}

/** MRZ YYMMDD → display `YYYY/MM/DD`. */
function fromMrzYyMmDd(mrz: string, kind: MrzDateKind): string {
  if (!/^\d{6}$/.test(mrz)) return '';
  const year = mrzDate(mrz, kind)?.getUTCFullYear() ?? 2000 + Number(mrz.slice(0, 2));
  return `${String(year)}/${mrz.slice(2, 4)}/${mrz.slice(4, 6)}`;
}

export function PassportMrzStep({
  draft,
  patch,
  onContinue,
  canScan,
  onScanPressed,
}: {
  readonly draft: PassportMRZDraft;
  readonly patch: (p: Partial<PassportMRZDraft>) => void;
  readonly onContinue: () => void;
  /** MRZ text recognition exists in this build (not in F-Droid). */
  readonly canScan: boolean;
  readonly onScanPressed: () => void;
}) {
  const { t } = useTranslation();
  return (
    <View className="gap-2.5">
      {/* F-Droid ships without ML Kit: say so instead of silently dropping the scan. */}
      {canScan ? null : (
        <ThemedText variant="bodySmall" tone="secondary">
          {t('passportSetup.details.noScanInBuild')}
        </ThemedText>
      )}
      <Field
        label={t('passportSetup.details.passportNumber')}
        value={draft.passportNumber}
        onChangeText={(v) => { patch({ passportNumber: v.toUpperCase() }); }}
        autoCapitalize="characters"
      />
      <Field
        label={t('passportSetup.details.nationality')}
        value={draft.nationalityCode}
        onChangeText={(v) => { patch({ nationalityCode: v.toUpperCase() }); }}
        autoCapitalize="characters"
        maxLength={3}
      />
      <DateField
        label={t('passportSetup.details.birthDate')}
        mrz={draft.dateOfBirth}
        kind="birth"
        onChange={(mrz) => { patch({ dateOfBirth: mrz }); }}
        placeholder="1990/01/15"
      />
      <DateField
        label={t('passportSetup.details.expiryDate')}
        mrz={draft.expiryDate}
        kind="expiry"
        onChange={(mrz) => { patch({ expiryDate: mrz }); }}
        placeholder="2030/12/31"
      />
      <View className="pt-2">
        <ThemedButton
          label={t('passportSetup.details.continue')}
          size="lg"
          fullWidth
          onPress={onContinue}
        />
      </View>
      {canScan ? (
        <PressableScale
          haptic="tap"
          onPress={onScanPressed}
          accessibilityRole="button"
          containerStyle={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center' }}
        >
          <ThemedText variant="bodySmall" tone="secondary">{t('passportSetup.details.backToScan')}</ThemedText>
        </PressableScale>
      ) : null}
    </View>
  );
}

/**
 * A YYYY/MM/DD field over an MRZ YYMMDD value. The typed text lives here: the
 * draft only holds the last 6 digits, which can't be shown back mid-typing.
 * A value set from outside (camera scan) replaces the text.
 */
function DateField({
  label,
  mrz,
  kind,
  onChange,
  placeholder,
}: {
  readonly label: string;
  readonly mrz: string;
  readonly kind: MrzDateKind;
  readonly onChange: (mrz: string) => void;
  readonly placeholder: string;
}) {
  const [text, setText] = useState(() => fromMrzYyMmDd(mrz, kind));
  const [shownMrz, setShownMrz] = useState(mrz);
  if (mrz !== shownMrz) {
    setShownMrz(mrz);
    if (toMrzYyMmDd(text) !== mrz) setText(fromMrzYyMmDd(mrz, kind));
  }
  return (
    <Field
      label={label}
      value={text}
      onChangeText={(v) => {
        const display = formatYyyyMmDd(v);
        setText(display);
        onChange(toMrzYyMmDd(display));
      }}
      placeholder={placeholder}
      keyboardType="number-pad"
      maxLength={10}
    />
  );
}

function Field({
  label,
  ...inputProps
}: {
  readonly label: string;
  readonly value: string;
  readonly onChangeText: (v: string) => void;
  readonly autoCapitalize?: 'none' | 'characters';
  readonly keyboardType?: 'default' | 'number-pad';
  readonly maxLength?: number;
  readonly placeholder?: string;
}) {
  return (
    <View className="gap-1">
      <ThemedText variant="caption" tone="secondary">{label}</ThemedText>
      <TextInput
        autoCorrect={false}
        placeholderTextColor={Colors.text3}
        className="text-text1 rounded-field bg-cardBg text-[15px]"
        style={{
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderWidth: 0.5,
          borderColor: Colors.divider,
          fontFamily: textFont(),
        }}
        {...inputProps}
      />
    </View>
  );
}
