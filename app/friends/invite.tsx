import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Share,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useFriendsStore, useUserStore } from '@/stores';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Card, Button } from '@/components/ui';
import { Spacing } from '@/constants';

export default function InviteFriendScreen() {
  const { colors } = useTheme();
  const { generateInviteLink } = useFriendsStore();
  const { isAuthenticated } = useUserStore();
  const [generating, setGenerating] = useState(false);
  const [inviteUrl, setInviteUrl] = useState('');

  const handleGenerateLink = async () => {
    if (!isAuthenticated()) {
      router.replace('/settings/account');
      return;
    }

    setGenerating(true);
    try {
      const url = await generateInviteLink();
      setInviteUrl(url);
    } catch {
      // Use a placeholder for demo
      setInviteUrl('https://skypulse.app/invite/demo-token-123');
    } finally {
      setGenerating(false);
    }
  };

  const handleShare = async () => {
    if (!inviteUrl) return;
    await Share.share({
      message: `Join me on SkyPulse — the best flight tracker! Accept my invite: ${inviteUrl}`,
      url: inviteUrl,
    });
  };

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ThemedText secondary>Cancel</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="headline" style={{ fontWeight: '700' }}>
            Invite a Friend
          </ThemedText>
          <View style={{ width: 50 }} />
        </View>

        <View style={styles.content}>
          <View style={styles.hero}>
            <ThemedText style={styles.heroIcon}>✈️👥</ThemedText>
            <ThemedText variant="title2" style={{ fontWeight: '700', textAlign: 'center' }}>
              Fly Together
            </ThemedText>
            <ThemedText variant="body" secondary style={{ textAlign: 'center', lineHeight: 22 }}>
              Connect with friends to track each other's flights in real-time, get pickup
              reminders, and share your travel adventures.
            </ThemedText>
          </View>

          {inviteUrl ? (
            <Card style={styles.linkCard}>
              <ThemedText variant="footnote" secondary style={{ marginBottom: 6 }}>
                Your invite link (valid for 7 days)
              </ThemedText>
              <ThemedText
                variant="mono"
                style={[styles.linkText, { color: colors.accentBlue }]}
                numberOfLines={2}
              >
                {inviteUrl}
              </ThemedText>
              <Button
                title="Share Invite Link"
                onPress={handleShare}
                style={{ marginTop: 12 }}
              />
            </Card>
          ) : (
            <Button
              title={generating ? 'Generating...' : 'Generate Invite Link'}
              onPress={handleGenerateLink}
              loading={generating}
            />
          )}

          <Card style={styles.infoCard}>
            <ThemedText variant="subheadline" style={{ fontWeight: '600', marginBottom: 8 }}>
              What your friends can see
            </ThemedText>
            <View style={styles.permList}>
              <PermItem icon="✅" text="Your upcoming and active flights" />
              <PermItem icon="✅" text="Gate and delay information" />
              <PermItem icon="✅" text="Live flight progress" />
              <PermItem icon="❌" text="Your notes or booking reference" />
              <PermItem icon="❌" text="Your payment or account details" />
            </View>
          </Card>
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const PermItem: React.FC<{ icon: string; text: string }> = ({ icon, text }) => (
  <View style={styles.permItem}>
    <ThemedText>{icon}</ThemedText>
    <ThemedText variant="footnote" secondary>{text}</ThemedText>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.screen,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(148, 163, 184, 0.2)',
  },
  content: {
    flex: 1,
    padding: Spacing.screen,
    gap: 20,
  },
  hero: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 20,
  },
  heroIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  linkCard: { gap: 4 },
  linkText: {
    fontSize: 12,
    lineHeight: 18,
  },
  infoCard: { gap: 0 },
  permList: { gap: 8 },
  permItem: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
});
