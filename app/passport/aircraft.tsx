import React, { useEffect, useState } from 'react';
import { ScrollView, View, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Card, LoadingSpinner } from '@/components/ui';
import { getAircraftCollection } from '@/services/passportService';
import { AircraftCollectionItem } from '@/types/passport';
import { Spacing } from '@/constants';

export default function AircraftCollectionScreen() {
  const { colors } = useTheme();
  const [collection, setCollection] = useState<AircraftCollectionItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAircraftCollection()
      .then(setCollection)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner fullScreen message="Loading your fleet..." />;

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ThemedText secondary>← Back</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="headline" style={{ fontWeight: '700' }}>
            Aircraft Collection
          </ThemedText>
          <ThemedText variant="footnote" secondary>
            {collection.length} types
          </ThemedText>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.scroll}>
        {collection.length === 0 ? (
          <Card style={styles.empty}>
            <ThemedText style={{ fontSize: 48, marginBottom: 8 }}>✈️</ThemedText>
            <ThemedText variant="subheadline" secondary style={{ textAlign: 'center' }}>
              Your aircraft collection is empty. Start tracking flights to build it!
            </ThemedText>
          </Card>
        ) : (
          collection.map((ac) => (
            <Card key={ac.aircraft_type} style={styles.aircraftCard} padding={14}>
              <View style={styles.aircraftHeader}>
                <View style={[styles.typeChip, { backgroundColor: `${colors.accentBlue}22` }]}>
                  <ThemedText
                    variant="mono"
                    colour={colors.accentBlue}
                    style={{ fontSize: 14, fontWeight: '700' }}
                  >
                    {ac.aircraft_type}
                  </ThemedText>
                </View>
                <View style={styles.countBadge}>
                  <ThemedText variant="title2" colour={colors.accentBlue} style={{ fontWeight: '700' }}>
                    {ac.flight_count}
                  </ThemedText>
                  <ThemedText variant="caption" secondary>flights</ThemedText>
                </View>
              </View>

              {ac.aircraft_name && (
                <ThemedText variant="subheadline" style={{ fontWeight: '600' }}>
                  {ac.aircraft_name}
                </ThemedText>
              )}

              <View style={styles.dates}>
                <ThemedText variant="caption" secondary>
                  First: {ac.oldest_flight_date.split('T')[0]}
                </ThemedText>
                <ThemedText variant="caption" secondary>
                  Latest: {ac.newest_flight_date.split('T')[0]}
                </ThemedText>
              </View>
            </Card>
          ))
        )}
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
    gap: 10,
    paddingBottom: 40,
  },
  aircraftCard: { gap: 8 },
  aircraftHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  typeChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  countBadge: {
    alignItems: 'flex-end',
    gap: 0,
  },
  dates: {
    flexDirection: 'row',
    gap: 16,
  },
  empty: {
    padding: 32,
    alignItems: 'center',
    gap: 8,
  },
});
