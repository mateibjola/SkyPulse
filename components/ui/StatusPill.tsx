import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ThemedText } from './ThemedText';
import { FlightStatus } from '@/types';
import { FLIGHT_STATUS_COLOURS, FLIGHT_STATUS_LABELS } from '@/constants';
import { formatDelay } from '@/utils';

interface StatusPillProps {
  status: FlightStatus;
  delayMinutes?: number;
  compact?: boolean;
}

export const StatusPill: React.FC<StatusPillProps> = ({
  status,
  delayMinutes = 0,
  compact = false,
}) => {
  const colour = FLIGHT_STATUS_COLOURS[status];
  const label = FLIGHT_STATUS_LABELS[status];

  const showDelay = delayMinutes > 15 && !['cancelled', 'diverted'].includes(status);
  const displayText = showDelay ? `${label} · ${formatDelay(delayMinutes)}` : label;

  return (
    <View
      style={[
        styles.pill,
        compact && styles.compact,
        { backgroundColor: `${colour}22`, borderColor: `${colour}44` },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: colour }]} />
      <ThemedText
        variant={compact ? 'caption' : 'footnote'}
        colour={colour}
        style={styles.text}
      >
        {displayText}
      </ThemedText>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    alignSelf: 'flex-start',
    gap: 4,
  },
  compact: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontWeight: '600',
  },
});
