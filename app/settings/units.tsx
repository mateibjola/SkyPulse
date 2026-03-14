import React from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useSettingsStore } from '@/stores';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Card } from '@/components/ui';
import { Spacing } from '@/constants';

type OptionGroup<T extends string> = { key: T; label: string };

function OptionPicker<T extends string>({
  title,
  options,
  value,
  onChange,
}: {
  title: string;
  options: OptionGroup<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.group}>
      <ThemedText variant="footnote" secondary style={styles.groupTitle}>{title}</ThemedText>
      <Card style={styles.optionCard} padding={4}>
        <View style={styles.optionRow}>
          {options.map((opt) => (
            <TouchableOpacity
              key={opt.key}
              onPress={() => onChange(opt.key)}
              style={[
                styles.option,
                value === opt.key && { backgroundColor: colors.accentBlue },
              ]}
              activeOpacity={0.7}
            >
              <ThemedText
                variant="subheadline"
                colour={value === opt.key ? '#fff' : colors.textSecondary}
                style={{ fontWeight: value === opt.key ? '700' : '400' }}
              >
                {opt.label}
              </ThemedText>
            </TouchableOpacity>
          ))}
        </View>
      </Card>
    </View>
  );
}

export default function UnitsScreen() {
  const { settings, updateSettings } = useSettingsStore();

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ThemedText secondary>← Back</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="headline" style={{ fontWeight: '700' }}>Units</ThemedText>
          <View style={{ width: 60 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.scroll}>
        <OptionPicker
          title="DISTANCE"
          options={[{ key: 'km', label: 'Kilometres (km)' }, { key: 'mi', label: 'Miles (mi)' }]}
          value={settings.distance_unit}
          onChange={(v) => updateSettings({ distance_unit: v })}
        />

        <OptionPicker
          title="TEMPERATURE"
          options={[{ key: 'C', label: '°C (Celsius)' }, { key: 'F', label: '°F (Fahrenheit)' }]}
          value={settings.temperature_unit}
          onChange={(v) => updateSettings({ temperature_unit: v })}
        />

        <OptionPicker
          title="TIME FORMAT"
          options={[{ key: '12h', label: '12-hour (AM/PM)' }, { key: '24h', label: '24-hour' }]}
          value={settings.time_format}
          onChange={(v) => updateSettings({ time_format: v })}
        />

        <OptionPicker
          title="SPEED"
          options={[
            { key: 'kts', label: 'Knots (kts)' },
            { key: 'kmh', label: 'km/h' },
            { key: 'mph', label: 'mph' },
          ]}
          value={settings.speed_unit}
          onChange={(v) => updateSettings({ speed_unit: v })}
        />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: {},
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.screen,
    paddingVertical: 12,
  },
  scroll: {
    padding: Spacing.screen,
    gap: 20,
    paddingBottom: 40,
  },
  group: { gap: 8 },
  groupTitle: {
    fontWeight: '600',
    letterSpacing: 0.5,
    marginLeft: 2,
  },
  optionCard: { overflow: 'hidden' },
  optionRow: {
    flexDirection: 'column',
  },
  option: {
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
});
