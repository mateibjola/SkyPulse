import { fetchWithRetry } from './apiClient';
import { AirportWeather } from '@/types';
import { API_CONFIG } from '@/constants';

const AWC_BASE = API_CONFIG.AWC_BASE;

interface MetarResponse {
  data: Array<{
    metar_id: number;
    icaoId: string;
    receiptTime: string;
    obsTime: number;
    temp: number;
    dewp: number;
    wdir: number | string;
    wspd: number;
    visib: number | string;
    altim: number;
    wxString?: string;
    skyCondition?: Array<{
      skyCover: string;
      cloudBase?: number;
    }>;
    rawOb: string;
  }>;
}

export const getAirportWeather = async (airportIata: string): Promise<AirportWeather | null> => {
  const url = `${AWC_BASE}/metar?ids=${airportIata}&format=json&hours=1&taf=false`;

  try {
    const data = await fetchWithRetry<MetarResponse>(url, {}, 2, 'awc');
    const metar = data.data?.[0];
    if (!metar) return null;

    // Find lowest cloud base for ceiling
    const ceiling = metar.skyCondition
      ?.filter((s) => ['BKN', 'OVC', 'OVX'].includes(s.skyCover))
      ?.sort((a, b) => (a.cloudBase ?? 0) - (b.cloudBase ?? 0))[0]?.cloudBase ?? null;

    const visibility =
      typeof metar.visib === 'string'
        ? parseFloat(metar.visib) || 10
        : metar.visib ?? 10;

    return {
      temperature_c: metar.temp,
      wind_speed_kts: metar.wspd,
      wind_direction: typeof metar.wdir === 'number' ? metar.wdir : 0,
      visibility_sm: visibility,
      ceiling_ft: ceiling,
      conditions: metar.wxString ?? 'Clear',
      raw_metar: metar.rawOb,
      updated_at: new Date().toISOString(),
    };
  } catch {
    return null;
  }
};

export const getWeatherDescription = (weather: AirportWeather): string => {
  const conditions = [];

  if (weather.visibility_sm < 1) conditions.push('Very Low Visibility');
  else if (weather.visibility_sm < 3) conditions.push('Low Visibility');

  if (weather.ceiling_ft != null && weather.ceiling_ft < 500) conditions.push('Very Low Ceiling');
  else if (weather.ceiling_ft != null && weather.ceiling_ft < 1500) conditions.push('Low Ceiling');

  if (weather.wind_speed_kts > 30) conditions.push('Strong Winds');
  else if (weather.wind_speed_kts > 20) conditions.push('Moderate Winds');

  if (weather.conditions !== 'Clear' && weather.conditions !== '') {
    conditions.push(weather.conditions);
  }

  return conditions.length > 0 ? conditions.join(' · ') : 'Clear';
};

export const getWeatherSeverity = (weather: AirportWeather): 'good' | 'moderate' | 'poor' => {
  if (
    weather.visibility_sm < 1 ||
    (weather.ceiling_ft != null && weather.ceiling_ft < 500) ||
    weather.wind_speed_kts > 35
  ) {
    return 'poor';
  }

  if (
    weather.visibility_sm < 3 ||
    (weather.ceiling_ft != null && weather.ceiling_ft < 1500) ||
    weather.wind_speed_kts > 20
  ) {
    return 'moderate';
  }

  return 'good';
};
