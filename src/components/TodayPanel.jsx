import { motion, AnimatePresence } from 'framer-motion';
import {
  Coffee,
  Sun,
  Moon,
  Check,
  X,
  Plus,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
} from 'lucide-react';
import {
  MEALS,
  SKIP_REASONS,
  getTodayKey,
  formatCurrency,
} from '../data/store';
import { springSnappy, springPop } from '../utils/motion';

const MEAL_ICONS = {
  breakfast: Coffee,
  lunch: Sun,
  dinner: Moon,
};

function formatDateHeading(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const isToday = dateKey === getTodayKey();
  return {
    isToday,
    title: isToday
      ? 'Today'
      : dateObj.toLocaleDateString('en-IN', { weekday: 'long' }),
    sub: dateObj.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
  };
}

export default function TodayPanel({
  dateKey,
  cycle,
  stats,
  entry,
  currency,
  onSetMeal,
  onSetReason,
  onSetNote,
  onQuickAll,
  onStepDate,
  onResetToday,
}) {
  const planMeals = cycle?.planMeals || [];
  const mealsState = entry?.meals || {};
  const reason = entry?.reason || '';
  const note = entry?.note || '';

  const { isToday, title, sub } = formatDateHeading(dateKey);
  const hasAnySkip = planMeals.some((m) => mealsState[m] === 'skipped');

  const handleToggle = (mealKey, nextStatus) => {
    const current = mealsState[mealKey] || 'unmarked';
    onSetMeal(dateKey, mealKey, current === nextStatus ? 'unmarked' : nextStatus);
  };

  return (
    <motion.section
      className="card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springSnappy}
      aria-label="Daily meal check-in"
    >
      <div className="card-header" style={{ marginBottom: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h2 className="card-title" style={{ fontSize: '1.35rem' }}>
              {title}
            </h2>
            {!isToday && (
              <button
                type="button"
                className="reason-chip"
                onClick={onResetToday}
                style={{ fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <CalendarDays size={12} />
                Today
              </button>
            )}
          </div>
          <p className="card-desc">{sub}</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <motion.button
            type="button"
            className="month-nav-btn"
            onClick={() => onStepDate(-1)}
            whileTap={{ scale: 0.9 }}
            aria-label="Previous day"
          >
            <ChevronLeft size={16} />
          </motion.button>
          <motion.button
            type="button"
            className="month-nav-btn"
            onClick={() => onStepDate(1)}
            whileTap={{ scale: 0.9 }}
            aria-label="Next day"
          >
            <ChevronRight size={16} />
          </motion.button>
        </div>
      </div>

      {/* Meal Rows */}
      <div className="meal-list">
        {MEALS.map((meal) => {
          const Icon = MEAL_ICONS[meal.key];
          const inPlan = planMeals.includes(meal.key);
          const status = mealsState[meal.key] || 'unmarked';
          const isExtraReceived = !inPlan && status === 'received';

          const rowClass =
            status === 'received'
              ? isExtraReceived
                ? 'status-extra'
                : 'status-received'
              : status === 'skipped' && inPlan
              ? 'status-skipped'
              : '';

          return (
            <motion.div
              key={meal.key}
              className={`meal-row ${rowClass}`}
              layout
              transition={springSnappy}
            >
              <div className="meal-row-top">
                <div className="meal-info">
                  <div className="meal-icon">
                    <Icon size={17} strokeWidth={2} />
                  </div>
                  <div>
                    <div className="meal-name">
                      {meal.label}
                      {inPlan ? (
                        <span className="meal-tag meal-tag-plan">Plan</span>
                      ) : isExtraReceived ? (
                        <span className="meal-tag meal-tag-extra">Extra</span>
                      ) : null}
                    </div>
                    <div className="meal-price">
                      {inPlan
                        ? `Included (~${formatCurrency(stats.effectiveRate, currency)} credit/skip)`
                        : `${formatCurrency(stats.extraMealRate, currency)} extra dabba`}
                    </div>
                  </div>
                </div>

                <div className="meal-toggles">
                  {inPlan ? (
                    <>
                      <motion.button
                        type="button"
                        id={`toggle-${dateKey}-${meal.key}-received`}
                        className={`toggle-chip ${status === 'received' ? 'active-received' : ''}`}
                        onClick={() => handleToggle(meal.key, 'received')}
                        whileTap={{ scale: 0.91 }}
                        transition={springPop}
                        aria-pressed={status === 'received'}
                      >
                        <Check size={14} strokeWidth={2.5} />
                        Got
                      </motion.button>
                      <motion.button
                        type="button"
                        id={`toggle-${dateKey}-${meal.key}-skipped`}
                        className={`toggle-chip ${status === 'skipped' ? 'active-skipped' : ''}`}
                        onClick={() => handleToggle(meal.key, 'skipped')}
                        whileTap={{ scale: 0.91 }}
                        transition={springPop}
                        aria-pressed={status === 'skipped'}
                      >
                        <X size={14} strokeWidth={2.5} />
                        Skip
                      </motion.button>
                    </>
                  ) : (
                    <motion.button
                      type="button"
                      id={`toggle-${dateKey}-${meal.key}-extra`}
                      className={`toggle-chip ${isExtraReceived ? 'active-extra' : ''}`}
                      onClick={() => handleToggle(meal.key, 'received')}
                      whileTap={{ scale: 0.91 }}
                      transition={springPop}
                      aria-pressed={isExtraReceived}
                    >
                      {isExtraReceived ? (
                        <>
                          <Check size={14} strokeWidth={2.5} />
                          Added
                        </>
                      ) : (
                        <>
                          <Plus size={14} strokeWidth={2.4} />
                          Add Extra
                        </>
                      )}
                    </motion.button>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Quick actions for plan meals */}
      {planMeals.length > 0 && (
        <div
          style={{
            display: 'flex',
            gap: 8,
            marginTop: 12,
          }}
        >
          <motion.button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ flex: 1 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => onQuickAll(dateKey, 'received')}
          >
            <Check size={14} />
            Mark Plan Received
          </motion.button>
          <motion.button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--skipped)' }}
            whileTap={{ scale: 0.96 }}
            onClick={() => onQuickAll(dateKey, 'skipped')}
          >
            Skip Day
          </motion.button>
        </div>
      )}

      {/* Optional skip reason chips */}
      <AnimatePresence initial={false}>
        {hasAnySkip && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            style={{ overflow: 'hidden' }}
          >
            <div style={{ marginTop: 16 }}>
              <div
                style={{
                  fontSize: '0.77rem',
                  fontWeight: 600,
                  color: 'var(--text-muted)',
                  marginBottom: 7,
                }}
              >
                Reason for skipping (optional)
              </div>
              <div className="reason-row">
                {SKIP_REASONS.map((r) => (
                  <motion.button
                    key={r}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    className={`reason-chip ${reason === r ? 'selected' : ''}`}
                    onClick={() => onSetReason(dateKey, reason === r ? '' : r)}
                  >
                    {r}
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Day note */}
      <div style={{ marginTop: 16 }}>
        <label
          htmlFor={`note-${dateKey}`}
          style={{
            display: 'block',
            fontSize: '0.77rem',
            fontWeight: 600,
            color: 'var(--text-muted)',
            marginBottom: 6,
          }}
        >
          Day note
        </label>
        <input
          id={`note-${dateKey}`}
          type="text"
          className="note-input"
          placeholder="e.g., Extra chapati, dal was great, vendor delayed..."
          value={note}
          onChange={(e) => onSetNote(dateKey, e.target.value)}
        />
      </div>
    </motion.section>
  );
}
