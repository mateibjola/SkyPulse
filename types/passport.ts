export interface PassportStats {
  total_flights: number;
  total_distance_km: number;
  total_airborne_minutes: number;
  total_delay_minutes: number;
  worst_delay: {
    flight_number: string;
    delay_minutes: number;
    date: string;
  } | null;
  countries_visited: string[];
  unique_airports: number;
  unique_airlines: number;
  unique_aircraft_types: number;
  most_frequent_route: {
    departure_iata: string;
    arrival_iata: string;
    count: number;
  } | null;
  most_frequent_airline: {
    airline_iata: string;
    airline_name: string;
    count: number;
  } | null;
  most_frequent_airport: {
    iata: string;
    name: string;
    count: number;
  } | null;
  on_time_percentage: number;
  average_delay_minutes: number;
  carbon_footprint_kg: number;
}

export interface YearlyStats extends PassportStats {
  year: number;
  top_airline: string;
  longest_flight: {
    flight_number: string;
    distance_km: number;
    route: string;
  } | null;
  new_countries: string[];
  highlight_moment: string;
}

export interface AirlineStats {
  airline_iata: string;
  airline_name: string;
  flight_count: number;
  total_distance_km: number;
  on_time_percentage: number;
  average_delay_minutes: number;
}

export interface AircraftCollectionItem {
  aircraft_type: string;
  aircraft_name: string | null;
  flight_count: number;
  tail_numbers: string[];
  oldest_flight_date: string;
  newest_flight_date: string;
  photo_url: string | null;
}

export interface RouteStats {
  departure_iata: string;
  departure_city: string;
  arrival_iata: string;
  arrival_city: string;
  flight_count: number;
  average_delay_minutes: number;
  last_flown: string;
  distance_km: number;
}
