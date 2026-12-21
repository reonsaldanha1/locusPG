import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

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
  const handleNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onNext();
  };

  return (
    <LinearGradient
      colors={['#14113E', '#241F66', '#36338B']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandRow}>
          <View style={styles.logoBox}>
            <Ionicons name="business" size={20} color="#FFFFFF" />
          </View>
          <Text style={styles.brandText}>LOCUS</Text>
        </View>

        <Text style={styles.kicker}>CAMPUS LIVING MADE EFFORTLESS</Text>
        <Text style={styles.title}>
          Your university journey starts with a safe sanctuary.
        </Text>
        <Text style={styles.subtitle}>
          Skip the broker fee traps and shady listings. Connect directly to audited, high-speed
          furnished PGs and hostels within walking distance of Bengaluru campuses.
        </Text>

        <View style={styles.cardList}>
          {FEATURES.map((f) => (
            <View key={f.title} style={styles.featureCard}>
              <Ionicons name={f.icon} size={22} color={f.color} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.featureTitle}>{f.title}</Text>
                <Text style={styles.featureDesc}>{f.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        <TouchableOpacity activeOpacity={0.88} onPress={handleNext} style={styles.ctaButton}>
          <Text style={styles.ctaText}>Next</Text>
          <Ionicons name="arrow-forward" size={18} color="#181548" />
        </TouchableOpacity>

        <View style={styles.footerRow}>
          <View style={styles.footerItem}>
            <Ionicons name="lock-closed" size={13} color="#C7D2FE" />
            <Text style={styles.footerText}>Encrypted Identity</Text>
          </View>
          <Text style={styles.footerText}>Zero Marketing Spam</Text>
        </View>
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
  brandText: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.5 },
  kicker: { fontSize: 11, fontWeight: '700', color: '#C7D2FE', letterSpacing: 1.2 },
  title: {
    marginTop: 10,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  subtitle: { marginTop: 12, fontSize: 14, lineHeight: 22, color: 'rgba(224,231,255,0.88)' },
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
  featureTitle: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  featureDesc: { marginTop: 4, fontSize: 12, lineHeight: 18, color: 'rgba(224,231,255,0.82)' },
  ctaButton: {
    marginTop: 28,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: { fontSize: 15, fontWeight: '800', color: '#181548' },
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
  footerText: { fontSize: 11, color: 'rgba(199,210,254,0.9)', fontWeight: '500' },
});
