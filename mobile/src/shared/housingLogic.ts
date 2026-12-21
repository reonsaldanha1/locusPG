import type {
  BudgetTier,
  FilterPreferences,
  PGProperty,
  RoomUnit,
  SharingType,
  StudentProfile,
  UserLocation,
} from './locus';

export function computeBudgetMaxRent(budget: BudgetTier): number {
  switch (budget) {
    case '₹6,000 – ₹9,000/mo':
      return 9500;
    case '₹9,000 – ₹15,000/mo':
      return 15000;
    case '₹15,000 – ₹22,000/mo':
      return 22000;
    case '₹22,000+/mo':
      return 30000;
  }
}

export function createDefaultFilters(maxRent = 15000): FilterPreferences {
  return {
    searchQuery: '',
    sortBy: 'nearest',
    maxRent,
    accommodationType: 'all',
    maxDistanceMeters: null,
    gateId: 'all',
    sharing: 'all',
    foodPolicies: [],
    amenities: [],
    genderFilter: 'all',
  };
}

export function getRentForSharing(property: PGProperty, sharing: SharingType | 'all'): number {
  if (sharing === 'all') {
    return property.startingRent;
  }
  const match = property.roomOptions.find((opt) => opt.sharing === sharing);
  return match ? match.monthlyRent : property.startingRent;
}

export function computeHaversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function getPropertyDistanceMeters(
  property: PGProperty,
  userLocation?: UserLocation | null,
): number {
  if (userLocation && typeof property.lat === 'number' && typeof property.lng === 'number') {
    return computeHaversineMeters(userLocation.lat, userLocation.lng, property.lat, property.lng);
  }
  return property.distanceMeters;
}

export function formatDistanceLabel(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)} km`;
  }
  return `${meters}m`;
}

export function filterAndSortProperties(
  properties: PGProperty[],
  collegeId: string,
  preferences: FilterPreferences,
  includePending = false,
  profile?: StudentProfile,
  userLocation?: UserLocation | null,
): PGProperty[] {
  const query = preferences.searchQuery.trim().toLowerCase();
  const isWorkerLocationMode = profile?.role === 'Worker' && Boolean(userLocation);

  const filtered = properties.filter((pg) => {
    if (!isWorkerLocationMode && pg.collegeId !== collegeId) return false;
    if (!includePending && pg.auditStatus !== 'verified') return false;

    if (query) {
      const hay = `${pg.name} ${pg.neighborhood} ${pg.address} ${pg.gateLabel}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }

    if (
      preferences.accommodationType !== 'all' &&
      pg.verificationTier !== preferences.accommodationType
    ) {
      return false;
    }

    if (preferences.genderFilter !== 'all' && pg.genderPolicy !== preferences.genderFilter) {
      if (pg.genderPolicy !== 'Co-Ed') return false;
    }

    if (!isWorkerLocationMode && preferences.gateId !== 'all' && pg.gateId !== preferences.gateId) {
      return false;
    }

    const effectiveDistance = getPropertyDistanceMeters(pg, isWorkerLocationMode ? userLocation : null);
    if (
      preferences.maxDistanceMeters !== null &&
      effectiveDistance > preferences.maxDistanceMeters
    ) {
      return false;
    }

    if (preferences.sharing !== 'all') {
      const hasSharing = pg.roomOptions.some((opt) => opt.sharing === preferences.sharing);
      if (!hasSharing) return false;
    }

    const effectiveRent = getRentForSharing(pg, preferences.sharing);
    if (preferences.maxRent < 25000 && effectiveRent > preferences.maxRent) {
      return false;
    }

    if (preferences.foodPolicies.length > 0) {
      const hasAllFood = preferences.foodPolicies.every((fp) => pg.foodPolicy.includes(fp));
      if (!hasAllFood) return false;
    }

    if (preferences.amenities.length > 0) {
      const hasAllAmenities = preferences.amenities.every((am) => pg.amenities.includes(am));
      if (!hasAllAmenities) return false;
    }

    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (preferences.sortBy) {
      case 'nearest':
        return (
          getPropertyDistanceMeters(a, isWorkerLocationMode ? userLocation : null) -
          getPropertyDistanceMeters(b, isWorkerLocationMode ? userLocation : null)
        );
      case 'price_asc':
        return (
          getRentForSharing(a, preferences.sharing) -
          getRentForSharing(b, preferences.sharing)
        );
      case 'price_desc':
        return (
          getRentForSharing(b, preferences.sharing) -
          getRentForSharing(a, preferences.sharing)
        );
      case 'rating':
        return b.rating - a.rating;
      case 'audit_score':
        return b.auditScore - a.auditScore;
      case 'profile_match': {
        if (!profile) {
          return (
            getPropertyDistanceMeters(a, isWorkerLocationMode ? userLocation : null) -
            getPropertyDistanceMeters(b, isWorkerLocationMode ? userLocation : null)
          );
        }
        const matchB = computeProfileMatch(b, profile);
        const matchA = computeProfileMatch(a, profile);
        if (matchB.matchScore !== matchA.matchScore) {
          return matchB.matchScore - matchA.matchScore;
        }
        return matchB.exactCount - matchA.exactCount || matchB.statusCount - matchA.statusCount;
      }
    }
  });

  return sorted;
}

export interface ProfileMatchResult {
  exactCount: number;
  statusCount: number;
  matchScore: number;
  shortCourseLabel: string | null;
  matchedLanguage: string | null;
  languageCount: number;
  languageBadgeLabel: string | null;
  badgeLabel: string;
}

function mapCourseToResidentKey(course?: string): { key: string; shortLabel: string } | null {
  if (!course) return null;
  const c = course.trim();
  if (!c) return null;
  if (c.includes('CSE (AIML)')) return { key: 'CSE (AIML)', shortLabel: 'CSE (AIML)' };
  if (c.includes('AIML') || c.includes('AI & Data Science')) return { key: 'AIML', shortLabel: 'AIML' };
  if (c.includes('Computer Science')) return { key: 'CSE', shortLabel: 'CSE' };
  if (c.includes('Information Science')) return { key: 'ISE / IT', shortLabel: 'ISE/IT' };
  if (c.includes('ECE')) return { key: 'ECE', shortLabel: 'ECE' };
  if (c.includes('EEE')) return { key: 'EEE', shortLabel: 'EEE' };
  if (c.includes('Mechanical')) return { key: 'Mechanical', shortLabel: 'Mech' };
  if (c.includes('Civil')) return { key: 'Civil', shortLabel: 'Civil' };
  if (c.includes('M.Tech')) return { key: 'M.Tech', shortLabel: 'M.Tech' };
  if (c.includes('BCA')) return { key: 'BCA', shortLabel: 'BCA' };
  if (c.includes('MCA')) return { key: 'MCA', shortLabel: 'MCA' };
  if (c.includes('BBA')) return { key: 'BBA', shortLabel: 'BBA' };
  if (c.includes('MBA') || c.includes('PGDM')) return { key: 'MBA', shortLabel: 'MBA' };
  if (c.includes('Com') || c.includes('CA / CS')) return { key: 'Commerce', shortLabel: 'Commerce' };
  if (c.includes('B.Arch')) return { key: 'Architecture', shortLabel: 'B.Arch' };
  if (c.includes('B.Des')) return { key: 'Design', shortLabel: 'Design' };
  if (c.includes('LLB') || c.includes('LLM')) return { key: 'Law', shortLabel: 'Law' };
  if (c.includes('MBBS') || c.includes('Pharm') || c.includes('Nursing')) {
    return { key: 'Medical', shortLabel: 'Medical' };
  }
  if (c.includes('Research') || c.includes('Ph.D.')) return { key: 'Research', shortLabel: 'Research' };
  return null;
}

export function computeProfileMatch(
  property: PGProperty,
  profile: StudentProfile,
): ProfileMatchResult {
  const residents = property.residents ?? {
    students: 28,
    workers: 8,
    courses: { CSE: 10, 'CSE (AIML)': 6, ECE: 6, MBA: 4 },
    languages: { English: 28, Hindi: 16, Kannada: 14 },
  };
  const role = profile.role ?? 'Student';
  const totalResidents = Math.max(1, residents.students + residents.workers);

  const selectedLanguages = profile.languages ?? [];
  const languageMap = residents.languages ?? {};
  let matchedLanguage: string | null = null;
  let languageCount = 0;

  for (const lang of selectedLanguages) {
    const count = languageMap[lang] ?? 0;
    if (count > languageCount) {
      languageCount = count;
      matchedLanguage = lang;
    }
  }

  const languageBoost = matchedLanguage ? Math.min(7, Math.round(languageCount / 4)) : 0;
  const lifestyleBoost = Math.min(4, (profile.lifestyles?.length ?? 0) * 2);
  const languageBadgeLabel =
    matchedLanguage && languageCount > 0 ? `${languageCount} ${matchedLanguage} speakers` : null;

  if (role === 'Worker') {
    const statusCount = residents.workers;
    const workerRatio = statusCount / totalResidents;
    const matchScore = Math.min(
      99,
      Math.max(
        54,
        Math.round(52 + workerRatio * 64 + (statusCount >= 15 ? 7 : 0) + languageBoost + lifestyleBoost),
      ),
    );
    return {
      exactCount: statusCount,
      statusCount,
      matchScore,
      shortCourseLabel: null,
      matchedLanguage,
      languageCount,
      languageBadgeLabel,
      badgeLabel: `${statusCount} Working Professionals · ${matchScore}% Match`,
    };
  }

  const statusCount = residents.students;
  const studentRatio = statusCount / totalResidents;
  const mappedCourse = mapCourseToResidentKey(profile.course);

  if (mappedCourse) {
    const exactCount = residents.courses[mappedCourse.key] ?? 0;
    const courseWeight = Math.min(24, exactCount * 1.35);
    const matchScore = Math.min(
      99,
      Math.max(58, Math.round(50 + studentRatio * 20 + courseWeight + languageBoost + lifestyleBoost)),
    );
    const badgeLabel =
      exactCount > 0
        ? `${exactCount} ${mappedCourse.shortLabel} Students · ${matchScore}% Match`
        : `${statusCount} Students · ${matchScore}% Match`;

    return {
      exactCount,
      statusCount,
      matchScore,
      shortCourseLabel: mappedCourse.shortLabel,
      matchedLanguage,
      languageCount,
      languageBadgeLabel,
      badgeLabel,
    };
  }

  const matchScore = Math.min(
    98,
    Math.max(60, Math.round(56 + studentRatio * 32 + languageBoost + lifestyleBoost)),
  );
  return {
    exactCount: statusCount,
    statusCount,
    matchScore,
    shortCourseLabel: null,
    matchedLanguage,
    languageCount,
    languageBadgeLabel,
    badgeLabel: `${statusCount} Students · ${matchScore}% Match`,
  };
}

function getRoomCapacity(sharing: SharingType): number {
  switch (sharing) {
    case 'Single':
      return 1;
    case '2-Sharing':
      return 2;
    case '3-Sharing':
      return 3;
    case '4+ Sharing':
      return 4;
  }
}

export function generateRoomsForProperty(
  property: PGProperty,
  profile: StudentProfile,
): RoomUnit[] {
  const baseMatch = computeProfileMatch(property, profile);
  const role = profile.role ?? 'Student';
  const mappedCourse = mapCourseToResidentKey(profile.course);
  const topCourses = Object.entries(property.residents?.courses ?? { CSE: 10, ECE: 6 })
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k);

  const units: RoomUnit[] = [];

  property.roomOptions.forEach((opt, optIdx) => {
    const capacity = getRoomCapacity(opt.sharing);
    // Max available beds in a single room with at least 1 roommate (or 1 for Single)
    const maxPerRoom = opt.sharing === 'Single' ? 1 : Math.max(1, capacity - 1);
    let remainingBeds = Math.max(1, opt.bedsLeft);
    let roomIndex = 0;

    while (remainingBeds > 0) {
      const bedsLeft = Math.min(maxPerRoom, remainingBeds);
      remainingBeds -= bedsLeft;

      const floorNum = ((optIdx + roomIndex) % 3) + 1;
      const roomNum = `${floorNum}0${optIdx * 3 + roomIndex + 1}`;
      const floorLabel =
        floorNum === 1 ? '1st Floor' : floorNum === 2 ? '2nd Floor' : '3rd Floor';

      if (opt.sharing === 'Single') {
        const score = Math.min(97, Math.max(72, baseMatch.matchScore - 2));
        units.push({
          id: `${property.id}-r-${roomNum}`,
          roomNumber: `Room ${roomNum}`,
          floorLabel,
          sharing: opt.sharing,
          monthlyRent: opt.monthlyRent,
          deposit: opt.deposit,
          bedsLeft,
          occupantsSummary: 'Private Suite · No Roommate',
          matchScore: score,
          matchLabel: `${score}% Match · Private Room`,
          isBestMatch: false,
        });
        roomIndex += 1;
        continue;
      }

      const existingOccupants = Math.max(1, capacity - bedsLeft);
      const occupantNoun = existingOccupants === 1 ? 'Student' : 'Students';
      const workerNoun =
        existingOccupants === 1 ? 'Working Professional' : 'Working Professionals';

      const isAlignedRoom = roomIndex === 0;
      const fallbackCourse =
        topCourses[(optIdx + roomIndex) % Math.max(1, topCourses.length)] ?? 'CSE';
      let occupantsSummary: string;
      let score: number;
      let matchLabel: string;

      const langTag =
        isAlignedRoom && baseMatch.matchedLanguage
          ? ` · Speaks ${baseMatch.matchedLanguage}`
          : '';
      const langScoreNote =
        isAlignedRoom && baseMatch.matchedLanguage ? ` + ${baseMatch.matchedLanguage}` : '';
      const userLifestyles = profile.lifestyles ?? [];
      const lifestyleTag =
        isAlignedRoom && userLifestyles.length > 0 ? ` · ${userLifestyles[0]}` : '';

      if (role === 'Worker') {
        if (isAlignedRoom) {
          score = Math.min(99, Math.max(76, baseMatch.matchScore + 4));
          occupantsSummary = `${existingOccupants} ${workerNoun}${langTag}${lifestyleTag} · Quiet Tech Wing`;
          matchLabel = `${score}% Match · Working Professional${langScoreNote}`;
        } else {
          score = Math.max(62, baseMatch.matchScore - 9);
          occupantsSummary = `${existingOccupants} ${fallbackCourse} ${occupantNoun}`;
          matchLabel = `${score}% Match · Mixed Wing`;
        }
      } else if (isAlignedRoom && mappedCourse && baseMatch.exactCount > 0) {
        score = Math.min(99, Math.max(82, baseMatch.matchScore + 4));
        occupantsSummary = `${existingOccupants} ${mappedCourse.shortLabel} ${occupantNoun}${langTag}${lifestyleTag} · Same Course`;
        matchLabel = `${score}% Match · Same Course (${mappedCourse.shortLabel})${langScoreNote}`;
      } else if (isAlignedRoom) {
        score = Math.min(97, Math.max(74, baseMatch.matchScore + 2));
        occupantsSummary = `${existingOccupants} ${fallbackCourse} ${occupantNoun}${langTag}${lifestyleTag} · Study-friendly`;
        matchLabel = `${score}% Match · Student Wing${langScoreNote}`;
      } else {
        score = Math.max(64, baseMatch.matchScore - 8);
        occupantsSummary =
          property.residents && property.residents.workers >= 12
            ? `${existingOccupants} ${workerNoun}`
            : `${existingOccupants} ${fallbackCourse} ${occupantNoun}`;
        matchLabel = `${score}% Match`;
      }

      units.push({
        id: `${property.id}-r-${roomNum}`,
        roomNumber: `Room ${roomNum}`,
        floorLabel,
        sharing: opt.sharing,
        monthlyRent: opt.monthlyRent,
        deposit: opt.deposit,
        bedsLeft,
        occupantsSummary,
        matchScore: score,
        matchLabel,
        isBestMatch: false,
      });

      roomIndex += 1;
    }
  });

  const sorted = units.sort((a, b) => b.matchScore - a.matchScore);
  if (sorted.length > 0) {
    sorted[0] = { ...sorted[0], isBestMatch: true };
  }
  return sorted;
}

export interface BookingEstimate {
  monthlyRent: number;
  deposit: number;
  brokerageFee: number;
  brokerageSaved: number;
  totalMoveInDue: number;
}

export function computeBookingEstimate(
  property: PGProperty,
  sharing: SharingType,
): BookingEstimate {
  const option =
    property.roomOptions.find((opt) => opt.sharing === sharing) ?? property.roomOptions[0];
  const monthlyRent = option ? option.monthlyRent : property.startingRent;
  const deposit = option ? option.deposit : property.deposit;
  return {
    monthlyRent,
    deposit,
    brokerageFee: 0,
    brokerageSaved: monthlyRent,
    totalMoveInDue: monthlyRent + deposit,
  };
}

export function validateStep1Profile(profile: StudentProfile): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!profile.fullName.trim() || profile.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  }
  if (!profile.bothOrAny && profile.lookingFor.length === 0) {
    errors.lookingFor = 'Select at least one accommodation type or enable Both / Any.';
  }
  if (!profile.expectedMoveIn) {
    errors.expectedMoveIn = 'Select your expected move-in date.';
  }
  return errors;
}

export function validatePartnerCredentials(
  email: string,
  password: string,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const trimmedEmail = email.trim();
  if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'Enter a valid partner email address.';
  }
  if (!password || password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  return errors;
}

export interface PartnerMetrics {
  activePartnerPGs: number;
  pendingAudits: number;
  avgAuditScore: number;
  collegeOwnedCount: number;
  collegeVerifiedCount: number;
}

export function computePartnerMetrics(properties: PGProperty[]): PartnerMetrics {
  const verified = properties.filter((p) => p.auditStatus === 'verified');
  const pending = properties.filter((p) => p.auditStatus !== 'verified');
  const avgAuditScore =
    properties.length > 0
      ? Math.round(properties.reduce((sum, p) => sum + p.auditScore, 0) / properties.length)
      : 0;
  return {
    activePartnerPGs: verified.length,
    pendingAudits: pending.length,
    avgAuditScore,
    collegeOwnedCount: properties.filter((p) => p.verificationTier === 'college_owned').length,
    collegeVerifiedCount: properties.filter((p) => p.verificationTier === 'college_verified')
      .length,
  };
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}
