import { create } from 'zustand';
import { Flight, FlightStatus } from '@/types';
import { getDatabase, serializeFlight, deserializeFlight } from '@/lib/database';
import { generateId } from '@/utils/helpers';

interface FlightStore {
  flights: Flight[];
  activeFlightId: string | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  loadFlights: () => Promise<void>;
  addFlight: (flight: Omit<Flight, 'id' | 'created_at' | 'updated_at'>) => Promise<Flight>;
  updateFlight: (id: string, updates: Partial<Flight>) => Promise<void>;
  deleteFlight: (id: string) => Promise<void>;
  getFlightById: (id: string) => Flight | undefined;
  setActiveFlightId: (id: string | null) => void;

  // Computed
  getUpcomingFlights: () => Flight[];
  getActiveFlights: () => Flight[];
  getPastFlights: () => Flight[];
}

export const useFlightStore = create<FlightStore>((set, get) => ({
  flights: [],
  activeFlightId: null,
  isLoading: false,
  error: null,

  loadFlights: async () => {
    set({ isLoading: true, error: null });
    try {
      const db = await getDatabase();
      const rows = await db.getAllAsync<Record<string, unknown>>(
        'SELECT * FROM flights ORDER BY scheduled_departure ASC'
      );
      const flights = rows.map(deserializeFlight) as unknown as Flight[];
      set({ flights, isLoading: false });
    } catch (error) {
      set({ error: String(error), isLoading: false });
    }
  },

  addFlight: async (flightData) => {
    const now = new Date().toISOString();
    const flight: Flight = {
      ...flightData,
      id: generateId(),
      created_at: now,
      updated_at: now,
    };

    const db = await getDatabase();
    const serialized = serializeFlight(flight as unknown as Record<string, unknown>);
    const columns = Object.keys(serialized).join(', ');
    const placeholders = Object.keys(serialized).map(() => '?').join(', ');
    const values = Object.values(serialized);

    await db.runAsync(
      `INSERT INTO flights (${columns}) VALUES (${placeholders})`,
      values
    );

    set((state) => ({ flights: [...state.flights, flight] }));
    return flight;
  },

  updateFlight: async (id, updates) => {
    const now = new Date().toISOString();
    const updatesWithTimestamp = { ...updates, updated_at: now };

    const db = await getDatabase();
    const serialized = serializeFlight(updatesWithTimestamp as Record<string, unknown>);
    const setClauses = Object.keys(serialized).map((key) => `${key} = ?`).join(', ');
    const values = [...Object.values(serialized), id];

    await db.runAsync(`UPDATE flights SET ${setClauses} WHERE id = ?`, values);

    set((state) => ({
      flights: state.flights.map((f) =>
        f.id === id ? { ...f, ...updatesWithTimestamp } : f
      ),
    }));
  },

  deleteFlight: async (id) => {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM flights WHERE id = ?', [id]);
    set((state) => ({ flights: state.flights.filter((f) => f.id !== id) }));
  },

  getFlightById: (id) => get().flights.find((f) => f.id === id),

  setActiveFlightId: (id) => set({ activeFlightId: id }),

  getUpcomingFlights: () => {
    const now = new Date();
    return get().flights.filter((f) => {
      const dep = new Date(f.estimated_departure ?? f.scheduled_departure);
      return dep > now && !['cancelled'].includes(f.status);
    });
  },

  getActiveFlights: () => {
    return get().flights.filter((f) =>
      ['boarding', 'departed', 'en_route'].includes(f.status)
    );
  },

  getPastFlights: () => {
    return get().flights.filter((f) =>
      ['landed', 'arrived', 'cancelled', 'diverted'].includes(f.status) ||
      new Date(f.scheduled_arrival) < new Date()
    );
  },
}));
