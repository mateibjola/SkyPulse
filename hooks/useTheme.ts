import { useColorScheme } from 'react-native';
import { useSettingsStore } from '@/stores';
import { Colors } from '@/constants';

export const useTheme = () => {
  const systemScheme = useColorScheme();
  const { settings } = useSettingsStore();

  const scheme =
    settings.theme === 'system' ? (systemScheme ?? 'light') : settings.theme;

  const colors = Colors[scheme];
  const isDark = scheme === 'dark';

  return { colors, isDark, scheme };
};
