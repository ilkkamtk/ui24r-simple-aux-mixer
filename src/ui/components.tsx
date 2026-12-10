import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMixer, useMixerSnapshot } from '@/mixer/mixer-context';
import type { LinkStatus } from '@/mixer/mixer-controller';
import { colors, TOUCH_MIN } from './theme';

const STATUS_COLOR: Record<LinkStatus, string> = {
  connected: colors.green,
  connecting: colors.yellow,
  disconnected: colors.red,
};

const STATUS_LABEL: Record<LinkStatus, string> = {
  connected: 'Yhdistetty',
  connecting: 'Yhdistetään',
  disconnected: 'Ei yhteyttä',
};

/** Yhteyden tila pienenä pallona. */
export function StatusDot() {
  const { status } = useMixerSnapshot();
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={`Yhteyden tila: ${STATUS_LABEL[status]}`}
      style={[styles.dot, { backgroundColor: STATUS_COLOR[status] }]}
    />
  );
}

/** Näytön yläpalkki: otsikko vasemmalla, oikealla valinnainen toiminto ja tilapallo. */
export function Header({ title, right }: { title: string; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
      <Text style={styles.headerTitle} numberOfLines={1} accessibilityRole="header">
        {title}
      </Text>
      {right}
      <StatusDot />
    </View>
  );
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Pieni toimintonappi (esim. otsikkopalkissa). */
  small?: boolean;
}

export function Button({ label, onPress, disabled, style, small }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={small ? 12 : undefined}
      style={({ pressed }) => [
        small ? styles.smallButton : styles.button,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}>
      <Text style={small ? styles.smallButtonText : styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

/**
 * Näytetään, kun yhteyttä ei ole: kertoo tilanteen ja antaa keskeyttää
 * uudelleenyhdistämisen tai käynnistää sen uudelleen.
 */
export function ConnectionBanner() {
  const { controller } = useMixer();
  const { status, paused, address } = useMixerSnapshot();
  if (status === 'connected') return null;

  const text = paused
    ? `Yhdistäminen keskeytetty (${address})`
    : status === 'connecting'
      ? `Yhdistetään mikseriin ${address}…`
      : `Ei yhteyttä mikseriin ${address}. Yritetään uudelleen…`;

  return (
    <View style={styles.banner}>
      <Text style={styles.bannerText}>{text}</Text>
      <Button
        label={paused ? 'Yhdistä' : 'Keskeytä'}
        onPress={() => (paused ? controller.start() : controller.stop())}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    flex: 1,
    color: colors.text,
    fontSize: 24,
    fontWeight: '700',
  },
  button: {
    minHeight: TOUCH_MIN,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  buttonText: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '600',
  },
  smallButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  smallButtonText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
  disabled: {
    opacity: 0.35,
  },
  banner: {
    margin: 16,
    marginBottom: 0,
    padding: 16,
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  bannerText: {
    color: colors.text,
    fontSize: 17,
  },
});
