import React from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useSettingsStore } from '@/stores';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Card } from '@/components/ui';
import { Spacing } from '@/constants';

type Theme = 'light' | 'dark' | 'system';
type MapStyle = 'standard' | 'satellite' | 'dark';

export default function AppearanceScreen() {
  const { colors } = useTheme();
  const { settings, updateSettings } = useSettingsStore();

  const THEMES: { key: Theme; label: string; icon: string }[] = [
    { key: 'light', label: 'Light', icon: '☀️' },
    { key: 'dark', label: 'Dark', icon: '🌙' },
    { key: 'system', label: 'System', icon: '📱' },
  ];

  const MAP_STYLES: { key: MapStyle; label: string; icon: string }[] = [
    { key: 'standard', label: 'Standard', icon: '🗺️' },
    { key: 'satellite', label: 'Satellite', icon: '🛰️' },
    { key: 'dark', label: 'Dark', icon: '🌑' },
  ];

  const ACCENT_COLOURS = [
    '#0066FF', '#3B82F6', '#22C55E', '#F59E0B',
    '#EF4444', '#A78BFA', '#EC4899', '#F97316',
  ];

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ThemedText secondary>← Back</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="headline" style={{ fontWeight: '700' }}>Appearance</ThemedText>
          <View style={{ width: 60 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Theme */}
        <View style={styles.section}>
          <ThemedText variant="footnote" secondary style={styles.sectionTitle}>THEME</ThemedText>
          <View style={styles.optionRow}>
            {THEMES.map((t) => (
              <TouchableOpacity
                key={t.key}
                onPress={() => updateSettings({ theme: t.key })}
                activeOpacity={0.7}
              >
                <Card
                  style={[
                    styles.optionCard,
                    settings.theme === t.key && {
                      borderColor: colors.accentBlue,
                      borderWidth: 2,
                    },
                  ]}
                  padding={16}
                >
                  <ThemedText style={styles.optionIcon}>{t.icon}</ThemedText>
                  <ThemedText
                    variant="subheadline"
                    colour={settings.theme === t.key ? colors.accentBlue : undefined}
                    style={{ fontWeight: '600' }}
                  >
                    {t.label}
                  </ThemedText>
                </Card>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Accent colour */}
        <View style={styles.section}>
          <ThemedText variant="footnote" secondary style={styles.sectionTitle}>
            ACCENT COLOUR
          </ThemedText>
          <Card style={styles.colourCard} padding={16}>
            <View style={styles.colourGrid}>
              {ACCENT_COLOURS.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => updateSettings({ accent_colour: c })}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.colourDot,
                      { backgroundColor: c },
                      settings.accent_colour === c && styles.colourDotSelected,
                    ]}
                  >
                    {settings.accent_colour === c && (
                      <ThemedText colour="#fff" style={{ fontSize: 14 }}>✓</ThemedText>
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </Card>
        </View>

        {/* Map style */}
        <View style={styles.section}>
          <ThemedText variant="footnote" secondary style={styles.sectionTitle}>MAP STYLE</ThemedText>
          <View style={styles.optionRow}>
            {MAP_STYLES.map((m) => (
              <TouchableOpacity
                key={m.key}
                onPress={() => updateSettings({ map_style: m.key })}
                activeOpacity={0.7}
              >
                <Card
                  style={[
                    styles.optionCard,
                    settings.map_style === m.key && {
                      borderColor: colors.accentBlue,
                      borderWidth: 2,
                    },
                  ]}
                  padding={16}
                >
                  <ThemedText style={styles.optionIcon}>{m.icon}</ThemedText>
                  <ThemedText
                    variant="subheadline"
                    colour={settings.map_style === m.key ? colors.accentBlue : undefined}
                    style={{ fontWeight: '600' }}
                  >
                    {m.label}
                  </ThemedText>
                </Card>
              </TouchableOpacity>
            ))}
          </View>
        </View>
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
    gap: 24,
    paddingBottom: 40,
  },
  section: { gap: 8 },
  sectionTitle: {
    fontWeight: '600',
    letterSpacing: 0.5,
    marginLeft: 2,
  },
  optionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  optionCard: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
    minWidth: 90,
  },
  optionIcon: { fontSize: 28 },
  colourCard: {},
  colourGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  colourDot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colourDotSelected: {
    transform: [{ scale: 1.1 }],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
});
