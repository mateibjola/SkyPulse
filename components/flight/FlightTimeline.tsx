import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, ThemedText, Divider } from '@/components/ui';
import { Flight } from '@/types';
import { useTheme } from '@/hooks';
import { useSettingsStore } from '@/stores';
import { formatTime } from '@/utils';

interface TimelineEvent {
  key: string;
  icon: string;
  label: string;
  time: string | null;
  detail?: string;
  state: 'completed' | 'current' | 'upcoming';
}

interface FlightTimelineProps {
  flight: Flight;
}

export const FlightTimeline: React.FC<FlightTimelineProps> = ({ flight }) => {
  const { colors } = useTheme();
  const { settings } = useSettingsStore();
  const use12h = settings.time_format === '12h';

  const fmt = (iso: string | null) =>
    iso ? formatTime(iso, 'UTC', use12h) : '--:--';

  const getState = (eventStatus: string[]): TimelineEvent['state'] => {
    if (['arrived', 'landed', 'en_route', 'departed', 'boarding'].some((s) =>
      eventStatus.includes(flight.status) && eventStatus.includes(s)
    )) {
      return 'completed';
    }
    if (eventStatus.includes(flight.status)) return 'current';
    return 'upcoming';
  };

  const events: TimelineEvent[] = [
    {
      key: 'checkin',
      icon: '📋',
      label: 'Check-in',
      time: null,
      detail: '24h before departure',
      state: ['boarding', 'departed', 'en_route', 'landed', 'arrived'].includes(flight.status)
        ? 'completed'
        : 'upcoming',
    },
    {
      key: 'boarding',
      icon: '🚶',
      label: 'Boarding',
      time: flight.departure_gate ? `Gate ${flight.departure_gate}` : null,
      detail: flight.departure_terminal ? `Terminal ${flight.departure_terminal}` : undefined,
      state:
        flight.status === 'boarding'
          ? 'current'
          : ['departed', 'en_route', 'landed', 'arrived'].includes(flight.status)
          ? 'completed'
          : 'upcoming',
    },
    {
      key: 'departure',
      icon: '🛫',
      label: 'Departure',
      time: fmt(flight.actual_departure ?? flight.estimated_departure ?? flight.scheduled_departure),
      detail: flight.taxi_out_minutes ? `Taxi: ~${flight.taxi_out_minutes}m` : undefined,
      state:
        flight.actual_departure
          ? 'completed'
          : ['departed', 'en_route'].includes(flight.status)
          ? 'current'
          : 'upcoming',
    },
    {
      key: 'cruise',
      icon: '✈️',
      label: 'En Route',
      time: null,
      detail: flight.distance_km ? `${Math.round(flight.distance_km).toLocaleString()} km` : undefined,
      state:
        flight.status === 'en_route'
          ? 'current'
          : ['landed', 'arrived'].includes(flight.status)
          ? 'completed'
          : 'upcoming',
    },
    {
      key: 'arrival',
      icon: '🛬',
      label: 'Arrival',
      time: fmt(flight.actual_arrival ?? flight.estimated_arrival ?? flight.scheduled_arrival),
      detail: flight.arrival_gate ? `Gate ${flight.arrival_gate}` : undefined,
      state:
        flight.actual_arrival
          ? 'completed'
          : flight.status === 'landed'
          ? 'current'
          : 'upcoming',
    },
    {
      key: 'baggage',
      icon: '🧳',
      label: 'Baggage Claim',
      time: null,
      detail: flight.baggage_claim ? `Carousel ${flight.baggage_claim}` : 'Pending',
      state: flight.status === 'arrived' ? 'current' : 'upcoming',
    },
  ];

  return (
    <Card style={styles.card}>
      <ThemedText variant="headline" style={styles.title}>
        Flight Timeline
      </ThemedText>

      {events.map((event, index) => (
        <View key={event.key}>
          <View style={styles.eventRow}>
            {/* Left: indicator */}
            <View style={styles.indicator}>
              {index > 0 && (
                <View
                  style={[
                    styles.connectorLine,
                    {
                      backgroundColor:
                        events[index - 1].state === 'completed'
                          ? colors.accentGreen
                          : colors.border,
                    },
                  ]}
                />
              )}
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor:
                      event.state === 'completed'
                        ? colors.accentGreen
                        : event.state === 'current'
                        ? colors.accentBlue
                        : colors.border,
                    borderColor:
                      event.state === 'current' ? colors.accentBlue : 'transparent',
                  },
                ]}
              />
              {index < events.length - 1 && (
                <View
                  style={[
                    styles.connectorLine,
                    styles.connectorBottom,
                    {
                      backgroundColor:
                        event.state === 'completed' ? colors.accentGreen : colors.border,
                    },
                  ]}
                />
              )}
            </View>

            {/* Right: content */}
            <View
              style={[
                styles.content,
                { opacity: event.state === 'upcoming' ? 0.5 : 1 },
              ]}
            >
              <View style={styles.eventHeader}>
                <ThemedText
                  variant="subheadline"
                  colour={
                    event.state === 'current' ? colors.accentBlue : undefined
                  }
                  style={styles.label}
                >
                  {event.icon} {event.label}
                </ThemedText>
                {event.time && (
                  <ThemedText
                    variant="subheadline"
                    style={[
                      styles.time,
                      { fontFamily: 'Courier New' },
                    ]}
                  >
                    {event.time}
                  </ThemedText>
                )}
              </View>
              {event.detail && (
                <ThemedText variant="footnote" secondary>
                  {event.detail}
                </ThemedText>
              )}
            </View>
          </View>
        </View>
      ))}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 6,
  },
  title: {
    marginBottom: 16,
    fontWeight: '700',
  },
  eventRow: {
    flexDirection: 'row',
    minHeight: 52,
  },
  indicator: {
    width: 32,
    alignItems: 'center',
    position: 'relative',
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    zIndex: 1,
    marginTop: 4,
  },
  connectorLine: {
    width: 2,
    height: 20,
    position: 'absolute',
    top: -20,
    left: 15,
  },
  connectorBottom: {
    top: 16,
  },
  content: {
    flex: 1,
    paddingBottom: 16,
    paddingLeft: 8,
    gap: 2,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontWeight: '500',
  },
  time: {
    fontWeight: '600',
  },
});
