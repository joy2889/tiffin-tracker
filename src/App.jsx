import { useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig, motion, AnimatePresence } from 'framer-motion';
import {
  CalendarCheck2,
  BarChart3,
  ReceiptText,
  ChevronLeft,
  ChevronRight,
  Bell,
  Settings,
  Sun,
  Moon,
  FileDown,
  Sparkles,
  Check,
  Utensils,
  Cloud,
} from 'lucide-react';
import {
  AUTH_KEY,
  computeMonthStats,
  createDemoState,
  formatCurrency,
  formatMonthTitle,
  getDateKey,
  getMonthKey,
  getPlanLabel,
  getTodayKey,
  getTodayUnmarkedMeals,
  loadState,
  normalizeState,
  saveState,
  shiftMonthKey,
} from './data/store';
import { exportMonthlyPDF } from './utils/exports';
import {
  isFirebaseConfigured,
  pushRemoteState,
  subscribeRemoteState,
} from './utils/firebase';
import { pageVariants, springSnappy } from './utils/motion';
import AnimatedNumber from './components/AnimatedNumber';
import LoginView from './components/LoginView';
import PlanModal from './components/PlanModal';
import TodayPanel from './components/TodayPanel';
import CalendarView from './components/CalendarView';
import AnalyticsView from './components/AnalyticsView';
import BillingView from './components/BillingView';
import RemindersModal from './components/RemindersModal';
import SettingsModal from './components/SettingsModal';
import RangePauseModal from './components/RangePauseModal';

const TABS = [
  { id: 'tracker', label: 'Tracker', icon: CalendarCheck2 },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'billing', label: 'Billing', icon: ReceiptText },
];

function BrandIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M22 19V14C22 10.686 24.686 8 28 8H36C39.314 8 42 10.686 42 14V19" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
      <rect x="14" y="18" width="36" height="6" rx="3" fill="currentColor" />
      <rect x="13" y="27" width="38" height="10" rx="3.5" fill="currentColor" fillOpacity="0.96" />
      <rect x="13" y="40" width="38" height="10" rx="3.5" fill="currentColor" fillOpacity="0.78" />
      <rect x="13" y="53" width="38" height="7" rx="3" fill="currentColor" fillOpacity="0.58" />
    </svg>
  );
}

function isPastReminderTime(timeStr = '21:30') {
  const [hh, mm] = timeStr.split(':').map(Number);
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  const target = (hh || 21) * 60 + (mm || 30);
  return cur >= target;
}

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [syncStatus, setSyncStatus] = useState(isFirebaseConfigured ? 'syncing' : 'local');
  const lastRemoteTimestampRef = useRef(0);
  const skipNextPushRef = useRef(false);

  const [isAuthed, setIsAuthed] = useState(() => {
    try {
      return (
        localStorage.getItem(AUTH_KEY) === 'true' ||
        sessionStorage.getItem(AUTH_KEY) === 'true'
      );
    } catch {
      return false;
    }
  });

  const todayKey = getTodayKey();
  const [activeTab, setActiveTab] = useState('tracker');
  const [monthKey, setMonthKey] = useState(() => {
    const now = new Date();
    return getMonthKey(now.getFullYear(), now.getMonth());
  });
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  // Modals
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [isNewCyclePrompt, setIsNewCyclePrompt] = useState(false);
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pauseModalOpen, setPauseModalOpen] = useState(false);

  // Toast
  const [toastMsg, setToastMsg] = useState('');
  const [nowTick, setNowTick] = useState(Date.now());

  const showToast = (msg) => setToastMsg(msg);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(''), 2600);
    return () => clearTimeout(t);
  }, [toastMsg]);

  // Real-time Firebase Firestore subscription (active only when env vars are set)
  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;
    const unsub = subscribeRemoteState(
      (remoteState, updatedAt) => {
        if (updatedAt > lastRemoteTimestampRef.current) {
          lastRemoteTimestampRef.current = updatedAt;
          skipNextPushRef.current = true;
          const normalized = normalizeState(remoteState);
          saveState(normalized);
          setState(normalized);
        }
      },
      (status) => setSyncStatus(status)
    );
    return () => unsub?.();
  }, []);

  // Persist to localStorage & debounced push to Firebase Firestore
  useEffect(() => {
    saveState(state);
    if (!isFirebaseConfigured) return undefined;
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return undefined;
    }
    const timer = setTimeout(async () => {
      const ts = Date.now();
      lastRemoteTimestampRef.current = ts;
      setSyncStatus('syncing');
      const ok = await pushRemoteState(state, ts);
      setSyncStatus(ok ? 'synced' : 'error');
    }, 550);
    return () => clearTimeout(timer);
  }, [state]);

  // Apply light/dark theme
  useEffect(() => {
    document.documentElement.dataset.theme = state.settings.theme || 'light';
  }, [state.settings.theme]);

  // Check reminder time once per minute
  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  const currentCycle = state.cycles[monthKey];
  const stats = useMemo(
    () => computeMonthStats(monthKey, currentCycle, state.entries, state.cycles, state.settings),
    [monthKey, currentCycle, state.entries, state.cycles, state.settings]
  );

  // Automatically prompt user to select a plan when entering an unconfigured month
  useEffect(() => {
    if (isAuthed && !state.cycles[monthKey]) {
      setIsNewCyclePrompt(true);
      setPlanModalOpen(true);
    }
  }, [isAuthed, monthKey, state.cycles]);

  const unmarkedToday = useMemo(
    () => getTodayUnmarkedMeals(state),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state, nowTick]
  );
  const showNightReminder =
    Boolean(state.settings.reminderEnabled) &&
    unmarkedToday.length > 0 &&
    isPastReminderTime(state.settings.reminderTime);

  const handleLogin = (remember) => {
    setIsAuthed(true);
    try {
      if (remember) localStorage.setItem(AUTH_KEY, 'true');
      else sessionStorage.setItem(AUTH_KEY, 'true');
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    setIsAuthed(false);
    setSettingsOpen(false);
    try {
      localStorage.removeItem(AUTH_KEY);
      sessionStorage.removeItem(AUTH_KEY);
    } catch {
      // ignore
    }
  };

  const handleShiftMonth = (delta) => {
    const nextKey = shiftMonthKey(monthKey, delta);
    setMonthKey(nextKey);
    const todayMonth = todayKey.slice(0, 7);
    if (nextKey === todayMonth) {
      setSelectedDateKey(todayKey);
    } else {
      setSelectedDateKey(`${nextKey}-01`);
    }
  };

  const handleSetMeal = (dateKey, mealKey, status) => {
    setState((prev) => {
      const existing = prev.entries[dateKey] || { meals: {}, reason: '', note: '' };
      return {
        ...prev,
        entries: {
          ...prev.entries,
          [dateKey]: {
            ...existing,
            meals: { ...existing.meals, [mealKey]: status },
          },
        },
      };
    });
  };

  const handleSetReason = (dateKey, reason) => {
    setState((prev) => {
      const existing = prev.entries[dateKey] || { meals: {}, reason: '', note: '' };
      return {
        ...prev,
        entries: {
          ...prev.entries,
          [dateKey]: { ...existing, reason },
        },
      };
    });
  };

  const handleSetNote = (dateKey, note) => {
    setState((prev) => {
      const existing = prev.entries[dateKey] || { meals: {}, reason: '', note: '' };
      return {
        ...prev,
        entries: {
          ...prev.entries,
          [dateKey]: { ...existing, note },
        },
      };
    });
  };

  const handleQuickAll = (dateKey, status) => {
    const planMeals = currentCycle?.planMeals || [];
    if (planMeals.length === 0) return;
    setState((prev) => {
      const existing = prev.entries[dateKey] || { meals: {}, reason: '', note: '' };
      const updatedMeals = { ...existing.meals };
      planMeals.forEach((m) => {
        updatedMeals[m] = status;
      });
      return {
        ...prev,
        entries: {
          ...prev.entries,
          [dateKey]: { ...existing, meals: updatedMeals },
        },
      };
    });
    showToast(status === 'received' ? 'Marked plan meals received' : 'Marked day skipped');
  };

  const handleStepDate = (delta) => {
    const [y, m, d] = selectedDateKey.split('-').map(Number);
    const next = new Date(y, m - 1, d + delta);
    const nextDateKey = getDateKey(next);
    const nextMonthKey = nextDateKey.slice(0, 7);
    setSelectedDateKey(nextDateKey);
    if (nextMonthKey !== monthKey) {
      setMonthKey(nextMonthKey);
    }
  };

  const handleSavePlan = (targetMonthKey, planConfig) => {
    setState((prev) => ({
      ...prev,
      cycles: {
        ...prev.cycles,
        [targetMonthKey]: planConfig,
      },
    }));
    setPlanModalOpen(false);
    setIsNewCyclePrompt(false);
    showToast(`Saved plan for ${formatMonthTitle(targetMonthKey)}`);
  };

  const handleUpdateCycleField = (field, value) => {
    setState((prev) => ({
      ...prev,
      cycles: {
        ...prev.cycles,
        [monthKey]: {
          ...(prev.cycles[monthKey] || {
            planMeals: ['breakfast', 'dinner'],
            monthlyFee: prev.settings.defaultMonthlyFee,
            extraMealRate: prev.settings.defaultExtraRate,
            sundayOff: false,
            paidUpfront: true,
            discount: 0,
          }),
          [field]: value,
        },
      },
    }));
  };

  const handleApplyPauseRange = ({ startDate, endDate, reason, note }) => {
    const planMeals = currentCycle?.planMeals || [];
    if (planMeals.length === 0) {
      setPauseModalOpen(false);
      return;
    }
    setState((prev) => {
      const nextEntries = { ...prev.entries };
      const cur = new Date(`${startDate}T00:00:00`);
      const end = new Date(`${endDate}T00:00:00`);
      while (cur <= end) {
        const dk = getDateKey(cur);
        const existing = nextEntries[dk] || { meals: {}, reason: '', note: '' };
        const updatedMeals = { ...existing.meals };
        planMeals.forEach((m) => {
          updatedMeals[m] = 'skipped';
        });
        nextEntries[dk] = {
          meals: updatedMeals,
          reason: reason || existing.reason,
          note: note || existing.note,
        };
        cur.setDate(cur.getDate() + 1);
      }
      return { ...prev, entries: nextEntries };
    });
    setPauseModalOpen(false);
    showToast(`Paused ${startDate} to ${endDate}`);
  };

  const handleUpdateSettings = (partial) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  };

  const toggleTheme = () => {
    handleUpdateSettings({
      theme: state.settings.theme === 'dark' ? 'light' : 'dark',
    });
  };

  const currency = state.settings.currency || '₹';

  if (!isAuthed) {
    return (
      <MotionConfig reducedMotion="user">
        <LoginView
          auth={state.settings.auth}
          userName={state.settings.userName}
          onLogin={handleLogin}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell">
        {/* Sticky Minimal Header */}
        <header className="app-header">
          <div className="header-inner">
            <div className="brand">
              <div className="brand-mark">
                <BrandIcon />
              </div>
              <div>
                <div className="brand-name">DabbaNote</div>
                <div className="brand-sub">{state.settings.vendorName}</div>
              </div>
            </div>

            {/* Desktop Pill Navigation with Spring layoutId */}
            <nav className="pill-nav desktop-only" aria-label="Main navigation">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    className={`pill-nav-btn ${active ? 'active' : ''}`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {active && (
                      <motion.span
                        layoutId="header-pill-indicator"
                        className="pill-nav-indicator"
                        transition={springSnappy}
                      />
                    )}
                    <Icon size={15} strokeWidth={2.2} />
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            <div className="header-actions">
              {isFirebaseConfigured && (
                <span
                  className={`sync-pill ${syncStatus}`}
                  title="Real-time Firebase Cloud Sync"
                >
                  <Cloud size={12} />
                  {syncStatus === 'syncing' ? 'Syncing' : syncStatus === 'synced' ? 'Synced' : 'Offline'}
                </span>
              )}

              <button
                type="button"
                className="icon-btn"
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                title={state.settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {state.settings.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              </button>

              <button
                type="button"
                className="icon-btn"
                onClick={() => setRemindersOpen(true)}
                aria-label="Daily reminder settings"
                title="Free 9:30 PM Reminders"
              >
                <Bell size={18} />
                {unmarkedToday.length > 0 && <span className="icon-btn-dot" />}
              </button>

              <button
                type="button"
                className="icon-btn"
                onClick={() => setSettingsOpen(true)}
                aria-label="Open settings"
                title="Settings & Backup"
              >
                <Settings size={18} />
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="app-main" style={{ paddingBottom: 36 }}>
          {/* Month Cycle Header Bar */}
          <div className="cycle-bar">
            <div>
              <div className="cycle-heading-row">
                <motion.button
                  type="button"
                  className="month-nav-btn"
                  onClick={() => handleShiftMonth(-1)}
                  whileTap={{ scale: 0.9 }}
                  aria-label="Previous month"
                >
                  <ChevronLeft size={17} />
                </motion.button>
                <h1 className="cycle-title">{formatMonthTitle(monthKey)}</h1>
                <motion.button
                  type="button"
                  className="month-nav-btn"
                  onClick={() => handleShiftMonth(1)}
                  whileTap={{ scale: 0.9 }}
                  aria-label="Next month"
                >
                  <ChevronRight size={17} />
                </motion.button>
              </div>

              <div className="cycle-meta">
                <button
                  type="button"
                  className="plan-chip"
                  onClick={() => {
                    setIsNewCyclePrompt(!currentCycle);
                    setPlanModalOpen(true);
                  }}
                >
                  <Utensils size={13} />
                  {currentCycle ? getPlanLabel(currentCycle.planMeals) : 'Set Monthly Plan'}
                </button>
                {currentCycle?.sundayOff && (
                  <span className="cycle-subtext">Sundays off</span>
                )}
                <span className="cycle-subtext">
                  • {stats.totalExpectedFullMonth} planned meals
                </span>
              </div>
            </div>

            <div className="cycle-actions">
              <motion.button
                type="button"
                className="btn btn-secondary btn-sm"
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  exportMonthlyPDF({ stats, cycle: currentCycle, settings: state.settings });
                  showToast('PDF statement downloaded');
                }}
              >
                <FileDown size={15} />
                Export PDF
              </motion.button>
            </div>
          </div>

          {/* 9:30 PM Daily Unlogged Reminder Banner */}
          <AnimatePresence>
            {showNightReminder && (
              <motion.div
                className="reminder-banner"
                initial={{ opacity: 0, y: -10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10 }}
                transition={springSnappy}
              >
                <div className="reminder-banner-left">
                  <div className="reminder-icon-wrap">
                    <Bell size={17} />
                  </div>
                  <div>
                    <div className="reminder-title">
                      Evening check-in ({state.settings.reminderTime})
                    </div>
                    <div className="reminder-text">
                      Today’s <strong>{unmarkedToday.join(' & ')}</strong>{' '}
                      {unmarkedToday.length === 1 ? 'isn’t' : 'aren’t'} logged yet.
                    </div>
                  </div>
                </div>
                <motion.button
                  type="button"
                  className="btn btn-primary btn-sm"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    setActiveTab('tracker');
                    setMonthKey(todayKey.slice(0, 7));
                    setSelectedDateKey(todayKey);
                  }}
                >
                  Log Today
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Unconfigured Month Soft Prompt */}
          {!currentCycle && (
            <motion.div
              className="reminder-banner"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="reminder-banner-left">
                <div className="reminder-icon-wrap">
                  <Sparkles size={17} />
                </div>
                <div>
                  <div className="reminder-title">New month, fresh plan!</div>
                  <div className="reminder-text">
                    Pick whether {formatMonthTitle(monthKey)} is Breakfast & Dinner, Lunch & Dinner, or custom.
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setIsNewCyclePrompt(true);
                  setPlanModalOpen(true);
                }}
              >
                Choose Plan
              </button>
            </motion.div>
          )}

          {/* Monthly Subscription KPI Summary Strip */}
          <section className="kpi-strip" aria-label="Monthly subscription totals">
            <div className="kpi-card">
              <div className="kpi-label">Monthly Fee</div>
              <div className="kpi-value">
                <AnimatedNumber value={stats.monthlyFee} prefix={currency} />
              </div>
              <div className="kpi-hint">
                {stats.paidUpfront ? 'Paid upfront' : 'Unpaid'} • ~{formatCurrency(stats.effectiveRate, currency)}/meal
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Actually Received</div>
              <div className="kpi-value received">
                <AnimatedNumber value={stats.totalReceived} />
              </div>
              <div className="kpi-hint">
                {stats.totalExtras > 0
                  ? `Includes ${stats.totalExtras} extra`
                  : `${stats.consistencyPct}% consistency`}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Skipped (Rollover)</div>
              <div className="kpi-value skipped">
                <AnimatedNumber value={stats.totalSkipped} />
              </div>
              <div className="kpi-hint">
                +{stats.extensionLabel} ext. ({formatCurrency(stats.skippedCredit, currency)})
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Next Due Date</div>
              <div className="kpi-value accent" style={{ fontSize: '1.45rem', paddingTop: 4 }}>
                {stats.nextDueDateLabel.replace(/ \d{4}$/, '')}
              </div>
              <div className="kpi-hint">
                Est. renewal {formatCurrency(stats.nextCycleRenewalEstimate, currency)}
              </div>
            </div>
          </section>

          {/* Animated Tab Views */}
          <AnimatePresence mode="wait">
            {activeTab === 'tracker' && (
              <motion.div
                key="tracker"
                className="tracker-grid"
                variants={pageVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <TodayPanel
                  dateKey={selectedDateKey}
                  cycle={currentCycle}
                  stats={stats}
                  entry={state.entries[selectedDateKey]}
                  currency={currency}
                  onSetMeal={handleSetMeal}
                  onSetReason={handleSetReason}
                  onSetNote={handleSetNote}
                  onQuickAll={handleQuickAll}
                  onStepDate={handleStepDate}
                  onResetToday={() => {
                    setMonthKey(todayKey.slice(0, 7));
                    setSelectedDateKey(todayKey);
                  }}
                />
                <CalendarView
                  monthKey={monthKey}
                  stats={stats}
                  selectedDateKey={selectedDateKey}
                  onSelectDate={(dk) => setSelectedDateKey(dk)}
                  onOpenPauseRange={() => setPauseModalOpen(true)}
                />
              </motion.div>
            )}

            {activeTab === 'analytics' && (
              <motion.div
                key="analytics"
                variants={pageVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <AnalyticsView state={state} stats={stats} />
              </motion.div>
            )}

            {activeTab === 'billing' && (
              <motion.div
                key="billing"
                variants={pageVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <BillingView
                  stats={stats}
                  cycle={currentCycle}
                  settings={state.settings}
                  onUpdateCycleField={handleUpdateCycleField}
                  onNotify={showToast}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Footer Credit on Every Page */}
        <footer className="app-footer">
          made with <span className="heart" aria-label="love">♥️</span> by J
        </footer>

        {/* Mobile Bottom Navigation */}
        <nav className="mobile-nav" aria-label="Mobile navigation">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                className={`mobile-nav-btn ${active ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon size={19} strokeWidth={active ? 2.4 : 2} />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Modals */}
        <PlanModal
          open={planModalOpen}
          monthKey={monthKey}
          existingCycle={currentCycle}
          defaultMonthlyFee={state.settings.defaultMonthlyFee}
          defaultExtraRate={state.settings.defaultExtraRate}
          currency={currency}
          isNewCyclePrompt={isNewCyclePrompt}
          onSave={handleSavePlan}
          onClose={() => {
            setPlanModalOpen(false);
            setIsNewCyclePrompt(false);
          }}
        />

        <RangePauseModal
          open={pauseModalOpen}
          monthKey={monthKey}
          onApply={handleApplyPauseRange}
          onClose={() => setPauseModalOpen(false)}
        />

        <RemindersModal
          open={remindersOpen}
          settings={state.settings}
          onUpdateSettings={handleUpdateSettings}
          onNotify={showToast}
          onClose={() => setRemindersOpen(false)}
        />

        <SettingsModal
          open={settingsOpen}
          state={state}
          syncStatus={syncStatus}
          onSaveSettings={handleUpdateSettings}
          onImportState={(next) => setState(next)}
          onResetDemo={() => {
            setState(createDemoState());
            showToast('Demo data restored');
          }}
          onLogout={handleLogout}
          onNotify={showToast}
          onClose={() => setSettingsOpen(false)}
        />

        {/* Toast */}
        <div className="toast-wrap" aria-live="polite">
          <AnimatePresence>
            {toastMsg && (
              <motion.div
                className="toast"
                initial={{ opacity: 0, y: 18, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.96 }}
                transition={springSnappy}
              >
                <Check size={15} strokeWidth={2.8} style={{ color: '#55B389' }} />
                {toastMsg}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
