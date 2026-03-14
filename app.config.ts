import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'SkyPulse',
  slug: 'skypulse',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'skypulse',
  userInterfaceStyle: 'automatic',
  splash: {
    image: './assets/images/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#0A0E1A',
  },
  assetBundlePatterns: ['**/*'],
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.skypulse.app',
    buildNumber: '1',
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'SkyPulse uses your location for the proximity radar and airport pickup timer.',
      NSLocationAlwaysAndWhenInUseUsageDescription:
        'SkyPulse uses your location in the background for pickup timer alerts.',
      NSCalendarsUsageDescription:
        'SkyPulse can import flights from your calendar.',
      UIBackgroundModes: ['fetch', 'remote-notification', 'location'],
    },
    config: {
      usesNonExemptEncryption: false,
    },
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-icon.png',
      backgroundColor: '#0A0E1A',
    },
    package: 'com.skypulse.app',
    permissions: [
      'ACCESS_FINE_LOCATION',
      'ACCESS_COARSE_LOCATION',
      'READ_CALENDAR',
      'RECEIVE_BOOT_COMPLETED',
      'VIBRATE',
    ],
  },
  web: {
    bundler: 'metro',
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-location',
    [
      'expo-notifications',
      {
        icon: './assets/images/notification-icon.png',
        color: '#0066FF',
        defaultChannel: 'flight-alerts',
      },
    ],
    [
      'expo-background-fetch',
      {},
    ],
    [
      '@sentry/react-native/expo',
      {
        url: 'https://sentry.io/',
        project: 'skypulse',
        organization: 'skypulse',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    aeroApiKey: process.env.EXPO_PUBLIC_AEROAPI_KEY,
    aviationStackKey: process.env.EXPO_PUBLIC_AVIATIONSTACK_KEY,
    openSkyBaseUrl: 'https://opensky-network.org/api',
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    eas: {
      projectId: process.env.EAS_PROJECT_ID,
    },
  },
});
