import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { SKIP_REASONS, parseMonthKey, getDaysInMonth, pad2 } from '../data/store';
import { backdropVariants, modalVariants, springSnappy } from '../utils/motion';

export default function RangePauseModal({ open, monthKey, onApply, onClose }) {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const maxDay = getDaysInMonth(year, monthIndex);
  const defaultStart = `${year}-${pad2(monthIndex + 1)}-01`;
  const defaultEnd = `${year}-${pad2(monthIndex + 1)}-${pad2(Math.min(3, maxDay))}`;

  const [startDate, setStartDate] = useState(defaultStart);
  const [endDate, setEndDate] = useState(defaultEnd);
  const [reason, setReason] = useState('Out of town');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    setStartDate(`${year}-${pad2(monthIndex + 1)}-01`);
    setEndDate(`${year}-${pad2(monthIndex + 1)}-${pad2(Math.min(3, maxDay))}`);
    setReason('Out of town');
    setNote('');
  }, [open, year, monthIndex, maxDay]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!startDate || !endDate || startDate > endDate) return;
    onApply({ startDate, endDate, reason, note });
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          variants={backdropVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
        >
          <motion.div
            className="modal-panel"
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pause-modal-title"
          >
            <div className="modal-header">
              <div>
                <h2 id="pause-modal-title" className="modal-title">
                  Pause Date Range
                </h2>
                <p className="modal-sub">
                  Bulk-mark your planned tiffins as skipped when traveling or when the vendor is off.
                </p>
              </div>
              <button className="icon-btn" onClick={onClose} aria-label="Close modal">
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="pause-start">
                    From date
                  </label>
                  <input
                    id="pause-start"
                    type="date"
                    className="form-input"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="pause-end">
                    To date
                  </label>
                  <input
                    id="pause-end"
                    type="date"
                    className="form-input"
                    value={endDate}
                    min={startDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Reason</label>
                <div className="reason-row">
                  {SKIP_REASONS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={`reason-chip ${reason === r ? 'selected' : ''}`}
                      onClick={() => setReason(r)}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="pause-note">
                  Optional note
                </label>
                <input
                  id="pause-note"
                  type="text"
                  className="form-input"
                  placeholder="e.g., Visiting parents"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={onClose}>
                  Cancel
                </button>
                <motion.button
                  type="submit"
                  className="btn btn-primary"
                  whileTap={{ scale: 0.96 }}
                  transition={springSnappy}
                >
                  Mark Range Skipped
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
