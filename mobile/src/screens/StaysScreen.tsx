import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { AMENITY_LABELS, VERIFICATION_TIER_LABELS } from '../shared/locusData';
import type {
  BookingRequest,
  College,
  PGProperty,
  SharingType,
  StudentProfile,
} from '../shared/locus';
import {
  computeBookingEstimate,
  computeProfileMatch,
  formatINR,
  generateRoomsForProperty,
} from '../shared/housingLogic';
import type { AppColors } from '../theme';

interface StaysScreenProps {
  colors: AppColors;
  college: College;
  profile: StudentProfile;
  properties: PGProperty[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onChangeCollege: () => void;
  onCreateBooking: (booking: BookingRequest) => void;
}

function resolveImageUri(url: string): string {
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `https://locuspg.vercel.app${url.startsWith('/') ? '' : '/'}${url}`;
}

export function StaysScreen({
  colors,
  college,
  profile,
  properties,
  savedIds,
  onToggleSave,
  onChangeCollege,
  onCreateBooking,
}: StaysScreenProps) {
  const [query, setQuery] = useState('');
  const [sortBestMatch, setSortBestMatch] = useState(true);
  const [maxDist, setMaxDist] = useState<number | null>(null);
  const [savedOnly, setSavedOnly] = useState(false);

  // Booking modal state
  const [activePg, setActivePg] = useState<PGProperty | null>(null);
  const [selectedSharing, setSelectedSharing] = useState<SharingType>('2-Sharing');
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [bookedDone, setBookedDone] = useState(false);

  const listData = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = properties
      .filter((p) => p.collegeId === college.id)
      .filter((p) => (!savedOnly ? true : savedIds.includes(p.id)))
      .filter((p) => (maxDist ? p.distanceMeters <= maxDist : true))
      .filter((p) =>
        !q ? true : `${p.name} ${p.neighborhood} ${p.gateLabel}`.toLowerCase().includes(q),
      )
      .map((p) => ({ pg: p, match: computeProfileMatch(p, profile) }));

    if (sortBestMatch) {
      filtered.sort((a, b) => b.match.matchScore - a.match.matchScore);
    } else {
      filtered.sort((a, b) => a.pg.distanceMeters - b.pg.distanceMeters);
    }
    return filtered;
  }, [properties, college.id, query, savedOnly, savedIds, maxDist, sortBestMatch, profile]);

  const activeRooms = useMemo(
    () =>
      activePg
        ? generateRoomsForProperty(activePg, profile).filter((r) => r.sharing === selectedSharing)
        : [],
    [activePg, profile, selectedSharing],
  );

  const openBooking = (pg: PGProperty) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setActivePg(pg);
    setSelectedSharing(pg.roomOptions[0]?.sharing ?? '2-Sharing');
    setSelectedRoomId(null);
    setBookedDone(false);
  };

  const handleConfirmBooking = () => {
    if (!activePg) return;
    const estimate = computeBookingEstimate(activePg, selectedSharing);
    const room = activeRooms.find((r) => r.id === selectedRoomId) ?? activeRooms[0];
    const booking: BookingRequest = {
      id: `bk-${Date.now().toString(36)}`,
      propertyId: activePg.id,
      propertyName: activePg.name,
      collegeId: college.id,
      collegeCode: college.code,
      kind: 'reserve_bed',
      sharing: selectedSharing,
      roomNumber: room?.roomNumber,
      monthlyRent: estimate.monthlyRent,
      deposit: estimate.deposit,
      studentName: profile.fullName.trim() || 'LOCUS Resident',
      studentEmail: profile.email.trim() || 'resident@locus.app',
      studentPhone: profile.phone ? `+91 ${profile.phone}` : '+91 9845000000',
      moveInDate: profile.expectedMoveIn || '2026-12-01',
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    };
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onCreateBooking(booking);
    setBookedDone(true);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.topHeader, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          onPress={onChangeCollege}
          style={[styles.changeBtn, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}
        >
          <Ionicons name="arrow-back" size={14} color={colors.text} />
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.text }}>Change College</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Verified PGs · {college.shortName}
        </Text>

        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.inputBg, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search" size={16} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search PG, street, or gate..."
            placeholderTextColor={colors.textMuted}
            style={{ flex: 1, fontSize: 13, color: colors.text }}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <TouchableOpacity
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setSortBestMatch((v) => !v);
            }}
            style={[
              styles.pill,
              {
                backgroundColor: sortBestMatch ? colors.primary : colors.cardAlt,
                borderColor: sortBestMatch ? colors.primary : colors.border,
              },
            ]}
          >
            <Ionicons name="sparkles" size={12} color={sortBestMatch ? '#FFFFFF' : colors.accentText} />
            <Text style={{ fontSize: 11, fontWeight: '700', color: sortBestMatch ? '#FFFFFF' : colors.text }}>
              Best Match
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSavedOnly((v) => !v)}
            style={[
              styles.pill,
              {
                backgroundColor: savedOnly ? colors.primary : colors.cardAlt,
                borderColor: savedOnly ? colors.primary : colors.border,
              },
            ]}
          >
            <Ionicons name="bookmark" size={12} color={savedOnly ? '#FFFFFF' : colors.text} />
            <Text style={{ fontSize: 11, fontWeight: '700', color: savedOnly ? '#FFFFFF' : colors.text }}>
              Saved ({savedIds.length})
            </Text>
          </TouchableOpacity>

          {[
            { label: 'Any Dist', val: null },
            { label: '≤ 500m', val: 500 },
            { label: '≤ 1 km', val: 1000 },
          ].map((opt) => {
            const active = maxDist === opt.val;
            return (
              <TouchableOpacity
                key={opt.label}
                onPress={() => setMaxDist(opt.val)}
                style={[
                  styles.pill,
                  {
                    backgroundColor: active ? colors.primary : colors.cardAlt,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#FFFFFF' : colors.text }}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={listData}
        keyExtractor={({ pg }) => pg.id}
        contentContainerStyle={{ padding: 14, gap: 14, paddingBottom: 24 }}
        ListEmptyComponent={
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
              No PGs match your filters
            </Text>
            <TouchableOpacity
              onPress={() => {
                setQuery('');
                setMaxDist(null);
                setSavedOnly(false);
              }}
              style={[styles.pill, { marginTop: 10, backgroundColor: colors.primary, borderColor: colors.primary }]}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>Reset Filters</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item: { pg, match } }) => {
          const isSaved = savedIds.includes(pg.id);
          return (
            <View style={[styles.pgCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.imgWrap}>
                <Image
                  source={{ uri: resolveImageUri(pg.imageUrl) }}
                  style={styles.pgImg}
                  resizeMode="cover"
                />
                <TouchableOpacity
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                    onToggleSave(pg.id);
                  }}
                  style={[
                    styles.saveBtn,
                    { backgroundColor: isSaved ? colors.primary : 'rgba(255,255,255,0.92)' },
                  ]}
                >
                  <Ionicons
                    name={isSaved ? 'bookmark' : 'bookmark-outline'}
                    size={17}
                    color={isSaved ? '#FFFFFF' : '#0F172A'}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.pgBody}>
                <View style={styles.metaRow}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: colors.success }}>
                    {VERIFICATION_TIER_LABELS[pg.verificationTier]}
                  </Text>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: colors.text }}>
                    ★ {pg.rating} ({pg.reviewCount})
                  </Text>
                </View>

                <Text style={[styles.pgName, { color: colors.text }]}>{pg.name}</Text>
                <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                  {pg.distanceMeters}m from {pg.gateLabel} · {pg.genderPolicy} · {pg.bedsAvailable} beds left
                </Text>

                <View style={[styles.matchBadge, { backgroundColor: colors.accentBg }]}>
                  <Ionicons name="sparkles" size={12} color={colors.accentText} />
                  <Text style={{ fontSize: 11, fontWeight: '700', color: colors.accentText }}>
                    {match.badgeLabel}
                  </Text>
                </View>

                <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 8 }}>
                  {pg.amenities.slice(0, 4).map((a) => AMENITY_LABELS[a]).join(' · ')}
                </Text>

                <View style={[styles.pgFooter, { borderTopColor: colors.border }]}>
                  <View>
                    <Text style={{ fontSize: 10, color: colors.textMuted }}>Starts at</Text>
                    <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>
                      {formatINR(pg.startingRent)}
                      <Text style={{ fontSize: 11, fontWeight: '500', color: colors.textMuted }}>/mo</Text>
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      onPress={() => {
                        const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                          `${pg.name}, ${pg.address || pg.neighborhood}, Bengaluru`,
                        )}&travelmode=walking`;
                        Linking.openURL(url).catch(() => {});
                      }}
                      style={[styles.iconActionBtn, { borderColor: colors.border, backgroundColor: colors.cardAlt }]}
                    >
                      <Ionicons name="navigate" size={16} color={colors.accentText} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => openBooking(pg)}
                      style={[styles.bookBtn, { backgroundColor: colors.primary }]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>View &amp; Book</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </View>
          );
        }}
      />

      {/* Native View & Book Modal */}
      <Modal visible={Boolean(activePg)} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {activePg && (
              <>
                <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: colors.success }}>
                      {VERIFICATION_TIER_LABELS[activePg.verificationTier]}
                    </Text>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }}>
                      {activePg.name}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setActivePg(null)} style={{ padding: 6 }}>
                    <Ionicons name="close" size={24} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
                  {bookedDone ? (
                    <View style={{ alignItems: 'center', paddingVertical: 24, gap: 10 }}>
                      <Ionicons name="checkmark-circle" size={56} color={colors.success} />
                      <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }}>
                        Bed Reserved!
                      </Text>
                      <Text style={{ fontSize: 13, color: colors.textMuted, textAlign: 'center' }}>
                        Saved to your Bookings tab. Zero brokerage applied.
                      </Text>
                      <TouchableOpacity
                        onPress={() => setActivePg(null)}
                        style={[styles.bookBtn, { backgroundColor: colors.primary, marginTop: 10, paddingHorizontal: 28 }]}
                      >
                        <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>Done</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <>
                      <Image
                        source={{ uri: resolveImageUri(activePg.imageUrl) }}
                        style={{ width: '100%', height: 180, borderRadius: 14 }}
                        resizeMode="cover"
                      />
                      <Text style={{ fontSize: 12, color: colors.textMuted }}>
                        {activePg.address} · {activePg.curfewPolicy}
                      </Text>

                      <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }}>
                        1. Select Room Occupancy
                      </Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                        {activePg.roomOptions.map((opt) => {
                          const active = selectedSharing === opt.sharing;
                          return (
                            <TouchableOpacity
                              key={opt.sharing}
                              onPress={() => {
                                setSelectedSharing(opt.sharing);
                                setSelectedRoomId(null);
                              }}
                              style={[
                                styles.roomOpt,
                                {
                                  backgroundColor: active ? colors.accentBg : colors.cardAlt,
                                  borderColor: active ? colors.primary : colors.border,
                                },
                              ]}
                            >
                              <Text style={{ fontSize: 12, fontWeight: '800', color: colors.text }}>
                                {opt.sharing}
                              </Text>
                              <Text style={{ fontSize: 11, fontWeight: '700', color: colors.accentText }}>
                                {formatINR(opt.monthlyRent)}/mo
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }}>
                        2. Profile-Matched Rooms
                      </Text>
                      <View style={{ gap: 8 }}>
                        {activeRooms.slice(0, 3).map((room) => {
                          const active = (selectedRoomId ?? activeRooms[0]?.id) === room.id;
                          return (
                            <TouchableOpacity
                              key={room.id}
                              onPress={() => setSelectedRoomId(room.id)}
                              style={[
                                styles.roomRow,
                                {
                                  borderColor: active ? colors.primary : colors.border,
                                  backgroundColor: active ? colors.accentBg : colors.cardAlt,
                                },
                              ]}
                            >
                              <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>
                                  {room.roomNumber} · {room.floorLabel}
                                </Text>
                                <Text style={{ fontSize: 11, color: colors.textMuted }}>
                                  {room.matchScore}% Match · {room.bedsLeft} beds left
                                </Text>
                              </View>
                              <Text style={{ fontSize: 12, fontWeight: '800', color: colors.text }}>
                                {formatINR(room.monthlyRent)}/mo
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      <TouchableOpacity
                        activeOpacity={0.88}
                        onPress={handleConfirmBooking}
                        style={[styles.confirmBtn, { backgroundColor: colors.primary }]}
                      >
                        <Text style={{ fontSize: 14, fontWeight: '800', color: '#FFFFFF' }}>
                          Confirm Bed · {formatINR(computeBookingEstimate(activePg, selectedSharing).monthlyRent)}/mo
                        </Text>
                      </TouchableOpacity>
                    </>
                  )}
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  topHeader: { padding: 14, borderBottomWidth: 1, gap: 10 },
  changeBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  headerTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  searchBox: {
    height: 42,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  emptyCard: { padding: 28, borderRadius: 16, borderWidth: 1, alignItems: 'center' },
  pgCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  imgWrap: { position: 'relative' },
  pgImg: { width: '100%', height: 190 },
  saveBtn: {
    position: 'absolute',
    right: 12,
    top: 12,
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pgBody: { padding: 14 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pgName: { fontSize: 17, fontWeight: '800', marginTop: 4 },
  matchBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
  },
  pgFooter: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconActionBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookBtn: {
    height: 40,
    borderRadius: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet: { maxHeight: '90%', borderTopLeftRadius: 22, borderTopRightRadius: 22, borderWidth: 1, overflow: 'hidden' },
  modalHeader: { padding: 16, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  roomOpt: { borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  roomRow: { borderWidth: 1.5, borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'center' },
  confirmBtn: { height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
});
