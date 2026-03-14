import { DelayType } from '@/types';

export const DELAY_TYPE_CONFIG: Record<
  DelayType,
  { icon: string; label: string; colour: string }
> = {
  late_aircraft: {
    icon: '✈️',
    label: 'Late Aircraft',
    colour: '#F59E0B',
  },
  weather: {
    icon: '⛈️',
    label: 'Weather',
    colour: '#3B82F6',
  },
  atc_congestion: {
    icon: '🗼',
    label: 'ATC Congestion',
    colour: '#8B5CF6',
  },
  ground_stop: {
    icon: '🛑',
    label: 'Ground Stop',
    colour: '#EF4444',
  },
  crew: {
    icon: '👤',
    label: 'Crew',
    colour: '#F97316',
  },
  maintenance: {
    icon: '🔧',
    label: 'Maintenance',
    colour: '#6B7280',
  },
  airport_operations: {
    icon: '🏢',
    label: 'Airport Operations',
    colour: '#EC4899',
  },
  security: {
    icon: '🛡️',
    label: 'Security',
    colour: '#DC2626',
  },
  knock_on: {
    icon: '🔗',
    label: 'Knock-on Delay',
    colour: '#F59E0B',
  },
};

export const CONNECTION_RISK_COLOURS = {
  comfortable: '#22C55E',
  moderate: '#F59E0B',
  tight: '#F97316',
  risky: '#EF4444',
} as const;

export const FLIGHT_STATUS_COLOURS = {
  scheduled: '#94A3B8',
  boarding: '#3B82F6',
  departed: '#22C55E',
  en_route: '#3B82F6',
  landed: '#22C55E',
  arrived: '#22C55E',
  cancelled: '#EF4444',
  diverted: '#F97316',
} as const;

export const FLIGHT_STATUS_LABELS = {
  scheduled: 'Scheduled',
  boarding: 'Boarding',
  departed: 'Departed',
  en_route: 'En Route',
  landed: 'Landed',
  arrived: 'Arrived',
  cancelled: 'Cancelled',
  diverted: 'Diverted',
} as const;
