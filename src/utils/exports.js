import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  formatMonthTitle,
  getPlanLabel,
  MEALS,
  STORAGE_KEY,
} from '../data/store';

function pdfMoney(amount, currency) {
  const prefix = currency === '₹' ? 'Rs. ' : `${currency} `;
  return `${prefix}${Math.round(amount || 0).toLocaleString('en-IN')}`;
}

export function exportMonthlyPDF({ stats, cycle, settings }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;
  const currency = settings.currency || '₹';
  const monthTitle = formatMonthTitle(stats.monthKey);
  const planLabel = getPlanLabel(cycle?.planMeals || []);

  // Top warm terracotta accent bar
  doc.setFillColor(200, 100, 60);
  doc.rect(0, 0, pageWidth, 8, 'F');

  // Title block
  doc.setTextColor(31, 27, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('Monthly Tiffin Subscription Report', margin, 48);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(93, 84, 74);
  doc.text(`${monthTitle}  •  Plan: ${planLabel}`, margin, 67);

  // Meta box on right
  doc.setFontSize(9.5);
  doc.setTextColor(93, 84, 74);
  const rightX = pageWidth - margin;
  doc.text(`Customer: ${settings.userName || 'Customer'}`, rightX, 44, { align: 'right' });
  doc.text(`Vendor: ${settings.vendorName || 'Tiffin Service'}`, rightX, 58, { align: 'right' });
  if (settings.vendorPhone) {
    doc.text(`Phone: ${settings.vendorPhone}`, rightX, 72, { align: 'right' });
  }

  // Divider
  doc.setDrawColor(234, 227, 216);
  doc.setLineWidth(1);
  doc.line(margin, 86, pageWidth - margin, 86);

  // Summary KPI Cards
  const cardTop = 100;
  const cardGap = 10;
  const cardW = (pageWidth - margin * 2 - cardGap * 3) / 4;
  const cards = [
    { label: 'MONTHLY FEE', value: pdfMoney(stats.monthlyFee, currency), color: [31, 27, 22] },
    { label: 'RECEIVED', value: `${stats.totalReceived} meals`, color: [47, 125, 91] },
    { label: 'SKIPPED (ROLLOVER)', value: `${stats.totalSkipped} (${stats.extensionLabel})`, color: [184, 77, 77] },
    { label: 'NEXT DUE DATE', value: stats.nextDueDateLabel, color: [200, 100, 60] },
  ];

  cards.forEach((c, i) => {
    const x = margin + i * (cardW + cardGap);
    doc.setFillColor(250, 247, 242);
    doc.setDrawColor(234, 227, 216);
    doc.roundedRect(x, cardTop, cardW, 56, 8, 8, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(140, 130, 117);
    doc.text(c.label, x + 10, cardTop + 20);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...c.color);
    doc.text(c.value, x + 10, cardTop + 42);
  });

  // Meal-wise Consolidation Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(31, 27, 22);
  doc.text('Meal-wise Summary', margin, 184);

  const mealRows = MEALS.map(({ key }) => {
    const m = stats.byMeal[key];
    return [
      `${m.label}${m.inPlan ? '' : ' (Extra)'}`,
      m.inPlan ? String(m.expected) : '—',
      String(m.received),
      m.inPlan ? String(m.skipped) : '—',
      m.extras > 0 ? `+${m.extras}` : '—',
    ];
  });

  autoTable(doc, {
    startY: 192,
    margin: { left: margin, right: margin },
    head: [['Meal', 'Expected', 'Received', 'Skipped', 'Extras']],
    body: mealRows,
    foot: [[
      'Total',
      String(stats.totalExpectedFullMonth),
      String(stats.totalPlanReceived),
      String(stats.totalSkipped),
      stats.totalExtras > 0 ? `+${stats.totalExtras}` : '—',
    ]],
    theme: 'plain',
    styles: {
      fontSize: 9,
      cellPadding: 7,
      textColor: [31, 27, 22],
      lineColor: [234, 227, 216],
      lineWidth: 0.5,
    },
    headStyles: {
      fillColor: [243, 238, 230],
      textColor: [93, 84, 74],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    footStyles: {
      fillColor: [250, 247, 242],
      textColor: [31, 27, 22],
      fontStyle: 'bold',
    },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
    },
  });

  // Rollover credit calculation block
  let curY = doc.lastAutoTable.finalY + 14;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(93, 84, 74);

  const summaryLines = [
    `Upfront Monthly Fee: ${pdfMoney(stats.monthlyFee, currency)}  (Effective: ${pdfMoney(stats.effectiveRate, currency)}/meal)`,
    `Skip Credit Earned: -${pdfMoney(stats.skippedCredit, currency)}  (${stats.totalSkipped} skipped = ${stats.extensionLabel} extended next month)`,
  ];
  if (stats.totalExtras > 0) {
    summaryLines.push(`Extra Meals Added: +${pdfMoney(stats.extraMealsCost, currency)}  (${stats.totalExtras} x ${pdfMoney(stats.extraMealRate, currency)})`);
  }
  if (stats.discount > 0) {
    summaryLines.push(`Adjustment / Discount: -${pdfMoney(stats.discount, currency)}`);
  }
  summaryLines.push(`Next Payment Due Date: ${stats.nextDueDateLabel}  |  Estimated Next Renewal: ${pdfMoney(stats.nextCycleRenewalEstimate, currency)}`);
  if (settings.vendorUpi) {
    summaryLines.push(`Vendor UPI ID: ${settings.vendorUpi}`);
  }

  summaryLines.forEach((line) => {
    doc.text(line, margin, curY);
    curY += 13;
  });

  // Day-by-day Delivery Log
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(31, 27, 22);
  doc.text('Day-by-Day Delivery Log', margin, curY + 8);

  const labelStatus = (status, inPlan) => {
    if (status === 'received') return inPlan ? 'Received' : 'Extra +';
    if (status === 'skipped') return 'Skipped';
    return '—';
  };

  const logRows = stats.dayRows.map((row) => [
    `${row.day} (${row.weekday})`,
    labelStatus(row.meals.breakfast, stats.byMeal.breakfast.inPlan),
    labelStatus(row.meals.lunch, stats.byMeal.lunch.inPlan),
    labelStatus(row.meals.dinner, stats.byMeal.dinner.inPlan),
    [row.reason, row.note].filter(Boolean).join(' • ') || (row.isSundayOffDay ? 'Sunday off' : ''),
  ]);

  autoTable(doc, {
    startY: curY + 16,
    margin: { left: margin, right: margin },
    head: [['Date', 'Breakfast', 'Lunch', 'Dinner', 'Notes']],
    body: logRows,
    theme: 'grid',
    styles: {
      fontSize: 7.8,
      cellPadding: 4.5,
      textColor: [31, 27, 22],
      lineColor: [238, 232, 222],
      lineWidth: 0.4,
    },
    headStyles: {
      fillColor: [31, 27, 22],
      textColor: [250, 247, 242],
      fontStyle: 'bold',
      fontSize: 8,
    },
    didParseCell(data) {
      if (data.section === 'body' && [1, 2, 3].includes(data.column.index)) {
        const val = String(data.cell.raw);
        if (val === 'Received') {
          data.cell.styles.textColor = [47, 125, 91];
          data.cell.styles.fontStyle = 'bold';
        } else if (val === 'Skipped') {
          data.cell.styles.textColor = [184, 77, 77];
        } else if (val === 'Extra +') {
          data.cell.styles.textColor = [184, 122, 30];
          data.cell.styles.fontStyle = 'bold';
        } else {
          data.cell.styles.textColor = [160, 152, 142];
        }
      }
    },
    columnStyles: {
      0: { cellWidth: 72 },
      4: { cellWidth: 'auto' },
    },
  });

  // Footer
  const pageCount = doc.internal.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFontSize(8);
    doc.setTextColor(140, 130, 117);
    doc.text(
      `DabbaNote • made with love by J • ${new Date().toLocaleDateString('en-IN')}`,
      margin,
      doc.internal.pageSize.getHeight() - 20
    );
    doc.text(
      `Page ${p} of ${pageCount}`,
      pageWidth - margin,
      doc.internal.pageSize.getHeight() - 20,
      { align: 'right' }
    );
  }

  doc.save(`DabbaNote-${stats.monthKey}.pdf`);
}

export function buildWhatsAppSummary({ stats, cycle, settings }) {
  const currency = settings.currency || '₹';
  const monthTitle = formatMonthTitle(stats.monthKey);
  const planLabel = getPlanLabel(cycle?.planMeals || []);

  const lines = [
    `*Tiffin Subscription Summary — ${monthTitle}*`,
    `From: ${settings.userName || 'Customer'}`,
    `Plan: ${planLabel}`,
    `Monthly Upfront Fee: ${currency}${Math.round(stats.monthlyFee).toLocaleString('en-IN')}`,
    ``,
    `• Expected (Plan): ${stats.totalExpectedFullMonth}`,
    `• Received: ${stats.totalPlanReceived}${stats.totalExtras > 0 ? ` (+${stats.totalExtras} extra)` : ''}`,
    `• Skipped: ${stats.totalSkipped} (Rollover: *${stats.extensionLabel}*)`,
  ];

  if (stats.skippedDetails.length > 0) {
    lines.push(``);
    lines.push(`*Skipped Dates:*`);
    stats.skippedDetails.slice(0, 12).forEach((s) => {
      const mShort = s.meals.map((m) => m[0].toUpperCase()).join('+');
      lines.push(`- ${s.label}: ${mShort}${s.reason && s.reason !== 'Not specified' ? ` (${s.reason})` : ''}`);
    });
    if (stats.skippedDetails.length > 12) {
      lines.push(`...and ${stats.skippedDetails.length - 12} more`);
    }
  }

  lines.push(``);
  lines.push(`*Rollover & Next Cycle:*`);
  lines.push(`- Skip credit earned: -${currency}${Math.round(stats.skippedCredit).toLocaleString('en-IN')}`);
  if (stats.totalExtras > 0) {
    lines.push(`- Extra dabbas: +${currency}${Math.round(stats.extraMealsCost).toLocaleString('en-IN')}`);
  }
  if (stats.discount > 0) {
    lines.push(`- Adjustment: -${currency}${Math.round(stats.discount).toLocaleString('en-IN')}`);
  }
  lines.push(`- *Next Payment Due Date:* ${stats.nextDueDateLabel}`);
  lines.push(`- *Est. Next Renewal:* ${currency}${Math.round(stats.nextCycleRenewalEstimate).toLocaleString('en-IN')}`);
  lines.push(``);
  lines.push(`Please confirm so we're aligned. Thank you!`);

  return lines.join('\n');
}

export function openWhatsAppShare({ stats, cycle, settings }) {
  const text = buildWhatsAppSummary({ stats, cycle, settings });
  const digits = (settings.vendorPhone || '').replace(/\D/g, '');
  const phone = digits.length === 10 ? `91${digits}` : digits;
  const base = phone ? `https://wa.me/${phone}` : `https://wa.me/`;
  window.open(`${base}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}

export function downloadReminderICS(reminderTime = '21:30') {
  const [hh, mm] = (reminderTime || '21:30').split(':').map((n) => String(n).padStart(2, '0'));
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DabbaNote//Daily Tiffin Reminder//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:dabbanote-daily-reminder-${Date.now()}@local`,
    `DTSTAMP:${y}${m}${d}T120000Z`,
    `DTSTART:${y}${m}${d}T${hh}${mm}00`,
    `DTEND:${y}${m}${d}T${hh}${String(Math.min(59, Number(mm) + 10)).padStart(2, '0')}00`,
    'RRULE:FREQ=DAILY',
    'SUMMARY:Check off today’s tiffins on DabbaNote',
    'DESCRIPTION:Quick 5-second check-in: mark breakfast, lunch, or dinner received/skipped so your monthly rollover stays accurate.',
    'BEGIN:VALARM',
    'TRIGGER:-PT0M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Did you log today’s tiffins?',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `DabbaNote-Daily-${hh}${mm}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportBackupJSON(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `dabbanote-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function importBackupJSON(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || typeof data !== 'object' || !data.entries || !data.cycles) {
          throw new Error('Invalid backup file format');
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        resolve(data);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsText(file);
  });
}
