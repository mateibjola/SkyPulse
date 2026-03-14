import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;

export const getDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (!db) {
    db = await SQLite.openDatabaseAsync('skypulse.db');
    await initializeDatabase(db);
  }
  return db;
};

export const initializeDatabase = async (database: SQLite.SQLiteDatabase): Promise<void> => {
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS flights (
      id TEXT PRIMARY KEY,
      flight_number TEXT NOT NULL,
      airline_iata TEXT NOT NULL,
      airline_name TEXT NOT NULL,
      departure_iata TEXT NOT NULL,
      departure_name TEXT NOT NULL,
      departure_city TEXT NOT NULL,
      departure_terminal TEXT,
      departure_gate TEXT,
      scheduled_departure TEXT NOT NULL,
      estimated_departure TEXT,
      actual_departure TEXT,
      arrival_iata TEXT NOT NULL,
      arrival_name TEXT NOT NULL,
      arrival_city TEXT NOT NULL,
      arrival_terminal TEXT,
      arrival_gate TEXT,
      baggage_claim TEXT,
      scheduled_arrival TEXT NOT NULL,
      estimated_arrival TEXT,
      actual_arrival TEXT,
      status TEXT NOT NULL DEFAULT 'scheduled',
      delay_minutes INTEGER NOT NULL DEFAULT 0,
      delay_reasons TEXT NOT NULL DEFAULT '[]',
      tail_number TEXT,
      aircraft_type TEXT,
      aircraft_name TEXT,
      aircraft_age_years REAL,
      seat TEXT,
      booking_ref TEXT,
      travel_reason TEXT,
      notes TEXT,
      taxi_out_minutes REAL,
      taxi_in_minutes REAL,
      flight_time_minutes REAL,
      distance_km REAL,
      route_waypoints TEXT NOT NULL DEFAULT '[]',
      is_codeshare INTEGER NOT NULL DEFAULT 0,
      operating_carrier TEXT,
      source TEXT NOT NULL DEFAULT 'manual',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_flights_departure ON flights(scheduled_departure);
    CREATE INDEX IF NOT EXISTS idx_flights_status ON flights(status);
    CREATE INDEX IF NOT EXISTS idx_flights_number ON flights(flight_number);

    CREATE TABLE IF NOT EXISTS airports_cache (
      iata TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      country TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      timezone TEXT NOT NULL,
      cached_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS weather_cache (
      airport_iata TEXT PRIMARY KEY,
      temperature_c REAL,
      wind_speed_kts REAL,
      wind_direction INTEGER,
      visibility_sm REAL,
      ceiling_ft REAL,
      conditions TEXT,
      raw_metar TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pending_sync (
      id TEXT PRIMARY KEY,
      operation TEXT NOT NULL,
      table_name TEXT NOT NULL,
      record_id TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
};

export const serializeFlight = (flight: Record<string, unknown>): Record<string, unknown> => ({
  ...flight,
  delay_reasons: JSON.stringify(flight.delay_reasons ?? []),
  route_waypoints: JSON.stringify(flight.route_waypoints ?? []),
  is_codeshare: flight.is_codeshare ? 1 : 0,
});

export const deserializeFlight = (row: Record<string, unknown>): Record<string, unknown> => ({
  ...row,
  delay_reasons: JSON.parse((row.delay_reasons as string) ?? '[]'),
  route_waypoints: JSON.parse((row.route_waypoints as string) ?? '[]'),
  is_codeshare: row.is_codeshare === 1,
});
