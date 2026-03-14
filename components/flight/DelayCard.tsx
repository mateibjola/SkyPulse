import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, ThemedText } from '@/components/ui';
import { Flight } from '@/types';
import { DELAY_TYPE_CONFIG } from '@/constants';
import { formatDelay } from '@/utils';

interface DelayCardProps {
  flight: Flight;
}

export const DelayCard: React.FC<DelayCardProps> = ({ flight }) => {
  if (flight.delay_minutes <= 15 && flight.status !== 'cancelled' && flight.status !== 'diverted') {
    return null;
  }

  const primaryReason = flight.delay_reasons?.[0];
  const reasonConfig = primaryReason ? DELAY_TYPE_CONFIG[primaryReason.type] : null;

  if (flight.status === 'cancelled') {
    return (
      <Card style={[styles.card, { borderLeftColor: '#EF4444', borderLeftWidth: 4 }]}>
        <View style={styles.row}>
          <ThemedText style={styles.icon}>❌</ThemedText>
          <View style={styles.content}>
            <ThemedText variant="headline" colour="#EF4444">
              Flight Cancelled
            </ThemedText>
            <ThemedText variant="footnote" secondary>
              Please contact your airline for rebooking options.
            </ThemedText>
          </View>
        </View>
      </Card>
    );
  }

  if (flight.status === 'diverted') {
    return (
      <Card style={[styles.card, { borderLeftColor: '#F97316', borderLeftWidth: 4 }]}>
        <View style={styles.row}>
          <ThemedText style={styles.icon}>⚠️</ThemedText>
          <View style={styles.content}>
            <ThemedText variant="headline" colour="#F97316">
              Flight Diverted
            </ThemedText>
            <ThemedText variant="footnote" secondary>
              Your flight has been diverted to an alternate airport.
            </ThemedText>
          </View>
        </View>
      </Card>
    );
  }

  const delayColour =
    flight.delay_minutes > 60 ? '#EF4444' :
    flight.delay_minutes > 30 ? '#F97316' :
    '#F59E0B';

  return (
    <Card style={[styles.card, { borderLeftColor: delayColour, borderLeftWidth: 4 }]}>
      <View style={styles.header}>
        <ThemedText variant="headline" colour={delayColour}>
          {formatDelay(flight.delay_minutes)} Delay
        </ThemedText>
        <ThemedText variant="caption" colour="#A78BFA" style={styles.aiLabel}>
          AI Predicted
        </ThemedText>
      </View>

      {primaryReason && reasonConfig && (
        <View style={styles.row}>
          <ThemedText style={styles.icon}>{reasonConfig.icon}</ThemedText>
          <View style={styles.content}>
            <ThemedText variant="subheadline" colour={reasonConfig.colour}>
              {reasonConfig.label}
            </ThemedText>
            <ThemedText variant="footnote" secondary>
              {primaryReason.description}
            </ThemedText>
            {primaryReason.confidence > 0 && (
              <ThemedText variant="caption" secondary>
                {Math.round(primaryReason.confidence * 100)}% confidence
              </ThemedText>
            )}
          </View>
        </View>
      )}

      {flight.delay_reasons?.slice(1).map((reason, idx) => {
        const config = DELAY_TYPE_CONFIG[reason.type];
        return (
          <View key={idx} style={[styles.row, styles.secondaryReason]}>
            <ThemedText style={styles.smallIcon}>{config.icon}</ThemedText>
            <ThemedText variant="footnote" secondary>
              {reason.description}
            </ThemedText>
          </View>
        );
      })}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 6,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  aiLabel: {
    backgroundColor: 'rgba(167, 139, 250, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  secondaryReason: {
    marginTop: 6,
  },
  icon: {
    fontSize: 24,
    width: 32,
    textAlign: 'center',
  },
  smallIcon: {
    fontSize: 16,
    width: 24,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    gap: 2,
  },
});
