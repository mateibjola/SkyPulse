export interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  created_at: string;
}

export interface Friend {
  id: string;
  user_id: string;
  friend_id: string;
  display_name: string;
  avatar_url: string | null;
  share_mode: 'all' | 'selected' | 'none';
  connected_at: string;
}

export interface FriendFlight {
  flight_id: string;
  friend_id: string;
  friend_name: string;
  flight_number: string;
  departure_iata: string;
  departure_city: string;
  arrival_iata: string;
  arrival_city: string;
  scheduled_departure: string;
  estimated_arrival: string | null;
  status: string;
  delay_minutes: number;
  arrival_gate: string | null;
}

export interface SubscriptionTier {
  tier: 'free' | 'pro';
  expires_at: string | null;
  is_lifetime: boolean;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  accent_colour: string;
  map_style: 'standard' | 'satellite' | 'dark';
  distance_unit: 'km' | 'mi';
  temperature_unit: 'C' | 'F';
  time_format: '12h' | '24h';
  speed_unit: 'kts' | 'kmh' | 'mph';
  notification_delay: boolean;
  notification_gate_change: boolean;
  notification_boarding: boolean;
  notification_departure: boolean;
  notification_landing: boolean;
  notification_friend_alerts: boolean;
  notification_checkin_reminder: boolean;
  personal_buffer_minutes: number;
  cloud_sync_enabled: boolean;
  calendar_sync_enabled: boolean;
  calendar_id: string | null;
}
