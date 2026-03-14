import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import { BACKGROUND_TASK_NAME } from '@/constants';
import { flightService } from './flightService';
import { getDatabase, deserializeFlight, serializeFlight } from '@/lib/database';
import { Flight } from '@/types';
import {
  scheduleDelayNotification,
  scheduleGateChangeNotification,
  scheduleBoardingNotification,
} from './notificationService';

TaskManager.defineTask(BACKGROUND_TASK_NAME, async () => {
  try {
    const db = await getDatabase();
    const rows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM flights
       WHERE status NOT IN ('arrived', 'cancelled', 'diverted')
       AND datetime(scheduled_departure) > datetime('now', '-1 day')
       AND datetime(scheduled_departure) < datetime('now', '+2 days')`
    );

    const flights = rows.map(deserializeFlight) as unknown as Flight[];

    for (const flight of flights) {
      try {
        const updates = await flightService.refreshFlight(flight);

        if (Object.keys(updates).length === 0) continue;

        // Check for significant changes and fire notifications
        if (
          updates.delay_minutes !== undefined &&
          Math.abs((updates.delay_minutes ?? 0) - flight.delay_minutes) >= 15
        ) {
          const reason = updates.delay_reasons?.[0]?.description ?? 'Delay reported by airline';
          await scheduleDelayNotification(
            { ...flight, ...updates },
            updates.delay_minutes ?? 0,
            reason
          );
        }

        if (
          updates.departure_gate &&
          updates.departure_gate !== flight.departure_gate &&
          flight.departure_gate
        ) {
          await scheduleGateChangeNotification(
            { ...flight, ...updates },
            updates.departure_gate
          );
        }

        if (updates.status === 'boarding' && flight.status !== 'boarding') {
          await scheduleBoardingNotification({ ...flight, ...updates });
        }

        // Persist the updates
        const serialized = serializeFlight(updates as Record<string, unknown>);
        const setClauses = Object.keys(serialized)
          .map((k) => `${k} = ?`)
          .join(', ');
        const values = [...Object.values(serialized), flight.id];
        await db.runAsync(
          `UPDATE flights SET ${setClauses}, updated_at = ? WHERE id = ?`,
          [...values.slice(0, -1), new Date().toISOString(), flight.id]
        );
      } catch {
        // Individual flight refresh failure shouldn't stop other flights
      }
    }

    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

export const registerBackgroundTask = async (): Promise<void> => {
  try {
    await BackgroundFetch.registerTaskAsync(BACKGROUND_TASK_NAME, {
      minimumInterval: 15 * 60, // 15 minutes
      stopOnTerminate: false,
      startOnBoot: true,
    });
  } catch (error) {
    console.warn('[Background] Registration failed:', error);
  }
};

export const unregisterBackgroundTask = async (): Promise<void> => {
  await BackgroundFetch.unregisterTaskAsync(BACKGROUND_TASK_NAME);
};
