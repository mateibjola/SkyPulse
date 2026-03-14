import { API_CONFIG } from '@/constants';
import { fetchWithRetry } from './apiClient';
import { AircraftPosition } from '@/types';

const BASE_URL = API_CONFIG.OPENSKY_BASE;

interface OpenSkyStateVector {
  icao24: string;
  callsign: string | null;
  origin_country: string;
  time_position: number | null;
  last_contact: number;
  longitude: number | null;
  latitude: number | null;
  baro_altitude: number | null;
  on_ground: boolean;
  velocity: number | null;
  true_track: number | null;
  vertical_rate: number | null;
  sensors: number[] | null;
  geo_altitude: number | null;
  squawk: string | null;
  spi: boolean;
  position_source: number;
}

interface OpenSkyResponse {
  time: number;
  states: OpenSkyStateVector[] | null;
}

export const getAircraftInBoundingBox = async (
  minLat: number,
  maxLat: number,
  minLon: number,
  maxLon: number
): Promise<AircraftPosition[]> => {
  const url = `${BASE_URL}/states/all?lamin=${minLat}&lomin=${minLon}&lamax=${maxLat}&lomax=${maxLon}`;

  try {
    const data = await fetchWithRetry<OpenSkyResponse>(url, {}, 2, 'opensky');
    if (!data.states) return [];

    return data.states
      .filter((s) => s.latitude != null && s.longitude != null && !s.on_ground)
      .map((s) => ({
        callsign: s.callsign?.trim() ?? s.icao24,
        icao24: s.icao24,
        lat: s.latitude!,
        lng: s.longitude!,
        altitude: (s.baro_altitude ?? s.geo_altitude ?? 0) * 3.28084, // m to ft
        velocity: (s.velocity ?? 0) * 1.944, // m/s to knots
        heading: s.true_track ?? 0,
      }));
  } catch {
    return [];
  }
};

export const getBoundingBoxForLocation = (
  lat: number,
  lng: number,
  radiusKm: number
): { minLat: number; maxLat: number; minLon: number; maxLon: number } => {
  const latDelta = radiusKm / 111;
  const lngDelta = radiusKm / (111 * Math.cos((lat * Math.PI) / 180));

  return {
    minLat: lat - latDelta,
    maxLat: lat + latDelta,
    minLon: lng - lngDelta,
    maxLon: lng + lngDelta,
  };
};
