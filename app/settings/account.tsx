import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useUserStore } from '@/stores';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Button, Card } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { Spacing } from '@/constants';

export default function AccountScreen() {
  const { colors } = useTheme();
  const { profile, isAuthenticated, signOut } = useUserStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');

  const handleAuth = async () => {
    if (!email || !password) {
      setError('Please enter email and password');
      return;
    }
    setLoading(true);
    setError('');

    try {
      if (mode === 'signin') {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
      } else {
        const { error: err } = await supabase.auth.signUp({ email, password });
        if (err) throw err;
        Alert.alert(
          'Verify Email',
          'Please check your email to verify your account, then sign in.'
        );
      }
      router.back();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (isAuthenticated() && profile) {
    return (
      <ThemedView style={styles.container} variant="primary">
        <SafeAreaView edges={['top']} style={styles.safeArea}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()}>
              <ThemedText secondary>← Back</ThemedText>
            </TouchableOpacity>
            <ThemedText variant="headline" style={{ fontWeight: '700' }}>Account</ThemedText>
            <View style={{ width: 60 }} />
          </View>
        </SafeAreaView>

        <ScrollView contentContainerStyle={styles.scroll}>
          <Card style={styles.profileCard}>
            <View style={styles.avatar}>
              <ThemedText style={styles.avatarText}>
                {(profile.display_name || profile.email).charAt(0).toUpperCase()}
              </ThemedText>
            </View>
            <ThemedText variant="title2" style={{ fontWeight: '700' }}>
              {profile.display_name || 'Flyer'}
            </ThemedText>
            <ThemedText variant="body" secondary>{profile.email}</ThemedText>
          </Card>

          <Button
            title="Sign Out"
            variant="destructive"
            onPress={() => {
              Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign Out', style: 'destructive', onPress: () => { signOut(); router.back(); } },
              ]);
            }}
          />
        </ScrollView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ThemedText secondary>Cancel</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="headline" style={{ fontWeight: '700' }}>
            {mode === 'signin' ? 'Sign In' : 'Create Account'}
          </ThemedText>
          <View style={{ width: 50 }} />
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <View style={styles.hero}>
              <ThemedText style={styles.heroIcon}>✈️</ThemedText>
              <ThemedText variant="title2" style={{ fontWeight: '700', textAlign: 'center' }}>
                {mode === 'signin' ? 'Welcome Back' : 'Join SkyPulse'}
              </ThemedText>
              <ThemedText variant="body" secondary style={{ textAlign: 'center' }}>
                {mode === 'signin'
                  ? 'Sign in to sync your flights and connect with friends'
                  : 'Create your account to unlock all features'}
              </ThemedText>
            </View>

            <Card style={styles.formCard}>
              <TextInput
                style={[styles.input, { color: colors.textPrimary, backgroundColor: colors.bgTertiary, borderColor: colors.border }]}
                value={email}
                onChangeText={setEmail}
                placeholder="Email address"
                placeholderTextColor={colors.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TextInput
                style={[styles.input, { color: colors.textPrimary, backgroundColor: colors.bgTertiary, borderColor: colors.border }]}
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={colors.textSecondary}
                secureTextEntry
              />

              {error ? (
                <ThemedText variant="footnote" colour={colors.accentRed}>{error}</ThemedText>
              ) : null}

              <Button
                title={mode === 'signin' ? 'Sign In' : 'Create Account'}
                onPress={handleAuth}
                loading={loading}
              />
            </Card>

            <TouchableOpacity
              onPress={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
              style={styles.switchMode}
            >
              <ThemedText variant="body" secondary>
                {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
                <ThemedText variant="body" colour={colors.accentBlue} style={{ fontWeight: '600' }}>
                  {mode === 'signin' ? 'Sign Up' : 'Sign In'}
                </ThemedText>
              </ThemedText>
            </TouchableOpacity>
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
    paddingBottom: 40,
  },
  profileCard: {
    alignItems: 'center',
    gap: 8,
    padding: 24,
    marginBottom: 8,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  avatarText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 32,
  },
  hero: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 16,
  },
  heroIcon: { fontSize: 48 },
  formCard: { gap: 12 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  switchMode: { alignItems: 'center', padding: 8 },
});
