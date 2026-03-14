import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useFlightStore, useSettingsStore } from '@/stores';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Card } from '@/components/ui';
import { calculateConnectionRisk } from '@/utils/connectionRisk';
import { CONNECTION_RISK_COLOURS } from '@/constants';
import { Spacing } from '@/constants';

export default function ConnectionAssistantScreen() {
  const { colors } = useTheme();
  const { getUpcomingFlights } = useFlightStore();
  const { settings } = useSettingsStore();

  const upcoming = getUpcomingFlights();

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ThemedText secondary>← Back</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="headline" style={{ fontWeight: '700' }}>
            Connection Assistant
          </ThemedText>
          <View style={{ width: 60 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.scroll}>
        {upcoming.length < 2 ? (
          <Card style={styles.emptyCard}>
            <ThemedText variant="subheadline" style={{ fontWeight: '600', marginBottom: 4 }}>
              No Connections Found
            </ThemedText>
            <ThemedText variant="footnote" secondary>
              Add at least two upcoming flights to evaluate connection risk.
            </ThemedText>
          </Card>
        ) : (
          upcoming
            .slice(0, upcoming.length - 1)
            .map((leg1, idx) => {
              const leg2 = upcoming[idx + 1];
              if (leg1.arrival_iata !== leg2.departure_iata) return null;

              const risk = calculateConnectionRisk(
                leg1,
                leg2,
                settings.personal_buffer_minutes
              );
              const riskColour = CONNECTION_RISK_COLOURS[risk.level];

              return (
                <Card key={`${leg1.id}-${leg2.id}`} style={styles.connectionCard}>
                  {/* Flights */}
                  <View style={styles.legsRow}>
                    <View style={styles.leg}>
                      <ThemedText variant="mono" style={styles.legFlight}>
                        {leg1.flight_number}
                      </ThemedText>
                      <ThemedText variant="subheadline">
                        {leg1.departure_iata} → {leg1.arrival_iata}
                      </ThemedText>
                    </View>
                    <ThemedText style={styles.connector}>⇄</ThemedText>
                    <View style={[styles.leg, { alignItems: 'flex-end' }]}>
                      <ThemedText variant="mono" style={styles.legFlight}>
                        {leg2.flight_number}
                      </ThemedText>
                      <ThemedText variant="subheadline">
                        {leg2.departure_iata} → {leg2.arrival_iata}
                      </ThemedText>
                    </View>
                  </View>

                  {/* Risk indicator */}
                  <View
                    style={[
                      styles.riskBadge,
                      { backgroundColor: `${riskColour}22`, borderColor: `${riskColour}44` },
                    ]}
                  >
                    <View style={[styles.riskDot, { backgroundColor: riskColour }]} />
                    <ThemedText variant="subheadline" colour={riskColour} style={{ fontWeight: '700' }}>
                      {risk.level.charAt(0).toUpperCase() + risk.level.slice(1)}
                    </ThemedText>
                  </View>

                  {/* Details */}
                  <ThemedText variant="footnote" secondary style={{ lineHeight: 20 }}>
                    {risk.message}
                  </ThemedText>

                  {/* Stats */}
                  <View style={styles.statsRow}>
                    <StatItem label="Available" value={`${risk.available_minutes}m`} />
                    <StatItem label="Required (MCT)" value={`${risk.mct_minutes}m`} />
                    <StatItem label="Walk Time" value={`${risk.walk_time_minutes}m`} />
                    <StatItem label="Buffer" value={`${risk.buffer_minutes}m`} />
                  </View>
                </Card>
              );
            })
            .filter(Boolean)
        )}
      </ScrollView>
    </ThemedView>
  );
}

const StatItem: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.statItem}>
    <ThemedText variant="caption" secondary>{label}</ThemedText>
    <ThemedText variant="footnote" style={{ fontWeight: '600' }}>{value}</ThemedText>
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
    gap: 16,
    paddingBottom: 40,
  },
  emptyCard: { padding: 20 },
  connectionCard: { gap: 12 },
  legsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  leg: { flex: 1, gap: 2 },
  connector: { fontSize: 20, color: '#94A3B8' },
  legFlight: { fontSize: 13, letterSpacing: 1 },
  riskBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  riskDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statItem: {
    flex: 1,
    minWidth: '40%',
    gap: 2,
  },
});
