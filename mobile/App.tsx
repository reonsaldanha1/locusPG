import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  JetBrainsMono_500Medium,
  JetBrainsMono_600SemiBold,
} from '@expo-google-fonts/jetbrains-mono';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Ionicons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { BookingsScreen } from './src/screens/BookingsScreen';
import { CollegeScreen } from './src/screens/CollegeScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { StaysScreen } from './src/screens/StaysScreen';
import { WelcomeScreen } from './src/screens/WelcomeScreen';
import { COLLEGES, SEED_PROPERTIES } from './src/shared/locusData';
import type { BookingRequest, StudentProfile } from './src/shared/locus';
import { DARK_COLORS, FONTS, LIGHT_COLORS } from './src/theme';

type TabId = 'profile' | 'college' | 'stays' | 'bookings';

const INITIAL_PROFILE: StudentProfile = {
  fullName: '',
  email: '',
  phone: '',
  role: 'Student',
  course: '',
  languages: ['English'],
  lifestyles: [],
  gender: 'Male',
  lookingFor: ['PG', 'Hostel'],
  bothOrAny: true,
  expectedMoveIn: '2026-12-01',
  targetBudget: '₹9,000 – ₹15,000/mo',
};

const STORAGE_KEY = 'locus_native_state_v1';

function MainApp() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    JetBrainsMono_500Medium,
    JetBrainsMono_600SemiBold,
  });

  const { width: screenWidth } = useWindowDimensions();
  const [ready, setReady] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const [tab, setTab] = useState<TabId>('profile');
  const [profileSaved, setProfileSaved] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [profile, setProfile] = useState<StudentProfile>(INITIAL_PROFILE);
  const [collegeId, setCollegeId] = useState<string>('msrit');
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [bookings, setBookings] = useState<BookingRequest[]>([]);

  const screenFade = useRef(new Animated.Value(1)).current;
  const screenSlide = useRef(new Animated.Value(0)).current;
  const indicatorX = useRef(new Animated.Value(0)).current;

  const colors = theme === 'dark' ? DARK_COLORS : LIGHT_COLORS;
  const selectedCollege = COLLEGES.find((c) => c.id === collegeId) ?? COLLEGES[0];

  const tabs: { id: TabId; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { id: 'profile', label: 'Profile', icon: 'person-outline' },
    { id: 'college', label: 'College', icon: 'school-outline' },
    { id: 'stays', label: 'PGs', icon: 'business-outline' },
    { id: 'bookings', label: 'Bookings', icon: 'calendar-outline' },
  ];

  // Animate active tab indicator & screen transition
  useEffect(() => {
    const idx = Math.max(0, tabs.findIndex((t) => t.id === tab));
    const tabWidth = screenWidth / tabs.length;
    Animated.spring(indicatorX, {
      toValue: idx * tabWidth,
      stiffness: 360,
      damping: 30,
      useNativeDriver: true,
    }).start();

    screenFade.setValue(0);
    screenSlide.setValue(10);
    Animated.parallel([
      Animated.timing(screenFade, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(screenSlide, {
        toValue: 0,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [tab, screenWidth]);

  // Hydrate persisted state from AsyncStorage on startup
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed.profile) setProfile({ ...INITIAL_PROFILE, ...parsed.profile });
        if (parsed.collegeId) setCollegeId(parsed.collegeId);
        if (Array.isArray(parsed.savedIds)) setSavedIds(parsed.savedIds);
        if (Array.isArray(parsed.bookings)) setBookings(parsed.bookings);
        if (parsed.theme === 'dark' || parsed.theme === 'light') setTheme(parsed.theme);
        if (parsed.profileSaved) {
          setProfileSaved(true);
          setShowWelcome(false);
          setTab('stays');
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  // Persist changes to AsyncStorage
  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ profile, collegeId, savedIds, bookings, theme, profileSaved }),
    ).catch(() => {});
  }, [ready, profile, collegeId, savedIds, bookings, theme, profileSaved]);

  const handleToggleSave = (id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleTabPress = (nextTab: TabId) => {
    if (!profileSaved && nextTab !== 'profile') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      return;
    }
    Haptics.selectionAsync().catch(() => {});
    setTab(nextTab);
  };

  if (!ready || (!fontsLoaded && !fontError)) {
    return (
      <View style={[styles.splash, { backgroundColor: '#14113E' }]}>
        <Text style={styles.splashText}>LOCUS</Text>
      </View>
    );
  }

  if (showWelcome) {
    return (
      <>
        <StatusBar style="light" />
        <WelcomeScreen onNext={() => setShowWelcome(false)} />
      </>
    );
  }

  const tabWidth = screenWidth / tabs.length;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.card }]} edges={['top', 'bottom']}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />

      {/* Native Top Header */}
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={styles.brandRow}>
          <View style={[styles.logoBox, { backgroundColor: colors.primary }]}>
            <Ionicons name="business" size={16} color="#FFFFFF" />
          </View>
          <Text style={[styles.brandText, { color: colors.text }]}>LOCUS</Text>
        </View>

        <TouchableOpacity
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
          }}
          style={[styles.themeBtn, { borderColor: colors.border, backgroundColor: colors.cardAlt }]}
        >
          <Ionicons
            name={theme === 'dark' ? 'sunny' : 'moon'}
            size={18}
            color={theme === 'dark' ? '#FCD34D' : colors.text}
          />
        </TouchableOpacity>
      </View>

      {/* Active Screen */}
      <Animated.View
        style={{
          flex: 1,
          backgroundColor: colors.bg,
          opacity: screenFade,
          transform: [{ translateY: screenSlide }],
        }}
      >
        {(tab === 'profile' || !profileSaved) && (
          <ProfileScreen
            colors={colors}
            profile={profile}
            onChange={setProfile}
            onBackToWelcome={!profileSaved ? () => setShowWelcome(true) : undefined}
            onSaveContinue={() => {
              setProfileSaved(true);
              setTab('college');
            }}
          />
        )}

        {profileSaved && tab === 'college' && (
          <CollegeScreen
            colors={colors}
            selectedCollegeId={collegeId}
            onSelect={setCollegeId}
            onBack={() => setTab('profile')}
            onContinue={() => setTab('stays')}
          />
        )}

        {profileSaved && tab === 'stays' && (
          <StaysScreen
            colors={colors}
            college={selectedCollege}
            profile={profile}
            properties={SEED_PROPERTIES}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            onChangeCollege={() => setTab('college')}
            onCreateBooking={(bk) => {
              setBookings((prev) => [bk, ...prev]);
            }}
          />
        )}

        {profileSaved && tab === 'bookings' && (
          <BookingsScreen
            colors={colors}
            bookings={bookings}
            onCancelBooking={(id) =>
              setBookings((prev) =>
                prev.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b)),
              )
            }
            onExplore={() => setTab('stays')}
          />
        )}
      </Animated.View>

      {/* Native Bottom Tab Bar with Sliding Active Indicator */}
      <View style={[styles.tabBar, { backgroundColor: colors.tabBar, borderTopColor: colors.border }]}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.tabIndicator,
            {
              width: tabWidth,
              transform: [{ translateX: indicatorX }],
            },
          ]}
        >
          <View style={[styles.tabIndicatorPill, { backgroundColor: colors.primary }]} />
        </Animated.View>
        {tabs.map((item) => {
          const active = tab === item.id;
          const locked = !profileSaved && item.id !== 'profile';
          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.75}
              onPress={() => handleTabPress(item.id)}
              style={styles.tabItem}
            >
              <Ionicons
                name={locked ? 'lock-closed-outline' : item.icon}
                size={20}
                color={locked ? colors.textMuted : active ? colors.primary : colors.textMuted}
                style={{ opacity: locked ? 0.45 : 1 }}
              />
              <Text
                style={{
                  fontFamily: active ? FONTS.extraBold : FONTS.semiBold,
                  fontSize: 11,
                  marginTop: 3,
                  opacity: locked ? 0.45 : 1,
                  color: locked ? colors.textMuted : active ? colors.primary : colors.textMuted,
                }}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  splashText: { fontFamily: FONTS.extraBold, fontSize: 32, color: '#FFFFFF', letterSpacing: 1 },
  root: { flex: 1 },
  header: {
    height: 56,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  logoBox: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  brandText: { fontFamily: FONTS.extraBold, fontSize: 18, letterSpacing: -0.4 },
  themeBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    position: 'relative',
    height: 62,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabIndicator: {
    position: 'absolute',
    top: 0,
    left: 0,
    alignItems: 'center',
  },
  tabIndicatorPill: {
    width: 32,
    height: 3,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 6 },
});
