import { API_CONFIG } from '@/constants';
import { fetchWithRetry } from './apiClient';
import { Flight, FlightSearchResult } from '@/types';

const API_KEY = process.env.EXPO_PUBLIC_AVIATIONSTACK_KEY ?? '';
const BASE_URL = API_CONFIG.AVIATIONSTACK_BASE;

interface AviationStackFlight {
  flight_date: string;
  flight_status: string;
  departure: {
    airport: string;
    timezone: string;
    iata: string;
    terminal?: string;
    gate?: string;
    delay?: number;
    scheduled: string;
    estimated?: string;
    actual?: string;
  };
  arrival: {
    airport: string;
    timezone: string;
    iata: string;
    terminal?: string;
    gate?: string;
    baggage?: string;
    delay?: number;
    scheduled: string;
    estimated?: string;
    actual?: string;
  };
  airline: {
    name: string;
    iata: string;
  };
  flight: {
    number: string;
    iata: string;
    codeshared?: {
      airline_name: string;
      airline_iata: string;
      flight_number: string;
      flight_iata: string;
    };
  };
  aircraft?: {
    registration?: string;
    iata?: string;
    icao?: string;
  };
}

const mapStatus = (status: string): Flight['status'] => {
  switch (status.toLowerCase()) {
    case 'scheduled': return 'scheduled';
    case 'active': return 'en_route';
    case 'landed': return 'landed';
    case 'cancelled': return 'cancelled';
    case 'incident': return 'diverted';
    case 'diverted': return 'diverted';
    default: return 'scheduled';
  }
};

export const searchFlightsFallback = async (
  flightNumber: string,
  date: string
): Promise<FlightSearchResult[]> => {
  const url = `${BASE_URL}/flights?access_key=${API_KEY}&flight_iata=${encodeURIComponent(flightNumber)}&flight_date=${date}`;
  const data = await fetchWithRetry<{ data: AviationStackFlight[] }>(
    url,
    {},
    2,
    'aviationstack'
  );

  return (data.data ?? []).map((f) => ({
    flight_number: f.flight.iata,
    airline_name: f.airline.name,
    airline_iata: f.airline.iata,
    departure_iata: f.departure.iata,
    departure_city: f.departure.airport,
    arrival_iata: f.arrival.iata,
    arrival_city: f.arrival.airport,
    scheduled_departure: f.departure.scheduled,
    scheduled_arrival: f.arrival.scheduled,
    status: mapStatus(f.flight_status),
  }));
};

export const getFlightDetailsFallback = async (
  flightNumber: string,
  date: string
): Promise<Partial<Flight> | null> => {
  const url = `${BASE_URL}/flights?access_key=${API_KEY}&flight_iata=${encodeURIComponent(flightNumber)}&flight_date=${date}`;
  const data = await fetchWithRetry<{ data: AviationStackFlight[] }>(
    url,
    {},
    2,
    'aviationstack'
  );

  const f = data.data?.[0];
  if (!f) return null;

  return {
    flight_number: f.flight.iata,
    airline_iata: f.airline.iata,
    airline_name: f.airline.name,
    departure_iata: f.departure.iata,
    departure_name: f.departure.airport,
    departure_city: f.departure.airport,
    departure_terminal: f.departure.terminal ?? null,
    departure_gate: f.departure.gate ?? null,
    scheduled_departure: f.departure.scheduled,
    estimated_departure: f.departure.estimated ?? null,
    actual_departure: f.departure.actual ?? null,
    arrival_iata: f.arrival.iata,
    arrival_name: f.arrival.airport,
    arrival_city: f.arrival.airport,
    arrival_terminal: f.arrival.terminal ?? null,
    arrival_gate: f.arrival.gate ?? null,
    baggage_claim: f.arrival.baggage ?? null,
    scheduled_arrival: f.arrival.scheduled,
    estimated_arrival: f.arrival.estimated ?? null,
    actual_arrival: f.arrival.actual ?? null,
    status: mapStatus(f.flight_status),
    delay_minutes: f.departure.delay ?? 0,
    tail_number: f.aircraft?.registration ?? null,
    aircraft_type: f.aircraft?.iata ?? null,
    is_codeshare: !!f.flight.codeshared,
    operating_carrier: f.flight.codeshared?.airline_iata ?? null,
    delay_reasons: [],
    route_waypoints: [],
  };
};
