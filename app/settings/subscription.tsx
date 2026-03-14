import React from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useUserStore } from '@/stores';
import { useTheme } from '@/hooks';
import { ThemedView, ThemedText, Card, Button } from '@/components/ui';
import { Spacing } from '@/constants';

const PRO_FEATURES = [
  '🔔 Push notifications',
  '🏝️ Live Activities & Dynamic Island',
  '✈️ 25-hour Where\'s My Plane',
  '🤖 Delay predictions & reasons',
  '🔗 Connection Assistant',
  '🛬 Arrival Forecast',
  '📅 Calendar sync',
  '📧 Email import',
  '🌐 TripIt sync',
  '📊 Unlimited historical import',
  '🔧 Tail number & aircraft details',
  '⏱️ Taxi times',
  '⌚ Apple Watch complications',
  '🔒 Lock screen widgets',
  '🚗 Pickup timer for friends',
  '🎉 Year-in-Review shareable cards',
  '💬 Priority support',
];

const PLANS = [
  { period: 'Weekly', price: '£3.99', priceUsd: '$4.99', savings: '', key: 'weekly' },
  { period: 'Monthly', price: '£6.99', priceUsd: '$8.99', savings: '', key: 'monthly' },
  {
    period: 'Annual',
    price: '£38.99',
    priceUsd: '$49.99',
    savings: 'Best Value — Save 53%',
    key: 'annual',
  },
  {
    period: 'Lifetime',
    price: '£189.99',
    priceUsd: '$249.99',
    savings: 'Pay once, use forever',
    key: 'lifetime',
  },
];

export default function SubscriptionScreen() {
  const { colors } = useTheme();
  const { isPro } = useUserStore();
  const [selectedPlan, setSelectedPlan] = React.useState('annual');

  return (
    <ThemedView style={styles.container} variant="primary">
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ThemedText secondary>← Back</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="headline" style={{ fontWeight: '700' }}>SkyPulse Pro</ThemedText>
          <View style={{ width: 60 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Hero */}
        <View style={[styles.heroBanner, { backgroundColor: colors.accentBlue }]}>
          <ThemedText style={styles.heroIcon}>✈️</ThemedText>
          <ThemedText variant="title1" colour="#fff" style={{ fontWeight: '900' }}>
            SkyPulse Pro
          </ThemedText>
          {isPro() ? (
            <View style={styles.activeBadge}>
              <ThemedText variant="subheadline" colour="#fff" style={{ fontWeight: '700' }}>
                ✓ Active
              </ThemedText>
            </View>
          ) : (
            <ThemedText variant="body" colour="rgba(255,255,255,0.8)" style={{ textAlign: 'center' }}>
              Unlock every feature. First flight free.
            </ThemedText>
          )}
        </View>

        {/* Features */}
        <Card style={styles.featureCard}>
          <ThemedText variant="headline" style={{ fontWeight: '700', marginBottom: 12 }}>
            What's included
          </ThemedText>
          {PRO_FEATURES.map((f, idx) => (
            <View key={idx} style={styles.featureRow}>
              <ThemedText variant="body">{f}</ThemedText>
            </View>
          ))}
        </Card>

        {!isPro() && (
          <>
            {/* Plan selector */}
            <View style={styles.plansSection}>
              <ThemedText variant="headline" style={{ fontWeight: '700', marginBottom: 12 }}>
                Choose a plan
              </ThemedText>
              {PLANS.map((plan) => (
                <TouchableOpacity
                  key={plan.key}
                  onPress={() => setSelectedPlan(plan.key)}
                  activeOpacity={0.7}
                >
                  <Card
                    style={[
                      styles.planCard,
                      selectedPlan === plan.key && {
                        borderColor: colors.accentBlue,
                        borderWidth: 2,
                      },
                    ]}
                    padding={14}
                  >
                    <View style={styles.planRow}>
                      <View style={[
                        styles.planRadio,
                        { borderColor: selectedPlan === plan.key ? colors.accentBlue : colors.border },
                      ]}>
                        {selectedPlan === plan.key && (
                          <View style={[styles.planRadioFill, { backgroundColor: colors.accentBlue }]} />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <ThemedText variant="subheadline" style={{ fontWeight: '700' }}>
                          {plan.period}
                        </ThemedText>
                        {plan.savings && (
                          <ThemedText variant="caption" colour={colors.accentGreen} style={{ fontWeight: '600' }}>
                            {plan.savings}
                          </ThemedText>
                        )}
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <ThemedText variant="subheadline" style={{ fontWeight: '700' }}>
                          {plan.price}
                        </ThemedText>
                        <ThemedText variant="caption" secondary>
                          {plan.priceUsd}
                        </ThemedText>
                      </View>
                    </View>
                  </Card>
                </TouchableOpacity>
              ))}
            </View>

            <Button
              title="Start Free Trial"
              style={styles.ctaButton}
              onPress={() => {}}
            />

            <ThemedText variant="caption" secondary style={styles.legal}>
              First flight free. Cancel anytime. Subscriptions managed via App Store.
              Prices may vary by region. See Privacy Policy and Terms of Service.
            </ThemedText>
          </>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: {},
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.screen,
    paddingVertical: 12,
  },
  scroll: {
    paddingBottom: 60,
    gap: 16,
  },
  heroBanner: {
    margin: Spacing.screen,
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    gap: 10,
  },
  heroIcon: { fontSize: 48 },
  activeBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
  },
  featureCard: {
    marginHorizontal: Spacing.screen,
  },
  featureRow: {
    paddingVertical: 5,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(148, 163, 184, 0.1)',
  },
  plansSection: {
    marginHorizontal: Spacing.screen,
  },
  planCard: {
    marginBottom: 8,
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  planRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planRadioFill: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  ctaButton: {
    marginHorizontal: Spacing.screen,
    paddingVertical: 16,
  },
  legal: {
    textAlign: 'center',
    paddingHorizontal: Spacing.screen * 2,
    lineHeight: 18,
  },
});
