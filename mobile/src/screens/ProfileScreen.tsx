import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LANGUAGE_OPTIONS } from '../shared/locusData';
import type {
  AccommodationInterest,
  BudgetTier,
  GenderOption,
  LifestyleTag,
  OccupantRole,
  StudentProfile,
} from '../shared/locus';
import { FadeSlideIn, ShimmerButton } from '../components/AnimatedPrimitives';
import { BUDGET_OPTIONS, COURSES_LIST, FONTS, LIFESTYLE_TAGS, type AppColors } from '../theme';

interface ProfileScreenProps {
  colors: AppColors;
  profile: StudentProfile;
  onChange: (next: StudentProfile) => void;
  onSaveContinue: () => void;
  onBackToWelcome?: () => void;
}

const GENDERS: GenderOption[] = ['Male', 'Female', 'Other'];
const LOOKING_FOR: { id: AccommodationInterest; label: string }[] = [
  { id: 'PG', label: 'PG' },
  { id: 'Hostel', label: 'Hostel' },
  { id: 'Shared Flat', label: 'Shared Flat' },
];

export function ProfileScreen({
  colors,
  profile,
  onChange,
  onSaveContinue,
  onBackToWelcome,
}: ProfileScreenProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [error, setError] = useState('');
  const [courseModalOpen, setCourseModalOpen] = useState(false);

  const toggleLanguage = (lang: string) => {
    Haptics.selectionAsync().catch(() => {});
    const current = profile.languages ?? [];
    const next = current.includes(lang)
      ? current.filter((l) => l !== lang)
      : [...current, lang];
    onChange({ ...profile, languages: next });
  };

  const toggleLifestyle = (tag: LifestyleTag) => {
    Haptics.selectionAsync().catch(() => {});
    const current = profile.lifestyles ?? [];
    const exists = current.includes(tag);
    let next = exists ? current.filter((t) => t !== tag) : [...current, tag];
    if (!exists && tag === 'Early Bird') next = next.filter((t) => t !== 'Night Owl');
    if (!exists && tag === 'Night Owl') next = next.filter((t) => t !== 'Early Bird');
    onChange({ ...profile, lifestyles: next });
  };

  const toggleLookingFor = (item: AccommodationInterest) => {
    Haptics.selectionAsync().catch(() => {});
    const exists = profile.lookingFor.includes(item);
    const next = exists
      ? profile.lookingFor.filter((x) => x !== item)
      : [...profile.lookingFor, item];
    onChange({ ...profile, lookingFor: next, bothOrAny: false });
  };

  const handleSample = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setError('');
    onChange({
      fullName: 'Aarav Nair',
      email: 'aarav.nair@student.edu',
      phone: '9845011223',
      role: 'Student',
      course: 'B.E. / B.Tech — Computer Science & Engineering',
      languages: ['English', 'Kannada'],
      lifestyles: ['Early Bird', 'Quiet Study'],
      gender: 'Male',
      lookingFor: ['PG', 'Hostel'],
      bothOrAny: true,
      expectedMoveIn: '2026-12-01',
      targetBudget: '₹9,000 – ₹15,000/mo',
    });
  };

  const handleStep1Next = () => {
    if (!profile.fullName.trim()) {
      setError('Full name is required before continuing.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }
    setError('');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setStep(2);
  };

  const handleFinalSubmit = () => {
    if (!profile.fullName.trim()) {
      setStep(1);
      setError('Full name is required.');
      return;
    }
    if (profile.lookingFor.length === 0) {
      setError('Select at least one accommodation type.');
      return;
    }
    setError('');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onSaveContinue();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16, paddingBottom: 36 }}
      keyboardShouldPersistTaps="handled"
    >
      <FadeSlideIn offsetY={12}>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.headerRow}>
          <Text
            style={[
              styles.heading,
              { color: colors.bg === '#000000' ? '#A78BFA' : '#2D2878' },
            ]}
          >
            Tell us about yourself
          </Text>
          <TouchableOpacity
            onPress={handleSample}
            style={[styles.sampleBtn, { borderColor: colors.border, backgroundColor: colors.cardAlt }]}
          >
            <Text style={{ fontFamily: FONTS.semiBold, fontSize: 12, color: colors.text }}>
              Use sample
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={[styles.sub, { color: colors.textMuted }]}>
          Tailor verified PG and hostel recommendations to your budget and move-in timeline.
        </Text>

        {/* Progress Bar */}
        <View style={{ marginTop: 14 }}>
          <View style={styles.progressLabels}>
            <Text style={{ fontFamily: FONTS.semiBold, fontSize: 11, color: colors.textMuted }}>
              {step === 1 ? 'Part 1 of 2 · Basic Info' : 'Part 2 of 2 · Preferences'}
            </Text>
            <Text style={{ fontFamily: FONTS.monoBold, fontSize: 11, color: colors.primary }}>
              {step === 1 ? '50%' : '100%'}
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressSeg, { backgroundColor: colors.primary }]} />
            <View
              style={[
                styles.progressSeg,
                { backgroundColor: step === 2 ? colors.primary : colors.border },
              ]}
            />
          </View>
        </View>

        {error ? (
          <View style={[styles.errorBox, { borderColor: colors.danger }]}>
            <Text style={{ color: colors.danger, fontSize: 12, fontWeight: '600' }}>{error}</Text>
          </View>
        ) : null}

        {step === 1 ? (
          <FadeSlideIn key="step-1" delay={40} offsetY={10} style={{ marginTop: 18, gap: 14 }}>
            <View>
              <Text style={[styles.label, { color: colors.text }]}>
                Full Name <Text style={{ color: colors.danger }}>*</Text>
              </Text>
              <TextInput
                value={profile.fullName}
                onChangeText={(text) => {
                  setError('');
                  onChange({ ...profile, fullName: text });
                }}
                placeholder="e.g. Aarav Nair"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text },
                ]}
              />
            </View>

            <View>
              <Text style={[styles.label, { color: colors.text }]}>Email</Text>
              <TextInput
                value={profile.email}
                onChangeText={(text) => onChange({ ...profile, email: text })}
                placeholder="name@college.edu"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                style={[
                  styles.input,
                  { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text },
                ]}
              />
            </View>

            <View>
              <Text style={[styles.label, { color: colors.text }]}>Phone Number</Text>
              <View
                style={[
                  styles.phoneWrap,
                  { backgroundColor: colors.inputBg, borderColor: colors.border },
                ]}
              >
                <View style={[styles.phonePrefix, { borderRightColor: colors.border, backgroundColor: colors.cardAlt }]}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textMuted }}>+91</Text>
                </View>
                <TextInput
                  value={profile.phone.replace(/\D/g, '').slice(0, 10)}
                  onChangeText={(text) =>
                    onChange({ ...profile, phone: text.replace(/\D/g, '').slice(0, 10) })
                  }
                  placeholder="9845000000"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="number-pad"
                  maxLength={10}
                  style={{ flex: 1, paddingHorizontal: 12, fontSize: 14, color: colors.text }}
                />
              </View>
            </View>

            <ShimmerButton
              onPress={handleStep1Next}
              backgroundColor={colors.primary}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Next</Text>
              <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
            </ShimmerButton>

            {onBackToWelcome && (
              <TouchableOpacity
                onPress={onBackToWelcome}
                style={[styles.secondaryBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
              >
                <Ionicons name="arrow-back" size={15} color={colors.text} />
                <Text style={{ fontFamily: FONTS.semiBold, fontSize: 13, color: colors.text }}>Back</Text>
              </TouchableOpacity>
            )}
          </FadeSlideIn>
        ) : (
          <FadeSlideIn key="step-2" delay={40} offsetY={10} style={{ marginTop: 18, gap: 16 }}>
            <View>
              <Text style={[styles.label, { color: colors.text }]}>
                I am a <Text style={{ color: colors.danger }}>*</Text>
              </Text>
              <View style={styles.row2}>
                {(['Student', 'Worker'] as OccupantRole[]).map((role) => {
                  const active = (profile.role ?? 'Student') === role;
                  return (
                    <TouchableOpacity
                      key={role}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        onChange({ ...profile, role });
                      }}
                      style={[
                        styles.toggleBtn,
                        {
                          backgroundColor: active ? colors.primary : colors.cardAlt,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name={role === 'Student' ? 'school-outline' : 'briefcase-outline'}
                        size={16}
                        color={active ? '#FFFFFF' : colors.text}
                      />
                      <Text style={{ fontWeight: '700', fontSize: 13, color: active ? '#FFFFFF' : colors.text }}>
                        {role}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View>
              <Text style={[styles.label, { color: colors.text }]}>Course / Program</Text>
              <TouchableOpacity
                onPress={() => setCourseModalOpen(true)}
                style={[
                  styles.selectBtn,
                  { backgroundColor: colors.inputBg, borderColor: colors.border },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={{ flex: 1, fontSize: 13, color: profile.course ? colors.text : colors.textMuted }}
                >
                  {profile.course || 'Select your course...'}
                </Text>
                <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View>
              <Text style={[styles.label, { color: colors.text }]}>Language Preference</Text>
              <View style={styles.chipWrap}>
                {LANGUAGE_OPTIONS.map((lang) => {
                  const active = (profile.languages ?? []).includes(lang);
                  return (
                    <TouchableOpacity
                      key={lang}
                      onPress={() => toggleLanguage(lang)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.primary : colors.cardAlt,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '600', color: active ? '#FFFFFF' : colors.text }}>
                        {lang}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View>
              <Text style={[styles.label, { color: colors.text }]}>Roommate Lifestyle</Text>
              <View style={styles.chipWrap}>
                {LIFESTYLE_TAGS.map((tag) => {
                  const active = (profile.lifestyles ?? []).includes(tag);
                  return (
                    <TouchableOpacity
                      key={tag}
                      onPress={() => toggleLifestyle(tag)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.primary : colors.cardAlt,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '600', color: active ? '#FFFFFF' : colors.text }}>
                        {tag}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View>
              <Text style={[styles.label, { color: colors.text }]}>Gender *</Text>
              <View style={styles.row3}>
                {GENDERS.map((g) => {
                  const active = profile.gender === g;
                  return (
                    <TouchableOpacity
                      key={g}
                      onPress={() => onChange({ ...profile, gender: g })}
                      style={[
                        styles.toggleBtn,
                        {
                          flex: 1,
                          backgroundColor: active ? colors.primary : colors.cardAlt,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#FFFFFF' : colors.text }}>
                        {g}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View>
              <Text style={[styles.label, { color: colors.text }]}>I am looking for *</Text>
              <View style={styles.chipWrap}>
                {LOOKING_FOR.map((opt) => {
                  const active = profile.lookingFor.includes(opt.id);
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      onPress={() => toggleLookingFor(opt.id)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.primary : colors.cardAlt,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '600', color: active ? '#FFFFFF' : colors.text }}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View>
              <Text style={[styles.label, { color: colors.text }]}>Target Monthly Budget</Text>
              <View style={styles.chipWrap}>
                {BUDGET_OPTIONS.map((tier) => {
                  const active = profile.targetBudget === tier;
                  return (
                    <TouchableOpacity
                      key={tier}
                      onPress={() => onChange({ ...profile, targetBudget: tier as BudgetTier })}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.primary : colors.cardAlt,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '600', color: active ? '#FFFFFF' : colors.text }}>
                        {tier}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <ShimmerButton
              onPress={handleFinalSubmit}
              backgroundColor={colors.primary}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>
                {(profile.role ?? 'Student') === 'Worker'
                  ? 'Save & Choose Area'
                  : 'Save & Select College'}
              </Text>
              <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
            </ShimmerButton>

            <TouchableOpacity
              onPress={() => setStep(1)}
              style={[styles.secondaryBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
            >
              <Ionicons name="arrow-back" size={15} color={colors.text} />
              <Text style={{ fontFamily: FONTS.semiBold, fontSize: 13, color: colors.text }}>
                Back to Basic Info
              </Text>
            </TouchableOpacity>
          </FadeSlideIn>
        )}
      </View>
      </FadeSlideIn>

      {/* Course Picker Modal */}
      <Modal visible={courseModalOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.headerRow}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>
                Select Course / Program
              </Text>
              <TouchableOpacity onPress={() => setCourseModalOpen(false)}>
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ marginTop: 12 }}>
              {COURSES_LIST.map((course) => {
                const active = profile.course === course;
                return (
                  <TouchableOpacity
                    key={course}
                    onPress={() => {
                      onChange({ ...profile, course });
                      setCourseModalOpen(false);
                    }}
                    style={[
                      styles.courseItem,
                      {
                        borderBottomColor: colors.border,
                        backgroundColor: active ? colors.accentBg : 'transparent',
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 13, fontWeight: active ? '700' : '500', color: colors.text }}>
                      {course}
                    </Text>
                    {active && <Ionicons name="checkmark" size={18} color={colors.primary} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, padding: 18 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  heading: { fontFamily: FONTS.extraBold, fontSize: 24, letterSpacing: -0.5, flex: 1 },
  sampleBtn: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  sub: { marginTop: 4, fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  progressTrack: { flexDirection: 'row', gap: 6 },
  progressSeg: { flex: 1, height: 6, borderRadius: 99 },
  errorBox: { marginTop: 12, borderWidth: 1, borderRadius: 10, padding: 10, backgroundColor: 'rgba(225,29,72,0.08)' },
  label: { fontFamily: FONTS.bold, fontSize: 13, marginBottom: 6 },
  input: { height: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontFamily: FONTS.regular, fontSize: 14 },
  phoneWrap: { height: 46, borderWidth: 1, borderRadius: 12, flexDirection: 'row', overflow: 'hidden' },
  phonePrefix: { paddingHorizontal: 12, justifyContent: 'center', borderRightWidth: 1 },
  row2: { flexDirection: 'row', gap: 10 },
  row3: { flexDirection: 'row', gap: 8 },
  toggleBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  selectBtn: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  primaryBtn: {
    marginTop: 6,
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { fontFamily: FONTS.bold, fontSize: 14, color: '#FFFFFF' },
  secondaryBtn: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  modalSheet: { maxHeight: '72%', borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, padding: 18 },
  courseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
