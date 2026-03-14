import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Card, LoadingSpinner } from '@/components/ui';
import { WeatherCard } from '@/components/flight';
import { getAirportWeather } from '@/services/weatherService';
import { getAirportDelays } from '@/services/aeroApiService';
import { AirportWeather } from '@/types';
import { Spacing } from '@/constants';

export default function AirportDetailScreen() {
  const { iata } = useLocalSearchParams<{ iata: string }>();
  const { colors } = useTheme();
  const [weather, setWeather] = useState<AirportWeather | null>(null);
  const [delays, setDelays] = useState<{ general_delay_minutes: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [w, d] = await Promise.all([
          getAirportWeather(iata),
          getAirportDelays(iata),
        ]);
        setWeather(w);
        setDelays(d);
      } catch {
        // fail silently
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [iata]);

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ThemedText secondary>← Back</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="title2" style={[styles.iata, { color: colors.textPrimary }]}>
            {iata}
          </ThemedText>
          <View style={{ width: 60 }} />
        </View>
      </SafeAreaView>

      {loading ? (
        <LoadingSpinner fullScreen message={`Loading ${iata} data...`} />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {delays && delays.general_delay_minutes > 0 && (
            <Card
              style={[styles.delayBanner, { borderLeftColor: colors.accentAmber, borderLeftWidth: 4 }]}
            >
              <ThemedText variant="subheadline" colour={colors.accentAmber} style={{ fontWeight: '700' }}>
                Airport Delay: {delays.general_delay_minutes} min
              </ThemedText>
              <ThemedText variant="footnote" secondary>
                Average ground delay program in effect
              </ThemedText>
            </Card>
          )}

          <WeatherCard
            departureWeather={weather}
            arrivalWeather={null}
            departureIata={iata}
            arrivalIata=""
          />

          <Card style={styles.infoCard}>
            <ThemedText variant="headline" style={{ fontWeight: '700', marginBottom: 12 }}>
              Airport Info
            </ThemedText>
            <ThemedText variant="footnote" secondary>
              Live departure and arrival boards, runway info, and terminal maps require
              an active airport database integration.
            </ThemedText>
          </Card>
        </ScrollView>
      )}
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
  iata: {
    fontFamily: 'Courier New',
    fontWeight: '700',
    letterSpacing: 4,
    fontSize: 22,
  },
  scroll: {
    padding: Spacing.screen,
    gap: 12,
    paddingBottom: 40,
  },
  delayBanner: { marginBottom: 4 },
  infoCard: {},
});
