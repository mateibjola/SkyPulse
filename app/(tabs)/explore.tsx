import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTheme } from '@/hooks';
import { useLocation } from '@/hooks/useLocation';
import { ThemedView, ThemedText, Card, LoadingSpinner } from '@/components/ui';
import { flightService } from '@/services';
import { AircraftPosition } from '@/types';
import { Spacing } from '@/constants';

export default function ExploreScreen() {
  const { colors } = useTheme();
  const { lat, lng, isLoading: locationLoading, hasPermission } = useLocation(true);
  const [aircraft, setAircraft] = useState<AircraftPosition[]>([]);
  const [loadingAircraft, setLoadingAircraft] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAircraft, setSelectedAircraft] = useState<AircraftPosition | null>(null);
  const refreshInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!lat || !lng) return;

    const fetchAircraft = async () => {
      setLoadingAircraft(true);
      try {
        const nearby = await flightService.getAircraftNearby(lat, lng, 150);
        setAircraft(nearby);
      } catch {
        // Fail silently
      } finally {
        setLoadingAircraft(false);
      }
    };

    fetchAircraft();
    refreshInterval.current = setInterval(fetchAircraft, 30000);

    return () => {
      if (refreshInterval.current) clearInterval(refreshInterval.current);
    };
  }, [lat, lng]);

  const filteredAircraft = aircraft.filter((a) => {
    if (!searchQuery) return true;
    return (
      a.callsign.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (a.airline ?? '').toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <ThemedText variant="title1" style={styles.title}>
            Explore
          </ThemedText>
          <TouchableOpacity
            onPress={() => router.push('/explore/lookup')}
            style={[styles.lookupButton, { borderColor: colors.border }]}
          >
            <ThemedText variant="footnote" colour={colors.accentBlue}>
              🔍 Lookup
            </ThemedText>
          </TouchableOpacity>
        </View>

        {/* Search bar */}
        <View
          style={[
            styles.searchBar,
            { backgroundColor: colors.bgTertiary },
          ]}
        >
          <ThemedText secondary style={styles.searchIcon}>🔍</ThemedText>
          <TextInput
            style={[styles.searchInput, { color: colors.textPrimary }]}
            placeholder="Search callsign or airline..."
            placeholderTextColor={colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </SafeAreaView>

      {/* Quick action cards */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.quickActions}
      >
        <TouchableOpacity
          onPress={() => router.push('/explore/lookup')}
          activeOpacity={0.7}
        >
          <Card style={styles.quickCard}>
            <ThemedText style={styles.quickIcon}>🔍</ThemedText>
            <ThemedText variant="subheadline" style={{ fontWeight: '600' }}>
              Flight Lookup
            </ThemedText>
            <ThemedText variant="caption" secondary>
              Search any flight
            </ThemedText>
          </Card>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push('/explore/ground-radar')}
          activeOpacity={0.7}
        >
          <Card style={styles.quickCard}>
            <ThemedText style={styles.quickIcon}>🗺️</ThemedText>
            <ThemedText variant="subheadline" style={{ fontWeight: '600' }}>
              Ground Radar
            </ThemedText>
            <ThemedText variant="caption" secondary>
              Airport view
            </ThemedText>
          </Card>
        </TouchableOpacity>
      </ScrollView>

      {/* Aircraft near me */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <ThemedText variant="headline" style={{ fontWeight: '700' }}>
            Aircraft Nearby
          </ThemedText>
          {loadingAircraft && (
            <ThemedText variant="caption" colour={colors.accentBlue}>
              Updating...
            </ThemedText>
          )}
          {!hasPermission && !locationLoading && (
            <ThemedText variant="caption" colour={colors.accentAmber}>
              Enable location for radar
            </ThemedText>
          )}
        </View>

        {locationLoading ? (
          <LoadingSpinner message="Getting your location..." />
        ) : !hasPermission ? (
          <Card style={styles.permissionCard}>
            <ThemedText variant="subheadline" style={{ fontWeight: '600', marginBottom: 4 }}>
              📍 Location Required
            </ThemedText>
            <ThemedText variant="footnote" secondary>
              SkyPulse needs location access to show aircraft near you.
            </ThemedText>
          </Card>
        ) : (
          <ScrollView
            style={styles.aircraftList}
            showsVerticalScrollIndicator={false}
          >
            {filteredAircraft.length === 0 && !loadingAircraft && (
              <ThemedText variant="footnote" secondary style={styles.emptyText}>
                No aircraft detected in range. They may be filtered by your search.
              </ThemedText>
            )}
            {filteredAircraft.map((ac) => (
              <TouchableOpacity
                key={ac.icao24}
                onPress={() => setSelectedAircraft(ac)}
                activeOpacity={0.7}
              >
                <Card
                  style={[
                    styles.aircraftRow,
                    selectedAircraft?.icao24 === ac.icao24 && {
                      borderColor: colors.accentBlue,
                      borderWidth: 1,
                    },
                  ]}
                  padding={12}
                >
                  <View style={styles.aircraftInfo}>
                    <ThemedText variant="mono" style={styles.callsign}>
                      {ac.callsign}
                    </ThemedText>
                    <ThemedText variant="caption" secondary>
                      Alt: {Math.round(ac.altitude).toLocaleString()} ft
                    </ThemedText>
                  </View>
                  <View style={styles.aircraftMeta}>
                    <ThemedText variant="footnote" secondary>
                      {Math.round(ac.velocity)} kts
                    </ThemedText>
                    <ThemedText variant="caption" secondary>
                      HDG {Math.round(ac.heading)}°
                    </ThemedText>
                  </View>
                </Card>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Selected aircraft detail */}
      {selectedAircraft && (
        <Card style={[styles.selectedDetail, { borderColor: colors.accentBlue, borderWidth: 1 }]}>
          <View style={styles.selectedHeader}>
            <ThemedText variant="headline" style={{ fontFamily: 'Courier New' }}>
              {selectedAircraft.callsign}
            </ThemedText>
            <TouchableOpacity onPress={() => setSelectedAircraft(null)}>
              <ThemedText secondary>✕</ThemedText>
            </TouchableOpacity>
          </View>
          <View style={styles.selectedGrid}>
            <View>
              <ThemedText variant="caption" secondary>Altitude</ThemedText>
              <ThemedText variant="subheadline">
                {Math.round(selectedAircraft.altitude).toLocaleString()} ft
              </ThemedText>
            </View>
            <View>
              <ThemedText variant="caption" secondary>Speed</ThemedText>
              <ThemedText variant="subheadline">
                {Math.round(selectedAircraft.velocity)} kts
              </ThemedText>
            </View>
            <View>
              <ThemedText variant="caption" secondary>Heading</ThemedText>
              <ThemedText variant="subheadline">
                {Math.round(selectedAircraft.heading)}°
              </ThemedText>
            </View>
            <View>
              <ThemedText variant="caption" secondary>ICAO</ThemedText>
              <ThemedText variant="mono" style={{ fontSize: 13 }}>
                {selectedAircraft.icao24.toUpperCase()}
              </ThemedText>
            </View>
          </View>
        </Card>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {},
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
  lookupButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.screen,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 8,
    marginBottom: 12,
  },
  searchIcon: {
    fontSize: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    padding: 0,
  },
  quickActions: {
    paddingHorizontal: Spacing.screen,
    gap: 12,
    paddingBottom: 4,
    marginBottom: 16,
  },
  quickCard: {
    width: 130,
    gap: 4,
    padding: 14,
  },
  quickIcon: {
    fontSize: 28,
    marginBottom: 4,
  },
  section: {
    flex: 1,
    paddingHorizontal: Spacing.screen,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  aircraftList: {
    flex: 1,
  },
  aircraftRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  aircraftInfo: {
    gap: 2,
  },
  aircraftMeta: {
    alignItems: 'flex-end',
    gap: 2,
  },
  callsign: {
    fontSize: 15,
    letterSpacing: 1,
  },
  permissionCard: {
    padding: 16,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 20,
  },
  selectedDetail: {
    margin: Spacing.screen,
  },
  selectedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  selectedGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
});
