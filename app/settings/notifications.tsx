import React from 'react';
import { ScrollView, View, StyleSheet, Switch, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useSettingsStore } from '@/stores';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Card, Divider } from '@/components/ui';
import { Spacing } from '@/constants';
import { AppSettings } from '@/types';

interface NotifToggleProps {
  label: string;
  description: string;
  settingKey: keyof AppSettings;
}

export default function NotificationSettingsScreen() {
  const { colors } = useTheme();
  const { settings, updateSettings } = useSettingsStore();

  const toggle = (key: keyof AppSettings) =>
    updateSettings({ [key]: !settings[key] } as Partial<AppSettings>);

  const NotifToggle: React.FC<NotifToggleProps> = ({ label, description, settingKey }) => (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <ThemedText variant="body">{label}</ThemedText>
        <ThemedText variant="caption" secondary>{description}</ThemedText>
      </View>
      <Switch
        value={!!settings[settingKey]}
        onValueChange={() => toggle(settingKey)}
        trackColor={{ true: colors.accentBlue }}
      />
    </View>
  );

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ThemedText secondary>← Back</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="headline" style={{ fontWeight: '700' }}>Notifications</ThemedText>
          <View style={{ width: 60 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={styles.card} padding={0}>
          <View style={styles.sectionHeader}>
            <ThemedText variant="footnote" secondary style={styles.sectionTitle}>
              MY FLIGHTS
            </ThemedText>
          </View>
          <NotifToggle
            label="Delay Alerts"
            description="Get notified when your flight is delayed by 15+ minutes"
            settingKey="notification_delay"
          />
          <Divider inset={16} />
          <NotifToggle
            label="Gate Changes"
            description="Immediate alert when your gate is changed"
            settingKey="notification_gate_change"
          />
          <Divider inset={16} />
          <NotifToggle
            label="Boarding"
            description="Alert when boarding begins at the gate"
            settingKey="notification_boarding"
          />
          <Divider inset={16} />
          <NotifToggle
            label="Departure"
            description="Notify when your flight pushes back / wheels off"
            settingKey="notification_departure"
          />
          <Divider inset={16} />
          <NotifToggle
            label="Landing"
            description="Alert when your flight lands"
            settingKey="notification_landing"
          />
          <Divider inset={16} />
          <NotifToggle
            label="Check-in Reminder"
            description="Remind you when online check-in opens (24h before)"
            settingKey="notification_checkin_reminder"
          />
        </Card>

        <Card style={styles.card} padding={0}>
          <View style={styles.sectionHeader}>
            <ThemedText variant="footnote" secondary style={styles.sectionTitle}>
              FRIENDS
            </ThemedText>
          </View>
          <NotifToggle
            label="Friend Flight Alerts"
            description="Get updates on your friends' flights"
            settingKey="notification_friend_alerts"
          />
        </Card>

        <Card style={styles.noteCard}>
          <ThemedText variant="footnote" secondary style={{ lineHeight: 18 }}>
            🔔 Push notifications require an active Pro subscription. Ensure
            Background App Refresh is enabled in iOS Settings for best performance.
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
    gap: 16,
    paddingBottom: 40,
  },
  card: { overflow: 'hidden' },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  sectionTitle: {
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  noteCard: {},
});
