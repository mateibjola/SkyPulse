import React, { useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useFlightStore } from '@/stores';
import { useTheme } from '@/hooks';
import {
  ThemedView,
  ThemedText,
  Button,
  Card,
} from '@/components/ui';
import { flightService } from '@/services';
import { FlightSearchResult } from '@/types';
import { normalizeFlightNumber, isValidFlightNumber, toApiDate } from '@/utils';
import { Spacing } from '@/constants';
import { generateId } from '@/utils/helpers';

export default function AddFlightScreen() {
  const { colors } = useTheme();
  const { addFlight } = useFlightStore();

  const [flightNumber, setFlightNumber] = useState('');
  const [date, setDate] = useState(toApiDate());
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<FlightSearchResult[]>([]);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');

  const normalizedFlight = normalizeFlightNumber(flightNumber);
  const isValid = isValidFlightNumber(normalizedFlight);

  const handleSearch = async () => {
    if (!isValid) {
      setError('Enter a valid flight number (e.g. BA117)');
      return;
    }
    setError('');
    setSearching(true);
    setResults([]);

    try {
      const found = await flightService.searchFlights(normalizedFlight, date);
      if (found.length === 0) {
        setError(`No flights found for ${normalizedFlight} on ${date}`);
      }
      setResults(found);
    } catch {
      setError('Search failed. Please check your connection and try again.');
    } finally {
      setSearching(false);
    }
  };

  const handleAddFlight = async (result: FlightSearchResult) => {
    setAdding(true);
    try {
      // Get full details
      const details = await flightService.getFlightDetails(result.flight_number, date);

      const now = new Date().toISOString();
      await addFlight({
        flight_number: result.flight_number,
        airline_iata: result.airline_iata,
        airline_name: result.airline_name,
        departure_iata: result.departure_iata,
        departure_name: details?.departure_name ?? result.departure_city,
        departure_city: result.departure_city,
        departure_terminal: details?.departure_terminal ?? null,
        departure_gate: details?.departure_gate ?? null,
        scheduled_departure: result.scheduled_departure,
        estimated_departure: details?.estimated_departure ?? null,
        actual_departure: null,
        arrival_iata: result.arrival_iata,
        arrival_name: details?.arrival_name ?? result.arrival_city,
        arrival_city: result.arrival_city,
        arrival_terminal: details?.arrival_terminal ?? null,
        arrival_gate: details?.arrival_gate ?? null,
        baggage_claim: null,
        scheduled_arrival: result.scheduled_arrival,
        estimated_arrival: details?.estimated_arrival ?? null,
        actual_arrival: null,
        status: result.status,
        delay_minutes: details?.delay_minutes ?? 0,
        delay_reasons: [],
        tail_number: details?.tail_number ?? null,
        aircraft_type: details?.aircraft_type ?? null,
        aircraft_name: null,
        aircraft_age_years: null,
        seat: null,
        booking_ref: null,
        travel_reason: null,
        notes: null,
        taxi_out_minutes: null,
        taxi_in_minutes: null,
        flight_time_minutes: null,
        distance_km: details?.distance_km ?? null,
        route_waypoints: [],
        is_codeshare: details?.is_codeshare ?? false,
        operating_carrier: details?.operating_carrier ?? null,
        source: 'manual',
      });

      router.back();
    } catch {
      Alert.alert('Error', 'Failed to add flight. Please try again.');
    } finally {
      setAdding(false);
    }
  };

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ThemedText secondary variant="body">Cancel</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="headline" style={{ fontWeight: '700' }}>
            Add Flight
          </ThemedText>
          <View style={{ width: 50 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* Search form */}
          <Card style={styles.searchCard}>
            <ThemedText variant="subheadline" style={styles.label}>
              Flight Number
            </ThemedText>
            <TextInput
              style={[
                styles.input,
                {
                  color: colors.textPrimary,
                  borderColor: isValid ? colors.accentGreen : colors.border,
                  backgroundColor: colors.bgTertiary,
                },
              ]}
              value={flightNumber}
              onChangeText={(v) => {
                setFlightNumber(v);
                setError('');
              }}
              placeholder="e.g. BA117"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="search"
              onSubmitEditing={handleSearch}
            />

            <ThemedText variant="subheadline" style={styles.label}>
              Date
            </ThemedText>
            <TextInput
              style={[
                styles.input,
                {
                  color: colors.textPrimary,
                  borderColor: colors.border,
                  backgroundColor: colors.bgTertiary,
                  fontFamily: 'Courier New',
                },
              ]}
              value={date}
              onChangeText={setDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.textSecondary}
              keyboardType="numeric"
            />

            {error ? (
              <ThemedText variant="footnote" colour={colors.accentRed}>
                {error}
              </ThemedText>
            ) : null}

            <Button
              title={searching ? 'Searching...' : 'Search'}
              onPress={handleSearch}
              loading={searching}
              disabled={!isValid}
            />
          </Card>

          {/* Results */}
          {results.length > 0 && (
            <View style={styles.results}>
              <ThemedText variant="subheadline" style={styles.resultsTitle}>
                {results.length} flight{results.length !== 1 ? 's' : ''} found
              </ThemedText>

              {results.map((result, idx) => (
                <TouchableOpacity
                  key={idx}
                  onPress={() => handleAddFlight(result)}
                  disabled={adding}
                  activeOpacity={0.7}
                >
                  <Card style={styles.resultCard} padding={14}>
                    <View style={styles.resultHeader}>
                      <ThemedText variant="mono" style={styles.resultFlight}>
                        {result.flight_number}
                      </ThemedText>
                      <ThemedText variant="footnote" secondary>
                        {result.airline_name}
                      </ThemedText>
                    </View>
                    <View style={styles.resultRoute}>
                      <ThemedText variant="title2" style={styles.resultIata}>
                        {result.departure_iata}
                      </ThemedText>
                      <ThemedText secondary>→</ThemedText>
                      <ThemedText variant="title2" style={styles.resultIata}>
                        {result.arrival_iata}
                      </ThemedText>
                    </View>
                    <ThemedText variant="caption" secondary>
                      {result.departure_city} → {result.arrival_city}
                    </ThemedText>

                    {adding ? (
                      <ActivityIndicator color={colors.accentBlue} style={{ marginTop: 8 }} />
                    ) : (
                      <Button title="Add to My Flights" size="sm" style={{ marginTop: 10 }} onPress={() => handleAddFlight(result)} />
                    )}
                  </Card>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Manual entry hint */}
          <Card style={styles.hintCard}>
            <ThemedText variant="subheadline" style={{ fontWeight: '600', marginBottom: 4 }}>
              Other import options
            </ThemedText>
            <ThemedText variant="footnote" secondary>
              You can also import flights from your calendar, email, or TripIt in{' '}
              <ThemedText
                variant="footnote"
                colour={colors.accentBlue}
                onPress={() => {
                  router.back();
                  router.push('/settings/import');
                }}
              >
                Settings → Import
              </ThemedText>
              .
            </ThemedText>
          </Card>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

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
  scroll: {
    padding: Spacing.screen,
    gap: 16,
  },
  searchCard: {
    gap: 10,
  },
  label: {
    fontWeight: '600',
    marginBottom: -4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    letterSpacing: 1,
  },
  results: {
    gap: 10,
  },
  resultsTitle: {
    fontWeight: '600',
    color: '#94A3B8',
  },
  resultCard: { gap: 6 },
  resultHeader: { gap: 2 },
  resultFlight: { fontSize: 18, letterSpacing: 2 },
  resultRoute: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  resultIata: { fontFamily: 'Courier New', fontWeight: '700', letterSpacing: 2 },
  hintCard: { padding: 14 },
});
