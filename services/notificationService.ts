import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { NOTIFICATION_CHANNELS } from '@/constants';
import { Flight } from '@/types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const registerForPushNotifications = async (): Promise<string | null> => {
  if (!Device.isDevice) {
    console.warn('Push notifications not available on simulator');
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') return null;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.FLIGHT_ALERTS, {
      name: 'Flight Alerts',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#0066FF',
    });

    await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.FRIEND_ALERTS, {
      name: 'Friend Flight Alerts',
      importance: Notifications.AndroidImportance.DEFAULT,
    });

    await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.CHECKIN, {
      name: 'Check-in Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const token = await Notifications.getExpoPushTokenAsync();
  return token.data;
};

export const scheduleDelayNotification = async (
  flight: Flight,
  delayMinutes: number,
  reason: string
): Promise<void> => {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `${flight.flight_number} Delay Alert`,
      body: `Your flight is now delayed by ${delayMinutes} minutes. ${reason}`,
      data: { flightId: flight.id, type: 'delay' },
      sound: 'default',
    },
    trigger: null,
  });
};

export const scheduleGateChangeNotification = async (
  flight: Flight,
  newGate: string
): Promise<void> => {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `Gate Change — ${flight.flight_number}`,
      body: `Your flight has been moved to gate ${newGate}`,
      data: { flightId: flight.id, type: 'gate_change' },
      sound: 'default',
    },
    trigger: null,
  });
};

export const scheduleBoardingNotification = async (flight: Flight): Promise<void> => {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `Now Boarding — ${flight.flight_number}`,
      body: `Boarding has started at gate ${flight.departure_gate ?? 'TBD'}. Seat ${flight.seat ?? 'assigned at gate'}.`,
      data: { flightId: flight.id, type: 'boarding' },
      sound: 'default',
    },
    trigger: null,
  });
};

export const scheduleCheckinReminder = async (flight: Flight): Promise<void> => {
  const checkInTime = new Date(flight.scheduled_departure);
  checkInTime.setHours(checkInTime.getHours() - 24);

  if (checkInTime > new Date()) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Check-in Open — ${flight.flight_number}`,
        body: `Online check-in is now open for your flight from ${flight.departure_city} to ${flight.arrival_city}.`,
        data: { flightId: flight.id, type: 'checkin' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: checkInTime,
      },
    });
  }
};

export const scheduleLateInboundAlert = async (
  flight: Flight,
  inboundDelayMinutes: number,
  fromCity: string
): Promise<void> => {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `Late Inbound — ${flight.flight_number}`,
      body: `Your aircraft is arriving late from ${fromCity} (${inboundDelayMinutes} min behind). Your flight may be affected.`,
      data: { flightId: flight.id, type: 'late_inbound' },
      sound: 'default',
    },
    trigger: null,
  });
};

export const cancelFlightNotifications = async (flightId: string): Promise<void> => {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const toCancel = scheduled.filter(
    (n) => (n.content.data as Record<string, unknown>)?.flightId === flightId
  );
  await Promise.all(toCancel.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
};
