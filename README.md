# SkyPulse — Premium Flight Tracker

A Flighty Pro-class mobile application for iOS, built with React Native (Expo) and TypeScript.

## Quick Start

```bash
# Install dependencies
npm install

# Copy env file and add your API keys
cp .env.example .env

# Start development server
npx expo start

# Run on iOS simulator
npx expo run:ios
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `EXPO_PUBLIC_AEROAPI_KEY` | FlightAware AeroAPI key (primary data source) |
| `EXPO_PUBLIC_AVIATIONSTACK_KEY` | AviationStack key (fallback) |
| `EXPO_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon/public key |

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | React Native + Expo SDK 52 |
| Language | TypeScript (strict mode) |
| Navigation | Expo Router (file-based) |
| State | Zustand + React Query |
| Local DB | Expo SQLite |
| Remote DB | Supabase (Postgres + Auth + Realtime) |
| Maps | MapLibre GL Native |
| Notifications | Expo Notifications + APNs |
| Background | expo-background-fetch + expo-task-manager |
| Animations | React Native Reanimated 3 |
| Styling | NativeWind (Tailwind CSS) |

## Project Structure

```
skypulse/
├── app/                    # Expo Router screens
│   ├── (tabs)/             # Tab navigator
│   │   ├── index.tsx       # My Flights
│   │   ├── explore.tsx     # Radar / Explore
│   │   ├── passport.tsx    # Travel stats
│   │   ├── friends.tsx     # Friends
│   │   └── settings.tsx    # Settings
│   ├── flight/             # Flight screens
│   ├── explore/            # Explore screens
│   ├── passport/           # Passport screens
│   ├── friends/            # Friends screens
│   └── settings/           # Settings screens
├── components/
│   ├── ui/                 # Design system components
│   └── flight/             # Flight-specific components
├── constants/              # Theme tokens, config
├── hooks/                  # React hooks
├── lib/                    # Supabase + SQLite setup
├── services/               # API services + FlightService
├── stores/                 # Zustand stores
├── supabase/               # DB migrations + Edge Functions
├── types/                  # TypeScript type definitions
└── utils/                  # Helper functions
```

## Key Features

- **Real-Time Flight Tracking** — Live position, gate, delay, and status updates
- **25-Hour Aircraft Tracking** — Track inbound aircraft to predict cascading delays
- **Delay Intelligence Engine** — Multi-signal ML delay predictions with reason classification
- **Connection Assistant** — Risk assessment for multi-leg itineraries
- **Travel Passport** — Lifetime flight statistics and year-in-review
- **Friends** — Track each other's flights, pickup timer, arrival alerts
- **Push Notifications** — Gate changes, delays, boarding, landing
- **Live Activities** — Dynamic Island and lock screen flight progress
- **Offline-First** — All data cached in SQLite, works without network

## Building for Device

### Expo Go (fastest, no native modules)
```bash
npx expo start
# Scan QR code with Expo Go app
```

### Development Build (full features)
```bash
eas build --profile development --platform ios
npx expo start --dev-client
```

### Production
```bash
eas build --profile production --platform ios
eas submit -p ios
```

## Supabase Setup

1. Create a Supabase project at [supabase.com](https://supabase.com)
2. Run the migration: `supabase/migrations/001_initial_schema.sql`
3. Deploy Edge Functions:
   ```bash
   supabase functions deploy generate-invite
   supabase functions deploy accept-invite
   supabase functions deploy delete-account
   ```

## API Data Sources

| Source | Usage |
|--------|-------|
| [FlightAware AeroAPI](https://flightaware.com/aeroapi/) | Primary: real-time positions, ETAs, delays |
| [AviationStack](https://aviationstack.com/) | Fallback: status and schedule data |
| [OpenSky Network](https://opensky-network.org/) | Proximity radar (free ADS-B) |
| [Aviation Weather Center](https://aviationweather.gov/) | METAR/TAF weather data |
