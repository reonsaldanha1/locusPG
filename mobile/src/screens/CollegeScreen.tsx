import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FadeSlideIn, ShimmerButton } from '../components/AnimatedPrimitives';
import { COLLEGES } from '../shared/locusData';
import type { College } from '../shared/locus';
import { FONTS, type AppColors } from '../theme';

interface CollegeScreenProps {
  colors: AppColors;
  selectedCollegeId: string;
  onSelect: (id: string) => void;
  onBack: () => void;
  onContinue: () => void;
}

export function CollegeScreen({
  colors,
  selectedCollegeId,
  onSelect,
  onBack,
  onContinue,
}: CollegeScreenProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COLLEGES;
    return COLLEGES.filter((c) =>
      `${c.name} ${c.shortName} ${c.code} ${c.area}`.toLowerCase().includes(q),
    );
  }, [query]);

  const renderCollege = ({ item, index }: { item: College; index: number }) => {
    const active = item.id === selectedCollegeId;
    return (
      <FadeSlideIn delay={Math.min(index, 6) * 45} offsetY={12}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => {
          Haptics.selectionAsync().catch(() => {});
          onSelect(item.id);
        }}
        style={[
          styles.collegeCard,
          {
            backgroundColor: active ? colors.accentBg : colors.card,
            borderColor: active ? colors.primary : colors.border,
          },
        ]}
      >
        <View style={{ flex: 1 }}>
          <View style={styles.topRow}>
            <Text style={[styles.codeBadge, { color: colors.accentText }]}>{item.code}</Text>
            <Text style={[styles.area, { color: colors.textMuted }]}>{item.area}</Text>
          </View>
          <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
          <Text style={[styles.meta, { color: colors.textMuted }]}>
            {item.bedsAvailableLabel} · {item.gates.length} gates mapped
          </Text>
        </View>
        <View
          style={[
            styles.radio,
            {
              backgroundColor: active ? colors.primary : 'transparent',
              borderColor: active ? colors.primary : colors.border,
            },
          ]}
        >
          {active && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
        </View>
      </TouchableOpacity>
      </FadeSlideIn>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, padding: 16 }}>
      <TouchableOpacity
        onPress={onBack}
        style={[styles.backBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
      >
        <Ionicons name="arrow-back" size={15} color={colors.text} />
        <Text style={{ fontSize: 12, fontWeight: '700', color: colors.text }}>
          Back to Profile Setup
        </Text>
      </TouchableOpacity>

      <Text style={[styles.title, { color: colors.text }]}>Select Your College</Text>
      <Text style={[styles.sub, { color: colors.textMuted }]}>
        Choose your campus to explore verified PGs and official hostels nearby.
      </Text>

      <View
        style={[
          styles.searchBox,
          { backgroundColor: colors.inputBg, borderColor: colors.border },
        ]}
      >
        <Ionicons name="search" size={17} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search college (MSRIT, IISc, RVCE)..."
          placeholderTextColor={colors.textMuted}
          style={{ flex: 1, fontSize: 14, color: colors.text }}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(c) => c.id}
        renderItem={renderCollege}
        contentContainerStyle={{ gap: 10, paddingBottom: 16 }}
        showsVerticalScrollIndicator={false}
      />

      <ShimmerButton
        onPress={onContinue}
        backgroundColor={colors.primary}
        style={styles.continueBtn}
      >
        <Text style={styles.continueText}>Explore Verified PGs</Text>
        <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
      </ShimmerButton>
    </View>
  );
}

const styles = StyleSheet.create({
  backBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  title: { fontFamily: FONTS.extraBold, fontSize: 23, letterSpacing: -0.4 },
  sub: { marginTop: 4, fontFamily: FONTS.regular, fontSize: 13, marginBottom: 14 },
  searchBox: {
    height: 46,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  collegeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 14,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  codeBadge: { fontFamily: FONTS.monoBold, fontSize: 11 },
  area: { fontFamily: FONTS.regular, fontSize: 11 },
  name: { fontFamily: FONTS.bold, fontSize: 14 },
  meta: { marginTop: 2, fontFamily: FONTS.regular, fontSize: 11 },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueBtn: {
    marginTop: 8,
    height: 50,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  continueText: { fontFamily: FONTS.extraBold, fontSize: 14, color: '#FFFFFF' },
});
