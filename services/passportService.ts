import { getDatabase } from '@/lib/database';
import { PassportStats, YearlyStats, AirlineStats, AircraftCollectionItem, RouteStats } from '@/types/passport';

const CARBON_KG_PER_KM: Record<string, number> = {
  default: 0.115,
  A388: 0.084,
  A350: 0.085,
  B787: 0.089,
  A320: 0.105,
  B737: 0.108,
};

export const computePassportStats = async (year?: number): Promise<PassportStats> => {
  const db = await getDatabase();

  const yearFilter = year
    ? `AND strftime('%Y', scheduled_departure) = '${year}'`
    : '';

  const basicStats = await db.getFirstAsync<{
    total_flights: number;
    total_distance_km: number;
    total_airborne_minutes: number;
    total_delay_minutes: number;
    on_time_count: number;
  }>(
    `SELECT
      COUNT(*) as total_flights,
      COALESCE(SUM(distance_km), 0) as total_distance_km,
      COALESCE(SUM(flight_time_minutes), 0) as total_airborne_minutes,
      COALESCE(SUM(CASE WHEN delay_minutes > 0 THEN delay_minutes ELSE 0 END), 0) as total_delay_minutes,
      COUNT(CASE WHEN delay_minutes <= 15 THEN 1 END) as on_time_count
    FROM flights
    WHERE status IN ('arrived', 'landed') ${yearFilter}`
  );

  const worstDelay = await db.getFirstAsync<{
    flight_number: string;
    delay_minutes: number;
    scheduled_departure: string;
  }>(
    `SELECT flight_number, delay_minutes, scheduled_departure
     FROM flights
     WHERE status IN ('arrived', 'landed') ${yearFilter}
     ORDER BY delay_minutes DESC LIMIT 1`
  );

  const airports = await db.getAllAsync<{ iata: string }>(
    `SELECT DISTINCT departure_iata as iata FROM flights WHERE status IN ('arrived', 'landed') ${yearFilter}
     UNION
     SELECT DISTINCT arrival_iata as iata FROM flights WHERE status IN ('arrived', 'landed') ${yearFilter}`
  );

  const airlines = await db.getAllAsync<{ iata: string }>(
    `SELECT DISTINCT airline_iata as iata FROM flights WHERE status IN ('arrived', 'landed') ${yearFilter}`
  );

  const aircraftTypes = await db.getAllAsync<{ type: string }>(
    `SELECT DISTINCT aircraft_type as type FROM flights
     WHERE aircraft_type IS NOT NULL AND status IN ('arrived', 'landed') ${yearFilter}`
  );

  const topRoute = await db.getFirstAsync<{
    departure_iata: string;
    arrival_iata: string;
    cnt: number;
  }>(
    `SELECT departure_iata, arrival_iata, COUNT(*) as cnt
     FROM flights
     WHERE status IN ('arrived', 'landed') ${yearFilter}
     GROUP BY departure_iata, arrival_iata
     ORDER BY cnt DESC LIMIT 1`
  );

  const topAirline = await db.getFirstAsync<{
    airline_iata: string;
    airline_name: string;
    cnt: number;
  }>(
    `SELECT airline_iata, airline_name, COUNT(*) as cnt
     FROM flights
     WHERE status IN ('arrived', 'landed') ${yearFilter}
     GROUP BY airline_iata
     ORDER BY cnt DESC LIMIT 1`
  );

  const topAirport = await db.getFirstAsync<{
    iata: string;
    name: string;
    cnt: number;
  }>(
    `SELECT departure_iata as iata, departure_name as name, COUNT(*) as cnt
     FROM flights
     WHERE status IN ('arrived', 'landed') ${yearFilter}
     GROUP BY departure_iata
     ORDER BY cnt DESC LIMIT 1`
  );

  // Estimate carbon footprint
  const flightsForCarbon = await db.getAllAsync<{
    aircraft_type: string | null;
    distance_km: number | null;
  }>(
    `SELECT aircraft_type, distance_km FROM flights
     WHERE status IN ('arrived', 'landed') ${yearFilter}`
  );

  const carbonKg = flightsForCarbon.reduce((total, f) => {
    if (!f.distance_km) return total;
    const rate = f.aircraft_type
      ? (CARBON_KG_PER_KM[f.aircraft_type] ?? CARBON_KG_PER_KM.default)
      : CARBON_KG_PER_KM.default;
    return total + f.distance_km * rate;
  }, 0);

  const totalFlights = basicStats?.total_flights ?? 0;
  const onTimeCount = basicStats?.on_time_count ?? 0;

  return {
    total_flights: totalFlights,
    total_distance_km: basicStats?.total_distance_km ?? 0,
    total_airborne_minutes: basicStats?.total_airborne_minutes ?? 0,
    total_delay_minutes: basicStats?.total_delay_minutes ?? 0,
    worst_delay: worstDelay
      ? {
          flight_number: worstDelay.flight_number,
          delay_minutes: worstDelay.delay_minutes,
          date: worstDelay.scheduled_departure,
        }
      : null,
    countries_visited: [], // Would require airport->country mapping
    unique_airports: airports.length,
    unique_airlines: airlines.length,
    unique_aircraft_types: aircraftTypes.length,
    most_frequent_route: topRoute
      ? {
          departure_iata: topRoute.departure_iata,
          arrival_iata: topRoute.arrival_iata,
          count: topRoute.cnt,
        }
      : null,
    most_frequent_airline: topAirline
      ? {
          airline_iata: topAirline.airline_iata,
          airline_name: topAirline.airline_name,
          count: topAirline.cnt,
        }
      : null,
    most_frequent_airport: topAirport
      ? {
          iata: topAirport.iata,
          name: topAirport.name,
          count: topAirport.cnt,
        }
      : null,
    on_time_percentage:
      totalFlights > 0 ? Math.round((onTimeCount / totalFlights) * 100) : 100,
    average_delay_minutes:
      totalFlights > 0
        ? Math.round((basicStats?.total_delay_minutes ?? 0) / totalFlights)
        : 0,
    carbon_footprint_kg: Math.round(carbonKg),
  };
};

export const getAirlineStats = async (): Promise<AirlineStats[]> => {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    airline_iata: string;
    airline_name: string;
    flight_count: number;
    total_distance_km: number;
    on_time_count: number;
    total_delay_minutes: number;
  }>(
    `SELECT
      airline_iata,
      airline_name,
      COUNT(*) as flight_count,
      COALESCE(SUM(distance_km), 0) as total_distance_km,
      COUNT(CASE WHEN delay_minutes <= 15 THEN 1 END) as on_time_count,
      COALESCE(SUM(CASE WHEN delay_minutes > 0 THEN delay_minutes ELSE 0 END), 0) as total_delay_minutes
    FROM flights
    WHERE status IN ('arrived', 'landed')
    GROUP BY airline_iata
    ORDER BY flight_count DESC`
  );

  return rows.map((r) => ({
    airline_iata: r.airline_iata,
    airline_name: r.airline_name,
    flight_count: r.flight_count,
    total_distance_km: r.total_distance_km,
    on_time_percentage:
      r.flight_count > 0
        ? Math.round((r.on_time_count / r.flight_count) * 100)
        : 100,
    average_delay_minutes:
      r.flight_count > 0 ? Math.round(r.total_delay_minutes / r.flight_count) : 0,
  }));
};

export const getAircraftCollection = async (): Promise<AircraftCollectionItem[]> => {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    aircraft_type: string;
    aircraft_name: string | null;
    flight_count: number;
    oldest: string;
    newest: string;
  }>(
    `SELECT
      aircraft_type,
      aircraft_name,
      COUNT(*) as flight_count,
      MIN(scheduled_departure) as oldest,
      MAX(scheduled_departure) as newest
    FROM flights
    WHERE aircraft_type IS NOT NULL AND status IN ('arrived', 'landed')
    GROUP BY aircraft_type
    ORDER BY flight_count DESC`
  );

  return rows.map((r) => ({
    aircraft_type: r.aircraft_type,
    aircraft_name: r.aircraft_name,
    flight_count: r.flight_count,
    tail_numbers: [],
    oldest_flight_date: r.oldest,
    newest_flight_date: r.newest,
    photo_url: null,
  }));
};

export const getRouteStats = async (): Promise<RouteStats[]> => {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    departure_iata: string;
    departure_city: string;
    arrival_iata: string;
    arrival_city: string;
    flight_count: number;
    avg_delay: number;
    last_flown: string;
    distance_km: number;
  }>(
    `SELECT
      departure_iata,
      departure_city,
      arrival_iata,
      arrival_city,
      COUNT(*) as flight_count,
      COALESCE(AVG(delay_minutes), 0) as avg_delay,
      MAX(scheduled_departure) as last_flown,
      COALESCE(AVG(distance_km), 0) as distance_km
    FROM flights
    WHERE status IN ('arrived', 'landed')
    GROUP BY departure_iata, arrival_iata
    ORDER BY flight_count DESC`
  );

  return rows.map((r) => ({
    departure_iata: r.departure_iata,
    departure_city: r.departure_city,
    arrival_iata: r.arrival_iata,
    arrival_city: r.arrival_city,
    flight_count: r.flight_count,
    average_delay_minutes: Math.round(r.avg_delay),
    last_flown: r.last_flown,
    distance_km: Math.round(r.distance_km),
  }));
};
