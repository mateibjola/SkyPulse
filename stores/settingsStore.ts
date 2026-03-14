import { create } from 'zustand';
import { AppSettings } from '@/types';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SETTINGS_KEY = 'skypulse_settings';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  accent_colour: '#0066FF',
  map_style: 'standard',
  distance_unit: 'km',
  temperature_unit: 'C',
  time_format: '12h',
  speed_unit: 'kts',
  notification_delay: true,
  notification_gate_change: true,
  notification_boarding: true,
  notification_departure: true,
  notification_landing: true,
  notification_friend_alerts: true,
  notification_checkin_reminder: true,
  personal_buffer_minutes: 15,
  cloud_sync_enabled: true,
  calendar_sync_enabled: false,
  calendar_id: null,
};

interface SettingsStore {
  settings: AppSettings;
  isLoaded: boolean;

  loadSettings: () => Promise<void>;
  updateSettings: (updates: Partial<AppSettings>) => Promise<void>;
  resetSettings: () => Promise<void>;
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  isLoaded: false,

  loadSettings: async () => {
    try {
      const stored = await AsyncStorage.getItem(SETTINGS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<AppSettings>;
        set({ settings: { ...DEFAULT_SETTINGS, ...parsed }, isLoaded: true });
      } else {
        set({ isLoaded: true });
      }
    } catch {
      set({ isLoaded: true });
    }
  },

  updateSettings: async (updates) => {
    const newSettings = { ...get().settings, ...updates };
    set({ settings: newSettings });
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
  },

  resetSettings: async () => {
    set({ settings: DEFAULT_SETTINGS });
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(DEFAULT_SETTINGS));
  },
}));
