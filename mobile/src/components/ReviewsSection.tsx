import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { FONTS, type AppColors } from '../theme';
import { AnimatedBar } from './AnimatedPrimitives';

interface ReviewItem {
  id: string;
  author: string;
  course?: string;
  date: string;
  ratings: { food: number; wifi: number; cleanliness: number; safety: number };
  comment: string;
}

const DEFAULT_REVIEWS: ReviewItem[] = [
  {
    id: 'rev-1',
    author: 'Ananya Kulkarni',
    course: 'CSE (AIML)',
    date: '2026-11-18',
    ratings: { food: 4, wifi: 5, cleanliness: 5, safety: 5 },
    comment: 'Super reliable Wi-Fi for late-night labs and biometric gate entry feels very safe.',
  },
  {
    id: 'rev-2',
    author: 'Siddharth Rao',
    course: 'ECE',
    date: '2026-10-29',
    ratings: { food: 4, wifi: 4, cleanliness: 4, safety: 5 },
    comment: 'Clean rooms and quick maintenance responses. Walkable to campus even for 8 AM classes.',
  },
];

export function ReviewsSection({
  propertyId,
  colors,
  defaultAuthor,
  defaultCourse,
}: {
  propertyId: string;
  colors: AppColors;
  defaultAuthor?: string;
  defaultCourse?: string;
}) {
  const storageKey = `locus_native_reviews_${propertyId}`;
  const [reviews, setReviews] = useState<ReviewItem[]>(DEFAULT_REVIEWS);
  const [showForm, setShowForm] = useState(false);
  const [comment, setComment] = useState('');
  const [food, setFood] = useState(4);
  const [wifi, setWifi] = useState(5);
  const [cleanliness, setCleanliness] = useState(4);
  const [safety, setSafety] = useState(5);

  useEffect(() => {
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as ReviewItem[];
        if (Array.isArray(parsed) && parsed.length > 0) setReviews(parsed);
      })
      .catch(() => {});
  }, [storageKey]);

  const averages = useMemo(() => {
    const n = Math.max(1, reviews.length);
    const s = reviews.reduce(
      (a, r) => ({
        food: a.food + r.ratings.food,
        wifi: a.wifi + r.ratings.wifi,
        cleanliness: a.cleanliness + r.ratings.cleanliness,
        safety: a.safety + r.ratings.safety,
      }),
      { food: 0, wifi: 0, cleanliness: 0, safety: 0 },
    );
    return [
      { label: 'Food', score: +(s.food / n).toFixed(1) },
      { label: 'Wi-Fi', score: +(s.wifi / n).toFixed(1) },
      { label: 'Cleanliness', score: +(s.cleanliness / n).toFixed(1) },
      { label: 'Safety', score: +(s.safety / n).toFixed(1) },
    ];
  }, [reviews]);

  const handleSubmit = () => {
    if (!comment.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const item: ReviewItem = {
      id: `rev-${Date.now().toString(36)}`,
      author: defaultAuthor?.trim() || 'Verified Student',
      course: defaultCourse ? defaultCourse.split('—').pop()?.trim() : undefined,
      date: new Date().toISOString().slice(0, 10),
      ratings: { food, wifi, cleanliness, safety },
      comment: comment.trim(),
    };
    const next = [item, ...reviews];
    setReviews(next);
    AsyncStorage.setItem(storageKey, JSON.stringify(next)).catch(() => {});
    setComment('');
    setShowForm(false);
  };

  return (
    <View style={[styles.wrap, { borderColor: colors.border, backgroundColor: colors.cardAlt }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          Verified Reviews ({reviews.length})
        </Text>
        <TouchableOpacity onPress={() => setShowForm((v) => !v)}>
          <Text style={[styles.toggle, { color: colors.accentText }]}>
            {showForm ? 'Cancel' : '+ Write review'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.grid}>
        {averages.map((b, idx) => (
          <View key={b.label} style={styles.barCell}>
            <View style={styles.barTop}>
              <Text style={[styles.barLabel, { color: colors.textMuted }]}>{b.label}</Text>
              <Text style={[styles.barScore, { color: colors.text }]}>★ {b.score}</Text>
            </View>
            <AnimatedBar
              percent={(b.score / 5) * 100}
              color={colors.primary}
              trackColor={colors.border}
              height={6}
              delay={idx * 60}
            />
          </View>
        ))}
      </View>

      {showForm && (
        <View style={[styles.form, { borderTopColor: colors.border }]}>
          <View style={styles.ratingPickers}>
            {[
              { label: 'Food', val: food, set: setFood },
              { label: 'Wi-Fi', val: wifi, set: setWifi },
              { label: 'Clean', val: cleanliness, set: setCleanliness },
              { label: 'Safety', val: safety, set: setSafety },
            ].map((field) => (
              <TouchableOpacity
                key={field.label}
                onPress={() => field.set(field.val >= 5 ? 1 : field.val + 1)}
                style={[styles.rateChip, { borderColor: colors.border, backgroundColor: colors.card }]}
              >
                <Text style={{ fontFamily: FONTS.semiBold, fontSize: 11, color: colors.text }}>
                  {field.label}: {field.val}★
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.inputRow}>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="Share feedback on food, Wi-Fi, safety..."
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
              ]}
            />
            <TouchableOpacity
              onPress={handleSubmit}
              style={[styles.postBtn, { backgroundColor: colors.primary }]}
            >
              <Ionicons name="send" size={14} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={{ marginTop: 10, gap: 8 }}>
        {reviews.slice(0, 3).map((r) => (
          <View
            key={r.id}
            style={[styles.reviewCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <View style={styles.header}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                <Text style={[styles.author, { color: colors.text }]}>{r.author}</Text>
                {r.course && (
                  <View style={[styles.courseBadge, { backgroundColor: colors.accentBg }]}>
                    <Text style={{ fontFamily: FONTS.semiBold, fontSize: 10, color: colors.accentText }}>
                      {r.course}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={{ fontFamily: FONTS.mono, fontSize: 10, color: colors.textMuted }}>
                {r.date}
              </Text>
            </View>
            <Text style={[styles.comment, { color: colors.textMuted }]}>{r.comment}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderWidth: 1, borderRadius: 14, padding: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: FONTS.bold, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.4 },
  toggle: { fontFamily: FONTS.bold, fontSize: 12 },
  grid: { marginTop: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  barCell: { width: '47%', gap: 4 },
  barTop: { flexDirection: 'row', justifyContent: 'space-between' },
  barLabel: { fontFamily: FONTS.medium, fontSize: 11 },
  barScore: { fontFamily: FONTS.monoBold, fontSize: 11 },
  form: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, gap: 8 },
  ratingPickers: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  rateChip: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5 },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    height: 38,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    fontFamily: FONTS.regular,
    fontSize: 12,
  },
  postBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewCard: { borderWidth: 1, borderRadius: 10, padding: 10 },
  author: { fontFamily: FONTS.bold, fontSize: 12 },
  courseBadge: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  comment: { marginTop: 4, fontFamily: FONTS.regular, fontSize: 11, lineHeight: 16 },
});
