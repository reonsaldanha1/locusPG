import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { FadeSlideIn, PulseGlowOrb, ShimmerButton } from '../components/AnimatedPrimitives';
import { FONTS } from '../theme';

interface WelcomeScreenProps {
  onNext: () => void;
}

const FEATURES = [
  {
    icon: 'shield-checkmark' as const,
    color: '#6EE7B7',
    title: '100% Verified Properties',
    desc: 'Every residence is physically audited for biometric security, Wi-Fi throughput, and FSSAI dining hygiene.',
  },
  {
    icon: 'wallet' as const,
    color: '#C7D2FE',
    title: 'Zero Brokerage Guarantee',
    desc: 'No hidden agent fees or surprise commissions. Direct digital lease with transparent refundable deposits.',
  },
  {
    icon: 'locate' as const,
    color: '#BAE6FD',
    title: 'Campus Gate Distance Radar',
    desc: 'Filter verified stays within 500m of Gate 1, Gate 2, or Metro corridors right around your campus.',
  },
];

export function WelcomeScreen({ onNext }: WelcomeScreenProps) {
  return (
    <LinearGradient
      colors={['#14113E', '#241F66', '#36338B']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      {/* Ambient Breathing Glow Orbs */}
      <PulseGlowOrb
        color="#6366F1"
        size={260}
        duration={5400}
        style={{ top: -70, right: -60 }}
      />
      <PulseGlowOrb
        color="#38BDF8"
        size={220}
        duration={6600}
        style={{ bottom: -40, left: -70 }}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View>
          <FadeSlideIn delay={40} offsetY={12}>
            <View style={styles.brandRow}>
              <View style={styles.logoBox}>
                <Ionicons name="business" size={20} color="#FFFFFF" />
              </View>
              <Text style={styles.brandText}>LOCUS</Text>
            </View>
          </FadeSlideIn>

          <FadeSlideIn delay={110} offsetY={16}>
            <Text style={styles.kicker}>CAMPUS LIVING MADE EFFORTLESS</Text>
            <Text style={styles.title}>
              Your university journey starts with a safe sanctuary.
            </Text>
            <Text style={styles.subtitle}>
              Skip the broker fee traps and shady listings. Connect directly to audited, high-speed
              furnished PGs and hostels within walking distance of Bengaluru campuses.
            </Text>
          </FadeSlideIn>

          <View style={styles.cardList}>
            {FEATURES.map((f, idx) => (
              <FadeSlideIn key={f.title} delay={190 + idx * 90} offsetY={18}>
                <View style={styles.featureCard}>
                  <Ionicons name={f.icon} size={22} color={f.color} style={{ marginTop: 2 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.featureTitle}>{f.title}</Text>
                    <Text style={styles.featureDesc}>{f.desc}</Text>
                  </View>
                </View>
              </FadeSlideIn>
            ))}
          </View>
        </View>

        <FadeSlideIn delay={460} offsetY={14}>
          <ShimmerButton onPress={onNext} backgroundColor="#FFFFFF" style={styles.ctaButton}>
            <Text style={styles.ctaText}>Next</Text>
            <Ionicons name="arrow-forward" size={18} color="#181548" />
          </ShimmerButton>

          <View style={styles.footerRow}>
            <View style={styles.footerItem}>
              <Ionicons name="lock-closed" size={13} color="#C7D2FE" />
              <Text style={styles.footerText}>Encrypted Identity</Text>
            </View>
            <Text style={styles.footerText}>Zero Marketing Spam</Text>
          </View>
        </FadeSlideIn>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 24, paddingTop: 48, paddingBottom: 36, flexGrow: 1, justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 28 },
  logoBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: { fontFamily: FONTS.extraBold, fontSize: 22, color: '#FFFFFF', letterSpacing: -0.5 },
  kicker: { fontFamily: FONTS.bold, fontSize: 11, color: '#C7D2FE', letterSpacing: 1.2 },
  title: {
    marginTop: 10,
    fontFamily: FONTS.extraBold,
    fontSize: 30,
    lineHeight: 37,
    color: '#FFFFFF',
    letterSpacing: -0.6,
  },
  subtitle: {
    marginTop: 12,
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 22,
    color: 'rgba(224,231,255,0.88)',
  },
  cardList: { marginTop: 26, gap: 12 },
  featureCard: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  featureTitle: { fontFamily: FONTS.bold, fontSize: 14, color: '#FFFFFF' },
  featureDesc: {
    marginTop: 4,
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 18,
    color: 'rgba(224,231,255,0.82)',
  },
  ctaButton: {
    marginTop: 28,
    height: 52,
    borderRadius: 14,
  },
  ctaText: { fontFamily: FONTS.extraBold, fontSize: 15, color: '#181548' },
  footerRow: {
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.15)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  footerText: { fontFamily: FONTS.medium, fontSize: 11, color: 'rgba(199,210,254,0.9)' },
});
