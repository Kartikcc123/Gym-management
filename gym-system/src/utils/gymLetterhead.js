export const drawGymLetterheadHeader = (doc, { reportTitle, periodLabel, refPrefix = 'IF-RPT' }) => {
  const pageWidth = doc.internal.pageSize.getWidth();
  const refId = `${refPrefix}-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
  const generatedStr = new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Official Gym Letterhead Banner
  doc.setFillColor(18, 18, 22);
  doc.rect(0, 0, pageWidth, 40, 'F');

  // Red top bar & accent stripe
  doc.setFillColor(220, 38, 38);
  doc.rect(0, 0, pageWidth, 3.5, 'F');
  doc.rect(0, 38.5, pageWidth, 1.5, 'F');

  // Brand Emblem Box
  doc.setFillColor(220, 38, 38);
  doc.roundedRect(14, 10, 16, 16, 2.5, 2.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont(undefined, 'bold');
  doc.text('IF', 22, 20.5, { align: 'center' });

  // Gym Name & Tagline
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text('IRONFORGE GYM & FITNESS', 35, 17);
  doc.setFontSize(8.5);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(200, 200, 210);
  doc.text('STRENGTH  •  PERFORMANCE  •  TRANSFORMATION', 35, 23);

  // Contact & Registration Block
  doc.setFontSize(8);
  doc.setTextColor(210, 210, 220);
  doc.text('123 Iron Street, Fitness Hub, India', pageWidth - 14, 14, { align: 'right' });
  doc.text('Phone: +91 98765 43210  |  admin@ironforge.com', pageWidth - 14, 19.5, { align: 'right' });
  doc.text('www.ironforgegym.com  |  GSTIN: 08AABCI1234F1Z5', pageWidth - 14, 25, { align: 'right' });

  // Document Title Bar
  const titleY = 49;
  doc.setTextColor(20, 20, 25);
  doc.setFontSize(14.5);
  doc.setFont(undefined, 'bold');
  doc.text(reportTitle, 14, titleY);

  doc.setFontSize(8.5);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(100, 100, 110);
  doc.text(`Report Period: ${periodLabel}`, 14, titleY + 6);
  doc.text(`Ref No: ${refId}`, pageWidth - 14, titleY, { align: 'right' });
  doc.text(`Generated: ${generatedStr}`, pageWidth - 14, titleY + 6, { align: 'right' });

  doc.setDrawColor(225, 225, 230);
  doc.line(14, titleY + 10, pageWidth - 14, titleY + 10);

  return { refId, startY: titleY + 16 };
};

export const drawGymLetterheadFooter = (
  doc,
  refId,
  signatorySubtitle = 'IronForge Gym Administration'
) => {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const footerY = pageHeight - 30;

  doc.setDrawColor(210, 210, 218);
  doc.line(14, footerY, pageWidth - 14, footerY);

  doc.setFontSize(8);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(110, 110, 120);
  doc.text('System-generated official report from IronForge Gym Management Software.', 14, footerY + 7);
  doc.text(`Document Ref: ${refId}`, 14, footerY + 12);

  // Signature Block
  doc.setDrawColor(90, 90, 100);
  doc.line(pageWidth - 65, footerY + 11, pageWidth - 14, footerY + 11);
  doc.setFontSize(8.5);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(30, 30, 38);
  doc.text('Authorized Signatory', pageWidth - 39.5, footerY + 16, { align: 'center' });
  doc.setFontSize(7.5);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(110, 110, 120);
  doc.text(signatorySubtitle, pageWidth - 39.5, footerY + 20, { align: 'center' });

  // Bottom Crimson Strip
  doc.setFillColor(220, 38, 38);
  doc.rect(0, pageHeight - 3, pageWidth, 3, 'F');
};

const numberToWordsINR = (num) => {
  const n = Math.round(Number(num) || 0);
  if (n === 0) return 'Zero';
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const convertBelow1000 = (val) => {
    let str = '';
    if (val >= 100) {
      str += `${ones[Math.floor(val / 100)]} Hundred `;
      val %= 100;
    }
    if (val >= 20) {
      str += `${tens[Math.floor(val / 10)]} `;
      val %= 10;
    }
    if (val > 0) {
      str += `${ones[val]} `;
    }
    return str.trim();
  };

  let remaining = n;
  let result = '';
  if (remaining >= 100000) {
    result += `${convertBelow1000(Math.floor(remaining / 100000))} Lakh `;
    remaining %= 100000;
  }
  if (remaining >= 1000) {
    result += `${convertBelow1000(Math.floor(remaining / 1000))} Thousand `;
    remaining %= 1000;
  }
  if (remaining > 0) {
    result += convertBelow1000(remaining);
  }
  return `Rupees ${result.trim()} Only`;
};

const formatBillDate = (val) => {
  if (!val) return 'N/A';
  return new Date(val).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatPaymentMethod = (method) => {
  const map = {
    card: 'Credit / Debit Card',
    upi: 'UPI',
    netbanking: 'Net Banking',
    cash: 'Cash',
  };
  return map[String(method || '').toLowerCase()] || String(method || 'Online').toUpperCase();
};

export const downloadGymFinalBillPDF = (jsPDFClass, {
  invoiceId,
  memberName,
  memberEmail = '',
  memberCode = '',
  planName,
  amount,
  method = 'card',
  status = 'Paid',
  paymentDate,
  billingStart,
  billingEnd,
}) => {
  const doc = new jsPDFClass({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const safeInvoiceId = String(invoiceId || `INV-${Date.now().toString().slice(-6)}`).replace(/^#/, '');

  // 1. Official IronForge Gym Letterhead Banner
  doc.setFillColor(18, 18, 22);
  doc.rect(0, 0, pageWidth, 40, 'F');
  doc.setFillColor(220, 38, 38);
  doc.rect(0, 0, pageWidth, 3.5, 'F');
  doc.rect(0, 38.5, pageWidth, 1.5, 'F');

  // Emblem
  doc.setFillColor(220, 38, 38);
  doc.roundedRect(14, 10, 16, 16, 2.5, 2.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont(undefined, 'bold');
  doc.text('IF', 22, 20.5, { align: 'center' });

  // Gym Brand & Contact
  doc.setFontSize(20);
  doc.text('IRONFORGE GYM & FITNESS', 35, 17);
  doc.setFontSize(8.5);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(200, 200, 210);
  doc.text('STRENGTH  •  PERFORMANCE  •  TRANSFORMATION', 35, 23);

  doc.setFontSize(8);
  doc.setTextColor(210, 210, 220);
  doc.text('123 Iron Street, Fitness Hub, India', pageWidth - 14, 14, { align: 'right' });
  doc.text('Phone: +91 98765 43210  |  billing@ironforge.com', pageWidth - 14, 19.5, { align: 'right' });
  doc.text('GSTIN: 08AABCI1234F1Z5  |  SAC: 999723', pageWidth - 14, 25, { align: 'right' });

  // 2. Final Bill Title Strip
  let y = 50;
  doc.setTextColor(20, 20, 25);
  doc.setFontSize(16);
  doc.setFont(undefined, 'bold');
  doc.text('TAX INVOICE / FINAL BILL', 14, y);

  // Status Pill on Right
  const isPaid = String(status).toLowerCase() === 'paid';
  doc.setFillColor(isPaid ? 22 : 220, isPaid ? 163 : 38, isPaid ? 74 : 38);
  doc.roundedRect(pageWidth - 40, y - 6.5, 26, 8.5, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8.5);
  doc.setFont(undefined, 'bold');
  doc.text(String(status || 'PAID').toUpperCase(), pageWidth - 27, y - 1, { align: 'center' });

  doc.setDrawColor(225, 225, 232);
  doc.line(14, y + 4.5, pageWidth - 14, y + 4.5);

  // 3. Billed To & Invoice Details Two-Column Cards
  y += 10;
  const colW = (pageWidth - 28 - 6) / 2;

  // Left: Billed To
  doc.setFillColor(248, 249, 252);
  doc.setDrawColor(228, 230, 236);
  doc.roundedRect(14, y, colW, 32, 2, 2, 'FD');

  doc.setFontSize(7.5);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(220, 38, 38);
  doc.text('BILLED TO (MEMBER)', 18, y + 6.5);

  doc.setFontSize(11);
  doc.setTextColor(20, 20, 25);
  doc.text(String(memberName || 'Valued Member'), 18, y + 13.5);

  doc.setFontSize(8.5);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(90, 90, 100);
  if (memberEmail) {
    doc.text(`Email: ${memberEmail}`, 18, y + 20);
  }
  if (memberCode) {
    doc.text(`Member ID: ${memberCode}`, 18, y + (memberEmail ? 25.5 : 20));
  }

  // Right: Bill Metadata
  const rx = 14 + colW + 6;
  doc.setFillColor(248, 249, 252);
  doc.roundedRect(rx, y, colW, 32, 2, 2, 'FD');

  doc.setFontSize(7.5);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(220, 38, 38);
  doc.text('BILL DETAILS', rx + 4, y + 6.5);

  const metaRows = [
    ['Invoice No:', `#${safeInvoiceId}`],
    ['Bill Date:', formatBillDate(paymentDate || new Date())],
    ['Payment Mode:', formatPaymentMethod(method)],
    ['Billing Period:', billingEnd ? `${formatBillDate(billingStart || paymentDate)} - ${formatBillDate(billingEnd)}` : '30 Days'],
  ];

  let my = y + 12.5;
  metaRows.forEach(([k, v]) => {
    doc.setFontSize(8);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(100, 100, 110);
    doc.text(k, rx + 4, my);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(20, 20, 25);
    doc.text(String(v), rx + colW - 4, my, { align: 'right' });
    my += 5.4;
  });

  // 4. Itemized Bill Table
  y += 40;
  doc.setFillColor(24, 24, 28);
  doc.rect(14, y, pageWidth - 28, 9, 'F');
  doc.setFontSize(8.2);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('#', 18, y + 6);
  doc.text('Description / Membership Plan', 28, y + 6);
  doc.text('Validity', 112, y + 6);
  doc.text('Qty', 148, y + 6, { align: 'center' });
  doc.text('Amount (INR)', pageWidth - 18, y + 6, { align: 'right' });

  // Inclusive GST math (18% GST: 9% CGST + 9% SGST)
  const grandTotal = Number(amount) || 0;
  const taxableValue = Number((grandTotal / 1.18).toFixed(2));
  const cgst = Number(((grandTotal - taxableValue) / 2).toFixed(2));
  const sgst = Number((grandTotal - taxableValue - cgst).toFixed(2));

  y += 9;
  doc.setFillColor(252, 252, 254);
  doc.setDrawColor(228, 230, 236);
  doc.rect(14, y, pageWidth - 28, 16, 'FD');

  const planTitle = String(planName || 'Gym Membership').includes('Plan')
    ? String(planName)
    : `${planName} Plan Membership`;

  doc.setFontSize(9);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(20, 20, 25);
  doc.text('01', 18, y + 7);
  doc.text(planTitle, 28, y + 7);

  doc.setFontSize(7.5);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(100, 100, 110);
  doc.text('Full Gym Floor, Locker Access & Member Portal', 28, y + 12.2);

  const validityText = billingEnd
    ? `Until ${formatBillDate(billingEnd)}`
    : '1 Month';
  doc.setFontSize(8.5);
  doc.setTextColor(40, 40, 50);
  doc.text(validityText, 112, y + 9);
  doc.text('1', 148, y + 9, { align: 'center' });

  doc.setFont(undefined, 'bold');
  doc.setTextColor(20, 20, 25);
  doc.text(
    `INR ${taxableValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    pageWidth - 18,
    y + 9,
    { align: 'right' }
  );

  // 5. Tax & Grand Total Summary Box
  y += 22;
  const sumW = 86;
  const sumX = pageWidth - 14 - sumW;

  // Left side: Paid Confirmation & Terms
  doc.setFillColor(246, 253, 248);
  doc.setDrawColor(187, 247, 208);
  doc.roundedRect(14, y, pageWidth - 28 - sumW - 8, 38, 2, 2, 'FD');
  doc.setFontSize(8.5);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(21, 128, 61);
  doc.text('PAYMENT CONFIRMED — THANK YOU!', 18, y + 7.5);

  doc.setFontSize(7.5);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(70, 80, 75);
  doc.text('• Membership is active immediately upon payment.', 18, y + 14.5);
  doc.text('• Present your digital QR ID at the gym counter.', 18, y + 20);
  doc.text('• All prices are inclusive of 18% GST.', 18, y + 25.5);
  doc.text('• This is a computer-generated final bill.', 18, y + 31);

  // Right side: Breakdown + Final Total
  const summaryLines = [
    ['Taxable Subtotal', `INR ${taxableValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
    ['CGST (9%)', `INR ${cgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
    ['SGST (9%)', `INR ${sgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
    ['Discount', 'INR 0.00'],
  ];

  let sy = y + 5;
  summaryLines.forEach(([lbl, val]) => {
    doc.setFontSize(8.5);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(90, 90, 100);
    doc.text(lbl, sumX, sy);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(30, 30, 38);
    doc.text(val, pageWidth - 14, sy, { align: 'right' });
    sy += 6.2;
  });

  // Final Bill Total Bar
  doc.setFillColor(220, 38, 38);
  doc.roundedRect(sumX - 2, sy + 1, sumW + 2, 11.5, 2, 2, 'F');
  doc.setFontSize(9.5);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('FINAL BILL TOTAL', sumX + 2, sy + 8);
  doc.setFontSize(11);
  doc.text(
    `INR ${grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    pageWidth - 16,
    sy + 8,
    { align: 'right' }
  );

  // Amount in Words
  y += 45;
  doc.setFillColor(248, 249, 252);
  doc.setDrawColor(228, 230, 236);
  doc.roundedRect(14, y, pageWidth - 28, 11, 2, 2, 'FD');
  doc.setFontSize(8);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(100, 100, 110);
  doc.text('AMOUNT IN WORDS:', 18, y + 6.8);
  doc.setTextColor(20, 20, 25);
  doc.text(numberToWordsINR(grandTotal), 54, y + 6.8);

  // 6. Official Gym Letterhead Footer
  drawGymLetterheadFooter(doc, safeInvoiceId, 'IronForge Accounts & Billing');

  doc.save(`IronForge_Final_Bill_${safeInvoiceId}.pdf`);
};
