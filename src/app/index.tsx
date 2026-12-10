import { Redirect, router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMixer, useMixerSnapshot } from '@/mixer/mixer-context';
import {
  auxMasterLevel,
  auxTitle,
  channelAuxLevel,
  formatLevel,
  MASTER_ID,
  selectChannels,
} from '@/mixer/selectors';
import { Button, ConnectionBanner, Header } from '@/ui/components';
import { colors, TOUCH_MIN } from '@/ui/theme';

interface Row {
  id: string;
  name: string;
  level: string;
}

export default function ChannelList() {
  const { ready, aux } = useMixer();
  const { state } = useMixerSnapshot();
  const insets = useSafeAreaInsets();

  if (!ready) return <View style={styles.screen} />;
  if (aux === null) return <Redirect href="/valitse-aux" />;

  const hasState = Object.keys(state).length > 0;
  const rows: Row[] = hasState
    ? [
        { id: MASTER_ID, name: 'Koko monitori', level: formatLevel(auxMasterLevel(state, aux)) },
        ...selectChannels(state).map((c) => ({
          id: String(c.channel),
          name: c.name,
          level: formatLevel(channelAuxLevel(state, aux, c.channel)),
        })),
      ]
    : [];

  return (
    <View style={styles.screen}>
      <Header
        title={`Monitori: ${hasState ? auxTitle(state, aux) : `AUX ${aux}`}`}
        right={<Button small label="Asetukset" onPress={() => router.push('/asetukset')} />}
      />
      <ConnectionBanner />
      <FlatList
        data={rows}
        keyExtractor={(row) => row.id}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 16 }]}
        ListEmptyComponent={<Text style={styles.empty}>Odotetaan mikserin tietoja…</Text>}
        renderItem={({ item, index }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, ${item.level}`}
            onPress={() => router.push({ pathname: '/kanava/[id]', params: { id: item.id } })}
            style={({ pressed }) => [
              styles.row,
              index === 0 && styles.masterRow,
              pressed && styles.rowPressed,
            ]}>
            <Text style={styles.rowName} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.rowLevel}>{item.level}</Text>
          </Pressable>
        )}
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
  row: {
    minHeight: TOUCH_MIN + 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  masterRow: {
    borderWidth: 2,
    borderColor: colors.accent,
    marginBottom: 8,
  },
  rowPressed: {
    backgroundColor: colors.surfacePressed,
  },
  rowName: {
    flex: 1,
    color: colors.text,
    fontSize: 24,
    fontWeight: '600',
  },
  rowLevel: {
    color: colors.textMuted,
    fontSize: 20,
    fontVariant: ['tabular-nums'],
    marginLeft: 12,
  },
  empty: {
    color: colors.textMuted,
    fontSize: 18,
    textAlign: 'center',
    marginTop: 40,
  },
});
