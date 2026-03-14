import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, ThemedText } from '@/components/ui';
import { AirportWeather } from '@/types';
import { getWeatherSeverity, getWeatherDescription } from '@/services/weatherService';

interface WeatherCardProps {
  departureWeather?: AirportWeather | null;
  arrivalWeather?: AirportWeather | null;
  departureIata: string;
  arrivalIata: string;
}

const WeatherSection: React.FC<{
  weather: AirportWeather;
  label: string;
}> = ({ weather, label }) => {
  const severity = getWeatherSeverity(weather);
  const description = getWeatherDescription(weather);

  const severityColor = {
    good: '#22C55E',
    moderate: '#F59E0B',
    poor: '#EF4444',
  }[severity];

  const tempDisplay = `${Math.round(weather.temperature_c)}°C`;
  const windDisplay = `${Math.round(weather.wind_speed_kts)} kts`;
  const visDisplay = `${weather.visibility_sm} SM`;
  const ceilingDisplay = weather.ceiling_ft
    ? `${weather.ceiling_ft.toLocaleString()} ft`
    : 'Unlimited';

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <ThemedText variant="subheadline" style={{ fontWeight: '600' }}>
          {label}
        </ThemedText>
        <View
          style={[
            styles.severityBadge,
            { backgroundColor: `${severityColor}22` },
          ]}
        >
          <ThemedText variant="caption" colour={severityColor} style={{ fontWeight: '600' }}>
            {severity === 'good' ? 'Good' : severity === 'moderate' ? 'Moderate' : 'Poor'}
          </ThemedText>
        </View>
      </View>

      <ThemedText variant="footnote" secondary style={styles.description}>
        {description}
      </ThemedText>

      <View style={styles.metricsGrid}>
        <WeatherMetric label="Temp" value={tempDisplay} />
        <WeatherMetric label="Wind" value={windDisplay} />
        <WeatherMetric label="Visibility" value={visDisplay} />
        <WeatherMetric label="Ceiling" value={ceilingDisplay} />
      </View>
    </View>
  );
};

const WeatherMetric: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.metric}>
    <ThemedText variant="caption" secondary>{label}</ThemedText>
    <ThemedText variant="footnote" style={{ fontWeight: '600' }}>{value}</ThemedText>
  </View>
);

export const WeatherCard: React.FC<WeatherCardProps> = ({
  departureWeather,
  arrivalWeather,
  departureIata,
  arrivalIata,
}) => {
  if (!departureWeather && !arrivalWeather) return null;

  return (
    <Card style={styles.card}>
      <ThemedText variant="headline" style={styles.title}>
        ⛅ Weather
      </ThemedText>

      {departureWeather && (
        <WeatherSection
          weather={departureWeather}
          label={`${departureIata} — Departure`}
        />
      )}

      {departureWeather && arrivalWeather && (
        <View style={styles.divider} />
      )}

      {arrivalWeather && (
        <WeatherSection
          weather={arrivalWeather}
          label={`${arrivalIata} — Arrival`}
        />
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 6,
  },
  title: {
    marginBottom: 12,
    fontWeight: '700',
  },
  section: {
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  description: {
    lineHeight: 18,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metric: {
    flex: 1,
    minWidth: '40%',
    gap: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
    marginVertical: 12,
  },
});
