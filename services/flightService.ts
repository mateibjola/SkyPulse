/**
 * FlightService - unified abstraction over multiple API sources
 * Implements cascading failover: AeroAPI -> AviationStack -> SQLite cache
 */
import { Flight, FlightSearchResult, AircraftPosition, InboundAircraft } from '@/types';
import * as AeroApi from './aeroApiService';
import * as AviationStack from './aviationStackService';
import * as OpenSky from './openSkyService';
import { getDatabase, deserializeFlight } from '@/lib/database';

type FlightUpdate = Partial<Flight>;

export class FlightService {
  private static instance: FlightService;

  static getInstance(): FlightService {
    if (!FlightService.instance) {
      FlightService.instance = new FlightService();
    }
    return FlightService.instance;
  }

  /**
   * Search for flights by flight number and date
   * Falls back to AviationStack if AeroAPI fails
   */
  async searchFlights(
    flightNumber: string,
    date: string
  ): Promise<FlightSearchResult[]> {
    try {
      const results = await AeroApi.searchFlights(flightNumber, date);
      if (results.length > 0) return results;
    } catch {
      console.warn('[FlightService] AeroAPI search failed, trying AviationStack');
    }

    try {
      return await AviationStack.searchFlightsFallback(flightNumber, date);
    } catch {
      console.warn('[FlightService] AviationStack search also failed');
    }

    return [];
  }

  /**
   * Get full flight details with failover
   */
  async getFlightDetails(
    flightNumber: string,
    date: string
  ): Promise<Partial<Flight> | null> {
    try {
      const details = await AeroApi.getFlightDetails(flightNumber, date);
      if (details) return details;
    } catch {
      console.warn('[FlightService] AeroAPI details failed, trying AviationStack');
    }

    try {
      const details = await AviationStack.getFlightDetailsFallback(flightNumber, date);
      if (details) return details;
    } catch {
      console.warn('[FlightService] AviationStack details also failed');
    }

    // Fall back to SQLite cache
    try {
      const db = await getDatabase();
      const rows = await db.getAllAsync<Record<string, unknown>>(
        'SELECT * FROM flights WHERE flight_number = ? AND date(scheduled_departure) = ? LIMIT 1',
        [flightNumber, date]
      );
      if (rows.length > 0) {
        return deserializeFlight(rows[0]) as unknown as Partial<Flight>;
      }
    } catch {
      console.warn('[FlightService] SQLite cache lookup failed');
    }

    return null;
  }

  /**
   * Refresh a tracked flight's data
   */
  async refreshFlight(flight: Flight): Promise<FlightUpdate> {
    const dateStr = flight.scheduled_departure.split('T')[0];

    try {
      const updated = await AeroApi.getFlightDetails(flight.flight_number, dateStr);
      if (updated) return updated;
    } catch {
      console.warn('[FlightService] AeroAPI refresh failed');
    }

    try {
      const updated = await AviationStack.getFlightDetailsFallback(
        flight.flight_number,
        dateStr
      );
      if (updated) return updated;
    } catch {
      console.warn('[FlightService] AviationStack refresh failed, using cached data');
    }

    return {};
  }

  /**
   * Get live aircraft positions near a location
   */
  async getAircraftNearby(
    lat: number,
    lng: number,
    radiusKm = 100
  ): Promise<AircraftPosition[]> {
    const bbox = OpenSky.getBoundingBoxForLocation(lat, lng, radiusKm);
    return OpenSky.getAircraftInBoundingBox(
      bbox.minLat,
      bbox.maxLat,
      bbox.minLon,
      bbox.maxLon
    );
  }

  /**
   * Get inbound aircraft tracking data (25-hour feature)
   */
  async getInboundAircraft(
    tailNumber: string,
    departureAirport: string
  ): Promise<InboundAircraft | null> {
    return AeroApi.getInboundAircraft(tailNumber, departureAirport);
  }

  /**
   * Get airport delay information
   */
  async getAirportDelays(airportIata: string): Promise<{
    general_delay_minutes: number;
    ground_stops: string[];
    ground_delays: Array<{ reason: string; avg_minutes: number }>;
  } | null> {
    return AeroApi.getAirportDelays(airportIata);
  }

  /**
   * Calculate the appropriate poll interval based on time to departure
   */
  getPollInterval(flight: Flight): number {
    const now = Date.now();
    const depTime = new Date(
      flight.estimated_departure ?? flight.scheduled_departure
    ).getTime();
    const arrTime = new Date(
      flight.estimated_arrival ?? flight.scheduled_arrival
    ).getTime();
    const msToDepart = depTime - now;
    const msToArrive = arrTime - now;

    // Post-landing: poll for 30 min
    if (['landed', 'arrived'].includes(flight.status)) {
      if (now - arrTime < 30 * 60 * 1000) return 60 * 1000;
      return 0; // Stop polling
    }

    // In flight
    if (['en_route', 'departed'].includes(flight.status)) return 30 * 1000;

    // Less than 1 hour to departure
    if (msToDepart < 60 * 60 * 1000) return 60 * 1000;

    // 1-6 hours
    if (msToDepart < 6 * 60 * 60 * 1000) return 5 * 60 * 1000;

    // 6-24 hours
    if (msToDepart < 24 * 60 * 60 * 1000) return 15 * 60 * 1000;

    // 24-48 hours
    if (msToDepart < 48 * 60 * 60 * 1000) return 60 * 60 * 1000;

    // > 48 hours
    return 6 * 60 * 60 * 1000;
  }
}

export const flightService = FlightService.getInstance();
