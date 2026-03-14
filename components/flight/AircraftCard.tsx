import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, ThemedText } from '@/components/ui';
import { Flight, InboundAircraft } from '@/types';

interface AircraftCardProps {
  flight: Flight;
  inbound?: InboundAircraft | null;
}

export const AircraftCard: React.FC<AircraftCardProps> = ({ flight, inbound }) => {
  if (!flight.tail_number && !flight.aircraft_type) return null;

  return (
    <Card style={styles.card}>
      <ThemedText variant="headline" style={styles.title}>
        Aircraft
      </ThemedText>

      <View style={styles.grid}>
        {flight.tail_number && (
          <View style={styles.item}>
            <ThemedText variant="caption" secondary>Registration</ThemedText>
            <ThemedText variant="mono" style={styles.mono}>
              {flight.tail_number}
            </ThemedText>
          </View>
        )}

        {flight.aircraft_type && (
          <View style={styles.item}>
            <ThemedText variant="caption" secondary>Type</ThemedText>
            <ThemedText variant="subheadline" style={{ fontWeight: '600' }}>
              {flight.aircraft_type}
            </ThemedText>
          </View>
        )}

        {flight.aircraft_name && (
          <View style={styles.item}>
            <ThemedText variant="caption" secondary>Name</ThemedText>
            <ThemedText variant="subheadline">{flight.aircraft_name}</ThemedText>
          </View>
        )}

        {flight.aircraft_age_years != null && (
          <View style={styles.item}>
            <ThemedText variant="caption" secondary>Age</ThemedText>
            <ThemedText variant="subheadline">
              {flight.aircraft_age_years.toFixed(1)} years
            </ThemedText>
          </View>
        )}
      </View>

      {inbound && inbound.previous_legs.length > 0 && (
        <View style={styles.inboundSection}>
          <ThemedText variant="subheadline" style={styles.inboundTitle}>
            ✈ 25-Hour Aircraft History
          </ThemedText>

          {inbound.previous_legs.map((leg, idx) => (
            <View key={idx} style={styles.legRow}>
              <ThemedText variant="mono" style={styles.legFlight}>
                {leg.flight_number}
              </ThemedText>
              <ThemedText variant="footnote" secondary>
                {leg.origin} → {leg.destination}
              </ThemedText>
              <ThemedText
                variant="caption"
                colour={
                  leg.status === 'arrived' || leg.status === 'landed'
                    ? '#22C55E'
                    : leg.delay_minutes > 0
                    ? '#F59E0B'
                    : '#94A3B8'
                }
              >
                {leg.delay_minutes > 0 ? `+${leg.delay_minutes}m` : 'On Time'}
              </ThemedText>
            </View>
          ))}
        </View>
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 6,
  },
  title: {
    marginBottom: 12,
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  item: {
    flex: 1,
    minWidth: '45%',
    gap: 2,
  },
  mono: {
    fontSize: 16,
    letterSpacing: 1,
  },
  inboundSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(148, 163, 184, 0.2)',
    gap: 8,
  },
  inboundTitle: {
    fontWeight: '600',
    marginBottom: 4,
  },
  legRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legFlight: {
    fontSize: 13,
    width: 60,
  },
});
