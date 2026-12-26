import { motion } from 'framer-motion';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Flame, PiggyBank, TrendingUp } from 'lucide-react';
import {
  computeMonthStats,
  formatCurrency,
  formatMonthShort,
  MEALS,
} from '../data/store';
import { springSnappy, staggerContainer, staggerItem } from '../utils/motion';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: '10px 13px',
        boxShadow: 'var(--shadow-md)',
        fontSize: '0.8rem',
      }}
    >
      <div style={{ fontWeight: 600, marginBottom: 4, color: 'var(--text)' }}>{label}</div>
      {payload.map((entry) => (
        <div
          key={entry.name}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            color: 'var(--text-secondary)',
            marginTop: 2,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: 99,
              background: entry.color,
            }}
          />
          <span>{entry.name}:</span>
          <strong className="tabular-nums" style={{ color: 'var(--text)' }}>
            {entry.value}
          </strong>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsView({ state, stats, currency }) {
  // Build month-over-month trend from all configured cycles sorted chronologically
  const sortedMonths = Object.keys(state.cycles).sort();
  const monthlyTrend = sortedMonths.map((mk) => {
    const s = computeMonthStats(mk, state.cycles[mk], state.entries);
    return {
      month: formatMonthShort(mk),
      Received: s.totalReceived,
      Skipped: s.totalSkipped,
      Extras: s.totalExtras,
      Spend: Math.round(s.grossAmount),
    };
  });

  const reasonEntries = Object.entries(stats.reasonCounts).sort((a, b) => b[1] - a[1]);

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
    >
      {/* Top Insight Cards */}
      <div className="insights-row">
        <motion.div className="insight-card" variants={staggerItem}>
          <div className="insight-icon sage">
            <Flame size={19} />
          </div>
          <div>
            <div className="insight-label">Longest No-Skip Streak</div>
            <div className="insight-val tabular-nums">
              {stats.longestStreak} {stats.longestStreak === 1 ? 'day' : 'days'}
            </div>
          </div>
        </motion.div>

        <motion.div className="insight-card" variants={staggerItem}>
          <div className="insight-icon accent">
            <PiggyBank size={19} />
          </div>
          <div>
            <div className="insight-label">Saved by Skipping</div>
            <div className="insight-val tabular-nums">
              {formatCurrency(stats.savedAmount, currency)}
            </div>
          </div>
        </motion.div>

        <motion.div className="insight-card" variants={staggerItem}>
          <div className="insight-icon extra">
            <TrendingUp size={19} />
          </div>
          <div>
            <div className="insight-label">Delivery Consistency</div>
            <div className="insight-val tabular-nums">{stats.consistencyPct}%</div>
          </div>
        </motion.div>
      </div>

      {/* Main Charts Row */}
      <div className="analytics-grid">
        <motion.section className="card" variants={staggerItem}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Day-of-Week Pattern</h2>
              <p className="card-desc">Spot which days you receive or skip most often.</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 245 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.dowStats} barGap={4}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  width={28}
                  tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--bg-elevated)', opacity: 0.6 }} />
                <Bar
                  dataKey="received"
                  name="Received"
                  fill="var(--received)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={24}
                />
                <Bar
                  dataKey="skipped"
                  name="Skipped"
                  fill="var(--skipped)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.section>

        <motion.section className="card" variants={staggerItem}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Meal-wise Breakdown</h2>
              <p className="card-desc">Received vs expected for this cycle.</p>
            </div>
          </div>

          <div className="progress-stack">
            {MEALS.map(({ key }) => {
              const m = stats.byMeal[key];
              const totalGot = m.received + m.extras;
              const pct =
                m.inPlan && m.expected > 0
                  ? Math.min(100, Math.round((m.received / m.expected) * 100))
                  : totalGot > 0
                  ? 100
                  : 0;
              const fillColor = m.inPlan ? 'var(--received)' : 'var(--extra)';

              return (
                <div key={key}>
                  <div className="progress-item-top">
                    <span style={{ fontWeight: 600 }}>
                      {m.label}{' '}
                      <span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        {m.inPlan ? '(In plan)' : '(Extra)'}
                      </span>
                    </span>
                    <span className="tabular-nums" style={{ color: 'var(--text-secondary)', fontSize: '0.83rem' }}>
                      {m.inPlan
                        ? `${m.received} / ${m.expected} • ${m.skipped} skipped`
                        : `${m.extras} extra added`}
                    </span>
                  </div>
                  <div className="progress-track">
                    <motion.div
                      className="progress-fill"
                      style={{ background: fillColor }}
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ ...springSnappy, delay: 0.12 }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 10 }}>
              Skip Reasons This Month
            </div>
            {reasonEntries.length === 0 ? (
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                No skip reasons tagged yet.
              </p>
            ) : (
              <div className="reason-bars">
                {reasonEntries.map(([label, count]) => (
                  <span key={label} className="reason-stat-pill">
                    {label}
                    <span className="reason-stat-count tabular-nums">{count}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </motion.section>
      </div>

      {/* Month-over-Month History */}
      <motion.section className="card" variants={staggerItem}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Month-over-Month Trend</h2>
            <p className="card-desc">Compare received vs skipped dabbas across your monthly cycles.</p>
          </div>
        </div>
        {monthlyTrend.length === 0 ? (
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            Configure your first monthly plan to start tracking trends.
          </p>
        ) : (
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTrend} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  width={32}
                  tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--bg-elevated)', opacity: 0.6 }} />
                <Bar dataKey="Received" fill="var(--received)" radius={[6, 6, 0, 0]} maxBarSize={36} />
                <Bar dataKey="Skipped" fill="var(--skipped)" radius={[6, 6, 0, 0]} maxBarSize={36} />
                <Bar dataKey="Extras" fill="var(--extra)" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </motion.section>
    </motion.div>
  );
}
