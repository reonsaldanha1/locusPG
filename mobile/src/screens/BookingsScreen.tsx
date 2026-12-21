import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { FadeSlideIn, ShimmerButton } from '../components/AnimatedPrimitives';
import type { BookingRequest } from '../shared/locus';
import { formatINR } from '../shared/housingLogic';
import { FONTS, type AppColors } from '../theme';

interface BookingsScreenProps {
  colors: AppColors;
  bookings: BookingRequest[];
  onCancelBooking: (id: string) => void;
  onExplore: () => void;
}

const CHECKLIST = [
  { id: 'id', label: 'Aadhaar / College ID proof (2 copies)' },
  { id: 'photo', label: '2 passport-size photographs' },
  { id: 'receipt', label: 'Digital deposit & rent receipt saved' },
  { id: 'lock', label: 'Personal bedsheet, pillow cover & lock' },
  { id: 'inspect', label: 'Inspect Wi-Fi speed, taps & charging points' },
];

export function BookingsScreen({
  colors,
  bookings,
  onCancelBooking,
  onExplore,
}: BookingsScreenProps) {
  const [checked, setChecked] = useState<string[]>([]);

  const toggle = (id: string) => {
    Haptics.selectionAsync().catch(() => {});
    setChecked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}
    >
      <Text style={[styles.title, { color: colors.text }]}>My Bookings</Text>
      <Text style={{ fontSize: 13, color: colors.textMuted, marginTop: -8 }}>
        Track your zero-brokerage bed reservations and move-in checklist.
      </Text>

      {bookings.length === 0 ? (
        <FadeSlideIn delay={40} offsetY={12}>
        <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="calendar-outline" size={38} color={colors.textMuted} />
          <Text style={{ fontFamily: FONTS.extraBold, fontSize: 15, color: colors.text, marginTop: 10 }}>
            No bookings yet
          </Text>
          <Text style={{ fontFamily: FONTS.regular, fontSize: 12, color: colors.textMuted, marginTop: 4, textAlign: 'center' }}>
            Explore verified PGs near your campus and reserve your room directly.
          </Text>
          <ShimmerButton
            onPress={onExplore}
            backgroundColor={colors.primary}
            style={styles.exploreBtn}
          >
            <Text style={{ fontFamily: FONTS.bold, fontSize: 13, color: '#FFFFFF' }}>Browse PGs</Text>
          </ShimmerButton>
        </View>
        </FadeSlideIn>
      ) : (
        bookings.map((bk, idx) => {
          const cancelled = bk.status === 'cancelled';
          return (
            <FadeSlideIn key={bk.id} delay={Math.min(idx, 5) * 60} offsetY={12}>
            <View
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <View style={styles.row}>
                <Text style={{ fontFamily: FONTS.monoBold, fontSize: 11, color: colors.accentText }}>
                  {bk.id.toUpperCase()} · {bk.collegeCode}
                </Text>
                <Text
                  style={{
                    fontFamily: FONTS.bold,
                    fontSize: 11,
                    color: cancelled ? colors.danger : colors.success,
                  }}
                >
                  {cancelled ? 'Cancelled' : 'Confirmed'}
                </Text>
              </View>
              <Text style={{ fontFamily: FONTS.extraBold, fontSize: 16, color: colors.text, marginTop: 4 }}>
                {bk.propertyName}
              </Text>
              <Text style={{ fontFamily: FONTS.regular, fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                {bk.roomNumber ? `${bk.roomNumber} · ` : ''}
                {bk.sharing} · Move-In {bk.moveInDate}
              </Text>
              <View style={[styles.footer, { borderTopColor: colors.border }]}>
                <Text style={{ fontFamily: FONTS.monoBold, fontSize: 14, color: colors.text }}>
                  {formatINR(bk.monthlyRent)}/mo · ₹0 Brokerage
                </Text>
                {!cancelled && (
                  <TouchableOpacity
                    onPress={() => onCancelBooking(bk.id)}
                    style={[styles.cancelBtn, { borderColor: colors.border }]}
                  >
                    <Text style={{ fontFamily: FONTS.bold, fontSize: 12, color: colors.danger }}>
                      Cancel
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
            </FadeSlideIn>
          );
        })
      )}

      {/* Move-In Checklist */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.row}>
          <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
            Move-In Checklist
          </Text>
          <Text style={{ fontSize: 11, fontWeight: '700', color: colors.accentText }}>
            {checked.length}/{CHECKLIST.length} Done
          </Text>
        </View>
        <View style={{ marginTop: 10, gap: 8 }}>
          {CHECKLIST.map((item) => {
            const done = checked.includes(item.id);
            return (
              <TouchableOpacity
                key={item.id}
                onPress={() => toggle(item.id)}
                style={[
                  styles.checkRow,
                  {
                    borderColor: done ? colors.success : colors.border,
                    backgroundColor: done ? colors.successBg : colors.cardAlt,
                  },
                ]}
              >
                <Ionicons
                  name={done ? 'checkbox' : 'square-outline'}
                  size={18}
                  color={done ? colors.success : colors.textMuted}
                />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 12,
                    fontWeight: '600',
                    color: done ? colors.success : colors.text,
                    textDecorationLine: done ? 'line-through' : 'none',
                  }}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: FONTS.extraBold, fontSize: 23, letterSpacing: -0.4 },
  emptyCard: { borderRadius: 16, borderWidth: 1, padding: 28, alignItems: 'center' },
  exploreBtn: { marginTop: 14, height: 42, paddingHorizontal: 22, borderRadius: 11, justifyContent: 'center' },
  card: { borderRadius: 16, borderWidth: 1, padding: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footer: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cancelBtn: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 10,
    padding: 11,
  },
});
