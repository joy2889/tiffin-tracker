import { motion } from 'framer-motion';
import {
  FileDown,
  MessageCircle,
  Copy,
  CheckCircle2,
  Circle,
  CalendarPlus,
} from 'lucide-react';
import {
  formatCurrency,
  formatMonthTitle,
  getPlanLabel,
  MEALS,
} from '../data/store';
import {
  exportMonthlyPDF,
  openWhatsAppShare,
  buildWhatsAppSummary,
} from '../utils/exports';
import AnimatedNumber from './AnimatedNumber';
import { springSnappy, staggerContainer, staggerItem } from '../utils/motion';

export default function BillingView({
  stats,
  cycle,
  settings,
  onUpdateCycleField,
  onNotify,
}) {
  const currency = settings.currency || '₹';

  const handlePDF = () => {
    exportMonthlyPDF({ stats, cycle, settings });
    onNotify('PDF statement downloaded');
  };

  const handleWhatsApp = () => {
    openWhatsAppShare({ stats, cycle, settings });
  };

  const handleCopySummary = async () => {
    const text = buildWhatsAppSummary({ stats, cycle, settings });
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Summary copied — ready to paste on WhatsApp');
    } catch {
      onNotify('Could not copy automatically');
    }
  };

  const handleCopyUpi = async () => {
    if (!settings.vendorUpi) return;
    try {
      await navigator.clipboard.writeText(settings.vendorUpi);
      onNotify(`Copied UPI ID: ${settings.vendorUpi}`);
    } catch {
      onNotify('Could not copy UPI ID');
    }
  };

  return (
    <motion.div
      className="billing-layout"
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
    >
      {/* Left: Subscription Reconciliation & Rollover Table */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <motion.section className="card" variants={staggerItem}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Subscription & Rollover Summary</h2>
              <p className="card-desc">
                {formatMonthTitle(stats.monthKey)} • {getPlanLabel(cycle?.planMeals || [])}
              </p>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => onUpdateCycleField('paidUpfront', !cycle?.paidUpfront)}
              className={`toggle-chip ${cycle?.paidUpfront ? 'active-received' : ''}`}
              style={{ height: 34, padding: '0 13px' }}
            >
              {cycle?.paidUpfront ? <CheckCircle2 size={14} /> : <Circle size={14} />}
              {cycle?.paidUpfront ? 'Paid Upfront' : 'Mark Paid'}
            </motion.button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="bill-table">
              <thead>
                <tr>
                  <th>Meal</th>
                  <th className="num">Expected</th>
                  <th className="num">Received</th>
                  <th className="num">Skipped</th>
                  <th className="num">Extras</th>
                </tr>
              </thead>
              <tbody>
                {MEALS.map(({ key }) => {
                  const m = stats.byMeal[key];
                  return (
                    <tr key={key}>
                      <td>
                        <strong style={{ fontWeight: 600 }}>{m.label}</strong>
                        {!m.inPlan && (
                          <span
                            className="meal-tag meal-tag-extra"
                            style={{ marginLeft: 7, fontSize: '0.62rem' }}
                          >
                            Extra
                          </span>
                        )}
                      </td>
                      <td className="num">{m.inPlan ? m.expected : '—'}</td>
                      <td className="num" style={{ color: 'var(--received)', fontWeight: 600 }}>
                        {m.received}
                      </td>
                      <td className="num" style={{ color: m.skipped > 0 ? 'var(--skipped)' : 'var(--text-muted)' }}>
                        {m.inPlan ? m.skipped : '—'}
                      </td>
                      <td className="num" style={{ color: m.extras > 0 ? 'var(--extra)' : 'var(--text-muted)', fontWeight: m.extras > 0 ? 600 : 400 }}>
                        {m.extras > 0 ? `+${m.extras}` : '—'}
                      </td>
                    </tr>
                  );
                })}
                <tr className="bill-total-row">
                  <td>Total</td>
                  <td className="num">{stats.totalExpectedFullMonth}</td>
                  <td className="num" style={{ color: 'var(--received)' }}>
                    {stats.totalPlanReceived}
                  </td>
                  <td className="num" style={{ color: 'var(--skipped)' }}>
                    {stats.totalSkipped}
                  </td>
                  <td className="num" style={{ color: 'var(--extra)' }}>
                    {stats.totalExtras > 0 ? `+${stats.totalExtras}` : '—'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Subscription Credit Calculation */}
          <div
            style={{
              marginTop: 18,
              padding: 16,
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg)',
              border: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 9,
              fontSize: '0.88rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>
                Monthly upfront fee ({formatCurrency(stats.effectiveRate, currency)}/meal eff.)
              </span>
              <strong className="tabular-nums">{formatCurrency(stats.monthlyFee, currency)}</strong>
            </div>

            {stats.carryInCredit > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--received)' }}>
                <span>
                  Credit carried from {formatMonthTitle(stats.prevMonthKey).split(' ')[0]}
                  {stats.carryInMeals > 0 ? ` (${stats.carryInMeals} skipped)` : ''}
                </span>
                <strong className="tabular-nums">−{formatCurrency(stats.carryInCredit, currency)}</strong>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--received)' }}>
              <span>
                Skip credit earned this month ({stats.totalSkipped} skipped →{' '}
                <strong>{stats.extensionLabel}</strong> ext.)
              </span>
              <strong className="tabular-nums">−{formatCurrency(stats.skippedCredit, currency)}</strong>
            </div>

            {stats.totalExtras > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--extra)' }}>
                <span>
                  Extra dabbas ({stats.totalExtras} × {formatCurrency(stats.extraMealRate, currency)})
                </span>
                <strong className="tabular-nums">+{formatCurrency(stats.extraMealsCost, currency)}</strong>
              </div>
            )}

            {stats.discount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>Adjustment / Discount</span>
                <strong className="tabular-nums">−{formatCurrency(stats.discount, currency)}</strong>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                paddingTop: 10,
                marginTop: 2,
                borderTop: '1px solid var(--border)',
                fontWeight: 700,
                fontSize: '0.96rem',
              }}
            >
              <span>Estimated Next Renewal Amount</span>
              <span className="tabular-nums" style={{ color: 'var(--accent)' }}>
                {formatCurrency(stats.nextCycleRenewalEstimate, currency)}
              </span>
            </div>
          </div>

          <div className="form-row" style={{ marginTop: 18 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="bill-monthly-fee">
                Monthly upfront fee ({currency})
              </label>
              <input
                id="bill-monthly-fee"
                type="number"
                min="0"
                className="form-input tabular-nums"
                value={cycle?.monthlyFee ?? stats.monthlyFee}
                onChange={(e) => onUpdateCycleField('monthlyFee', Number(e.target.value) || 0)}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="bill-discount">
                Adjustment / Discount ({currency})
              </label>
              <input
                id="bill-discount"
                type="number"
                min="0"
                className="form-input tabular-nums"
                value={cycle?.discount || 0}
                onChange={(e) => onUpdateCycleField('discount', Number(e.target.value) || 0)}
              />
            </div>
          </div>
        </motion.section>

        {/* Skipped Dates quick cross-check */}
        <motion.section className="card card-tight" variants={staggerItem}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 className="card-title" style={{ fontSize: '1.05rem' }}>
              Skipped Dates ({stats.skippedDetails.length})
            </h3>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Easy cross-check for {settings.vendorName}
            </span>
          </div>
          {stats.skippedDetails.length === 0 ? (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 8 }}>
              No skipped tiffins recorded this month.
            </p>
          ) : (
            <div className="skip-dates-list">
              {stats.skippedDetails.map((s) => (
                <span key={s.dateKey} className="skip-date-chip" title={s.note || s.reason}>
                  {s.label} • {s.meals.map((m) => m[0].toUpperCase()).join('+')}
                </span>
              ))}
            </div>
          )}
        </motion.section>
      </div>

      {/* Right: Extended Due Date Hero + Export Actions */}
      <motion.div variants={staggerItem}>
        <div className="payable-hero">
          <div className="payable-eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <CalendarPlus size={14} />
            Next Payment Due Date
          </div>
          <div className="payable-amount" style={{ fontSize: '2.25rem' }}>
            {stats.nextDueDateLabel}
          </div>
          <div className="payable-sub">
            Extended by <strong>{stats.extensionLabel}</strong> from {stats.totalSkipped} skipped{' '}
            {stats.totalSkipped === 1 ? 'meal' : 'meals'} (worth{' '}
            <strong>{formatCurrency(stats.skippedCredit, currency)}</strong>).
          </div>

          <div
            style={{
              marginTop: 14,
              padding: '10px 13px',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(250, 247, 242, 0.1)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.84rem',
            }}
          >
            <span style={{ opacity: 0.85 }}>Next renewal estimate</span>
            <strong style={{ fontSize: '1.05rem' }}>
              <AnimatedNumber value={stats.nextCycleRenewalEstimate} prefix={currency} />
            </strong>
          </div>

          {settings.vendorUpi && (
            <div className="upi-box" style={{ marginTop: 10 }}>
              <span style={{ opacity: 0.9, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                UPI: <strong>{settings.vendorUpi}</strong>
              </span>
              <button
                type="button"
                onClick={handleCopyUpi}
                style={{
                  color: '#FAF7F2',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  opacity: 0.9,
                }}
              >
                <Copy size={13} />
                Copy
              </button>
            </div>
          )}
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h3 className="card-title" style={{ fontSize: '1.08rem', marginBottom: 4 }}>
            Share Statement
          </h3>
          <p className="card-desc" style={{ marginBottom: 8 }}>
            Share a clear PDF or WhatsApp breakdown showing skipped meals, rollover days, and the new payment due date.
          </p>

          <motion.button
            type="button"
            className="btn btn-primary btn-lg btn-full"
            onClick={handlePDF}
            whileTap={{ scale: 0.97 }}
            transition={springSnappy}
          >
            <FileDown size={18} />
            Download PDF Report
          </motion.button>

          <motion.button
            type="button"
            className="btn btn-sage btn-lg btn-full"
            onClick={handleWhatsApp}
            whileTap={{ scale: 0.97 }}
            transition={springSnappy}
          >
            <MessageCircle size={18} />
            Share via WhatsApp
          </motion.button>

          <motion.button
            type="button"
            className="btn btn-secondary btn-full"
            onClick={handleCopySummary}
            whileTap={{ scale: 0.97 }}
          >
            <Copy size={16} />
            Copy Text Summary
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}
