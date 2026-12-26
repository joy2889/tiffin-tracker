// DabbaNote Data Layer — Monthly Subscription & Rollover Credit Model
// Persists locally in localStorage + optional real-time free Firebase Firestore sync

export const STORAGE_KEY = 'dabbanote_v2_state';
export const AUTH_KEY = 'dabbanote_v1_auth';

export const MEALS = [
  { key: 'breakfast', label: 'Breakfast', short: 'B' },
  { key: 'lunch', label: 'Lunch', short: 'L' },
  { key: 'dinner', label: 'Dinner', short: 'D' },
];

export const PLAN_PRESETS = [
  {
    id: 'bd',
    label: 'Breakfast & Dinner',
    shortLabel: 'B + D',
    description: 'Morning & evening dabbas',
    meals: ['breakfast', 'dinner'],
  },
  {
    id: 'ld',
    label: 'Lunch & Dinner',
    shortLabel: 'L + D',
    description: 'Afternoon & evening dabbas',
    meals: ['lunch', 'dinner'],
  },
  {
    id: 'bl',
    label: 'Breakfast & Lunch',
    shortLabel: 'B + L',
    description: 'Morning & afternoon dabbas',
    meals: ['breakfast', 'lunch'],
  },
  {
    id: 'all',
    label: 'All 3 Meals',
    shortLabel: 'B + L + D',
    description: 'Full-day tiffin plan',
    meals: ['breakfast', 'lunch', 'dinner'],
  },
];

export const SKIP_REASONS = [
  'Out of town',
  'Cooking at home',
  'Ordered out',
  'Fasting',
  'Vendor off',
];

export const DEFAULT_SETTINGS = {
  userName: 'Ananya',
  currency: '₹',
  vendorName: 'Sharma Ji Tiffins',
  vendorPhone: '9876543210',
  vendorUpi: 'sharmatiffins@upi',
  reminderTime: '21:30',
  reminderEnabled: true,
  theme: 'light',
  auth: {
    username: 'tiffin',
    password: 'dabba2026',
  },
  defaultMonthlyFee: 4500,
  defaultExtraRate: 80,
};

export function pad2(n) {
  return String(n).padStart(2, '0');
}

export function getMonthKey(year, monthIndex) {
  return `${year}-${pad2(monthIndex + 1)}`;
}

export function parseMonthKey(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return { year: y, monthIndex: m - 1 };
}

export function getDateKey(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function getDaysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function formatMonthTitle(monthKey) {
  const { year, monthIndex } = parseMonthKey(monthKey);
  return new Date(year, monthIndex, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatMonthShort(monthKey) {
  const { year, monthIndex } = parseMonthKey(monthKey);
  return new Date(year, monthIndex, 1).toLocaleDateString('en-IN', {
    month: 'short',
    year: '2-digit',
  });
}

export function shiftMonthKey(monthKey, delta) {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const d = new Date(year, monthIndex + delta, 1);
  return getMonthKey(d.getFullYear(), d.getMonth());
}

export function formatCurrency(amount, symbol = '₹') {
  const rounded = Math.round(amount || 0);
  return `${symbol}${rounded.toLocaleString('en-IN')}`;
}

export function formatExtensionLabel(meals, mealsPerDay) {
  if (!meals || meals <= 0 || !mealsPerDay) return '0 days';
  const fullDays = Math.floor(meals / mealsPerDay);
  const remMeals = meals % mealsPerDay;
  if (fullDays > 0 && remMeals > 0) {
    return `${fullDays}d + ${remMeals} meal${remMeals > 1 ? 's' : ''}`;
  }
  if (fullDays > 0) {
    return `${fullDays} ${fullDays === 1 ? 'day' : 'days'}`;
  }
  return `${remMeals} meal${remMeals > 1 ? 's' : ''}`;
}

export function getPlanLabel(meals = []) {
  const sorted = ['breakfast', 'lunch', 'dinner'].filter((m) => meals.includes(m));
  const preset = PLAN_PRESETS.find(
    (p) =>
      p.meals.length === sorted.length &&
      p.meals.every((m) => sorted.includes(m))
  );
  if (preset) return preset.label;
  if (sorted.length === 0) return 'No meals selected';
  return sorted
    .map((m) => m.charAt(0).toUpperCase() + m.slice(1))
    .join(', ');
}

export function getTodayKey() {
  return getDateKey(new Date());
}

// Seed realistic sample history for Nov 2026 & Dec 2026 (up to Dec 25), leaving Jan 2027 unconfigured
export function createDemoState() {
  const entries = {};

  const seedMonth = (year, monthIndex, maxDay, planMeals, skipSpec) => {
    for (let d = 1; d <= maxDay; d++) {
      const dateObj = new Date(year, monthIndex, d);
      const dow = dateObj.getDay();
      const key = getDateKey(dateObj);
      const meals = {};
      let reason = '';
      let note = '';

      const daySkip = skipSpec[d];
      if (daySkip) {
        reason = daySkip.reason || '';
        note = daySkip.note || '';
      }

      planMeals.forEach((m) => {
        if (daySkip && (daySkip.meals === 'all' || daySkip.meals.includes(m))) {
          meals[m] = 'skipped';
        } else {
          meals[m] = 'received';
        }
      });

      if (daySkip?.extra) {
        meals[daySkip.extra] = 'received';
      }

      if (dow === 0 && planMeals.includes('breakfast') && !daySkip) {
        meals.breakfast = 'skipped';
        reason = 'Cooking at home';
      }

      entries[key] = { meals, reason, note };
    }
  };

  // November 2026 — Breakfast & Dinner (paid upfront ₹4,500)
  seedMonth(2026, 10, 30, ['breakfast', 'dinner'], {
    4: { meals: ['dinner'], reason: 'Ordered out', note: 'Team dinner' },
    7: { meals: 'all', reason: 'Out of town' },
    8: { meals: 'all', reason: 'Out of town' },
    14: { meals: ['breakfast'], reason: 'Fasting' },
    18: { meals: [], extra: 'lunch', note: 'Requested extra lunch dabba' },
    21: { meals: ['dinner'], reason: 'Cooking at home' },
    25: { meals: 'all', reason: 'Vendor off', note: 'Uncle was unwell' },
    29: { meals: ['dinner'], reason: 'Ordered out' },
  });

  // December 2026 — Breakfast & Dinner (paid upfront ₹4,500, logged through Dec 25)
  seedMonth(2026, 11, 25, ['breakfast', 'dinner'], {
    3: { meals: ['dinner'], reason: 'Ordered out', note: 'Friday sushi' },
    5: { meals: [], extra: 'lunch', note: 'WFH extra lunch' },
    10: { meals: ['breakfast'], reason: 'Cooking at home' },
    12: { meals: ['dinner'], reason: 'Out of town' },
    13: { meals: 'all', reason: 'Out of town' },
    17: { meals: [], extra: 'lunch', note: 'Extra lunch' },
    19: { meals: ['dinner'], reason: 'Ordered out', note: 'Birthday dinner' },
    24: { meals: ['dinner'], reason: 'Cooking at home', note: 'Christmas Eve' },
    25: { meals: 'all', reason: 'Vendor off', note: 'Christmas holiday' },
  });

  return {
    settings: structuredClone(DEFAULT_SETTINGS),
    cycles: {
      '2026-11': {
        planMeals: ['breakfast', 'dinner'],
        monthlyFee: 4500,
        extraMealRate: 80,
        sundayOff: false,
        paidUpfront: true,
        paidDate: '2026-11-01',
        discount: 0,
      },
      '2026-12': {
        planMeals: ['breakfast', 'dinner'],
        monthlyFee: 4500,
        extraMealRate: 80,
        sundayOff: false,
        paidUpfront: true,
        paidDate: '2026-12-01',
        discount: 0,
      },
      // '2027-01' intentionally omitted so switching to next month triggers the New Plan prompt!
    },
    entries,
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDemoState();
    const parsed = JSON.parse(raw);
    return normalizeState(parsed);
  } catch {
    return createDemoState();
  }
}

export function normalizeState(parsed) {
  return {
    settings: {
      ...DEFAULT_SETTINGS,
      ...(parsed?.settings || {}),
      auth: {
        ...DEFAULT_SETTINGS.auth,
        ...(parsed?.settings?.auth || {}),
      },
    },
    cycles: parsed?.cycles || {},
    entries: parsed?.entries || {},
  };
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors gracefully
  }
}

/**
 * Compute base (single-month) stats without cross-month carry-forward recursion.
 */
function computeBaseMonth(monthKey, cycle, entries, defaultSettings = DEFAULT_SETTINGS) {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const daysInMonth = getDaysInMonth(year, monthIndex);
  const planMeals = cycle?.planMeals || [];
  const mealsPerDay = planMeals.length;
  const monthlyFee = Number(cycle?.monthlyFee ?? defaultSettings.defaultMonthlyFee ?? 4500);
  const extraMealRateRaw = Number(cycle?.extraMealRate ?? defaultSettings.defaultExtraRate ?? 0);
  const sundayOff = Boolean(cycle?.sundayOff);

  const byMeal = {
    breakfast: { key: 'breakfast', label: 'Breakfast', inPlan: planMeals.includes('breakfast'), expected: 0, received: 0, skipped: 0, extras: 0, unmarked: 0 },
    lunch: { key: 'lunch', label: 'Lunch', inPlan: planMeals.includes('lunch'), expected: 0, received: 0, skipped: 0, extras: 0, unmarked: 0 },
    dinner: { key: 'dinner', label: 'Dinner', inPlan: planMeals.includes('dinner'), expected: 0, received: 0, skipped: 0, extras: 0, unmarked: 0 },
  };

  const todayKey = getTodayKey();
  let totalExpectedFullMonth = 0;
  let totalExpectedToDate = 0;
  let totalReceived = 0;
  let totalExtras = 0;
  let totalSkipped = 0;
  let totalUnmarked = 0;
  let activeDaysCount = 0;

  const skippedDetails = [];
  const extraDetails = [];
  const dayRows = [];
  const reasonCounts = {};
  const dowStats = [
    { day: 'Sun', received: 0, skipped: 0 },
    { day: 'Mon', received: 0, skipped: 0 },
    { day: 'Tue', received: 0, skipped: 0 },
    { day: 'Wed', received: 0, skipped: 0 },
    { day: 'Thu', received: 0, skipped: 0 },
    { day: 'Fri', received: 0, skipped: 0 },
    { day: 'Sat', received: 0, skipped: 0 },
  ];

  let longestStreak = 0;
  let currentStreak = 0;

  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(year, monthIndex, d);
    const dateKey = getDateKey(dateObj);
    const dow = dateObj.getDay();
    const isSundayOffDay = sundayOff && dow === 0;
    const isPastOrToday = dateKey <= todayKey;
    const entry = entries[dateKey] || { meals: {}, reason: '', note: '' };

    if (!isSundayOffDay) activeDaysCount++;

    let dayHadSkip = false;
    let dayHadReceived = false;
    const dayMealStatuses = {};
    let dayExtrasCount = 0;

    MEALS.forEach(({ key }) => {
      const inPlan = planMeals.includes(key);
      const status = entry.meals?.[key] || 'unmarked';
      dayMealStatuses[key] = status;

      if (inPlan && !isSundayOffDay) {
        totalExpectedFullMonth++;
        byMeal[key].expected++;
        if (isPastOrToday) totalExpectedToDate++;
      }

      if (status === 'received') {
        if (inPlan) {
          byMeal[key].received++;
        } else {
          byMeal[key].extras++;
          totalExtras++;
          dayExtrasCount++;
          extraDetails.push({ dateKey, day: d, meal: key, note: entry.note });
        }
        totalReceived++;
        dayHadReceived = true;
        dowStats[dow].received++;
      } else if (status === 'skipped' && inPlan) {
        byMeal[key].skipped++;
        totalSkipped++;
        dayHadSkip = true;
        dowStats[dow].skipped++;
        if (entry.reason) {
          reasonCounts[entry.reason] = (reasonCounts[entry.reason] || 0) + 1;
        }
      } else if (inPlan && !isSundayOffDay && isPastOrToday) {
        byMeal[key].unmarked++;
        totalUnmarked++;
      }
    });

    if (dayHadSkip) {
      const skippedMeals = planMeals.filter((m) => entry.meals?.[m] === 'skipped');
      skippedDetails.push({
        dateKey,
        day: d,
        label: dateObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', weekday: 'short' }),
        meals: skippedMeals,
        reason: entry.reason || 'Not specified',
        note: entry.note || '',
      });
    }

    if (dayHadReceived && !dayHadSkip) {
      currentStreak++;
      if (currentStreak > longestStreak) longestStreak = currentStreak;
    } else if (dayHadSkip) {
      currentStreak = 0;
    }

    dayRows.push({
      dateKey,
      day: d,
      weekday: dateObj.toLocaleDateString('en-IN', { weekday: 'short' }),
      isSundayOffDay,
      meals: dayMealStatuses,
      reason: entry.reason || '',
      note: entry.note || '',
      extrasCount: dayExtrasCount,
    });
  }

  const effectiveRate = totalExpectedFullMonth > 0 ? monthlyFee / totalExpectedFullMonth : 0;
  const extraMealRate = extraMealRateRaw > 0 ? extraMealRateRaw : effectiveRate;
  const skippedCredit = totalSkipped * effectiveRate;
  const extraMealsCost = totalExtras * extraMealRate;
  const discount = Number(cycle?.discount || 0);
  const extendedDaysFloat = mealsPerDay > 0 ? totalSkipped / mealsPerDay : 0;
  const extendedWholeDays = Math.ceil(extendedDaysFloat);

  // Compute Next Payment Due Date (1st of next month + extended days from skipped meals)
  const nextMonthStart = new Date(year, monthIndex + 1, 1);
  const nextDueDateObj = new Date(year, monthIndex + 1, 1 + extendedWholeDays);
  const nextDueDateLabel = nextDueDateObj.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const baseRenewalDateLabel = nextMonthStart.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const consistencyPct =
    totalExpectedToDate > 0
      ? Math.round(((totalReceived - totalExtras) / totalExpectedToDate) * 100)
      : 0;

  return {
    monthKey,
    daysInMonth,
    activeDaysCount,
    planMeals,
    mealsPerDay,
    byMeal,
    monthlyFee,
    effectiveRate,
    extraMealRate,
    extraMealsCost,
    discount,
    totalExpectedFullMonth,
    totalExpectedToDate,
    totalReceived,
    totalPlanReceived: totalReceived - totalExtras,
    totalExtras,
    totalSkipped,
    totalUnmarked,
    skippedCredit,
    extendedDaysFloat,
    extendedWholeDays,
    extensionLabel: formatExtensionLabel(totalSkipped, mealsPerDay),
    nextDueDateLabel,
    baseRenewalDateLabel,
    paidUpfront: Boolean(cycle?.paidUpfront),
    consistencyPct: Math.min(100, Math.max(0, consistencyPct)),
    longestStreak,
    skippedDetails,
    extraDetails,
    dayRows,
    reasonCounts,
    dowStats,
  };
}

/**
 * Full monthly stats including carry-forward skip credit from the previous cycle.
 */
export function computeMonthStats(monthKey, cycle, entries, allCycles = {}, defaultSettings = DEFAULT_SETTINGS) {
  const base = computeBaseMonth(monthKey, cycle, entries, defaultSettings);
  const prevMonthKey = shiftMonthKey(monthKey, -1);
  const prevCycle = allCycles?.[prevMonthKey];

  let prevSkippedMeals = 0;
  let prevCarryCredit = 0;
  if (prevCycle) {
    const prevBase = computeBaseMonth(prevMonthKey, prevCycle, entries, defaultSettings);
    prevSkippedMeals = prevBase.totalSkipped;
    prevCarryCredit = prevBase.skippedCredit;
  }

  // Allow manual override of carry-in credit if user entered one
  const hasManualCarry = cycle?.manualCarryCredit !== undefined && cycle?.manualCarryCredit !== null && cycle?.manualCarryCredit !== '';
  const carryInCredit = hasManualCarry ? Number(cycle.manualCarryCredit) : prevCarryCredit;
  const carryInMeals = prevSkippedMeals;

  // Next renewal estimate = (next month's fee or this month's fee) - this month's skip credit + unpaid extras - discount
  const nextCycleRenewalEstimate = Math.max(
    0,
    base.monthlyFee + base.extraMealsCost - base.skippedCredit - base.discount
  );

  // Net due for THIS cycle if not yet paid upfront
  const netDueThisCycle = Math.max(
    0,
    base.monthlyFee + base.extraMealsCost - carryInCredit - base.discount
  );

  return {
    ...base,
    prevMonthKey,
    carryInMeals,
    carryInCredit,
    hasPrevCycle: Boolean(prevCycle),
    netDueThisCycle,
    nextCycleRenewalEstimate,
    // Keep alias for KPI clarity: shows pending extras/due if paid upfront, else net due
    payableNow: base.paidUpfront ? Math.max(0, base.extraMealsCost - base.discount) : netDueThisCycle,
  };
}

/**
 * Check if today has any unmarked plan meals.
 */
export function getTodayUnmarkedMeals(state) {
  const today = new Date();
  const monthKey = getMonthKey(today.getFullYear(), today.getMonth());
  const dateKey = getDateKey(today);
  const cycle = state.cycles[monthKey];
  if (!cycle || !cycle.planMeals?.length) return [];
  if (cycle.sundayOff && today.getDay() === 0) return [];
  const entry = state.entries[dateKey];
  return cycle.planMeals.filter((m) => {
    const st = entry?.meals?.[m];
    return !st || st === 'unmarked';
  });
}
