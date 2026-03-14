import { useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { Flight } from '@/types';
import { flightService } from '@/services';
import { useFlightStore } from '@/stores';

export const useFlightPolling = (flightId: string) => {
  const { getFlightById, updateFlight } = useFlightStore();
  const flight = getFlightById(flightId);
  const intervalRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const appStateRef = useRef(AppState.currentState);

  const refresh = useCallback(async () => {
    if (!flight) return;

    try {
      const updates = await flightService.refreshFlight(flight);
      if (Object.keys(updates).length > 0) {
        await updateFlight(flight.id, updates);
      }
    } catch {
      // Fail silently — offline or API issue
    }
  }, [flight, updateFlight]);

  const scheduleNextPoll = useCallback(() => {
    if (!flight) return;

    const interval = flightService.getPollInterval(flight);
    if (interval === 0) return; // Stop polling for completed flights

    intervalRef.current = setTimeout(() => {
      refresh().then(scheduleNextPoll);
    }, interval);
  }, [flight, refresh]);

  useEffect(() => {
    refresh();
    scheduleNextPoll();

    const subscription = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (
        appStateRef.current.match(/inactive|background/) &&
        state === 'active'
      ) {
        // App came to foreground — refresh immediately
        if (intervalRef.current) clearTimeout(intervalRef.current);
        refresh().then(scheduleNextPoll);
      }
      appStateRef.current = state;
    });

    return () => {
      if (intervalRef.current) clearTimeout(intervalRef.current);
      subscription.remove();
    };
  }, [flightId]);

  return { flight, refresh };
};
