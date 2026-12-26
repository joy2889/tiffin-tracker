import { motion } from 'framer-motion';
import {
  FileDown,
  MessageCircle,
  Copy,
  CheckCircle2,
  Circle,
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
      {/* Left: Consolidation Breakdown Table & Skipped Dates */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <motion.section className="card" variants={staggerItem}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Monthly Consolidation</h2>
              <p className="card-desc">
                {formatMonthTitle(stats.monthKey)} • {getPlanLabel(cycle?.planMeals || [])}
              </p>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => onUpdateCycleField('settled', !cycle?.settled)}
              className={`toggle-chip ${cycle?.settled ? 'active-received' : ''}`}
              style={{ height: 34, padding: '0 13px' }}
            >
              {cycle?.settled ? <CheckCircle2 size={14} /> : <Circle size={14} />}
              {cycle?.settled ? 'Paid' : 'Mark Paid'}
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
                  <th className="num">Rate</th>
                  <th className="num">Amount</th>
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
                        {m.received + m.extras}
                      </td>
                      <td className="num" style={{ color: m.skipped > 0 ? 'var(--skipped)' : 'var(--text-muted)' }}>
                        {m.inPlan ? m.skipped : '—'}
                      </td>
                      <td className="num">{formatCurrency(m.rate, currency)}</td>
                      <td className="num" style={{ fontWeight: 600 }}>
                        {formatCurrency(m.subtotal, currency)}
                      </td>
                    </tr>
                  );
                })}
                <tr className="bill-total-row">
                  <td>Total</td>
                  <td className="num">{stats.totalExpectedFullMonth}</td>
                  <td className="num" style={{ color: 'var(--received)' }}>
                    {stats.totalReceived}
                  </td>
                  <td className="num" style={{ color: 'var(--skipped)' }}>
                    {stats.totalSkipped}
                  </td>
                  <td className="num">—</td>
                  <td className="num">{formatCurrency(stats.grossAmount, currency)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="form-row" style={{ marginTop: 20, paddingTop: 18, borderTop: '1px solid var(--border)' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="bill-advance">
                Advance already paid ({currency})
              </label>
              <input
                id="bill-advance"
                type="number"
                min="0"
                className="form-input tabular-nums"
                value={cycle?.advancePaid || 0}
                onChange={(e) => onUpdateCycleField('advancePaid', Number(e.target.value) || 0)}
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

      {/* Right: Payable Hero + Export Actions */}
      <motion.div variants={staggerItem}>
        <div className="payable-hero">
          <div className="payable-eyebrow">Net Payable to {settings.vendorName || 'Vendor'}</div>
          <div className="payable-amount">
            <AnimatedNumber value={stats.netPayable} prefix={currency} />
          </div>
          <div className="payable-sub">
            {stats.totalReceived} dabbas received
            {stats.totalSkipped > 0 ? ` • ${stats.totalSkipped} skipped` : ''}
            {stats.advancePaid > 0 ? ` • ${formatCurrency(stats.advancePaid, currency)} advance deducted` : ''}
          </div>

          {settings.vendorUpi && (
            <div className="upi-box">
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
            Send a clear monthly PDF or WhatsApp summary so you and your tiffin vendor match counts in seconds.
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
