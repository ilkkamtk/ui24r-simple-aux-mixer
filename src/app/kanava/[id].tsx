import * as Haptics from 'expo-haptics';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMixer, useMixerSnapshot } from '@/mixer/mixer-context';
import {
  auxMasterLevel,
  channelAuxLevel,
  channelName,
  formatLevel,
  MASTER_ID,
} from '@/mixer/selectors';
import { Button, Header } from '@/ui/components';
import { colors } from '@/ui/theme';

/** Yhden painalluksen muutos desibeleinä. */
const STEP_DB = 2;

export default function ChannelControl() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { controller, aux } = useMixer();
  const { state, status } = useMixerSnapshot();
  const insets = useSafeAreaInsets();

  const isMaster = id === MASTER_ID;
  const channel = Number(id);
  if (aux === null || (!isMaster && !(Number.isInteger(channel) && channel > 0))) {
    return <Redirect href="/" />;
  }

  const name = isMaster ? 'Koko monitori' : channelName(state, channel);
  // Taso tulee aina mikserin takaisin lähettämästä arvosta.
  const level = formatLevel(
    isMaster ? auxMasterLevel(state, aux) : channelAuxLevel(state, aux, channel),
  );
  const enabled = status === 'connected';

  const change = (deltaDB: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (isMaster) controller.changeAuxMasterLevel(aux, deltaDB);
    else controller.changeChannelLevel(aux, channel, deltaDB);
  };

  return (
    <View style={styles.screen}>
      <Header title={name} />
      <View style={[styles.body, { paddingBottom: insets.bottom + 16 }]}>
        <StepButton label="▲" accessibilityLabel="Nosta 2 dB" disabled={!enabled} onPress={() => change(STEP_DB)} />
        <View style={styles.levelBox} accessible accessibilityLabel={`Taso ${level}`}>
          <Text style={styles.level} adjustsFontSizeToFit numberOfLines={1}>
            {level}
          </Text>
          {!enabled && <Text style={styles.offline}>Ei yhteyttä mikseriin</Text>}
        </View>
        <StepButton label="▼" accessibilityLabel="Laske 2 dB" disabled={!enabled} onPress={() => change(-STEP_DB)} />
        <Button label="Takaisin" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </View>
    </View>
  );
}

interface StepButtonProps {
  label: string;
  accessibilityLabel: string;
  disabled: boolean;
  onPress: () => void;
}

/**
 * Iso säätönappi. Reagoi heti kosketukseen (onPressIn), ja yksi kosketus on
 * aina yksi askel: pitkä painallus ei toista säätöä.
 */
function StepButton({ label, accessibilityLabel, disabled, onPress }: StepButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPressIn={onPress}
      style={({ pressed }) => [styles.step, pressed && styles.stepPressed, disabled && styles.stepDisabled]}>
      <Text style={styles.stepText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  body: {
    flex: 1,
    padding: 16,
    gap: 16,
  },
  step: {
    flex: 1,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPressed: {
    backgroundColor: colors.surfacePressed,
  },
  stepDisabled: {
    opacity: 0.3,
  },
  stepText: {
    color: colors.text,
    fontSize: 72,
  },
  levelBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  level: {
    color: colors.text,
    fontSize: 64,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  offline: {
    color: colors.red,
    fontSize: 18,
    marginTop: 4,
  },
});
