import { format, formatDistance, parseISO, isValid, addMinutes } from 'date-fns';
import { formatInTimeZone, toZonedTime } from 'date-fns-tz';

/**
 * Format a UTC ISO datetime in a given IANA timezone
 */
export const formatInTz = (
  isoString: string,
  timezone: string,
  formatStr: string = 'HH:mm'
): string => {
  try {
    return formatInTimeZone(new Date(isoString), timezone, formatStr);
  } catch {
    return '--:--';
  }
};

/**
 * Format time for display, respecting user's 12h/24h preference
 */
export const formatTime = (
  isoString: string,
  timezone: string,
  use12Hour = true
): string => {
  const formatStr = use12Hour ? 'h:mm a' : 'HH:mm';
  return formatInTz(isoString, timezone, formatStr);
};

/**
 * Format date for display
 */
export const formatDate = (
  isoString: string,
  timezone: string,
  formatStr = 'EEE, MMM d'
): string => {
  return formatInTz(isoString, timezone, formatStr);
};

/**
 * Format relative time (e.g., "in 2 hours", "3 days ago")
 */
export const formatRelative = (isoString: string): string => {
  try {
    const date = parseISO(isoString);
    if (!isValid(date)) return '';
    return formatDistance(date, new Date(), { addSuffix: true });
  } catch {
    return '';
  }
};

/**
 * Get the local time at an airport given UTC departure time and airport timezone
 */
export const getLocalAirportTime = (
  utcIso: string,
  airportTimezone: string
): Date => {
  return toZonedTime(new Date(utcIso), airportTimezone);
};

/**
 * Format duration between two ISO datetimes
 */
export const formatFlightDuration = (
  departureIso: string,
  arrivalIso: string
): string => {
  const dep = new Date(departureIso).getTime();
  const arr = new Date(arrivalIso).getTime();
  const diffMinutes = Math.round((arr - dep) / 60000);

  if (diffMinutes < 0) return '--';

  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
};

/**
 * Get the day difference (for overnight flights)
 */
export const getDayDifference = (
  departureIso: string,
  arrivalIso: string,
  depTz: string,
  arrTz: string
): number => {
  const depLocal = toZonedTime(new Date(departureIso), depTz);
  const arrLocal = toZonedTime(new Date(arrivalIso), arrTz);

  const depDay = new Date(depLocal).setHours(0, 0, 0, 0);
  const arrDay = new Date(arrLocal).setHours(0, 0, 0, 0);

  return Math.round((arrDay - depDay) / 86400000);
};

/**
 * Format a date for use in API queries (YYYY-MM-DD)
 */
export const toApiDate = (date: Date = new Date()): string => {
  return format(date, 'yyyy-MM-dd');
};
