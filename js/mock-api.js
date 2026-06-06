const InvoiceAPI = (() => {
  const STEPS = ["إصدار الفاتورة", "مراجعة مالية", "اعتماد الإدارة", "إرسال للبنك", "تأكيد التحصيل"];

  const beneficiaries = [
    { id: "BEN-10042", name: "شركة التقنية المتقدمة المحدودة", type: "مورد معتمد", sector: "تقنية المعلومات", cr: "1010234567", invoices: 24, total: 4850000, contact: "أ. فهد الغامدي" },
    { id: "BEN-10043", name: "مؤسسة التعليم الرقمي", type: "مستفيد خدمات", sector: "تعليم وتدريب", cr: "1010345678", invoices: 18, total: 2240000, contact: "د. سارة الحربي" },
    { id: "BEN-10044", name: "مجموعة الخليج للاستثمار", type: "شريك استثماري", sector: "خدمات مالية", cr: "1010456789", invoices: 9, total: 8900000, contact: "م. خالد الشمري" },
    { id: "BEN-10045", name: "شركة الواحة للحلول التقنية", type: "مورد معتمد", sector: "حلول برمجية", cr: "1010567890", invoices: 31, total: 12500000, contact: "م. نادية العمري" },
    { id: "BEN-10046", name: "هيئة خدمات الاتصالات", type: "جهة حكومية", sector: "قطاع حكومي", cr: "7001234567", invoices: 42, total: 28400000, contact: "م. بدر السبيعي" },
  ];

  const invoices = [
    { id: "INV-2026-00892", beneficiaryId: "BEN-10042", client: "شركة التقنية المتقدمة", amount: 1250000, vat: 187500, status: "paid", due: "2026-02-01", issued: "2026-01-15", approval: 5, bank: "البنك الأول", ref: "PAY-REF-88421" },
    { id: "INV-2026-00893", beneficiaryId: "BEN-10043", client: "مؤسسة التعليم الرقمي", amount: 840000, vat: 126000, status: "pending", due: "2026-03-15", issued: "2026-02-20", approval: 3, bank: "—", ref: "—" },
    { id: "INV-2026-00894", beneficiaryId: "BEN-10044", client: "مجموعة الخليج للاستثمار", amount: 2200000, vat: 330000, status: "overdue", due: "2026-01-20", issued: "2025-12-10", approval: 4, bank: "البنك التجاري", ref: "—" },
    { id: "INV-2026-00895", beneficiaryId: "BEN-10045", client: "شركة الواحة للحلول التقنية", amount: 560000, vat: 84000, status: "paid", due: "2026-02-28", issued: "2026-02-05", approval: 5, bank: "بنك التنمية", ref: "PAY-REF-88455" },
    { id: "INV-2026-00896", beneficiaryId: "BEN-10046", client: "هيئة خدمات الاتصالات", amount: 3400000, vat: 510000, status: "review", due: "2026-03-20", issued: "2026-02-25", approval: 2, bank: "—", ref: "—" },
    { id: "INV-2026-00897", beneficiaryId: "BEN-10042", client: "شركة التقنية المتقدمة", amount: 980000, vat: 147000, status: "pending", due: "2026-03-25", issued: "2026-03-01", approval: 3, bank: "—", ref: "—" },
    { id: "INV-2026-00898", beneficiaryId: "BEN-10045", client: "شركة الواحة للحلول التقنية", amount: 1750000, vat: 262500, status: "sent", due: "2026-04-01", issued: "2026-03-02", approval: 4, bank: "البنك الأول", ref: "—" },
  ];

  const banks = [
    { id: "BK-01", name: "البنك الأول", iban: "SA03 8000 **** 4521", status: "connected", lastSync: "2026-03-04 14:18", txCount: 1842, volume: 128400000 },
    { id: "BK-02", name: "البنك التجاري", iban: "SA22 1000 **** 7834", status: "connected", lastSync: "2026-03-04 14:12", txCount: 1256, volume: 89200000 },
    { id: "BK-03", name: "بنك التنمية", iban: "SA58 0500 **** 2190", status: "connected", lastSync: "2026-03-04 14:05", txCount: 678, volume: 45600000 },
    { id: "BK-04", name: "بنك الأعمال", iban: "—", status: "disconnected", lastSync: "—", txCount: 0, volume: 0 },
  ];

  const payments = [
    { id: "PAY-2026-4421", invoice: "INV-2026-00892", beneficiary: "شركة التقنية المتقدمة", amount: 1437500, bank: "البنك الأول", date: "2026-02-01 10:32", ref: "PAY-REF-88421", method: "تحويل بنكي" },
    { id: "PAY-2026-4455", invoice: "INV-2026-00895", beneficiary: "شركة الواحة للحلول التقنية", amount: 644000, bank: "بنك التنمية", date: "2026-02-28 15:18", ref: "PAY-REF-88455", method: "تحويل إلكتروني" },
  ];

  const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));

  return {
    STEPS,
    async getDashboard() {
      await delay();
      const total = invoices.reduce((a, i) => a + i.amount + i.vat, 0);
      const paid = invoices.filter((i) => i.status === "paid").reduce((a, i) => a + i.amount + i.vat, 0);
      return {
        total, paid, outstanding: total - paid,
        count: invoices.length,
        overdue: invoices.filter((i) => i.status === "overdue").length,
        pendingApproval: invoices.filter((i) => ["pending", "review", "sent"].includes(i.status)).length,
        collectionRate: Math.round((paid / total) * 100),
        invoices: [...invoices], payments: [...payments],
        monthly: [
          { m: "سبتمبر", v: 8200000 }, { m: "أكتوبر", v: 11400000 },
          { m: "نوفمبر", v: 9800000 }, { m: "ديسمبر", v: 14200000 },
          { m: "يناير", v: 12800000 }, { m: "فبراير", v: 10900000 },
        ],
      };
    },
    async getBeneficiaries() { await delay(); return [...beneficiaries]; },
    async getBanks() { await delay(); return [...banks]; },
    async getInvoices(filter = "all") {
      await delay();
      return filter === "all" ? [...invoices] : invoices.filter((i) => i.status === filter);
    },
    async advanceApproval(id) {
      await delay(350);
      const inv = invoices.find((x) => x.id === id);
      if (inv && inv.approval < 5) {
        inv.approval += 1;
        if (inv.approval === 4) { inv.status = "sent"; inv.bank = "البنك الأول"; }
        if (inv.approval === 5) { inv.status = "paid"; inv.ref = "PAY-REF-" + String(Date.now()).slice(-5); }
      }
      return inv;
    },
    async collectPayment(id) {
      await delay(450);
      const inv = invoices.find((x) => x.id === id);
      if (inv && inv.status !== "paid") {
        inv.status = "paid"; inv.approval = 5;
        inv.bank = inv.bank === "—" ? "البنك الأول" : inv.bank;
        inv.ref = "PAY-REF-" + String(Date.now()).slice(-5);
        payments.unshift({ id: "PAY-2026-" + String(Date.now()).slice(-4), invoice: inv.id, beneficiary: inv.client, amount: inv.amount + inv.vat, bank: inv.bank, date: "2026-03-04 14:30", ref: inv.ref, method: "بوابة بنكية" });
      }
      return inv;
    },
    async connectBank(id) {
      await delay(500);
      const b = banks.find((x) => x.id === id);
      if (b) { b.status = "connected"; b.lastSync = "2026-03-04 14:30"; b.iban = "SA00 0000 **** " + (1000 + Math.floor(Math.random() * 9000)); }
      return b;
    },
  };
})();
