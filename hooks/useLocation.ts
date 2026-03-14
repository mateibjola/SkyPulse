import { useState, useEffect } from 'react';
import * as Location from 'expo-location';

interface LocationState {
  lat: number | null;
  lng: number | null;
  isLoading: boolean;
  error: string | null;
  hasPermission: boolean;
}

export const useLocation = (enabled = true) => {
  const [state, setState] = useState<LocationState>({
    lat: null,
    lng: null,
    isLoading: false,
    error: null,
    hasPermission: false,
  });

  useEffect(() => {
    if (!enabled) return;

    let subscription: Location.LocationSubscription | null = null;

    const startTracking = async () => {
      setState((s) => ({ ...s, isLoading: true }));

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setState((s) => ({
          ...s,
          isLoading: false,
          hasPermission: false,
          error: 'Location permission denied',
        }));
        return;
      }

      setState((s) => ({ ...s, hasPermission: true }));

      try {
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        setState((s) => ({
          ...s,
          lat: location.coords.latitude,
          lng: location.coords.longitude,
          isLoading: false,
        }));
      } catch (error) {
        setState((s) => ({
          ...s,
          isLoading: false,
          error: String(error),
        }));
      }
    };

    startTracking();

    return () => {
      if (subscription) subscription.remove();
    };
  }, [enabled]);

  return state;
};
