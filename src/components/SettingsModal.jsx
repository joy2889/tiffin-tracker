import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, Upload, RotateCcw, LogOut } from 'lucide-react';
import { MEALS } from '../data/store';
import { exportBackupJSON, importBackupJSON } from '../utils/exports';
import { backdropVariants, modalVariants, springSnappy } from '../utils/motion';

export default function SettingsModal({
  open,
  state,
  onSaveSettings,
  onResetDemo,
  onImportState,
  onLogout,
  onNotify,
  onClose,
}) {
  const [form, setForm] = useState(state.settings);
  const fileRef = useRef(null);

  useEffect(() => {
    if (open) {
      setForm(structuredClone(state.settings));
    }
  }, [open, state.settings]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveSettings({
      ...form,
      defaultPrices: {
        breakfast: Number(form.defaultPrices.breakfast) || 0,
        lunch: Number(form.defaultPrices.lunch) || 0,
        dinner: Number(form.defaultPrices.dinner) || 0,
      },
    });
    onNotify('Settings saved');
    onClose();
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const next = await importBackupJSON(file);
      onImportState(next);
      onNotify('Backup restored successfully');
      onClose();
    } catch {
      onNotify('Invalid backup JSON file');
    }
    e.target.value = '';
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
            aria-labelledby="settings-modal-title"
          >
            <div className="modal-header">
              <div>
                <h2 id="settings-modal-title" className="modal-title">
                  Settings & Backup
                </h2>
                <p className="modal-sub">
                  Vendor details, login credentials, default rates, and free local backups.
                </p>
              </div>
              <button className="icon-btn" onClick={onClose} aria-label="Close modal">
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="set-name">
                    Your name
                  </label>
                  <input
                    id="set-name"
                    type="text"
                    className="form-input"
                    value={form.userName}
                    onChange={(e) => setForm((f) => ({ ...f, userName: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="set-currency">
                    Currency symbol
                  </label>
                  <input
                    id="set-currency"
                    type="text"
                    maxLength={4}
                    className="form-input"
                    value={form.currency}
                    onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="set-vendor">
                    Tiffin vendor name
                  </label>
                  <input
                    id="set-vendor"
                    type="text"
                    className="form-input"
                    value={form.vendorName}
                    onChange={(e) => setForm((f) => ({ ...f, vendorName: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="set-phone">
                    Vendor WhatsApp number
                  </label>
                  <input
                    id="set-phone"
                    type="tel"
                    className="form-input"
                    placeholder="9876543210"
                    value={form.vendorPhone}
                    onChange={(e) => setForm((f) => ({ ...f, vendorPhone: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="set-upi">
                  Vendor UPI ID (shown in PDF & Billing)
                </label>
                <input
                  id="set-upi"
                  type="text"
                  className="form-input"
                  placeholder="vendor@upi"
                  value={form.vendorUpi}
                  onChange={(e) => setForm((f) => ({ ...f, vendorUpi: e.target.value }))}
                />
              </div>

              <div className="form-label" style={{ marginBottom: 6 }}>
                Default price per meal ({form.currency})
              </div>
              <div className="form-row-3" style={{ marginBottom: 16 }}>
                {MEALS.map((m) => (
                  <div className="form-group" key={m.key} style={{ marginBottom: 0 }}>
                    <label
                      htmlFor={`def-price-${m.key}`}
                      style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}
                    >
                      {m.label}
                    </label>
                    <input
                      id={`def-price-${m.key}`}
                      type="number"
                      min="0"
                      className="form-input tabular-nums"
                      value={form.defaultPrices[m.key]}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          defaultPrices: { ...f.defaultPrices, [m.key]: e.target.value },
                        }))
                      }
                    />
                  </div>
                ))}
              </div>

              <div className="form-row" style={{ paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="set-user">
                    Login username
                  </label>
                  <input
                    id="set-user"
                    type="text"
                    className="form-input"
                    value={form.auth.username}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, auth: { ...f.auth, username: e.target.value } }))
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="set-pass">
                    Login password
                  </label>
                  <input
                    id="set-pass"
                    type="text"
                    className="form-input"
                    value={form.auth.password}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, auth: { ...f.auth, password: e.target.value } }))
                    }
                  />
                </div>
              </div>

              {/* Backup & Data controls */}
              <div
                style={{
                  marginTop: 8,
                  paddingTop: 14,
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 8,
                  alignItems: 'center',
                }}
              >
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    exportBackupJSON(state);
                    onNotify('JSON backup downloaded');
                  }}
                >
                  <Download size={14} />
                  Export Backup
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload size={14} />
                  Restore Backup
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImport}
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ color: 'var(--skipped)' }}
                  onClick={() => {
                    if (window.confirm('Reset to sample demo data? Current changes will be replaced.')) {
                      onResetDemo();
                      onClose();
                    }
                  }}
                >
                  <RotateCcw size={14} />
                  Reset Demo
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ marginLeft: 'auto' }}
                  onClick={onLogout}
                >
                  <LogOut size={14} />
                  Sign out
                </button>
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
                  Save Settings
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
