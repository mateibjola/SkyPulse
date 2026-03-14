export * from './theme';
export * from './delays';

export const POLL_INTERVALS = {
  FAR_FUTURE: 6 * 60 * 60 * 1000,      // > 48h: 6 hours
  DAY_AHEAD: 60 * 60 * 1000,            // 24-48h: 1 hour
  SAME_DAY: 15 * 60 * 1000,             // 6-24h: 15 minutes
  HOURS_AWAY: 5 * 60 * 1000,            // 1-6h: 5 minutes
  IMMINENT: 60 * 1000,                  // < 1h: 60 seconds
  IN_FLIGHT: 30 * 1000,                 // In flight: 30 seconds
  POST_LANDING: 60 * 1000,              // Post-landing: 60 seconds
} as const;

export const API_CONFIG = {
  AEROAPI_BASE: 'https://aeroapi.flightaware.com/aeroapi',
  AVIATIONSTACK_BASE: 'http://api.aviationstack.com/v1',
  OPENSKY_BASE: 'https://opensky-network.org/api',
  OPEN_METEO_BASE: 'https://api.open-meteo.com/v1',
  AWC_BASE: 'https://aviationweather.gov/api/data',
  REQUEST_TIMEOUT: 10000,
  MAX_RETRIES: 3,
} as const;

export const DB_VERSION = 1;

export const NOTIFICATION_CHANNELS = {
  FLIGHT_ALERTS: 'flight-alerts',
  FRIEND_ALERTS: 'friend-alerts',
  CHECKIN: 'checkin-reminders',
} as const;

export const BACKGROUND_TASK_NAME = 'SKYPULSE_BACKGROUND_FETCH';

export const MAX_NOTES_LENGTH = 5000;

export const FRIEND_INVITE_EXPIRY_DAYS = 7;

export const INBOUND_TRACKING_HOURS = 25;
