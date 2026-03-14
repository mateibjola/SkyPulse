import React, { useState, useCallback } from 'react';
import {
  View,
  ScrollView,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useFlightStore } from '@/stores';
import { useTheme } from '@/hooks';
import { FlightCard } from '@/components/flight';
import { ThemedView, ThemedText, EmptyState, LoadingSpinner } from '@/components/ui';
import { Spacing } from '@/constants';
import { flightService } from '@/services';

type FlightTab = 'upcoming' | 'active' | 'past';

export default function MyFlightsScreen() {
  const { flights, isLoading, loadFlights, getUpcomingFlights, getActiveFlights, getPastFlights } =
    useFlightStore();
  const { colors } = useTheme();
  const [activeTab, setActiveTab] = useState<FlightTab>('upcoming');
  const [refreshing, setRefreshing] = useState(false);

  const upcoming = getUpcomingFlights();
  const active = getActiveFlights();
  const past = getPastFlights().slice(0, 50); // Limit past flights shown

  const currentFlights =
    activeTab === 'upcoming' ? upcoming :
    activeTab === 'active' ? active :
    past;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadFlights();
    setRefreshing(false);
  }, [loadFlights]);

  const tabs: { key: FlightTab; label: string; count: number }[] = [
    { key: 'upcoming', label: 'Upcoming', count: upcoming.length },
    { key: 'active', label: 'Active', count: active.length },
    { key: 'past', label: 'Past', count: past.length },
  ];

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <ThemedText variant="title1" style={styles.title}>
            My Flights
          </ThemedText>
          <TouchableOpacity
            onPress={() => router.push('/flight/add')}
            style={[styles.addButton, { backgroundColor: colors.accentBlue }]}
            activeOpacity={0.8}
          >
            <ThemedText colour="#fff" variant="headline">
              +
            </ThemedText>
          </TouchableOpacity>
        </View>

        {/* Segment control */}
        <View style={[styles.segmentContainer, { backgroundColor: colors.bgTertiary }]}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.segment,
                activeTab === tab.key && [
                  styles.segmentActive,
                  { backgroundColor: colors.bgPrimary },
                ],
              ]}
              onPress={() => setActiveTab(tab.key)}
              activeOpacity={0.7}
            >
              <ThemedText
                variant="subheadline"
                colour={activeTab === tab.key ? colors.textPrimary : colors.textSecondary}
                style={activeTab === tab.key ? styles.segmentTextActive : undefined}
              >
                {tab.label}
              </ThemedText>
              {tab.count > 0 && (
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor:
                        tab.key === 'active'
                          ? colors.accentBlue
                          : colors.bgTertiary,
                    },
                  ]}
                >
                  <ThemedText
                    variant="caption"
                    colour={tab.key === 'active' ? '#fff' : colors.textSecondary}
                  >
                    {tab.count}
                  </ThemedText>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </SafeAreaView>

      {/* Flight list */}
      {isLoading && !refreshing ? (
        <LoadingSpinner fullScreen message="Loading flights..." />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accentBlue}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          {currentFlights.length === 0 ? (
            <EmptyState
              title={
                activeTab === 'upcoming'
                  ? 'No Upcoming Flights'
                  : activeTab === 'active'
                  ? 'No Active Flights'
                  : 'No Past Flights'
              }
              message={
                activeTab === 'upcoming'
                  ? 'Add a flight to start tracking'
                  : activeTab === 'active'
                  ? 'None of your flights are currently in the air'
                  : 'Your flight history will appear here'
              }
              icon={activeTab === 'past' ? '🗃️' : '✈️'}
              action={
                activeTab === 'upcoming'
                  ? {
                      label: 'Add Flight',
                      onPress: () => router.push('/flight/add'),
                    }
                  : undefined
              }
            />
          ) : (
            currentFlights.map((flight) => (
              <FlightCard key={flight.id} flight={flight} />
            ))
          )}
        </ScrollView>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    zIndex: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.screen,
    paddingVertical: 12,
  },
  title: {
    fontWeight: '700',
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentContainer: {
    flexDirection: 'row',
    marginHorizontal: Spacing.screen,
    borderRadius: 10,
    padding: 2,
    marginBottom: 8,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 8,
    gap: 6,
  },
  segmentActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentTextActive: {
    fontWeight: '600',
  },
  badge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 8,
    minWidth: 18,
    alignItems: 'center',
  },
  scrollContent: {
    paddingBottom: 100,
    paddingTop: 8,
  },
});
