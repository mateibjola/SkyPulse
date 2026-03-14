import { Flight, ConnectionRisk } from '@/types';

// Minimum connection times (minutes) by airport – simplified defaults
const MINIMUM_CONNECTION_TIMES: Record<string, { domestic: number; international: number }> = {
  LHR: { domestic: 60, international: 90 },
  JFK: { domestic: 60, international: 90 },
  CDG: { domestic: 45, international: 75 },
  FRA: { domestic: 45, international: 60 },
  DXB: { domestic: 45, international: 75 },
  SIN: { domestic: 45, international: 60 },
  ORD: { domestic: 60, international: 90 },
  LAX: { domestic: 60, international: 90 },
  AMS: { domestic: 40, international: 50 },
  default: { domestic: 45, international: 60 },
};

// Average terminal walk times (minutes)
const TERMINAL_WALK_TIMES: Record<string, number> = {
  LHR: 20,
  JFK: 25,
  CDG: 30,
  FRA: 20,
  DXB: 25,
  ORD: 20,
  LAX: 20,
  default: 15,
};

const isInternational = (flightA: Flight, flightB: Flight): boolean => {
  const ukAirports = ['LHR', 'LGW', 'MAN', 'BHX', 'LTN', 'STN', 'EDI', 'GLA', 'BRS'];
  const usAirports = ['JFK', 'LAX', 'ORD', 'ATL', 'DFW', 'SFO', 'MIA', 'DEN', 'SEA', 'BOS'];

  const getCountry = (iata: string): string => {
    if (ukAirports.includes(iata)) return 'GB';
    if (usAirports.includes(iata)) return 'US';
    return iata.substring(0, 1); // Rough approximation
  };

  return getCountry(flightA.arrival_iata) !== getCountry(flightB.departure_iata);
};

export const calculateConnectionRisk = (
  inboundFlight: Flight,
  outboundFlight: Flight,
  personalBufferMinutes = 15
): ConnectionRisk => {
  const connectionAirport = inboundFlight.arrival_iata;

  // Available time from estimated/actual arrival to scheduled departure
  const arrivalTime = new Date(
    inboundFlight.estimated_arrival ?? inboundFlight.scheduled_arrival
  ).getTime();
  const departureTime = new Date(outboundFlight.scheduled_departure).getTime();
  const availableMinutes = Math.round((departureTime - arrivalTime) / 60000);

  // Get MCT
  const airportMCT =
    MINIMUM_CONNECTION_TIMES[connectionAirport] ?? MINIMUM_CONNECTION_TIMES.default;
  const intl = isInternational(inboundFlight, outboundFlight);
  const mctMinutes = intl ? airportMCT.international : airportMCT.domestic;

  // Get walk time
  const walkTime =
    TERMINAL_WALK_TIMES[connectionAirport] ?? TERMINAL_WALK_TIMES.default;

  const totalRequired = mctMinutes + walkTime + personalBufferMinutes;
  const spare = availableMinutes - totalRequired;

  let level: ConnectionRisk['level'];
  let message: string;

  if (spare >= 30) {
    level = 'comfortable';
    message = `${formatMins(spare)} to spare — connection looks comfortable`;
  } else if (spare >= 0) {
    level = 'moderate';
    message = `${formatMins(spare)} buffer — connection is manageable but tight`;
  } else if (spare >= -10) {
    level = 'tight';
    message = 'Very tight connection — consider rebooking if your inbound is delayed';
  } else {
    level = 'risky';
    message = 'Connection at risk — consider rebooking immediately';
  }

  return {
    level,
    available_minutes: availableMinutes,
    mct_minutes: mctMinutes,
    buffer_minutes: personalBufferMinutes,
    walk_time_minutes: walkTime,
    message,
  };
};

const formatMins = (minutes: number): string => {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
};
