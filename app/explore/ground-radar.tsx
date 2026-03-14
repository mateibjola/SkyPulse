import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Card } from '@/components/ui';
import { Spacing } from '@/constants';

export default function GroundRadarScreen() {
  const { colors } = useTheme();

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ThemedText secondary>← Back</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="headline" style={{ fontWeight: '700' }}>
            Ground Radar
          </ThemedText>
          <View style={{ width: 60 }} />
        </View>
      </SafeAreaView>

      <View style={styles.content}>
        <Card style={styles.placeholder}>
          <ThemedText style={styles.icon}>🗺️</ThemedText>
          <ThemedText variant="title2" style={{ fontWeight: '700', marginBottom: 8 }}>
            Ground Radar
          </ThemedText>
          <ThemedText variant="body" secondary style={{ textAlign: 'center', lineHeight: 22 }}>
            Airport ground radar shows aircraft on taxiways and runways in real-time.
            Activates automatically when you're within 2km of a tracked airport.
          </ThemedText>
          <ThemedText variant="footnote" secondary style={{ marginTop: 12, textAlign: 'center' }}>
            MapLibre GL integration required for full functionality.
            This feature uses vector tiles with custom airport layouts.
          </ThemedText>
        </Card>
      </View>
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
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.screen,
  },
  placeholder: {
    alignItems: 'center',
    padding: 32,
    gap: 8,
  },
  icon: { fontSize: 48, marginBottom: 8 },
});
