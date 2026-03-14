import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useSettingsStore } from '@/stores/settingsStore';
import { useUserStore } from '@/stores/userStore';
import { useFlightStore } from '@/stores/flightStore';
import { supabase } from '@/lib/supabase';
import { registerBackgroundTask } from '@/services/backgroundService';
import { registerForPushNotifications } from '@/services/notificationService';
import { useTheme } from '@/hooks';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30, // 30 seconds
      retry: 2,
    },
  },
});

function AppLayout() {
  const { loadSettings } = useSettingsStore();
  const { setSession, loadProfile } = useUserStore();
  const { loadFlights } = useFlightStore();
  const { isDark } = useTheme();

  useEffect(() => {
    // Bootstrap the app
    loadSettings();
    loadFlights();

    // Set up Supabase auth listener
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      if (session) {
        loadProfile();
      }
    });

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) loadProfile();
    });

    // Register background task and push notifications
    registerBackgroundTask().catch(console.warn);
    registerForPushNotifications().catch(console.warn);

    return () => authListener.subscription.unsubscribe();
  }, []);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="flight/[id]"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="flight/add"
          options={{
            headerShown: false,
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="flight/notes/[id]"
          options={{
            headerShown: false,
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="flight/connection"
          options={{
            headerShown: false,
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="explore/airport/[iata]"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen
          name="explore/lookup"
          options={{ headerShown: false, presentation: 'modal' }}
        />
        <Stack.Screen
          name="explore/ground-radar"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="passport/year/[year]"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen
          name="passport/airlines"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen
          name="passport/aircraft"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen
          name="passport/routes"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen
          name="friends/invite"
          options={{ headerShown: false, presentation: 'modal' }}
        />
        <Stack.Screen
          name="friends/pickup/[id]"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="settings/account"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen
          name="settings/notifications"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen
          name="settings/appearance"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen
          name="settings/units"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen
          name="settings/import"
          options={{ headerShown: false, presentation: 'card' }}
        />
        <Stack.Screen
          name="settings/subscription"
          options={{ headerShown: false, presentation: 'card' }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AppLayout />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
