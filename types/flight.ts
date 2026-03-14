export type FlightStatus =
  | 'scheduled'
  | 'boarding'
  | 'departed'
  | 'en_route'
  | 'landed'
  | 'arrived'
  | 'cancelled'
  | 'diverted';

export type TravelReason = 'business' | 'personal' | 'crew';

export type FlightSource = 'manual' | 'calendar' | 'email' | 'tripit' | 'friend';

export type DelayType =
  | 'late_aircraft'
  | 'weather'
  | 'atc_congestion'
  | 'ground_stop'
  | 'crew'
  | 'maintenance'
  | 'airport_operations'
  | 'security'
  | 'knock_on';

export interface DelayReason {
  type: DelayType;
  description: string;
  confidence: number;
}

export interface RouteWaypoint {
  lat: number;
  lng: number;
  alt: number;
  timestamp: string;
}

export interface Flight {
  id: string;
  flight_number: string;
  airline_iata: string;
  airline_name: string;
  departure_iata: string;
  departure_name: string;
  departure_city: string;
  departure_terminal: string | null;
  departure_gate: string | null;
  scheduled_departure: string;
  estimated_departure: string | null;
  actual_departure: string | null;
  arrival_iata: string;
  arrival_name: string;
  arrival_city: string;
  arrival_terminal: string | null;
  arrival_gate: string | null;
  baggage_claim: string | null;
  scheduled_arrival: string;
  estimated_arrival: string | null;
  actual_arrival: string | null;
  status: FlightStatus;
  delay_minutes: number;
  delay_reasons: DelayReason[];
  tail_number: string | null;
  aircraft_type: string | null;
  aircraft_name: string | null;
  aircraft_age_years: number | null;
  seat: string | null;
  booking_ref: string | null;
  travel_reason: TravelReason | null;
  notes: string | null;
  taxi_out_minutes: number | null;
  taxi_in_minutes: number | null;
  flight_time_minutes: number | null;
  distance_km: number | null;
  route_waypoints: RouteWaypoint[];
  is_codeshare: boolean;
  operating_carrier: string | null;
  source: FlightSource;
  created_at: string;
  updated_at: string;
}

export interface FlightSearchResult {
  flight_number: string;
  airline_name: string;
  airline_iata: string;
  departure_iata: string;
  departure_city: string;
  arrival_iata: string;
  arrival_city: string;
  scheduled_departure: string;
  scheduled_arrival: string;
  status: FlightStatus;
}

export interface Airport {
  iata: string;
  name: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  timezone: string;
}

export interface AircraftPosition {
  callsign: string;
  icao24: string;
  lat: number;
  lng: number;
  altitude: number;
  velocity: number;
  heading: number;
  aircraft_type?: string;
  airline?: string;
}

export interface AirportWeather {
  temperature_c: number;
  wind_speed_kts: number;
  wind_direction: number;
  visibility_sm: number;
  ceiling_ft: number | null;
  conditions: string;
  raw_metar: string;
  updated_at: string;
}

export interface ConnectionRisk {
  level: 'comfortable' | 'moderate' | 'tight' | 'risky';
  available_minutes: number;
  mct_minutes: number;
  buffer_minutes: number;
  walk_time_minutes: number;
  message: string;
}

export interface InboundAircraft {
  tail_number: string;
  previous_legs: {
    flight_number: string;
    origin: string;
    destination: string;
    status: FlightStatus;
    delay_minutes: number;
    arrival_time: string;
  }[];
  current_position?: {
    lat: number;
    lng: number;
    altitude: number;
    speed: number;
  };
  eta_at_departure: string | null;
}
