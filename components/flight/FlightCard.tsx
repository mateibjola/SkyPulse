import React from 'react';
import {
  TouchableOpacity,
  View,
  StyleSheet,
} from 'react-native';
import { router } from 'expo-router';
import { Card, ThemedText, StatusPill, ProgressBar } from '@/components/ui';
import { Flight } from '@/types';
import { useTheme, useCountdown } from '@/hooks';
import { useSettingsStore } from '@/stores';
import { formatTime, formatFlightDuration, calculateFlightProgress } from '@/utils';
import { Spacing } from '@/constants';

interface FlightCardProps {
  flight: Flight;
}

export const FlightCard: React.FC<FlightCardProps> = ({ flight }) => {
  const { colors } = useTheme();
  const { settings } = useSettingsStore();
  const { countdown } = useCountdown(
    flight.status === 'en_route' ? null : flight.estimated_departure ?? flight.scheduled_departure
  );

  const isActive = ['en_route', 'boarding', 'departed'].includes(flight.status);
  const progress = isActive
    ? calculateFlightProgress(
        flight.actual_departure ?? flight.scheduled_departure,
        flight.estimated_arrival ?? flight.scheduled_arrival
      )
    : 0;

  // Use placeholder timezone as airports table would normally provide this
  const depTz = 'UTC';
  const arrTz = 'UTC';

  const depTime = formatTime(
    flight.estimated_departure ?? flight.scheduled_departure,
    depTz,
    settings.time_format === '12h'
  );
  const arrTime = formatTime(
    flight.estimated_arrival ?? flight.scheduled_arrival,
    arrTz,
    settings.time_format === '12h'
  );
  const duration = formatFlightDuration(
    flight.scheduled_departure,
    flight.scheduled_arrival
  );

  return (
    <TouchableOpacity
      onPress={() => router.push(`/flight/${flight.id}`)}
      activeOpacity={0.7}
    >
      <Card style={styles.card}>
        {/* Header Row */}
        <View style={styles.header}>
          <View style={styles.airlineRow}>
            <ThemedText variant="headline" style={styles.flightNumber}>
              {flight.flight_number}
            </ThemedText>
            <ThemedText variant="footnote" secondary>
              {flight.airline_name}
            </ThemedText>
          </View>
          <StatusPill status={flight.status} delayMinutes={flight.delay_minutes} compact />
        </View>

        {/* Route Row */}
        <View style={styles.routeRow}>
          {/* Departure */}
          <View style={styles.airport}>
            <ThemedText variant="title1" style={styles.iata}>
              {flight.departure_iata}
            </ThemedText>
            <ThemedText variant="footnote" secondary>
              {depTime}
            </ThemedText>
            {flight.departure_gate && (
              <ThemedText variant="caption" secondary>
                Gate {flight.departure_gate}
              </ThemedText>
            )}
          </View>

          {/* Middle */}
          <View style={styles.middle}>
            <ThemedText variant="caption" secondary style={styles.duration}>
              {duration}
            </ThemedText>
            <View style={styles.routeLine}>
              <View style={[styles.dot, { backgroundColor: colors.textSecondary }]} />
              <View style={[styles.line, { backgroundColor: colors.border }]} />
              <ThemedText style={styles.planeIcon}>✈</ThemedText>
              <View style={[styles.line, { backgroundColor: colors.border }]} />
              <View style={[styles.dot, { backgroundColor: colors.textSecondary }]} />
            </View>
          </View>

          {/* Arrival */}
          <View style={[styles.airport, styles.arrivalAirport]}>
            <ThemedText variant="title1" style={styles.iata}>
              {flight.arrival_iata}
            </ThemedText>
            <ThemedText variant="footnote" secondary>
              {arrTime}
            </ThemedText>
            {flight.arrival_gate && (
              <ThemedText variant="caption" secondary>
                Gate {flight.arrival_gate}
              </ThemedText>
            )}
          </View>
        </View>

        {/* Progress bar for active flights */}
        {isActive && (
          <View style={styles.progressContainer}>
            <ProgressBar progress={progress} colour={colors.accentBlue} showAircraft />
          </View>
        )}

        {/* Countdown for upcoming flights */}
        {!isActive && ['scheduled', 'boarding'].includes(flight.status) && countdown && (
          <View style={styles.countdownRow}>
            <ThemedText variant="caption" secondary>
              Departs in
            </ThemedText>
            <ThemedText
              variant="footnote"
              colour={colours(flight.delay_minutes)}
              style={styles.countdown}
            >
              {countdown}
            </ThemedText>
          </View>
        )}
      </Card>
    </TouchableOpacity>
  );
};

const colours = (delay: number) => {
  if (delay > 60) return '#EF4444';
  if (delay > 15) return '#F59E0B';
  return '#22C55E';
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: Spacing.screen,
    marginVertical: 6,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  airlineRow: {
    gap: 2,
  },
  flightNumber: {
    fontFamily: 'Courier New',
    letterSpacing: 1,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  airport: {
    flex: 1,
    gap: 2,
  },
  arrivalAirport: {
    alignItems: 'flex-end',
  },
  iata: {
    fontFamily: 'Courier New',
    fontWeight: '700',
    letterSpacing: 2,
  },
  middle: {
    flex: 1.2,
    alignItems: 'center',
    gap: 4,
  },
  duration: {
    letterSpacing: 0.5,
  },
  routeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    gap: 2,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  line: {
    flex: 1,
    height: 1,
  },
  planeIcon: {
    fontSize: 14,
    color: '#3B82F6',
  },
  progressContainer: {
    marginTop: 12,
  },
  countdownRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
    alignItems: 'center',
  },
  countdown: {
    fontWeight: '600',
  },
});
