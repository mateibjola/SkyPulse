import React from 'react';
import { ScrollView, View, StyleSheet, TouchableOpacity, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useUserStore, useSettingsStore } from '@/stores';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Card, Divider } from '@/components/ui';
import { Spacing } from '@/constants';

interface SettingRowProps {
  icon: string;
  label: string;
  value?: string;
  onPress?: () => void;
  toggle?: boolean;
  toggleValue?: boolean;
  onToggleChange?: (v: boolean) => void;
  destructive?: boolean;
}

const SettingRow: React.FC<SettingRowProps> = ({
  icon,
  label,
  value,
  onPress,
  toggle,
  toggleValue,
  onToggleChange,
  destructive = false,
}) => {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={toggle || !onPress}
      activeOpacity={0.6}
    >
      <View style={styles.row}>
        <ThemedText style={styles.rowIcon}>{icon}</ThemedText>
        <ThemedText
          variant="body"
          colour={destructive ? colors.accentRed : undefined}
          style={styles.rowLabel}
        >
          {label}
        </ThemedText>
        {toggle && onToggleChange ? (
          <Switch
            value={toggleValue}
            onValueChange={onToggleChange}
            trackColor={{ true: colors.accentBlue }}
          />
        ) : (
          <View style={styles.rowRight}>
            {value && (
              <ThemedText variant="body" secondary>{value}</ThemedText>
            )}
            {onPress && <ThemedText secondary style={styles.chevron}>›</ThemedText>}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

interface SettingSectionProps {
  title: string;
  children: React.ReactNode;
}

const SettingSection: React.FC<SettingSectionProps> = ({ title, children }) => {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <ThemedText variant="footnote" secondary style={styles.sectionTitle}>
        {title}
      </ThemedText>
      <Card style={styles.sectionCard} padding={0}>
        {children}
      </Card>
    </View>
  );
};

export default function SettingsScreen() {
  const { colors } = useTheme();
  const { profile, isAuthenticated, signOut } = useUserStore();
  const { settings, updateSettings } = useSettingsStore();

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <ThemedText variant="title1" style={styles.title}>Settings</ThemedText>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Account */}
        <SettingSection title="ACCOUNT">
          {isAuthenticated() && profile ? (
            <SettingRow
              icon="👤"
              label={profile.display_name || profile.email}
              value="Edit Profile"
              onPress={() => router.push('/settings/account')}
            />
          ) : (
            <SettingRow
              icon="🔑"
              label="Sign In / Create Account"
              onPress={() => router.push('/settings/account')}
            />
          )}
          <Divider inset={52} />
          <SettingRow
            icon="💎"
            label="SkyPulse Pro"
            value="Upgrade"
            onPress={() => router.push('/settings/subscription')}
          />
        </SettingSection>

        {/* Notifications */}
        <SettingSection title="NOTIFICATIONS">
          <SettingRow
            icon="🔔"
            label="Notification Settings"
            onPress={() => router.push('/settings/notifications')}
          />
          <Divider inset={52} />
          <SettingRow
            icon="⏰"
            label="Check-in Reminders"
            toggle
            toggleValue={settings.notification_checkin_reminder}
            onToggleChange={(v) => updateSettings({ notification_checkin_reminder: v })}
          />
        </SettingSection>

        {/* Data & Import */}
        <SettingSection title="DATA & IMPORT">
          <SettingRow
            icon="📥"
            label="Import Flights"
            onPress={() => router.push('/settings/import')}
          />
          <Divider inset={52} />
          <SettingRow
            icon="☁️"
            label="Cloud Sync"
            toggle
            toggleValue={settings.cloud_sync_enabled}
            onToggleChange={(v) => updateSettings({ cloud_sync_enabled: v })}
          />
          <Divider inset={52} />
          <SettingRow
            icon="📅"
            label="Calendar Sync"
            toggle
            toggleValue={settings.calendar_sync_enabled}
            onToggleChange={(v) => updateSettings({ calendar_sync_enabled: v })}
          />
        </SettingSection>

        {/* Appearance */}
        <SettingSection title="APPEARANCE">
          <SettingRow
            icon="🎨"
            label="Appearance"
            value={settings.theme.charAt(0).toUpperCase() + settings.theme.slice(1)}
            onPress={() => router.push('/settings/appearance')}
          />
          <Divider inset={52} />
          <SettingRow
            icon="📏"
            label="Units"
            value={`${settings.distance_unit} · °${settings.temperature_unit}`}
            onPress={() => router.push('/settings/units')}
          />
        </SettingSection>

        {/* About */}
        <SettingSection title="ABOUT">
          <SettingRow icon="ℹ️" label="About SkyPulse" value="1.0.0" />
          <Divider inset={52} />
          <SettingRow icon="🔒" label="Privacy Policy" />
          <Divider inset={52} />
          <SettingRow icon="📜" label="Terms of Service" />
          <Divider inset={52} />
          <SettingRow icon="💬" label="Contact Support" />
        </SettingSection>

        {/* Sign out */}
        {isAuthenticated() && (
          <SettingSection title="">
            <SettingRow
              icon="🚪"
              label="Sign Out"
              destructive
              onPress={() => signOut()}
            />
          </SettingSection>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: {},
  title: {
    fontWeight: '700',
    paddingHorizontal: Spacing.screen,
    paddingVertical: 12,
  },
  scroll: {
    paddingBottom: 100,
  },
  section: {
    marginHorizontal: Spacing.screen,
    marginBottom: 24,
  },
  sectionTitle: {
    marginBottom: 6,
    marginLeft: 4,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  sectionCard: {
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
    minHeight: 44,
  },
  rowIcon: {
    fontSize: 20,
    width: 28,
    textAlign: 'center',
  },
  rowLabel: {
    flex: 1,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  chevron: {
    fontSize: 18,
    lineHeight: 22,
  },
});
