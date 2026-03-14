import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Card, Button, StatusPill } from '@/components/ui';
import { flightService } from '@/services';
import { FlightSearchResult } from '@/types';
import { normalizeFlightNumber, isValidFlightNumber, toApiDate, formatTime } from '@/utils';
import { Spacing } from '@/constants';

export default function FlightLookupScreen() {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [date, setDate] = useState(toApiDate());
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<FlightSearchResult[]>([]);
  const [error, setError] = useState('');

  const normalizedFlight = normalizeFlightNumber(query);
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
        setError(`No results for ${normalizedFlight}`);
      }
      setResults(found);
    } catch {
      setError('Search failed. Check your connection.');
    } finally {
      setSearching(false);
    }
  };

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ThemedText secondary>Cancel</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="headline" style={{ fontWeight: '700' }}>
            Flight Lookup
          </ThemedText>
          <View style={{ width: 50 }} />
        </View>

        <View style={styles.searchForm}>
          <TextInput
            style={[styles.input, { color: colors.textPrimary, backgroundColor: colors.bgTertiary, borderColor: colors.border }]}
            value={query}
            onChangeText={(v) => { setQuery(v); setError(''); }}
            placeholder="Flight number (e.g. BA117)"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={handleSearch}
            autoFocus
          />
          <TextInput
            style={[styles.input, { color: colors.textPrimary, backgroundColor: colors.bgTertiary, borderColor: colors.border, fontFamily: 'Courier New' }]}
            value={date}
            onChangeText={setDate}
            placeholder="Date (YYYY-MM-DD)"
            placeholderTextColor={colors.textSecondary}
            keyboardType="numeric"
          />
          {error ? (
            <ThemedText variant="footnote" colour={colors.accentRed}>{error}</ThemedText>
          ) : null}
          <Button title="Search" onPress={handleSearch} loading={searching} disabled={!isValid} />
        </View>

        <ScrollView
          contentContainerStyle={styles.results}
          keyboardShouldPersistTaps="handled"
        >
          {results.map((r, idx) => (
            <Card key={idx} style={styles.resultCard} padding={14}>
              <View style={styles.resultHeader}>
                <ThemedText variant="mono" style={styles.flightNum}>
                  {r.flight_number}
                </ThemedText>
                <StatusPill status={r.status} compact />
              </View>
              <ThemedText variant="footnote" secondary>{r.airline_name}</ThemedText>
              <View style={styles.routeRow}>
                <ThemedText variant="title2" style={styles.iata}>{r.departure_iata}</ThemedText>
                <ThemedText secondary>→</ThemedText>
                <ThemedText variant="title2" style={styles.iata}>{r.arrival_iata}</ThemedText>
              </View>
              <ThemedText variant="caption" secondary>
                {r.departure_city} → {r.arrival_city}
              </ThemedText>
              <ThemedText variant="mono" style={{ fontSize: 13 }}>
                {formatTime(r.scheduled_departure, 'UTC', true)} → {formatTime(r.scheduled_arrival, 'UTC', true)}
              </ThemedText>
            </Card>
          ))}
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
  searchForm: {
    padding: Spacing.screen,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(148, 163, 184, 0.2)',
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  results: {
    padding: Spacing.screen,
    gap: 10,
    paddingBottom: 40,
  },
  resultCard: { gap: 6 },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  flightNum: { fontSize: 18, letterSpacing: 2 },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iata: { fontFamily: 'Courier New', fontWeight: '700', letterSpacing: 2 },
});
