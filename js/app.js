let route = "dashboard";
let invFilter = "all";

const $ = (s) => document.querySelector(s);
const view = $("#view");

const PAGES = {
  dashboard: { title: "لوحة التحصيل", sub: "مؤشرات الفواتير والمدفوعات والتحصيل", crumbs: ["الرئيسية", "لوحة التحصيل"] },
  invoices: { title: "سجل الفواتير", sub: "إدارة فواتير المستفيدين وحالات التحصيل", crumbs: ["الفواتير", "السجل"] },
  beneficiaries: { title: "المستفيدون والموردون", sub: "السجل المعتمد للجهات والموردين", crumbs: ["الفواتير", "المستفيدون"] },
  approvals: { title: "مسارات الموافقات", sub: "متابعة الموافقات متعددة المستويات", crumbs: ["الفواتير", "الموافقات"] },
  payments: { title: "سجل المدفوعات", sub: "المعاملات البنكية والتحويلات المعتمدة", crumbs: ["المدفوعات", "السجل"] },
  banks: { title: "التكامل البنكي", sub: "ربط البنوك ومعالجة المدفوعات الآمنة", crumbs: ["الإعدادات", "البنوك"] },
};


function tag(s) {
  const m = {
    paid: ["tag-paid", "محصّلة"],
    pending: ["tag-pending", "بانتظار التحصيل"],
    overdue: ["tag-overdue", "متأخرة"],
    review: ["tag-review", "قيد المراجعة"],
    sent: ["tag-sent", "مرسلة للبنك"],
  };
  const [c, l] = m[s] || ["", s];
  return `<span class="tag ${c}">${l}</span>`;
}

function pipe(level) {
  return `<div class="pipeline">${InvoiceAPI.STEPS.map((s, i) => {
    const n = i + 1;
    const cls = n < level ? "done" : n === level ? "active" : "";
    return `<div class="pipe-step ${cls}"><span class="pipe-num">${n}</span>${s}</div>`;
  }).join("")}</div>`;
}

function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.hidden = false;
  setTimeout(() => { el.hidden = true; }, 3000);
}

function payModal(inv) {
  const total = inv.amount + (inv.vat || 0);
  const root = $("#modal-root");
  root.innerHTML = `<div class="modal-overlay" id="m-close">
    <div class="modal"><div class="modal-head"><h3>تحصيل الفاتورة</h3></div>
    <div class="modal-body">
      <p style="color:var(--text-muted);font-size:13px">${inv.id} — ${inv.client}</p>
      <div class="pay-amount num">${fmt(total)} <span style="font-size:14px;font-weight:500">ر.س</span></div>
      <p style="font-size:12.5px;color:var(--text-secondary)">شامل ضريبة القيمة المضافة (<span class="num">${fmt(inv.vat || 0)}</span> ر.س)</p>
      ${pipe(4)}
      <div class="secure-line">🔒 معاملة مشفّرة عبر البوابة البنكية — PCI-DSS</div>
    </div>
    <div class="modal-foot">
      <button class="btn btn-success btn-sm" id="confirm-pay">تأكيد التحصيل</button>
      <button class="btn btn-secondary btn-sm" id="cancel-pay">إلغاء</button>
    </div></div></div>`;
  const close = () => { root.innerHTML = ""; };
  root.querySelector("#m-close").onclick = (e) => { if (e.target.id === "m-close") close(); };
  root.querySelector("#cancel-pay").onclick = close;
  root.querySelector("#confirm-pay").onclick = async () => {
    await InvoiceAPI.collectPayment(inv.id);
    close();
    toast("تم تأكيد التحصيل وإرسال إشعار للمستفيد");
    render();
  };
}

function renderNav() {
  const sections = [
    { label: "عام", items: [["dashboard", "لوحة التحصيل"]] },
    { label: "الفواتير", items: [["invoices", "سجل الفواتير"], ["beneficiaries", "المستفيدون"], ["approvals", "الموافقات"]] },
    { label: "المدفوعات", items: [["payments", "سجل المدفوعات"], ["banks", "التكامل البنكي"]] },
  ];
  $("#nav").innerHTML = sections.map((s) =>
    `<div class="nav-section">${s.label}</div>` +
    s.items.map(([id, l]) => `<button class="nav-item${route === id ? " active" : ""}" data-r="${id}">${l}</button>`).join("")
  ).join("");
  $("#nav").querySelectorAll("[data-r]").forEach((b) => { b.onclick = () => { route = b.dataset.r; render(); }; });
}

function setHeader() {
  const p = PAGES[route];
  $("#page-title").textContent = p.title;
  $("#page-sub").textContent = p.sub;
  $("#breadcrumb").textContent = p.crumbs.join(" / ");
}

async function render() {
  setHeader();
  renderNav();
  view.innerHTML = `<div class="loading-state"><span class="spinner"></span> جاري تحميل البيانات...</div>`;

  if (route === "dashboard") {
    const d = await InvoiceAPI.getDashboard();
    const maxV = Math.max(...d.monthly.map((x) => x.v));
    view.innerHTML = `
      <div class="grid-stats">
        <div class="card stat-card featured"><div class="stat-label">نسبة التحصيل</div><div class="stat-value num">${fmtPct(d.collectionRate)}</div><div class="stat-meta" style="color:rgba(255,255,255,.7)">الربع الأول <span class="num">2026</span></div></div>
        <div class="card stat-card"><div class="stat-label">إجمالي الفواتير</div><div class="stat-value num">${fmt(d.total)}</div><div class="stat-meta"><span class="num">${fmt(d.count)}</span> فاتورة — ر.س</div></div>
        <div class="card stat-card"><div class="stat-label">المحصّل</div><div class="stat-value num" style="color:var(--success)">${fmt(d.paid)}</div><div class="stat-meta up">ر.س</div></div>
        <div class="card stat-card"><div class="stat-label">مستحق / متأخر</div><div class="stat-value num">${fmt(d.outstanding)}</div><div class="stat-meta down"><span class="num">${fmt(d.overdue)}</span> متأخرة · <span class="num">${fmt(d.pendingApproval)}</span> بانتظار</div></div>
      </div>
      <div class="grid-2">
        <div class="card"><div class="card-head"><h2>التحصيل الشهري (ر.س)</h2></div><div class="card-body">
          <div style="display:flex;align-items:flex-end;gap:8px;height:150px;padding-bottom:22px">
            ${d.monthly.map((x) => {
              const h = Math.round((x.v / maxV) * 100);
              return `<div style="flex:1;text-align:center;display:flex;flex-direction:column;justify-content:flex-end;height:100%">
                <div style="height:${h}%;background:var(--primary);border-radius:4px 4px 0 0;opacity:.8;min-height:8px"></div>
                <span style="font-size:10px;color:var(--text-muted);margin-top:6px">${x.m}</span></div>`;
            }).join("")}
          </div>
        </div></div>
        <div class="card"><div class="card-head"><h2>آخر المدفوعات</h2></div>
          <div class="table-wrap"><table><thead><tr><th>المرجع</th><th>الفاتورة</th><th>المستفيد</th><th>المبلغ</th><th>البنك</th></tr></thead>
          <tbody>${d.payments.map((p) => `<tr><td class="td-primary">${p.ref}</td><td>${p.invoice}</td><td>${p.beneficiary}</td><td class="amount">${fmt(p.amount)}</td><td>${p.bank}</td></tr>`).join("")}</tbody></table></div>
        </div>
      </div>`;
  } else if (route === "invoices") {
    const list = await InvoiceAPI.getInvoices(invFilter);
    view.innerHTML = `
      <div class="toolbar">
        <select id="inv-f"><option value="all">كل الفواتير</option><option value="pending">بانتظار التحصيل</option><option value="review">قيد المراجعة</option><option value="sent">مرسلة للبنك</option><option value="overdue">متأخرة</option><option value="paid">محصّلة</option></select>
      </div>
      <div class="card"><div class="card-head"><h2>فواتير المستفيدين</h2><span style="font-size:12px;color:var(--text-muted)">${list.length} فاتورة</span></div>
        <div class="table-wrap"><table>
          <thead><tr><th>رقم الفاتورة</th><th>المستفيد</th><th>المبلغ</th><th>الضريبة</th><th>الإجمالي</th><th>الإصدار</th><th>الاستحقاق</th><th>المرحلة</th><th>البنك</th><th>الحالة</th><th>إجراء</th></tr></thead>
          <tbody>${list.map((i) => `<tr>
            <td class="td-primary">${i.id}<span class="td-sub">${i.ref !== "—" ? i.ref : ""}</span></td>
            <td>${i.client}</td><td class="amount">${fmt(i.amount)}</td><td>${fmt(i.vat)}</td>
            <td class="amount">${fmt(i.amount + i.vat)}</td><td>${i.issued}</td><td>${i.due}</td>
            <td>${InvoiceAPI.STEPS[i.approval - 1]}</td><td>${i.bank}</td><td>${tag(i.status)}</td>
            <td>${i.status !== "paid" ? `<button class="btn btn-primary btn-sm" data-collect="${i.id}">تحصيل</button>` : "✓"}</td>
          </tr>`).join("")}</tbody>
        </table></div>
      </div>`;
    const f = view.querySelector("#inv-f");
    f.value = invFilter;
    f.onchange = () => { invFilter = f.value; render(); };
    view.querySelectorAll("[data-collect]").forEach((b) => {
      b.onclick = () => {
        const inv = list.find((x) => x.id === b.dataset.collect);
        payModal(inv);
      };
    });
  } else if (route === "beneficiaries") {
    const list = await InvoiceAPI.getBeneficiaries();
    view.innerHTML = `<div class="ben-grid">${list.map((b) => `
      <div class="card ben-card">
        <h3>${b.name}</h3><p class="type">${b.type} — ${b.sector}</p>
        <p style="font-size:12px;color:var(--text-muted)">السجل: ${b.cr} · ${b.contact}</p>
        <div class="ben-stats">
          <div>فواتير<strong>${b.invoices}</strong></div>
          <div>إجمالي<strong>${fmt(b.total)}</strong></div>
        </div>
      </div>`).join("")}</div>`;
  } else if (route === "approvals") {
    const d = await InvoiceAPI.getDashboard();
    const pending = d.invoices.filter((i) => i.status !== "paid");
    view.innerHTML = `
      <div class="card card-body" style="margin-bottom:20px">
        <h3 style="font-size:14px;margin-bottom:8px">مسار الموافقات القياسي</h3>
        ${pipe(3)}
      </div>
      ${pending.map((i) => `
        <div class="card" style="margin-bottom:14px">
          <div class="card-head"><div><strong>${i.id}</strong> — ${i.client}<br><small style="color:var(--text-muted)">${fmt(i.amount + i.vat)} ر.س شامل الضريبة</small></div>${tag(i.status)}</div>
          <div class="card-body">${pipe(i.approval)}
            ${i.approval < 5 ? `<button class="btn btn-primary btn-sm" data-adv="${i.id}" style="margin-top:10px">تقديم للمرحلة التالية</button>` : ""}
          </div>
        </div>`).join("")}`;
    view.querySelectorAll("[data-adv]").forEach((b) => {
      b.onclick = async () => { await InvoiceAPI.advanceApproval(b.dataset.adv); toast("تم تقديم الفاتورة للمرحلة التالية"); render(); };
    });
  } else if (route === "payments") {
    const d = await InvoiceAPI.getDashboard();
    view.innerHTML = `<div class="card"><div class="card-head"><h2>سجل المدفوعات المعتمدة</h2></div>
      <div class="table-wrap"><table>
        <thead><tr><th>رقم العملية</th><th>المرجع البنكي</th><th>الفاتورة</th><th>المستفيد</th><th>المبلغ</th><th>البنك</th><th>الطريقة</th><th>التاريخ</th></tr></thead>
        <tbody>${d.payments.map((p) => `<tr>
          <td class="td-primary">${p.id}</td><td>${p.ref}</td><td>${p.invoice}</td><td>${p.beneficiary}</td>
          <td class="amount">${fmt(p.amount)} ر.س</td><td>${p.bank}</td><td>${p.method}</td><td>${p.date}</td>
        </tr>`).join("")}</tbody>
      </table></div></div>`;
  } else if (route === "banks") {
    const list = await InvoiceAPI.getBanks();
    view.innerHTML = `
      <div class="card card-body" style="margin-bottom:20px">
        <h3 style="font-size:14px;margin-bottom:6px">بوابة الدفع الموحدة</h3>
        <p style="font-size:13px;color:var(--text-secondary)">تكامل مباشر مع البنوك المعتمدة عبر واجهة API مشفّرة. جميع المعاملات تمر عبر قناة آمنة وفق معايير PCI-DSS.</p>
      </div>
      <div class="bank-grid">${list.map((b) => `
        <div class="bank-card ${b.status === "connected" ? "on" : ""}">
          <div style="font-size:22px">${b.status === "connected" ? "🏦" : "🏢"}</div>
          <h4>${b.name}</h4>
          <p>${b.iban}</p>
          <p class="bank-status ${b.status === "connected" ? "on" : "off"}">${b.status === "connected" ? `● متصل — ${b.lastSync}` : "○ غير متصل"}</p>
          ${b.status === "connected" ? `<p style="font-size:11px;color:var(--text-muted);margin-top:4px">${b.txCount} معاملة · ${fmt(b.volume)} ر.س</p>` : ""}
          ${b.status === "disconnected" ? `<button class="btn btn-primary btn-sm" data-bank="${b.id}" style="margin-top:10px">تفعيل الربط</button>` : ""}
        </div>`).join("")}</div>`;
    view.querySelectorAll("[data-bank]").forEach((b) => {
      b.onclick = async () => { await InvoiceAPI.connectBank(b.dataset.bank); toast("تم تفعيل الربط البنكي بنجاح"); render(); };
    });
  }
}

$("#new-inv").addEventListener("click", () => toast("تم فتح نموذج إصدار فاتورة جديدة"));
render();
