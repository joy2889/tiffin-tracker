import { motion } from 'framer-motion';
import { PauseCircle } from 'lucide-react';
import {
  MEALS,
  parseMonthKey,
  getTodayKey,
} from '../data/store';
import { springSnappy } from '../utils/motion';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarView({
  monthKey,
  stats,
  selectedDateKey,
  onSelectDate,
  onOpenPauseRange,
}) {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const firstDayOffset = new Date(year, monthIndex, 1).getDay();
  const todayKey = getTodayKey();
  const planMeals = stats.planMeals || [];

  const leadingBlanks = Array.from({ length: firstDayOffset }, (_, i) => i);

  return (
    <motion.section
      className="card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...springSnappy, delay: 0.05 }}
      aria-label="Monthly calendar log"
    >
      <div className="card-header">
        <div>
          <h2 className="card-title">Monthly Log</h2>
          <p className="card-desc">
            Tap any date to update breakfast, lunch, or dinner.
          </p>
        </div>

        <motion.button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onOpenPauseRange}
          whileTap={{ scale: 0.96 }}
        >
          <PauseCircle size={15} />
          Pause Dates
        </motion.button>
      </div>

      <div className="calendar-weekdays">
        {WEEKDAYS.map((wd) => (
          <div key={wd} className="weekday-label">
            {wd}
          </div>
        ))}
      </div>

      <div className="calendar-grid">
        {leadingBlanks.map((i) => (
          <div key={`blank-${i}`} className="cal-day empty" />
        ))}

        {stats.dayRows.map((row) => {
          const isToday = row.dateKey === todayKey;
          const isSelected = row.dateKey === selectedDateKey;
          const isFuture = row.dateKey > todayKey;

          // Display pills for plan meals + any extra received meals
          const mealsToShow = MEALS.filter(
            (m) => planMeals.includes(m.key) || row.meals[m.key] === 'received'
          );

          return (
            <motion.button
              key={row.dateKey}
              type="button"
              whileTap={{ scale: 0.93 }}
              transition={springSnappy}
              onClick={() => onSelectDate(row.dateKey)}
              className={[
                'cal-day',
                isToday ? 'is-today' : '',
                isSelected ? 'is-selected' : '',
                isFuture ? 'is-future' : '',
                row.isSundayOffDay ? 'is-off-day' : '',
              ].join(' ')}
              aria-label={`Edit ${row.dateKey}`}
            >
              <span className="cal-day-num">
                <span>{row.day}</span>
                {isToday && <span className="cal-today-dot" />}
              </span>

              <div className="cal-dots">
                {mealsToShow.map((m) => {
                  const st = row.meals[m.key] || 'unmarked';
                  const inPlan = planMeals.includes(m.key);
                  let cls = 'pending';
                  if (st === 'received') cls = inPlan ? 'received' : 'extra';
                  else if (st === 'skipped' && inPlan) cls = 'skipped';

                  return (
                    <span
                      key={m.key}
                      className={`cal-pill ${cls}`}
                      title={`${m.label}: ${st}${!inPlan && st === 'received' ? ' (extra)' : ''}`}
                    >
                      {m.short}
                    </span>
                  );
                })}
              </div>
            </motion.button>
          );
        })}
      </div>

      <div className="cal-legend">
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: 'var(--received)' }} />
          Received
        </span>
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: 'var(--skipped-soft)', border: '1px solid var(--skipped-border)' }} />
          Skipped
        </span>
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: 'var(--extra)' }} />
          Extra meal
        </span>
        <span className="legend-item">
          <span className="legend-swatch" style={{ border: '1px dashed var(--border-strong)' }} />
          Not logged
        </span>
      </div>
    </motion.section>
  );
}
