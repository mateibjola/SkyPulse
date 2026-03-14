import { API_CONFIG } from '@/constants';
import { fetchWithRetry } from './apiClient';
import { Flight, FlightSearchResult, AircraftPosition, InboundAircraft } from '@/types';

const API_KEY = process.env.EXPO_PUBLIC_AEROAPI_KEY ?? '';
const BASE_URL = API_CONFIG.AEROAPI_BASE;

const aeroHeaders = {
  'x-apikey': API_KEY,
};

interface AeroFlightResponse {
  flights: AeroFlight[];
  num_pages?: number;
}

interface AeroFlight {
  ident: string;
  ident_iata?: string;
  fa_flight_id: string;
  operator?: string;
  operator_iata?: string;
  operator_name?: string;
  flight_number?: string;
  registration?: string;
  aircraft_type?: string;
  origin: {
    code: string;
    code_iata: string;
    name: string;
    city: string;
    timezone: string;
  };
  destination: {
    code: string;
    code_iata: string;
    name: string;
    city: string;
    timezone: string;
  };
  departure_delay?: number;
  arrival_delay?: number;
  scheduled_out?: string;
  estimated_out?: string;
  actual_out?: string;
  scheduled_off?: string;
  estimated_off?: string;
  actual_off?: string;
  scheduled_on?: string;
  estimated_on?: string;
  actual_on?: string;
  scheduled_in?: string;
  estimated_in?: string;
  actual_in?: string;
  progress_percent?: number;
  status?: string;
  route_distance?: number;
  filed_airspeed?: number;
  filed_altitude?: number;
  last_position?: {
    fa_flight_id: string;
    altitude: number;
    altitude_change: string;
    groundspeed: number;
    heading: number;
    latitude: number;
    longitude: number;
    timestamp: string;
    update_type: string;
  };
  gate_origin?: string;
  gate_destination?: string;
  terminal_origin?: string;
  terminal_destination?: string;
  baggage_claim?: string;
  codeshares?: string[];
  codeshares_iata?: string[];
  cancelled?: boolean;
  diverted?: boolean;
}

const mapFlightStatus = (aeroFlight: AeroFlight): Flight['status'] => {
  if (aeroFlight.cancelled) return 'cancelled';
  if (aeroFlight.diverted) return 'diverted';
  const status = aeroFlight.status?.toLowerCase() ?? '';
  if (status.includes('scheduled')) return 'scheduled';
  if (status.includes('boarding') || status.includes('gate')) return 'boarding';
  if (status.includes('departed') || status.includes('taxi')) return 'departed';
  if (status.includes('en route') || status.includes('airborne')) return 'en_route';
  if (status.includes('landed')) return 'landed';
  if (status.includes('arrived') || status.includes('gate arrival')) return 'arrived';
  return 'scheduled';
};

const mapAeroFlightToFlight = (aeroFlight: AeroFlight): Partial<Flight> => ({
  flight_number: aeroFlight.ident_iata ?? aeroFlight.ident,
  airline_iata: aeroFlight.operator_iata ?? '',
  airline_name: aeroFlight.operator_name ?? aeroFlight.operator ?? '',
  departure_iata: aeroFlight.origin.code_iata ?? aeroFlight.origin.code,
  departure_name: aeroFlight.origin.name,
  departure_city: aeroFlight.origin.city,
  departure_terminal: aeroFlight.terminal_origin ?? null,
  departure_gate: aeroFlight.gate_origin ?? null,
  scheduled_departure: aeroFlight.scheduled_out ?? aeroFlight.scheduled_off ?? '',
  estimated_departure: aeroFlight.estimated_out ?? aeroFlight.estimated_off ?? null,
  actual_departure: aeroFlight.actual_out ?? aeroFlight.actual_off ?? null,
  arrival_iata: aeroFlight.destination.code_iata ?? aeroFlight.destination.code,
  arrival_name: aeroFlight.destination.name,
  arrival_city: aeroFlight.destination.city,
  arrival_terminal: aeroFlight.terminal_destination ?? null,
  arrival_gate: aeroFlight.gate_destination ?? null,
  baggage_claim: aeroFlight.baggage_claim ?? null,
  scheduled_arrival: aeroFlight.scheduled_in ?? aeroFlight.scheduled_on ?? '',
  estimated_arrival: aeroFlight.estimated_in ?? aeroFlight.estimated_on ?? null,
  actual_arrival: aeroFlight.actual_in ?? aeroFlight.actual_on ?? null,
  status: mapFlightStatus(aeroFlight),
  delay_minutes: aeroFlight.departure_delay ?? 0,
  tail_number: aeroFlight.registration ?? null,
  aircraft_type: aeroFlight.aircraft_type ?? null,
  distance_km: aeroFlight.route_distance ? aeroFlight.route_distance * 1.852 : null,
  is_codeshare: (aeroFlight.codeshares?.length ?? 0) > 0,
  delay_reasons: [],
  route_waypoints: [],
});

export const searchFlights = async (
  flightNumber: string,
  date: string
): Promise<FlightSearchResult[]> => {
  const url = `${BASE_URL}/flights/${encodeURIComponent(flightNumber)}?start=${date}&end=${date}&max_pages=1`;
  const data = await fetchWithRetry<AeroFlightResponse>(url, { headers: aeroHeaders }, 3, 'aeroapi');

  return (data.flights ?? []).map((f) => ({
    flight_number: f.ident_iata ?? f.ident,
    airline_name: f.operator_name ?? f.operator ?? '',
    airline_iata: f.operator_iata ?? '',
    departure_iata: f.origin.code_iata ?? f.origin.code,
    departure_city: f.origin.city,
    arrival_iata: f.destination.code_iata ?? f.destination.code,
    arrival_city: f.destination.city,
    scheduled_departure: f.scheduled_out ?? f.scheduled_off ?? '',
    scheduled_arrival: f.scheduled_in ?? f.scheduled_on ?? '',
    status: mapFlightStatus(f),
  }));
};

export const getFlightDetails = async (
  flightNumber: string,
  date: string
): Promise<Partial<Flight> | null> => {
  const url = `${BASE_URL}/flights/${encodeURIComponent(flightNumber)}?start=${date}&end=${date}&max_pages=1`;
  const data = await fetchWithRetry<AeroFlightResponse>(url, { headers: aeroHeaders }, 3, 'aeroapi');

  const flight = data.flights?.[0];
  if (!flight) return null;

  return mapAeroFlightToFlight(flight);
};

export const getFlightById = async (faFlightId: string): Promise<Partial<Flight> | null> => {
  const url = `${BASE_URL}/flights/${encodeURIComponent(faFlightId)}`;
  const data = await fetchWithRetry<{ flights: AeroFlight[] }>(
    url,
    { headers: aeroHeaders },
    3,
    'aeroapi'
  );

  const flight = data.flights?.[0];
  if (!flight) return null;

  return mapAeroFlightToFlight(flight);
};

export const getFlightTrack = async (faFlightId: string): Promise<AircraftPosition | null> => {
  const url = `${BASE_URL}/flights/${encodeURIComponent(faFlightId)}/track`;
  try {
    const data = await fetchWithRetry<{
      positions: Array<{
        fa_flight_id: string;
        altitude: number;
        groundspeed: number;
        heading: number;
        latitude: number;
        longitude: number;
        timestamp: string;
      }>;
    }>(url, { headers: aeroHeaders }, 3, 'aeroapi');

    const last = data.positions?.[data.positions.length - 1];
    if (!last) return null;

    return {
      callsign: faFlightId,
      icao24: faFlightId,
      lat: last.latitude,
      lng: last.longitude,
      altitude: last.altitude * 100, // AeroAPI returns in hundreds of feet
      velocity: last.groundspeed,
      heading: last.heading,
    };
  } catch {
    return null;
  }
};

export const getInboundAircraft = async (
  tailNumber: string,
  depAirport: string
): Promise<InboundAircraft | null> => {
  const url = `${BASE_URL}/flights/${encodeURIComponent(tailNumber)}?max_pages=1`;
  try {
    const data = await fetchWithRetry<AeroFlightResponse>(url, { headers: aeroHeaders }, 3, 'aeroapi');
    const flights = data.flights ?? [];

    // Get the most recent few flights for this tail
    const recentLegs = flights.slice(-4).map((f) => ({
      flight_number: f.ident_iata ?? f.ident,
      origin: f.origin.code_iata ?? f.origin.code,
      destination: f.destination.code_iata ?? f.destination.code,
      status: mapFlightStatus(f),
      delay_minutes: f.departure_delay ?? 0,
      arrival_time: f.estimated_in ?? f.scheduled_in ?? '',
    }));

    const currentFlight = flights.find((f) => f.last_position);
    const currentPosition = currentFlight?.last_position
      ? {
          lat: currentFlight.last_position.latitude,
          lng: currentFlight.last_position.longitude,
          altitude: currentFlight.last_position.altitude * 100,
          speed: currentFlight.last_position.groundspeed,
        }
      : undefined;

    return {
      tail_number: tailNumber,
      previous_legs: recentLegs,
      current_position: currentPosition,
      eta_at_departure: recentLegs[recentLegs.length - 1]?.arrival_time ?? null,
    };
  } catch {
    return null;
  }
};

export const getAirportDelays = async (airportIata: string): Promise<{
  general_delay_minutes: number;
  ground_stops: string[];
  ground_delays: Array<{ reason: string; avg_minutes: number }>;
} | null> => {
  const url = `${BASE_URL}/airports/${encodeURIComponent(airportIata)}/delays`;
  try {
    const data = await fetchWithRetry<{
      delays?: {
        delay_secs?: number;
        reasons?: string[];
      };
    }>(url, { headers: aeroHeaders }, 2, 'aeroapi');

    return {
      general_delay_minutes: Math.round((data.delays?.delay_secs ?? 0) / 60),
      ground_stops: [],
      ground_delays: [],
    };
  } catch {
    return null;
  }
};
