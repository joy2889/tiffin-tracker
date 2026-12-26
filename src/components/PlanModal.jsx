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
  defaultPrices,
  currency,
  isNewCyclePrompt,
  onSave,
  onClose,
}) {
  const [selectedMeals, setSelectedMeals] = useState(['breakfast', 'dinner']);
  const [prices, setPrices] = useState(defaultPrices);
  const [sundayOff, setSundayOff] = useState(false);
  const [advancePaid, setAdvancePaid] = useState(0);

  useEffect(() => {
    if (!open) return;
    setSelectedMeals(existingCycle?.planMeals || ['breakfast', 'dinner']);
    setPrices({ ...(existingCycle?.prices || defaultPrices) });
    setSundayOff(Boolean(existingCycle?.sundayOff));
    setAdvancePaid(Number(existingCycle?.advancePaid || 0));
  }, [open, existingCycle, defaultPrices, monthKey]);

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
      prices: {
        breakfast: Number(prices.breakfast) || 0,
        lunch: Number(prices.lunch) || 0,
        dinner: Number(prices.dinner) || 0,
      },
      sundayOff,
      advancePaid: Number(advancePaid) || 0,
      discount: Number(existingCycle?.discount || 0),
      settled: Boolean(existingCycle?.settled),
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
                    : `Monthly Plan — ${formatMonthTitle(monthKey)}`}
                </h2>
                <p className="modal-sub">
                  Pick your expected meals for this month. You can still log any extra meal individually on any day.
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
              <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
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
                      style={{ height: 38, padding: '0 16px', fontSize: '0.84rem' }}
                    >
                      {active && <Check size={14} strokeWidth={2.5} />}
                      {m.label}
                    </motion.button>
                  );
                })}
              </div>

              <div className="form-label" style={{ marginBottom: 8 }}>
                Rate per tiffin ({currency})
              </div>
              <div className="form-row-3" style={{ marginBottom: 16 }}>
                {MEALS.map((m) => (
                  <div className="form-group" key={m.key} style={{ marginBottom: 0 }}>
                    <label
                      htmlFor={`price-${m.key}`}
                      style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 600 }}
                    >
                      {m.label}
                    </label>
                    <input
                      id={`price-${m.key}`}
                      type="number"
                      min="0"
                      step="1"
                      className="form-input tabular-nums"
                      value={prices[m.key]}
                      onChange={(e) =>
                        setPrices((p) => ({ ...p, [m.key]: e.target.value }))
                      }
                    />
                  </div>
                ))}
              </div>

              <div className="form-row" style={{ alignItems: 'center' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="plan-advance">
                    Advance already paid ({currency})
                  </label>
                  <input
                    id="plan-advance"
                    type="number"
                    min="0"
                    className="form-input tabular-nums"
                    value={advancePaid}
                    onChange={(e) => setAdvancePaid(e.target.value)}
                  />
                </div>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    padding: '11px 14px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                    fontSize: '0.84rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                    marginTop: 22,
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
