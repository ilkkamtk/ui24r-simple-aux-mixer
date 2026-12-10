import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMixer, useMixerSnapshot } from '@/mixer/mixer-context';
import { selectAuxes } from '@/mixer/selectors';
import { Button, ConnectionBanner, Header } from '@/ui/components';
import { colors, TOUCH_MIN } from '@/ui/theme';

export default function SelectAux() {
  const { aux: selected, selectAux } = useMixer();
  const { state } = useMixerSnapshot();
  const insets = useSafeAreaInsets();

  const auxes = selectAuxes(state);

  const choose = (aux: number) => {
    selectAux(aux);
    // Palaa kanavalistaan riippumatta siitä, tultiinko tänne asetuksista vai ensikäynnistyksestä.
    router.dismissTo('/');
  };

  return (
    <View style={styles.screen}>
      <Header
        title="Valitse monitori"
        right={<Button small label="Asetukset" onPress={() => router.push('/asetukset')} />}
      />
      <ConnectionBanner />
      <FlatList
        data={auxes}
        keyExtractor={(a) => String(a.aux)}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 16 }]}
        ListHeaderComponent={
          auxes.length > 0 ? <Text style={styles.hint}>Mihin monitoriin sinun säätösi menevät?</Text> : undefined
        }
        ListEmptyComponent={<Text style={styles.empty}>Odotetaan mikserin tietoja…</Text>}
        renderItem={({ item }) => {
          const isSelected = selected === item.aux || (item.stereo && selected === item.aux + 1);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              onPress={() => choose(item.aux)}
              style={({ pressed }) => [
                styles.row,
                isSelected && styles.rowSelected,
                pressed && styles.rowPressed,
              ]}>
              <Text style={styles.rowText} numberOfLines={2}>
                {item.label}
              </Text>
              {isSelected && <Text style={styles.check}>✓</Text>}
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  list: {
    padding: 16,
    gap: 10,
  },
  hint: {
    color: colors.textMuted,
    fontSize: 17,
    marginBottom: 6,
  },
  row: {
    minHeight: TOUCH_MIN + 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  rowSelected: {
    borderWidth: 2,
    borderColor: colors.accent,
  },
  rowPressed: {
    backgroundColor: colors.surfacePressed,
  },
  rowText: {
    flex: 1,
    color: colors.text,
    fontSize: 22,
    fontWeight: '600',
  },
  check: {
    color: colors.accent,
    fontSize: 24,
    fontWeight: '700',
    marginLeft: 12,
  },
  empty: {
    color: colors.textMuted,
    fontSize: 18,
    textAlign: 'center',
    marginTop: 40,
  },
});
