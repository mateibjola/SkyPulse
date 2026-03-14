import React, { useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useFlightStore } from '@/stores';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Button } from '@/components/ui';
import { Spacing } from '@/constants';
import { MAX_NOTES_LENGTH } from '@/constants';

export default function FlightNotesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getFlightById, updateFlight } = useFlightStore();
  const { colors } = useTheme();
  const flight = getFlightById(id);

  const [notes, setNotes] = useState(flight?.notes ?? '');
  const [seat, setSeat] = useState(flight?.seat ?? '');
  const [bookingRef, setBookingRef] = useState(flight?.booking_ref ?? '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateFlight(id, {
        notes: notes.trim() || null,
        seat: seat.trim() || null,
        booking_ref: bookingRef.trim() || null,
      });
      router.back();
    } finally {
      setSaving(false);
    }
  };

  if (!flight) {
    return (
      <ThemedView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ThemedText secondary>Flight not found</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ThemedText secondary variant="body">Cancel</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="headline" style={{ fontWeight: '700' }}>
            {flight.flight_number} Notes
          </ThemedText>
          <Button title="Save" size="sm" onPress={handleSave} loading={saving} />
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
          >
            {/* Seat */}
            <View style={styles.field}>
              <ThemedText variant="subheadline" style={styles.fieldLabel}>
                Seat
              </ThemedText>
              <TextInput
                style={[styles.input, { color: colors.textPrimary, backgroundColor: colors.bgTertiary, borderColor: colors.border }]}
                value={seat}
                onChangeText={setSeat}
                placeholder="e.g. 12A"
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="characters"
              />
            </View>

            {/* Booking Reference */}
            <View style={styles.field}>
              <ThemedText variant="subheadline" style={styles.fieldLabel}>
                Booking Reference / PNR
              </ThemedText>
              <TextInput
                style={[styles.input, { color: colors.textPrimary, backgroundColor: colors.bgTertiary, borderColor: colors.border, fontFamily: 'Courier New', letterSpacing: 2 }]}
                value={bookingRef}
                onChangeText={setBookingRef}
                placeholder="e.g. ABC123"
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="characters"
              />
            </View>

            {/* Notes */}
            <View style={styles.field}>
              <View style={styles.fieldLabelRow}>
                <ThemedText variant="subheadline" style={styles.fieldLabel}>
                  Notes
                </ThemedText>
                <ThemedText variant="caption" secondary>
                  {notes.length}/{MAX_NOTES_LENGTH}
                </ThemedText>
              </View>
              <TextInput
                style={[
                  styles.input,
                  styles.notesInput,
                  { color: colors.textPrimary, backgroundColor: colors.bgTertiary, borderColor: colors.border },
                ]}
                value={notes}
                onChangeText={(v) => setNotes(v.slice(0, MAX_NOTES_LENGTH))}
                placeholder="Add notes, lounge codes, parking info..."
                placeholderTextColor={colors.textSecondary}
                multiline
                textAlignVertical="top"
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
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
    gap: 20,
  },
  field: { gap: 8 },
  fieldLabel: { fontWeight: '600' },
  fieldLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  notesInput: {
    minHeight: 160,
    paddingTop: 12,
  },
});
