import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useFriendsStore } from '@/stores';
import { useTheme } from '@/hooks';
import { useCountdown } from '@/hooks/useCountdown';
import { ThemedView, ThemedText, StatusPill, ProgressBar, Card } from '@/components/ui';
import { calculateFlightProgress } from '@/utils';
import { Spacing } from '@/constants';

export default function PickupTimerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, isDark } = useTheme();
  const { friendFlights } = useFriendsStore();

  const ff = friendFlights.find((f) => f.flight_id === id);
  const { countdown, isPast } = useCountdown(ff?.estimated_arrival ?? ff?.scheduled_departure ?? null);

  const progress = ff
    ? calculateFlightProgress(ff.scheduled_departure, ff.estimated_arrival ?? ff.scheduled_departure)
    : 0;

  if (!ff) {
    return (
      <ThemedView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ThemedText secondary>Flight not found</ThemedText>
      </ThemedView>
    );
  }

  const isLanding = ['landed', 'arrived', 'en_route'].includes(ff.status);

  return (
    <ThemedView style={[styles.container, { backgroundColor: isDark ? '#0A0E1A' : '#FFFFFF' }]}>
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ThemedText secondary>← Back</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="headline" style={{ fontWeight: '700' }}>
            Pickup Mode
          </ThemedText>
          <View style={{ width: 60 }} />
        </View>

        <View style={styles.content}>
          {/* Friend name */}
          <View style={styles.friendInfo}>
            <View style={styles.avatar}>
              <ThemedText style={styles.avatarText}>
                {ff.friend_name.charAt(0).toUpperCase()}
              </ThemedText>
            </View>
            <ThemedText variant="title2" style={{ fontWeight: '700' }}>
              {ff.friend_name}
            </ThemedText>
            <ThemedText variant="mono" secondary style={{ letterSpacing: 2 }}>
              {ff.flight_number}
            </ThemedText>
          </View>

          {/* Status pill */}
          <StatusPill status={ff.status as any} delayMinutes={ff.delay_minutes} />

          {/* Route */}
          <View style={styles.routeRow}>
            <ThemedText variant="display" style={styles.iata}>{ff.departure_iata}</ThemedText>
            <ThemedText style={{ fontSize: 28 }}>✈</ThemedText>
            <ThemedText variant="display" style={styles.iata}>{ff.arrival_iata}</ThemedText>
          </View>

          {/* Progress */}
          {isLanding && (
            <View style={styles.progressSection}>
              <ProgressBar progress={progress} colour={colors.accentBlue} height={6} showAircraft />
            </View>
          )}

          {/* Countdown */}
          <View style={styles.countdown}>
            <ThemedText variant="caption" secondary style={{ letterSpacing: 1, textTransform: 'uppercase' }}>
              {isPast ? 'Landed' : isLanding ? 'ETA' : 'Departing in'}
            </ThemedText>
            <ThemedText
              style={[
                styles.countdownNumber,
                { color: isPast ? colors.accentGreen : colors.textPrimary },
              ]}
            >
              {isPast ? '✓ Arrived' : countdown}
            </ThemedText>
          </View>

          {/* Gate info */}
          {ff.arrival_gate && (
            <Card style={styles.gateCard}>
              <ThemedText variant="subheadline" secondary>
                Arriving at
              </ThemedText>
              <ThemedText variant="display" style={[styles.gateNumber, { color: colors.accentBlue }]}>
                Gate {ff.arrival_gate}
              </ThemedText>
            </Card>
          )}

          {/* Pickup tip */}
          <Card style={styles.tipCard}>
            <View style={styles.tipRow}>
              <ThemedText style={{ fontSize: 20 }}>🚗</ThemedText>
              <ThemedText variant="footnote" secondary style={{ flex: 1, lineHeight: 18 }}>
                Leave for the airport considering current traffic. Add 15–20 min for
                baggage claim wait.
              </ThemedText>
            </View>
          </Card>
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.screen,
    paddingVertical: 12,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: Spacing.screen,
    paddingBottom: 40,
    gap: 24,
  },
  friendInfo: {
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  avatarText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 28,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  iata: {
    fontFamily: 'Courier New',
    fontWeight: '900',
    letterSpacing: 4,
  },
  progressSection: {
    width: '100%',
  },
  countdown: {
    alignItems: 'center',
    gap: 4,
  },
  countdownNumber: {
    fontSize: 64,
    fontWeight: '900',
    fontFamily: 'Courier New',
    letterSpacing: -2,
  },
  gateCard: {
    alignItems: 'center',
    padding: 20,
    width: '100%',
  },
  gateNumber: {
    fontSize: 48,
    fontWeight: '900',
    fontFamily: 'Courier New',
  },
  tipCard: {
    width: '100%',
  },
  tipRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
});
