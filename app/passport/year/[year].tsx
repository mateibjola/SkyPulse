import React, { useEffect, useState } from 'react';
import { ScrollView, View, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Card, LoadingSpinner } from '@/components/ui';
import { computePassportStats } from '@/services/passportService';
import { PassportStats } from '@/types/passport';
import { formatDistance, formatDuration } from '@/utils';
import { useSettingsStore } from '@/stores';
import { Spacing } from '@/constants';

export default function YearlyStatsScreen() {
  const { year } = useLocalSearchParams<{ year: string }>();
  const { colors } = useTheme();
  const { settings } = useSettingsStore();
  const [stats, setStats] = useState<PassportStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    computePassportStats(parseInt(year, 10))
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [year]);

  if (loading) return <LoadingSpinner fullScreen message={`Loading ${year} stats...`} />;

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ThemedText secondary>← Back</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="title2" style={{ fontWeight: '700' }}>{year} in Review</ThemedText>
          <View style={{ width: 60 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Hero */}
        <View
          style={[
            styles.heroCard,
            { backgroundColor: colors.accentBlue },
          ]}
        >
          <ThemedText variant="display" colour="#fff" style={styles.heroYear}>
            {year}
          </ThemedText>
          <ThemedText variant="title2" colour="rgba(255,255,255,0.8)">
            Year in Review
          </ThemedText>
        </View>

        {/* Stats */}
        <View style={styles.statsGrid}>
          <StatCard
            icon="✈️"
            label="Flights"
            value={(stats?.total_flights ?? 0).toString()}
            colour={colors.accentBlue}
          />
          <StatCard
            icon="🌍"
            label="Distance"
            value={formatDistance(stats?.total_distance_km ?? 0, settings.distance_unit)}
            colour={colors.accentGreen}
          />
          <StatCard
            icon="⏱️"
            label="In the Air"
            value={formatDuration(stats?.total_airborne_minutes ?? 0)}
            colour={colors.accentPurple}
          />
          <StatCard
            icon="✅"
            label="On Time"
            value={`${stats?.on_time_percentage ?? 100}%`}
            colour={colors.accentGreen}
          />
        </View>

        {/* Highlights */}
        {stats?.worst_delay && (
          <Card style={styles.highlightCard}>
            <ThemedText variant="subheadline" style={{ fontWeight: '600', marginBottom: 4 }}>
              ⏳ Worst Delay
            </ThemedText>
            <ThemedText variant="footnote" secondary>
              {stats.worst_delay.flight_number} — {Math.round(stats.worst_delay.delay_minutes / 60)}h {stats.worst_delay.delay_minutes % 60}m
            </ThemedText>
          </Card>
        )}

        {stats?.most_frequent_airline && (
          <Card style={styles.highlightCard}>
            <ThemedText variant="subheadline" style={{ fontWeight: '600', marginBottom: 4 }}>
              🏢 Top Airline
            </ThemedText>
            <ThemedText variant="footnote" secondary>
              {stats.most_frequent_airline.airline_name} — {stats.most_frequent_airline.count} flights
            </ThemedText>
          </Card>
        )}

        {stats?.most_frequent_route && (
          <Card style={styles.highlightCard}>
            <ThemedText variant="subheadline" style={{ fontWeight: '600', marginBottom: 4 }}>
              🗺️ Most Flown Route
            </ThemedText>
            <ThemedText variant="footnote" secondary>
              {stats.most_frequent_route.departure_iata} → {stats.most_frequent_route.arrival_iata} — {stats.most_frequent_route.count} times
            </ThemedText>
          </Card>
        )}

        <Card style={styles.carbonCard}>
          <ThemedText variant="subheadline" style={{ fontWeight: '600', marginBottom: 4 }}>
            🌱 Carbon Footprint
          </ThemedText>
          <ThemedText variant="footnote" secondary>
            ~{(stats?.carbon_footprint_kg ?? 0).toLocaleString()} kg CO₂ this year
          </ThemedText>
        </Card>
      </ScrollView>
    </ThemedView>
  );
}

const StatCard: React.FC<{ icon: string; label: string; value: string; colour: string }> = ({
  icon, label, value, colour
}) => (
  <Card style={styles.statCard} padding={14}>
    <ThemedText style={{ fontSize: 24 }}>{icon}</ThemedText>
    <ThemedText variant="title2" colour={colour} style={{ fontWeight: '700' }}>{value}</ThemedText>
    <ThemedText variant="caption" secondary>{label}</ThemedText>
  </Card>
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
  scroll: { paddingBottom: 60 },
  heroCard: {
    margin: Spacing.screen,
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    gap: 8,
  },
  heroYear: { fontWeight: '900' },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: Spacing.screen,
    gap: 12,
    marginBottom: 16,
  },
  statCard: { flex: 1, minWidth: '45%', gap: 4 },
  highlightCard: {
    marginHorizontal: Spacing.screen,
    marginBottom: 10,
  },
  carbonCard: {
    marginHorizontal: Spacing.screen,
    marginBottom: 20,
  },
});
