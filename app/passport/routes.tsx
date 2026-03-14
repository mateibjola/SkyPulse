import React, { useEffect, useState } from 'react';
import { ScrollView, View, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Card, LoadingSpinner } from '@/components/ui';
import { getRouteStats } from '@/services/passportService';
import { RouteStats } from '@/types/passport';
import { Spacing } from '@/constants';

export default function RouteMapScreen() {
  const { colors } = useTheme();
  const [routes, setRoutes] = useState<RouteStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getRouteStats()
      .then(setRoutes)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner fullScreen message="Loading routes..." />;

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ThemedText secondary>← Back</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="headline" style={{ fontWeight: '700' }}>
            Route Map
          </ThemedText>
          <ThemedText variant="footnote" secondary>
            {routes.length} routes
          </ThemedText>
        </View>
      </SafeAreaView>

      {/* Map placeholder */}
      <View style={[styles.mapPlaceholder, { backgroundColor: colors.bgSecondary }]}>
        <ThemedText style={{ fontSize: 36 }}>🗺️</ThemedText>
        <ThemedText variant="subheadline" secondary style={{ textAlign: 'center' }}>
          Interactive route map requires MapLibre GL integration.
          Great-circle arcs are rendered with thickness proportional to flight count.
        </ThemedText>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <ThemedText variant="headline" style={styles.listTitle}>
          All Routes
        </ThemedText>
        {routes.map((route, idx) => (
          <Card key={idx} style={styles.routeCard} padding={12}>
            <View style={styles.routeHeader}>
              <View style={styles.routeAirports}>
                <ThemedText variant="mono" style={styles.iata}>
                  {route.departure_iata}
                </ThemedText>
                <ThemedText secondary>→</ThemedText>
                <ThemedText variant="mono" style={styles.iata}>
                  {route.arrival_iata}
                </ThemedText>
              </View>
              <View style={[styles.countBadge, { backgroundColor: `${colors.accentBlue}22` }]}>
                <ThemedText variant="footnote" colour={colors.accentBlue} style={{ fontWeight: '700' }}>
                  {route.flight_count}x
                </ThemedText>
              </View>
            </View>

            <ThemedText variant="caption" secondary>
              {route.departure_city} → {route.arrival_city}
            </ThemedText>

            <View style={styles.routeMeta}>
              <ThemedText variant="caption" secondary>
                {route.distance_km > 0 ? `${route.distance_km.toLocaleString()} km` : '—'}
              </ThemedText>
              <ThemedText variant="caption" secondary>
                Avg delay: {route.average_delay_minutes}m
              </ThemedText>
              <ThemedText variant="caption" secondary>
                Last: {route.last_flown.split('T')[0]}
              </ThemedText>
            </View>
          </Card>
        ))}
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
  mapPlaceholder: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    padding: 24,
  },
  scroll: {
    padding: Spacing.screen,
    gap: 8,
    paddingBottom: 40,
  },
  listTitle: {
    fontWeight: '700',
    marginBottom: 4,
  },
  routeCard: { gap: 4 },
  routeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  routeAirports: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iata: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 2,
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  routeMeta: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
});
