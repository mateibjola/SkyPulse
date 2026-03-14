/**
 * Generate a UUID v4
 */
export const generateId = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

/**
 * Format minutes as human-readable duration (e.g., "2h 34m")
 */
export const formatDuration = (minutes: number): string => {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
};

/**
 * Format distance in km or miles
 */
export const formatDistance = (km: number, unit: 'km' | 'mi' = 'km'): string => {
  if (unit === 'mi') {
    return `${Math.round(km * 0.621371).toLocaleString()} mi`;
  }
  return `${Math.round(km).toLocaleString()} km`;
};

/**
 * Calculate great-circle distance between two lat/lng points (Haversine)
 */
export const calculateDistance = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Format a flight number to IATA standard (e.g., "ba117" -> "BA117")
 */
export const normalizeFlightNumber = (input: string): string => {
  return input.replace(/[\s-]/g, '').toUpperCase();
};

/**
 * Validate flight number format
 */
export const isValidFlightNumber = (flightNumber: string): boolean => {
  return /^[A-Z]{2}\d{1,4}[A-Z]?$/.test(flightNumber);
};

/**
 * Format a countdown from now to a target datetime
 */
export const formatCountdown = (targetIso: string): string => {
  const target = new Date(targetIso).getTime();
  const now = Date.now();
  const diffMs = target - now;

  if (diffMs <= 0) return 'Now';

  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) {
    const remainingHours = diffHours % 24;
    return remainingHours > 0 ? `${diffDays}d ${remainingHours}h` : `${diffDays}d`;
  }
  if (diffHours > 0) {
    const remainingMins = diffMins % 60;
    return remainingMins > 0 ? `${diffHours}h ${remainingMins}m` : `${diffHours}h`;
  }
  return `${diffMins}m`;
};

/**
 * Calculate flight progress percentage (0-100)
 */
export const calculateFlightProgress = (
  scheduledDeparture: string,
  scheduledArrival: string,
  estimatedArrival?: string | null
): number => {
  const now = Date.now();
  const dep = new Date(scheduledDeparture).getTime();
  const arr = new Date(estimatedArrival ?? scheduledArrival).getTime();

  if (now <= dep) return 0;
  if (now >= arr) return 100;

  return Math.round(((now - dep) / (arr - dep)) * 100);
};

/**
 * Format delay status text
 */
export const formatDelay = (delayMinutes: number): string => {
  if (delayMinutes <= 0) return 'On Time';
  if (delayMinutes < 60) return `+${delayMinutes}m`;
  const hours = Math.floor(delayMinutes / 60);
  const mins = delayMinutes % 60;
  return mins > 0 ? `+${hours}h ${mins}m` : `+${hours}h`;
};

/**
 * Check if a flight number format matches common patterns
 */
export const extractFlightNumberComponents = (
  flightNumber: string
): { airline: string; number: string } | null => {
  const match = flightNumber.toUpperCase().match(/^([A-Z]{2})(\d{1,4}[A-Z]?)$/);
  if (!match) return null;
  return { airline: match[1], number: match[2] };
};
