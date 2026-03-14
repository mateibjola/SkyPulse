import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useFriendsStore, useUserStore } from '@/stores';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Card, EmptyState, Button, StatusPill } from '@/components/ui';
import { Spacing } from '@/constants';
import { useCountdown } from '@/hooks/useCountdown';
import { FriendFlight } from '@/types';

const FriendFlightCard: React.FC<{ ff: FriendFlight }> = ({ ff }) => {
  const { colors } = useTheme();
  const { countdown } = useCountdown(ff.estimated_arrival ?? ff.scheduled_departure);
  const isNearLanding =
    ff.status === 'en_route' || ff.status === 'landed' || ff.status === 'arrived';

  return (
    <TouchableOpacity
      onPress={() => router.push(`/friends/pickup/${ff.flight_id}`)}
      activeOpacity={0.7}
    >
      <Card style={styles.friendCard} padding={14}>
        <View style={styles.friendCardHeader}>
          <View style={styles.friendAvatar}>
            <ThemedText style={styles.avatarText}>
              {ff.friend_name.charAt(0).toUpperCase()}
            </ThemedText>
          </View>
          <View style={{ flex: 1 }}>
            <ThemedText variant="subheadline" style={{ fontWeight: '600' }}>
              {ff.friend_name}
            </ThemedText>
            <ThemedText variant="mono" style={styles.flightNum}>
              {ff.flight_number}
            </ThemedText>
          </View>
          <StatusPill status={ff.status as any} delayMinutes={ff.delay_minutes} compact />
        </View>

        <View style={styles.routeRow}>
          <ThemedText variant="title2" style={styles.iata}>
            {ff.departure_iata}
          </ThemedText>
          <ThemedText secondary>→</ThemedText>
          <ThemedText variant="title2" style={styles.iata}>
            {ff.arrival_iata}
          </ThemedText>
        </View>

        {isNearLanding && countdown && (
          <View style={styles.pickupRow}>
            <ThemedText style={{ fontSize: 16 }}>🚗</ThemedText>
            <ThemedText variant="footnote" colour={colors.accentBlue}>
              Pickup mode: {countdown}
            </ThemedText>
          </View>
        )}

        {ff.arrival_gate && (
          <ThemedText variant="caption" secondary>
            Arriving gate {ff.arrival_gate}
          </ThemedText>
        )}
      </Card>
    </TouchableOpacity>
  );
};

export default function FriendsScreen() {
  const { colors } = useTheme();
  const { friends, friendFlights, isLoading, loadFriends, loadFriendFlights } = useFriendsStore();
  const { isAuthenticated } = useUserStore();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (isAuthenticated()) {
      loadFriends();
      loadFriendFlights();
    }
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadFriends(), loadFriendFlights()]);
    setRefreshing(false);
  };

  if (!isAuthenticated()) {
    return (
      <ThemedView style={styles.container} variant="primary">
        <SafeAreaView edges={['top']} style={styles.safeArea}>
          <ThemedText variant="title1" style={styles.title}>Friends</ThemedText>
        </SafeAreaView>
        <EmptyState
          title="Sign In to Connect"
          message="Create an account to share flights with friends and family."
          icon="👥"
          action={{ label: 'Sign In', onPress: () => router.push('/settings/account') }}
        />
      </ThemedView>
    );
  }

  const activeFriendFlights = friendFlights.filter((ff) =>
    ['boarding', 'departed', 'en_route', 'landed', 'scheduled'].includes(ff.status)
  );

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <ThemedText variant="title1" style={styles.title}>Friends</ThemedText>
          <TouchableOpacity
            onPress={() => router.push('/friends/invite')}
            style={[styles.inviteButton, { backgroundColor: colors.accentBlue }]}
          >
            <ThemedText colour="#fff" variant="footnote" style={{ fontWeight: '600' }}>
              + Invite
            </ThemedText>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accentBlue} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Friend flights */}
        {activeFriendFlights.length > 0 && (
          <View style={styles.section}>
            <ThemedText variant="headline" style={styles.sectionTitle}>
              Active Flights
            </ThemedText>
            {activeFriendFlights.map((ff) => (
              <FriendFlightCard key={ff.flight_id} ff={ff} />
            ))}
          </View>
        )}

        {/* Friends list */}
        <View style={styles.section}>
          <ThemedText variant="headline" style={styles.sectionTitle}>
            Connected Friends
          </ThemedText>

          {friends.length === 0 ? (
            <Card style={styles.emptyCard}>
              <ThemedText variant="subheadline" style={{ fontWeight: '600', marginBottom: 4 }}>
                No friends yet
              </ThemedText>
              <ThemedText variant="footnote" secondary style={{ marginBottom: 12 }}>
                Invite friends to track each other's flights
              </ThemedText>
              <Button
                title="Send Invite"
                size="sm"
                onPress={() => router.push('/friends/invite')}
              />
            </Card>
          ) : (
            friends.map((friend) => (
              <Card key={friend.id} style={styles.friendItem} padding={14}>
                <View style={styles.friendAvatar}>
                  <ThemedText style={styles.avatarText}>
                    {friend.display_name.charAt(0).toUpperCase()}
                  </ThemedText>
                </View>
                <View style={{ flex: 1 }}>
                  <ThemedText variant="subheadline" style={{ fontWeight: '600' }}>
                    {friend.display_name}
                  </ThemedText>
                  <ThemedText variant="caption" secondary>
                    {friend.share_mode === 'all'
                      ? 'Sharing all flights'
                      : friend.share_mode === 'none'
                      ? 'Sharing paused'
                      : 'Sharing selected flights'}
                  </ThemedText>
                </View>
                <ThemedText secondary>›</ThemedText>
              </Card>
            ))
          )}
        </View>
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
  title: { fontWeight: '700' },
  inviteButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  scroll: { paddingBottom: 100 },
  section: {
    paddingHorizontal: Spacing.screen,
    marginBottom: 20,
  },
  sectionTitle: {
    fontWeight: '700',
    marginBottom: 10,
  },
  friendCard: {
    marginBottom: 10,
    gap: 8,
  },
  friendCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  friendAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  flightNum: {
    fontSize: 13,
    letterSpacing: 1,
    marginTop: 1,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iata: {
    fontFamily: 'Courier New',
    fontWeight: '700',
    letterSpacing: 2,
  },
  pickupRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    padding: 8,
    borderRadius: 8,
  },
  friendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  emptyCard: {
    padding: 16,
    alignItems: 'center',
  },
});
