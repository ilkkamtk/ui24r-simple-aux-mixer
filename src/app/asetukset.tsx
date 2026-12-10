import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMixer, useMixerSnapshot } from '@/mixer/mixer-context';
import { auxTitle } from '@/mixer/selectors';
import { Button, Header } from '@/ui/components';
import { colors, TOUCH_MIN } from '@/ui/theme';

/** Siistii käyttäjän syötteen: "ws://10.10.1.1/" → "10.10.1.1". Portti säilyy. */
function normalizeAddress(input: string): string {
  return input.trim().replace(/^wss?:\/\//i, '').replace(/\/+$/, '');
}

function isValidAddress(address: string): boolean {
  // osoite tai osoite:portti, ei välilyöntejä eikä polkua
  return /^[^\s/:]+(:\d{1,5})?$/.test(address);
}

export default function SettingsScreen() {
  const { controller, aux, changeAddress } = useMixer();
  const { address, status, paused, state } = useMixerSnapshot();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(address);

  const normalized = normalizeAddress(draft);
  const valid = isValidAddress(normalized);
  const changed = normalized !== address;

  const statusText = paused
    ? 'Yhdistäminen keskeytetty'
    : status === 'connected'
      ? 'Yhdistetty'
      : status === 'connecting'
        ? 'Yhdistetään…'
        : 'Ei yhteyttä – yritetään uudelleen';

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header title="Asetukset" right={<Button small label="Valmis" onPress={() => router.back()} />} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled">
        <Text style={styles.sectionTitle}>Monitori</Text>
        <Text style={styles.value}>{aux === null ? 'Ei valittu' : auxTitle(state, aux)}</Text>
        <Button label="Vaihda monitori" onPress={() => router.push('/valitse-aux')} />

        <Text style={styles.sectionTitle}>Mikserin osoite</Text>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="10.10.1.1"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'url'}
          returnKeyType="done"
          onSubmitEditing={() => valid && changed && changeAddress(normalized)}
          style={styles.input}
          accessibilityLabel="Mikserin osoite"
        />
        <Text style={styles.help}>
          Ui24R:n oma WLAN: 10.10.1.1. Portin voi antaa muodossa osoite:portti, esim. 192.168.1.20:8080.
        </Text>
        {!valid && <Text style={styles.error}>Tarkista osoite.</Text>}
        <Button label="Tallenna osoite" disabled={!valid || !changed} onPress={() => changeAddress(normalized)} />

        <Text style={styles.sectionTitle}>Yhteys</Text>
        <View style={styles.statusRow}>
          <Text style={styles.value}>{statusText}</Text>
        </View>
        <Button
          label={paused ? 'Yhdistä' : 'Keskeytä yhdistäminen'}
          onPress={() => (paused ? controller.start() : controller.stop())}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    gap: 12,
  },
  sectionTitle: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginTop: 16,
  },
  value: {
    color: colors.text,
    fontSize: 20,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    minHeight: TOUCH_MIN,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 22,
    paddingHorizontal: 16,
  },
  help: {
    color: colors.textMuted,
    fontSize: 15,
  },
  error: {
    color: colors.red,
    fontSize: 16,
  },
});
