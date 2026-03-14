import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  View,
  StyleSheet,
  TouchableOpacity,
  Share,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useFlightPolling } from '@/hooks/useFlightPolling';
import { useTheme } from '@/hooks';
import { useSettingsStore, useFlightStore } from '@/stores';
import {
  ThemedView,
  ThemedText,
  StatusPill,
  ProgressBar,
  Card,
  LoadingSpinner,
} from '@/components/ui';
import {
  DelayCard,
  FlightTimeline,
  AircraftCard,
  WeatherCard,
} from '@/components/flight';
import { AirportWeather, InboundAircraft } from '@/types';
import { flightService } from '@/services';
import { getAirportWeather } from '@/services/weatherService';
import { formatTime, formatFlightDuration, calculateFlightProgress } from '@/utils';
import { Spacing } from '@/constants';
import * as Haptics from 'expo-haptics';

export default function FlightDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { flight, refresh } = useFlightPolling(id);
  const { deleteFlight } = useFlightStore();
  const { settings } = useSettingsStore();
  const { colors } = useTheme();

  const [depWeather, setDepWeather] = useState<AirportWeather | null>(null);
  const [arrWeather, setArrWeather] = useState<AirportWeather | null>(null);
  const [inbound, setInbound] = useState<InboundAircraft | null>(null);

  useEffect(() => {
    if (!flight) return;

    // Load weather
    getAirportWeather(flight.departure_iata).then(setDepWeather).catch(() => {});
    getAirportWeather(flight.arrival_iata).then(setArrWeather).catch(() => {});

    // Load inbound aircraft
    if (flight.tail_number) {
      flightService
        .getInboundAircraft(flight.tail_number, flight.departure_iata)
        .then(setInbound)
        .catch(() => {});
    }
  }, [flight?.id]);

  const handleDelete = () => {
    Alert.alert(
      'Remove Flight',
      `Remove ${flight?.flight_number} from your list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            if (flight) {
              await deleteFlight(flight.id);
              router.back();
            }
          },
        },
      ]
    );
  };

  const handleShare = async () => {
    if (!flight) return;
    await Share.share({
      message: `Tracking ${flight.flight_number}: ${flight.departure_iata} → ${flight.arrival_iata}. Follow along in SkyPulse!`,
    });
  };

  if (!flight) {
    return <LoadingSpinner fullScreen message="Loading flight..." />;
  }

  const use12h = settings.time_format === '12h';
  const isActive = ['boarding', 'departed', 'en_route'].includes(flight.status);
  const progress = isActive
    ? calculateFlightProgress(
        flight.actual_departure ?? flight.scheduled_departure,
        flight.estimated_arrival ?? flight.scheduled_arrival
      )
    : 0;

  const depTime = formatTime(
    flight.estimated_departure ?? flight.scheduled_departure,
    'UTC',
    use12h
  );
  const arrTime = formatTime(
    flight.estimated_arrival ?? flight.scheduled_arrival,
    'UTC',
    use12h
  );
  const duration = formatFlightDuration(flight.scheduled_departure, flight.scheduled_arrival);

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        {/* Nav bar */}
        <View style={styles.navbar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.navButton}>
            <ThemedText secondary style={styles.backArrow}>←</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="mono" style={styles.navTitle}>
            {flight.flight_number}
          </ThemedText>
          <View style={styles.navActions}>
            <TouchableOpacity onPress={handleShare} style={styles.navButton}>
              <ThemedText secondary>↑</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push(`/flight/notes/${flight.id}`)}
              style={styles.navButton}
            >
              <ThemedText secondary>📝</ThemedText>
            </TouchableOpacity>
          </View>
        </View>

        {/* Flight header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <ThemedText variant="title1" style={styles.flightNumber}>
              {flight.flight_number}
            </ThemedText>
            <ThemedText variant="footnote" secondary>
              {flight.airline_name}
            </ThemedText>
          </View>
          <StatusPill status={flight.status} delayMinutes={flight.delay_minutes} />
        </View>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero route card */}
        <Card style={styles.heroCard}>
          {/* Route */}
          <View style={styles.routeRow}>
            <View style={styles.airport}>
              <ThemedText variant="display" style={styles.iata}>
                {flight.departure_iata}
              </ThemedText>
              <ThemedText variant="subheadline" secondary numberOfLines={1}>
                {flight.departure_city}
              </ThemedText>
              <ThemedText variant="title2" style={styles.time}>
                {depTime}
              </ThemedText>
              {flight.departure_terminal && (
                <ThemedText variant="caption" secondary>
                  T{flight.departure_terminal}
                </ThemedText>
              )}
              {flight.departure_gate && (
                <ThemedText variant="footnote" colour={colors.accentBlue}>
                  Gate {flight.departure_gate}
                </ThemedText>
              )}
            </View>

            <View style={styles.middleInfo}>
              <ThemedText variant="caption" secondary>
                {duration}
              </ThemedText>
              <ThemedText style={{ fontSize: 28 }}>✈</ThemedText>
              {isActive && (
                <ThemedText variant="caption" colour={colors.accentGreen}>
                  {progress}% complete
                </ThemedText>
              )}
            </View>

            <View style={[styles.airport, styles.arrivalAirport]}>
              <ThemedText variant="display" style={styles.iata}>
                {flight.arrival_iata}
              </ThemedText>
              <ThemedText variant="subheadline" secondary numberOfLines={1}>
                {flight.arrival_city}
              </ThemedText>
              <ThemedText variant="title2" style={styles.time}>
                {arrTime}
              </ThemedText>
              {flight.arrival_terminal && (
                <ThemedText variant="caption" secondary>
                  T{flight.arrival_terminal}
                </ThemedText>
              )}
              {flight.arrival_gate && (
                <ThemedText variant="footnote" colour={colors.accentBlue}>
                  Gate {flight.arrival_gate}
                </ThemedText>
              )}
            </View>
          </View>

          {/* Progress bar */}
          {isActive && (
            <View style={styles.progressRow}>
              <ThemedText variant="mono" style={styles.iataSmall}>
                {flight.departure_iata}
              </ThemedText>
              <View style={styles.progressFill}>
                <ProgressBar
                  progress={progress}
                  colour={colors.accentBlue}
                  showAircraft
                  height={3}
                />
              </View>
              <ThemedText variant="mono" style={styles.iataSmall}>
                {flight.arrival_iata}
              </ThemedText>
            </View>
          )}

          {/* Baggage claim */}
          {flight.baggage_claim && (
            <View style={styles.baggageRow}>
              <ThemedText>🧳</ThemedText>
              <ThemedText variant="footnote" secondary>
                Baggage Carousel {flight.baggage_claim}
              </ThemedText>
            </View>
          )}
        </Card>

        {/* Delay card */}
        <DelayCard flight={flight} />

        {/* Timeline */}
        <FlightTimeline flight={flight} />

        {/* Aircraft */}
        <AircraftCard flight={flight} inbound={inbound} />

        {/* Weather */}
        <WeatherCard
          departureWeather={depWeather}
          arrivalWeather={arrWeather}
          departureIata={flight.departure_iata}
          arrivalIata={flight.arrival_iata}
        />

        {/* Flight details card */}
        <Card style={styles.detailsCard}>
          <ThemedText variant="headline" style={styles.sectionTitle}>
            Flight Details
          </ThemedText>
          {flight.seat && (
            <DetailRow label="Seat" value={flight.seat} />
          )}
          {flight.booking_ref && (
            <DetailRow label="Booking Ref" value={flight.booking_ref} mono />
          )}
          {flight.travel_reason && (
            <DetailRow
              label="Trip Type"
              value={
                flight.travel_reason.charAt(0).toUpperCase() +
                flight.travel_reason.slice(1)
              }
            />
          )}
          {flight.distance_km && (
            <DetailRow
              label="Distance"
              value={`${Math.round(flight.distance_km).toLocaleString()} km`}
            />
          )}
          {flight.taxi_out_minutes && (
            <DetailRow label="Taxi Out" value={`~${flight.taxi_out_minutes}m`} />
          )}
          {flight.is_codeshare && flight.operating_carrier && (
            <DetailRow label="Operated By" value={flight.operating_carrier} />
          )}
          <DetailRow label="Source" value={flight.source} />
        </Card>

        {/* Remove button */}
        <TouchableOpacity onPress={handleDelete} style={styles.deleteButton}>
          <ThemedText variant="subheadline" colour={colors.accentRed}>
            Remove Flight
          </ThemedText>
        </TouchableOpacity>
      </ScrollView>
    </ThemedView>
  );
}

const DetailRow: React.FC<{ label: string; value: string; mono?: boolean }> = ({
  label,
  value,
  mono,
}) => (
  <View style={styles.detailRow}>
    <ThemedText variant="subheadline" secondary style={{ flex: 1 }}>
      {label}
    </ThemedText>
    <ThemedText
      variant={mono ? 'mono' : 'subheadline'}
      style={{ fontWeight: '600', ...(mono ? { letterSpacing: 1 } : {}) }}
    >
      {value}
    </ThemedText>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: {},
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.screen,
    paddingVertical: 8,
  },
  navButton: {
    padding: 8,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
  },
  backArrow: { fontSize: 22, fontWeight: '400' },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 16, letterSpacing: 2 },
  navActions: { flexDirection: 'row', gap: 4 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: Spacing.screen,
    paddingVertical: 8,
  },
  headerLeft: { gap: 2 },
  flightNumber: {
    fontFamily: 'Courier New',
    fontWeight: '700',
    letterSpacing: 2,
  },
  scroll: { paddingBottom: 60 },
  heroCard: {
    marginHorizontal: Spacing.screen,
    marginVertical: 8,
    gap: 16,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  airport: {
    flex: 1,
    gap: 4,
  },
  arrivalAirport: {
    alignItems: 'flex-end',
  },
  iata: {
    fontFamily: 'Courier New',
    fontWeight: '700',
    letterSpacing: 3,
  },
  iataSmall: {
    fontSize: 11,
    letterSpacing: 1,
  },
  time: {
    fontWeight: '700',
    marginTop: 2,
  },
  middleInfo: {
    flex: 0.6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingTop: 4,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressFill: {
    flex: 1,
  },
  baggageRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
    padding: 10,
    borderRadius: 8,
  },
  detailsCard: {
    marginHorizontal: Spacing.screen,
    marginVertical: 6,
    gap: 12,
  },
  sectionTitle: {
    fontWeight: '700',
    marginBottom: 4,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(148, 163, 184, 0.15)',
  },
  deleteButton: {
    alignItems: 'center',
    padding: 20,
    marginBottom: 10,
  },
});
