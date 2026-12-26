import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check } from 'lucide-react';
import {
  formatMonthTitle,
  MEALS,
  PLAN_PRESETS,
} from '../data/store';
import { backdropVariants, modalVariants, springSnappy } from '../utils/motion';

export default function PlanModal({
  open,
  monthKey,
  existingCycle,
  defaultMonthlyFee,
  defaultExtraRate,
  currency,
  isNewCyclePrompt,
  onSave,
  onClose,
}) {
  const [selectedMeals, setSelectedMeals] = useState(['breakfast', 'dinner']);
  const [monthlyFee, setMonthlyFee] = useState(defaultMonthlyFee ?? 4500);
  const [extraMealRate, setExtraMealRate] = useState(defaultExtraRate ?? 80);
  const [sundayOff, setSundayOff] = useState(false);
  const [paidUpfront, setPaidUpfront] = useState(true);

  useEffect(() => {
    if (!open) return;
    setSelectedMeals(existingCycle?.planMeals || ['breakfast', 'dinner']);
    setMonthlyFee(existingCycle?.monthlyFee ?? defaultMonthlyFee ?? 4500);
    setExtraMealRate(existingCycle?.extraMealRate ?? defaultExtraRate ?? 80);
    setSundayOff(Boolean(existingCycle?.sundayOff));
    setPaidUpfront(existingCycle?.paidUpfront ?? true);
  }, [open, existingCycle, defaultMonthlyFee, defaultExtraRate, monthKey]);

  const toggleMeal = (mealKey) => {
    setSelectedMeals((prev) =>
      prev.includes(mealKey) ? prev.filter((m) => m !== mealKey) : [...prev, mealKey]
    );
  };

  const applyPreset = (meals) => {
    setSelectedMeals([...meals]);
  };

  const isPresetActive = (meals) =>
    meals.length === selectedMeals.length && meals.every((m) => selectedMeals.includes(m));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (selectedMeals.length === 0) return;
    onSave(monthKey, {
      planMeals: ['breakfast', 'lunch', 'dinner'].filter((m) => selectedMeals.includes(m)),
      monthlyFee: Number(monthlyFee) || 0,
      extraMealRate: Number(extraMealRate) || 0,
      sundayOff,
      paidUpfront,
      discount: Number(existingCycle?.discount || 0),
      manualCarryCredit: existingCycle?.manualCarryCredit,
    });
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
            className="modal-panel wide"
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="plan-modal-title"
          >
            <div className="modal-header">
              <div>
                <h2 id="plan-modal-title" className="modal-title">
                  {isNewCyclePrompt
                    ? `Choose plan for ${formatMonthTitle(monthKey)}`
                    : `Monthly Subscription — ${formatMonthTitle(monthKey)}`}
                </h2>
                <p className="modal-sub">
                  Set your upfront monthly fee. Any skipped tiffins automatically roll over as extra days & credit into next month.
                </p>
              </div>
              <button className="icon-btn" onClick={onClose} aria-label="Close modal">
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-label" style={{ marginBottom: 8 }}>
                Quick Plan Presets
              </div>
              <div className="plan-grid">
                {PLAN_PRESETS.map((preset) => {
                  const active = isPresetActive(preset.meals);
                  return (
                    <motion.button
                      key={preset.id}
                      type="button"
                      className={`plan-option ${active ? 'selected' : ''}`}
                      onClick={() => applyPreset(preset.meals)}
                      whileTap={{ scale: 0.97 }}
                      transition={springSnappy}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          width: '100%',
                        }}
                      >
                        <span className="plan-option-title">{preset.label}</span>
                        {active && (
                          <span
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: 99,
                              background: 'var(--accent)',
                              color: '#FAF7F2',
                              display: 'grid',
                              placeItems: 'center',
                            }}
                          >
                            <Check size={12} strokeWidth={3} />
                          </span>
                        )}
                      </div>
                      <span className="plan-option-sub">{preset.description}</span>
                    </motion.button>
                  );
                })}
              </div>

              <div className="form-label" style={{ marginBottom: 8 }}>
                Or customize meals individually
              </div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
                {MEALS.map((m) => {
                  const active = selectedMeals.includes(m.key);
                  return (
                    <motion.button
                      key={m.key}
                      type="button"
                      onClick={() => toggleMeal(m.key)}
                      whileTap={{ scale: 0.94 }}
                      transition={springSnappy}
                      className={`toggle-chip ${active ? 'active-received' : ''}`}
                      style={{ height: 36, padding: '0 15px', fontSize: '0.84rem' }}
                    >
                      {active && <Check size={14} strokeWidth={2.5} />}
                      {m.label}
                    </motion.button>
                  );
                })}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="plan-monthly-fee">
                    Monthly upfront fee ({currency})
                  </label>
                  <input
                    id="plan-monthly-fee"
                    type="number"
                    min="0"
                    step="10"
                    className="form-input tabular-nums"
                    value={monthlyFee}
                    onChange={(e) => setMonthlyFee(e.target.value)}
                  />
                  <span className="form-hint">
                    Effective per-meal rate is auto-calculated from plan days.
                  </span>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="plan-extra-rate">
                    Extra meal rate ({currency})
                  </label>
                  <input
                    id="plan-extra-rate"
                    type="number"
                    min="0"
                    step="1"
                    className="form-input tabular-nums"
                    value={extraMealRate}
                    onChange={(e) => setExtraMealRate(e.target.value)}
                  />
                  <span className="form-hint">
                    Leave 0 to use the effective monthly rate.
                  </span>
                </div>
              </div>

              <div className="form-row" style={{ marginTop: 4 }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    padding: '10px 13px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                    fontSize: '0.83rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={paidUpfront}
                    onChange={(e) => setPaidUpfront(e.target.checked)}
                    style={{ accentColor: 'var(--received)', width: 16, height: 16 }}
                  />
                  Monthly fee paid upfront
                </label>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    padding: '10px 13px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                    fontSize: '0.83rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={sundayOff}
                    onChange={(e) => setSundayOff(e.target.checked)}
                    style={{ accentColor: 'var(--accent)', width: 16, height: 16 }}
                  />
                  Sundays off by default
                </label>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={onClose}>
                  Cancel
                </button>
                <motion.button
                  type="submit"
                  className="btn btn-primary"
                  disabled={selectedMeals.length === 0}
                  whileTap={{ scale: 0.96 }}
                  transition={springSnappy}
                >
                  Save {formatMonthTitle(monthKey).split(' ')[0]} Plan
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
