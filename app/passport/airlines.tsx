import React, { useEffect, useState } from 'react';
import { ScrollView, View, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Card, LoadingSpinner } from '@/components/ui';
import { getAirlineStats } from '@/services/passportService';
import { AirlineStats } from '@/types/passport';
import { formatDistance } from '@/utils';
import { useSettingsStore } from '@/stores';
import { Spacing } from '@/constants';

export default function AirlineBreakdownScreen() {
  const { colors } = useTheme();
  const { settings } = useSettingsStore();
  const [airlines, setAirlines] = useState<AirlineStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAirlineStats()
      .then(setAirlines)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner fullScreen message="Loading airline stats..." />;

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ThemedText secondary>← Back</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="headline" style={{ fontWeight: '700' }}>Airline Breakdown</ThemedText>
          <View style={{ width: 60 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.scroll}>
        {airlines.length === 0 ? (
          <Card style={styles.empty}>
            <ThemedText variant="subheadline" secondary style={{ textAlign: 'center' }}>
              No flight history yet. Start tracking flights to see airline stats.
            </ThemedText>
          </Card>
        ) : (
          airlines.map((airline, idx) => (
            <Card key={airline.airline_iata} style={styles.card} padding={14}>
              <View style={styles.cardHeader}>
                <View style={styles.rank}>
                  <ThemedText variant="title2" style={{ fontWeight: '700' }}>
                    #{idx + 1}
                  </ThemedText>
                </View>
                <View style={{ flex: 1 }}>
                  <ThemedText variant="subheadline" style={{ fontWeight: '700' }}>
                    {airline.airline_name}
                  </ThemedText>
                  <ThemedText variant="mono" style={{ fontSize: 12, letterSpacing: 1 }}>
                    {airline.airline_iata}
                  </ThemedText>
                </View>
                <ThemedText variant="title2" colour={colors.accentBlue} style={{ fontWeight: '700' }}>
                  {airline.flight_count}
                </ThemedText>
              </View>

              <View style={styles.metrics}>
                <Metric
                  label="Distance"
                  value={formatDistance(airline.total_distance_km, settings.distance_unit)}
                />
                <Metric
                  label="On Time"
                  value={`${airline.on_time_percentage}%`}
                  colour={airline.on_time_percentage >= 80 ? colors.accentGreen : colors.accentAmber}
                />
                <Metric
                  label="Avg Delay"
                  value={`${airline.average_delay_minutes}m`}
                  colour={airline.average_delay_minutes > 30 ? colors.accentOrange : undefined}
                />
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </ThemedView>
  );
}

const Metric: React.FC<{ label: string; value: string; colour?: string }> = ({ label, value, colour }) => (
  <View style={styles.metric}>
    <ThemedText variant="caption" secondary>{label}</ThemedText>
    <ThemedText variant="footnote" colour={colour} style={{ fontWeight: '600' }}>{value}</ThemedText>
  </View>
);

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
  card: { gap: 10 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rank: {
    width: 36,
    alignItems: 'center',
  },
  metrics: {
    flexDirection: 'row',
    gap: 16,
    flexWrap: 'wrap',
  },
  metric: { gap: 2 },
  empty: { padding: 24, alignItems: 'center' },
});
