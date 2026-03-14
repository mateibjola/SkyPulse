import React, { useState, useEffect } from 'react';
import {
  ScrollView,
  View,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Card, LoadingSpinner } from '@/components/ui';
import { computePassportStats } from '@/services/passportService';
import { PassportStats } from '@/types/passport';
import { formatDistance, formatDuration } from '@/utils';
import { useSettingsStore } from '@/stores';
import { Spacing } from '@/constants';

interface StatCardProps {
  icon: string;
  label: string;
  value: string;
  sub?: string;
  accent?: string;
}

const StatCard: React.FC<StatCardProps> = ({ icon, label, value, sub, accent }) => {
  const { colors } = useTheme();
  return (
    <Card style={styles.statCard} padding={14}>
      <ThemedText style={styles.statIcon}>{icon}</ThemedText>
      <ThemedText
        variant="title1"
        colour={accent}
        style={styles.statValue}
      >
        {value}
      </ThemedText>
      <ThemedText variant="caption" secondary style={styles.statLabel}>
        {label}
      </ThemedText>
      {sub && (
        <ThemedText variant="caption" secondary style={styles.statSub}>
          {sub}
        </ThemedText>
      )}
    </Card>
  );
};

export default function PassportScreen() {
  const { colors } = useTheme();
  const { settings } = useSettingsStore();
  const [stats, setStats] = useState<PassportStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

  const loadStats = async () => {
    try {
      const data = await computePassportStats();
      setStats(data);
    } catch {
      // fail silently
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadStats();
  };

  if (loading) {
    return <LoadingSpinner fullScreen message="Computing your passport..." />;
  }

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <ThemedText variant="title1" style={styles.title}>
            Passport
          </ThemedText>
          <ThemedText variant="footnote" colour={colors.accentPurple} style={styles.badge}>
            All Time
          </ThemedText>
        </View>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accentBlue} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Hero stats grid */}
        <View style={styles.heroGrid}>
          <StatCard
            icon="✈️"
            label="Total Flights"
            value={(stats?.total_flights ?? 0).toLocaleString()}
            accent={colors.accentBlue}
          />
          <StatCard
            icon="🌍"
            label="Distance"
            value={formatDistance(stats?.total_distance_km ?? 0, settings.distance_unit)}
            accent={colors.accentGreen}
          />
        </View>

        <View style={styles.heroGrid}>
          <StatCard
            icon="⏱️"
            label="Time in Air"
            value={formatDuration(stats?.total_airborne_minutes ?? 0)}
            accent={colors.accentPurple}
          />
          <StatCard
            icon="⏳"
            label="Time Lost"
            value={formatDuration(stats?.total_delay_minutes ?? 0)}
            sub="to delays"
            accent={colors.accentAmber}
          />
        </View>

        {/* Quick stats row */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickStats}
        >
          <Card style={styles.quickStatCard} padding={12}>
            <ThemedText variant="title2" style={{ fontWeight: '700' }}>
              {stats?.unique_airports ?? 0}
            </ThemedText>
            <ThemedText variant="caption" secondary>Airports</ThemedText>
          </Card>
          <Card style={styles.quickStatCard} padding={12}>
            <ThemedText variant="title2" style={{ fontWeight: '700' }}>
              {stats?.unique_airlines ?? 0}
            </ThemedText>
            <ThemedText variant="caption" secondary>Airlines</ThemedText>
          </Card>
          <Card style={styles.quickStatCard} padding={12}>
            <ThemedText variant="title2" style={{ fontWeight: '700' }}>
              {stats?.unique_aircraft_types ?? 0}
            </ThemedText>
            <ThemedText variant="caption" secondary>Aircraft Types</ThemedText>
          </Card>
          <Card style={styles.quickStatCard} padding={12}>
            <ThemedText variant="title2" style={{ fontWeight: '700' }}>
              {stats?.on_time_percentage ?? 100}%
            </ThemedText>
            <ThemedText variant="caption" secondary>On Time</ThemedText>
          </Card>
          <Card style={styles.quickStatCard} padding={12}>
            <ThemedText variant="title2" style={{ fontWeight: '700' }}>
              {stats?.carbon_footprint_kg
                ? `${(stats.carbon_footprint_kg / 1000).toFixed(1)}t`
                : '0t'}
            </ThemedText>
            <ThemedText variant="caption" secondary>CO₂</ThemedText>
          </Card>
        </ScrollView>

        {/* Year in Review */}
        <View style={styles.section}>
          <ThemedText variant="headline" style={styles.sectionTitle}>
            Year in Review
          </ThemedText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.yearRow}>
            {years.map((year) => (
              <TouchableOpacity
                key={year}
                onPress={() => router.push(`/passport/year/${year}`)}
                activeOpacity={0.7}
              >
                <Card style={styles.yearCard} padding={16}>
                  <ThemedText variant="title2" style={{ fontWeight: '700' }}>
                    {year}
                  </ThemedText>
                  <ThemedText variant="caption" secondary>Tap to explore</ThemedText>
                </Card>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Explore sections */}
        <View style={styles.section}>
          <ThemedText variant="headline" style={styles.sectionTitle}>
            Deep Dive
          </ThemedText>

          <TouchableOpacity onPress={() => router.push('/passport/airlines')} activeOpacity={0.7}>
            <Card style={styles.deepDiveCard} padding={14}>
              <View style={styles.deepDiveRow}>
                <View>
                  <ThemedText variant="subheadline" style={{ fontWeight: '600' }}>
                    🏢 Airline Breakdown
                  </ThemedText>
                  <ThemedText variant="footnote" secondary>
                    {stats?.most_frequent_airline
                      ? `Top: ${stats.most_frequent_airline.airline_name}`
                      : 'See all airlines'}
                  </ThemedText>
                </View>
                <ThemedText secondary>›</ThemedText>
              </View>
            </Card>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push('/passport/aircraft')} activeOpacity={0.7}>
            <Card style={[styles.deepDiveCard, { marginTop: 8 }]} padding={14}>
              <View style={styles.deepDiveRow}>
                <View>
                  <ThemedText variant="subheadline" style={{ fontWeight: '600' }}>
                    ✈️ Aircraft Collection
                  </ThemedText>
                  <ThemedText variant="footnote" secondary>
                    {stats?.unique_aircraft_types ?? 0} aircraft types flown
                  </ThemedText>
                </View>
                <ThemedText secondary>›</ThemedText>
              </View>
            </Card>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push('/passport/routes')} activeOpacity={0.7}>
            <Card style={[styles.deepDiveCard, { marginTop: 8 }]} padding={14}>
              <View style={styles.deepDiveRow}>
                <View>
                  <ThemedText variant="subheadline" style={{ fontWeight: '600' }}>
                    🗺️ Route Map
                  </ThemedText>
                  <ThemedText variant="footnote" secondary>
                    {stats?.most_frequent_route
                      ? `Top: ${stats.most_frequent_route.departure_iata}→${stats.most_frequent_route.arrival_iata} (${stats.most_frequent_route.count}x)`
                      : 'Visualize your routes'}
                  </ThemedText>
                </View>
                <ThemedText secondary>›</ThemedText>
              </View>
            </Card>
          </TouchableOpacity>
        </View>

        {/* Carbon footprint */}
        <Card style={styles.carbonCard}>
          <View style={styles.carbonRow}>
            <ThemedText style={{ fontSize: 28 }}>🌱</ThemedText>
            <View style={{ flex: 1 }}>
              <ThemedText variant="subheadline" style={{ fontWeight: '600' }}>
                Carbon Footprint
              </ThemedText>
              <ThemedText variant="footnote" secondary>
                Estimated {(stats?.carbon_footprint_kg ?? 0).toLocaleString()} kg CO₂
                across all flights
              </ThemedText>
            </View>
          </View>
        </Card>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: {},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.screen,
    paddingVertical: 12,
  },
  title: { fontWeight: '700' },
  badge: {
    backgroundColor: 'rgba(167, 139, 250, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
    fontWeight: '600',
  },
  scroll: {
    paddingBottom: 100,
  },
  heroGrid: {
    flexDirection: 'row',
    marginHorizontal: Spacing.screen,
    gap: 12,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    gap: 4,
  },
  statIcon: { fontSize: 24, marginBottom: 4 },
  statValue: { fontWeight: '700' },
  statLabel: { letterSpacing: 0.3 },
  statSub: {},
  quickStats: {
    paddingHorizontal: Spacing.screen,
    gap: 10,
    marginBottom: 20,
  },
  quickStatCard: {
    minWidth: 80,
    alignItems: 'center',
    gap: 4,
  },
  section: {
    marginHorizontal: Spacing.screen,
    marginBottom: 20,
  },
  sectionTitle: {
    fontWeight: '700',
    marginBottom: 12,
  },
  yearRow: {
    gap: 10,
  },
  yearCard: {
    width: 90,
    alignItems: 'center',
    gap: 4,
  },
  deepDiveCard: {},
  deepDiveRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  carbonCard: {
    marginHorizontal: Spacing.screen,
    marginBottom: 20,
  },
  carbonRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
});
