-- SkyPulse Supabase Schema
-- Run this in your Supabase SQL editor or via `supabase db push`

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  push_token TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Friends table
CREATE TABLE IF NOT EXISTS public.friends (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  friend_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  share_mode TEXT NOT NULL DEFAULT 'all' CHECK (share_mode IN ('all', 'selected', 'none')),
  connected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, friend_id)
);

-- Friend invitations
CREATE TABLE IF NOT EXISTS public.friend_invitations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  inviter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW() + INTERVAL '7 days',
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Flights (cloud sync)
CREATE TABLE IF NOT EXISTS public.flights (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  flight_number TEXT NOT NULL,
  airline_iata TEXT NOT NULL,
  airline_name TEXT NOT NULL,
  departure_iata TEXT NOT NULL,
  departure_name TEXT NOT NULL,
  departure_city TEXT NOT NULL,
  departure_terminal TEXT,
  departure_gate TEXT,
  scheduled_departure TIMESTAMPTZ NOT NULL,
  estimated_departure TIMESTAMPTZ,
  actual_departure TIMESTAMPTZ,
  arrival_iata TEXT NOT NULL,
  arrival_name TEXT NOT NULL,
  arrival_city TEXT NOT NULL,
  arrival_terminal TEXT,
  arrival_gate TEXT,
  baggage_claim TEXT,
  scheduled_arrival TIMESTAMPTZ NOT NULL,
  estimated_arrival TIMESTAMPTZ,
  actual_arrival TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'scheduled',
  delay_minutes INTEGER NOT NULL DEFAULT 0,
  delay_reasons JSONB NOT NULL DEFAULT '[]',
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
  route_waypoints JSONB NOT NULL DEFAULT '[]',
  is_codeshare BOOLEAN NOT NULL DEFAULT FALSE,
  operating_carrier TEXT,
  source TEXT NOT NULL DEFAULT 'manual',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_flights_user_id ON public.flights(user_id);
CREATE INDEX IF NOT EXISTS idx_flights_departure ON public.flights(scheduled_departure);
CREATE INDEX IF NOT EXISTS idx_flights_status ON public.flights(status);

-- Shared flights view (for friends feature)
CREATE OR REPLACE VIEW public.friend_flights_view AS
  SELECT
    f.id AS flight_id,
    fr.user_id,
    p.id AS friend_id,
    p.display_name AS friend_name,
    f.flight_number,
    f.departure_iata,
    f.departure_city,
    f.arrival_iata,
    f.arrival_city,
    f.scheduled_departure,
    f.estimated_arrival,
    f.status,
    f.delay_minutes,
    f.arrival_gate
  FROM public.flights f
  JOIN public.profiles p ON p.id = f.user_id
  JOIN public.friends fr ON fr.friend_id = f.user_id
  WHERE fr.share_mode = 'all'
    AND f.scheduled_departure > NOW() - INTERVAL '1 day'
    AND f.actual_arrival < NOW() + INTERVAL '24 hours' OR f.actual_arrival IS NULL;

-- Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friends ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friend_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flights ENABLE ROW LEVEL SECURITY;

-- Profiles: users can only see/edit their own profile
CREATE POLICY "profiles_own" ON public.profiles
  FOR ALL USING (auth.uid() = id);

-- Friends: users can see their own friend connections
CREATE POLICY "friends_own" ON public.friends
  FOR ALL USING (auth.uid() = user_id);

-- Flights: users can only CRUD their own flights
CREATE POLICY "flights_own" ON public.flights
  FOR ALL USING (auth.uid() = user_id);

-- Function to automatically create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (NEW.id, NEW.email, split_part(NEW.email, '@', 1));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER flights_updated_at
  BEFORE UPDATE ON public.flights
  FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at();
