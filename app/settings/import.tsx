import React from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Card, Button } from '@/components/ui';
import { Spacing } from '@/constants';

interface ImportOptionProps {
  icon: string;
  title: string;
  description: string;
  onPress: () => void;
  badge?: string;
}

const ImportOption: React.FC<ImportOptionProps> = ({
  icon, title, description, onPress, badge
}) => {
  const { colors } = useTheme();
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
      <Card style={styles.optionCard} padding={14}>
        <View style={styles.optionRow}>
          <ThemedText style={styles.optionIcon}>{icon}</ThemedText>
          <View style={{ flex: 1, gap: 2 }}>
            <View style={styles.titleRow}>
              <ThemedText variant="subheadline" style={{ fontWeight: '700' }}>{title}</ThemedText>
              {badge && (
                <View style={[styles.badge, { backgroundColor: `${colors.accentPurple}22` }]}>
                  <ThemedText variant="caption" colour={colors.accentPurple} style={{ fontWeight: '600' }}>
                    {badge}
                  </ThemedText>
                </View>
              )}
            </View>
            <ThemedText variant="caption" secondary style={{ lineHeight: 18 }}>
              {description}
            </ThemedText>
          </View>
          <ThemedText secondary>›</ThemedText>
        </View>
      </Card>
    </TouchableOpacity>
  );
};

export default function ImportScreen() {
  const { colors } = useTheme();

  const showComingSoon = (feature: string) => {
    Alert.alert(`${feature}`, 'This import method is available with SkyPulse Pro. Set up coming soon!');
  };

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ThemedText secondary>← Back</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="headline" style={{ fontWeight: '700' }}>Import Flights</ThemedText>
          <View style={{ width: 60 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.scroll}>
        <ThemedText variant="footnote" secondary style={styles.intro}>
          Import your past and future flights from multiple sources. SkyPulse enriches
          each flight with real-time data automatically.
        </ThemedText>

        <ImportOption
          icon="📅"
          title="Calendar"
          description="Automatically scan your device calendar for flight events. Uses on-device AI to extract flight numbers, routes, and times."
          badge="AI"
          onPress={() => showComingSoon('Calendar Import')}
        />

        <ImportOption
          icon="📧"
          title="Email Forwarding"
          description="Forward booking confirmations to track@skypulse.app. Supports 200+ airlines. Your emails are processed and deleted immediately."
          onPress={() => showComingSoon('Email Forwarding')}
        />

        <ImportOption
          icon="🌐"
          title="TripIt Sync"
          description="Connect your TripIt account for bidirectional sync of all past and future flights."
          onPress={() => showComingSoon('TripIt Sync')}
        />

        <ImportOption
          icon="📊"
          title="CSV Import"
          description="Upload a CSV file with columns: date, flight_number, from, to. SkyPulse enriches each row automatically."
          onPress={() => showComingSoon('CSV Import')}
        />

        <Card style={styles.emailCard}>
          <ThemedText variant="subheadline" style={{ fontWeight: '700', marginBottom: 4 }}>
            📧 Email Forwarding Address
          </ThemedText>
          <ThemedText
            variant="mono"
            style={[styles.emailAddress, { color: colors.accentBlue }]}
            selectable
          >
            track@skypulse.app
          </ThemedText>
          <ThemedText variant="caption" secondary style={{ marginTop: 6 }}>
            Forward any booking confirmation email to this address.
            Tap to copy.
          </ThemedText>
        </Card>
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
  scroll: {
    padding: Spacing.screen,
    gap: 12,
    paddingBottom: 40,
  },
  intro: {
    lineHeight: 20,
    marginBottom: 4,
  },
  optionCard: {},
  optionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  optionIcon: { fontSize: 24, marginTop: 2 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  emailCard: {},
  emailAddress: {
    fontSize: 16,
    letterSpacing: 0.5,
    marginTop: 4,
  },
});
