import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Bell,
  CalendarPlus,
  MessageSquare,
  Copy,
  Check,
} from 'lucide-react';
import { downloadReminderICS } from '../utils/exports';
import { backdropVariants, modalVariants, springSnappy } from '../utils/motion';

const FREE_WHATSAPP_WORKFLOW = `# .github/workflows/tiffin-reminder.yml
# 100% FREE daily 9:30 PM IST (16:00 UTC) WhatsApp reminder via CallMeBot
name: Daily Tiffin Reminder
on:
  schedule:
    - cron: '0 16 * * *' # 9:30 PM IST every day
  workflow_dispatch:
jobs:
  remind:
    runs-on: ubuntu-latest
    steps:
      - name: Send free WhatsApp ping
        run: |
          MSG="Hey!%20Quick%20check%3A%20did%20you%20log%20today's%20tiffins%20on%20DabbaNote%3F"
          curl -s "https://api.callmebot.com/whatsapp.php?phone=\${{ secrets.WA_PHONE }}&apikey=\${{ secrets.WA_APIKEY }}&text=$MSG"`;

export default function RemindersModal({
  open,
  settings,
  onUpdateSettings,
  onNotify,
  onClose,
}) {
  const [notifPerm, setNotifPerm] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [copied, setCopied] = useState(false);

  const requestNotification = async () => {
    if (typeof Notification === 'undefined') {
      onNotify('Browser notifications are not supported here');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
    if (perm === 'granted') {
      new Notification('DabbaNote reminder enabled', {
        body: `We will nudge you after ${settings.reminderTime || '21:30'} if today’s tiffins are unmarked.`,
      });
      onNotify('Browser notifications enabled');
    } else {
      onNotify('Permission declined — try the .ics calendar alarm below');
    }
  };

  const handleDownloadICS = () => {
    downloadReminderICS(settings.reminderTime || '21:30');
    onNotify('Daily alarm file downloaded — tap to add to Calendar');
  };

  const handleCopyYaml = async () => {
    try {
      await navigator.clipboard.writeText(FREE_WHATSAPP_WORKFLOW);
      setCopied(true);
      onNotify('GitHub Actions WhatsApp workflow copied');
      setTimeout(() => setCopied(false), 2200);
    } catch {
      onNotify('Could not copy snippet');
    }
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
            aria-labelledby="reminders-modal-title"
          >
            <div className="modal-header">
              <div>
                <h2 id="reminders-modal-title" className="modal-title">
                  Free 9:30 PM Reminders
                </h2>
                <p className="modal-sub">
                  Zero-cost ways to nudge {settings.userName || 'you'} every night if a tiffin hasn’t been logged yet.
                </p>
              </div>
              <button className="icon-btn" onClick={onClose} aria-label="Close modal">
                <X size={19} />
              </button>
            </div>

            {/* 1. In-app + Browser Notification */}
            <div
              style={{
                padding: 16,
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)',
                background: 'var(--bg)',
                marginBottom: 14,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <Bell size={18} style={{ color: 'var(--accent)' }} />
                  <strong style={{ fontSize: '0.94rem' }}>1. In-App & Browser Alert</strong>
                </div>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.reminderEnabled)}
                    onChange={(e) => onUpdateSettings({ reminderEnabled: e.target.checked })}
                    style={{ accentColor: 'var(--accent)' }}
                  />
                  Enabled
                </label>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <label htmlFor="reminder-time" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Remind after:
                  </label>
                  <input
                    id="reminder-time"
                    type="time"
                    className="form-input tabular-nums"
                    style={{ width: 120, padding: '6px 10px' }}
                    value={settings.reminderTime || '21:30'}
                    onChange={(e) => onUpdateSettings({ reminderTime: e.target.value })}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={requestNotification}
                >
                  {notifPerm === 'granted' ? 'Send Test Notification' : 'Allow Notifications'}
                </button>
              </div>
            </div>

            {/* 2. One-Tap .ics Calendar Alarm */}
            <div
              style={{
                padding: 16,
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--received-border)',
                background: 'var(--received-soft)',
                marginBottom: 14,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <CalendarPlus size={18} style={{ color: 'var(--received)' }} />
                    <strong style={{ fontSize: '0.94rem' }}>2. Repeating Phone Alarm (.ics) — Easiest</strong>
                  </div>
                  <p style={{ fontSize: '0.81rem', color: 'var(--text-secondary)' }}>
                    Downloads a daily repeating {settings.reminderTime || '21:30'} event for Google Calendar or Apple Calendar. Rings on her phone even offline, $0 forever.
                  </p>
                </div>
                <motion.button
                  type="button"
                  className="btn btn-sage btn-sm"
                  onClick={handleDownloadICS}
                  whileTap={{ scale: 0.96 }}
                >
                  <CalendarPlus size={15} />
                  Download .ics
                </motion.button>
              </div>
            </div>

            {/* 3. Free WhatsApp Automation */}
            <div
              style={{
                padding: 16,
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)',
                background: 'var(--bg)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <MessageSquare size={18} style={{ color: 'var(--accent)' }} />
                  <strong style={{ fontSize: '0.94rem' }}>3. Free WhatsApp Ping (GitHub Actions + CallMeBot)</strong>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleCopyYaml}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Copied' : 'Copy YAML'}
                </button>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 10 }}>
                Once your app is hosted free on GitHub Pages, add this free workflow to ping her WhatsApp every night at 9:30 PM IST using the free <strong>CallMeBot</strong> API (or swap the curl line for a free Telegram Bot / <code>ntfy.sh</code> push notification).
              </p>
              <div className="code-block">{FREE_WHATSAPP_WORKFLOW}</div>
            </div>

            <div className="modal-footer">
              <motion.button
                type="button"
                className="btn btn-primary"
                onClick={onClose}
                whileTap={{ scale: 0.96 }}
                transition={springSnappy}
              >
                Done
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
