/* js/progress.js (v2) — Biểu đồ tiến trình kiểu Strava: xem theo Tuần / Tháng / Năm.
   Dùng: TLN.progress.mount(el); TLN.progress.update(listHoatDong, mon)
   listHoatDong = [{t: mili-giây, swim: mét, bike: km, run: km}], mon = "all" | "swim" | "bike" | "run" */
(function () {
    "use strict";
    const DAY = 86400000;
    const W = 340, H = 196, PAD = { l: 10, r: 46, t: 14, b: 30 };
    const PLOT_W = W - PAD.l - PAD.r, PLOT_H = H - PAD.t - PAD.b;
    const pad2 = (n) => String(n).padStart(2, "0");
    const dm = (d) => `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`;

    let root, acts = [], sport = "all", period = "week", sel = -1;

    const pts = (a) => (a.swim || 0) * 0.008 + (a.bike || 0) * 0.6 + (a.run || 0) * 1.4;
    const val = (a) => sport === "all" ? pts(a) : sport === "swim" ? (a.swim || 0) / 1000 : (a[sport] || 0);
    const counts = (a) => sport === "all" ? (a.swim > 0 || a.bike > 0 || a.run > 0) : (sport === "swim" ? a.swim > 0 : a[sport] > 0);
    const unit = () => sport === "all" ? "đ" : "km";

    // ---------- Chia khoảng ----------
    function weekStart(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }

    function buckets() {
        const now = new Date(), out = [];
        if (period === "week") {
            const cur = weekStart(now);
            for (let i = 11; i >= 0; i--) {
                const s = new Date(cur); s.setDate(s.getDate() - i * 7);
                const e = new Date(s); e.setDate(e.getDate() + 7);
                const last = new Date(e - DAY);
                out.push({ s: s.getTime(), e: e.getTime(), label: `${dm(s)} – ${dm(last)}`, now: i === 0, tick: s, cur: "Tuần này" });
            }
        } else if (period === "month") {
            for (let i = 11; i >= 0; i--) {
                const s = new Date(now.getFullYear(), now.getMonth() - i, 1), e = new Date(s.getFullYear(), s.getMonth() + 1, 1);
                out.push({ s: s.getTime(), e: e.getTime(), label: `Tháng ${s.getMonth() + 1}/${s.getFullYear()}`, now: i === 0, tick: s, cur: "Tháng này" });
            }
        } else {
            const first = acts.length ? new Date(Math.min(...acts.map((a) => a.t))).getFullYear() : now.getFullYear();
            const start = Math.min(Math.max(first, now.getFullYear() - 4), now.getFullYear() - 1);
            for (let y = start; y <= now.getFullYear(); y++) {
                out.push({ s: new Date(y, 0, 1).getTime(), e: new Date(y + 1, 0, 1).getTime(), label: `Năm ${y}`, now: y === now.getFullYear(), tick: new Date(y, 0, 1), cur: "Năm nay" });
            }
        }
        for (const b of out) {
            b.v = 0; b.n = 0; b.p = 0; b.dist = 0; const days = new Set();
            for (const a of acts) {
                if (a.t < b.s || a.t >= b.e) continue;
                b.v += val(a); b.p += pts(a);
                if (counts(a)) { b.n++; days.add(new Date(a.t).toDateString()); }
            }
            b.days = days.size;
        }
        return out;
    }

    function niceMax(m) {
        if (m <= 0) return 1;
        const p = Math.pow(10, Math.floor(Math.log10(m))), f = m / p;
        return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
    }
    const fmt = (v) => v >= 100 ? String(Math.round(v)) : v >= 10 ? v.toFixed(1).replace(/\.0$/, "") : v.toFixed(1).replace(/\.0$/, "");

    // ---------- Vẽ ----------
    function render() {
        if (!root) return;
        const bs = buckets();
        if (sel < 0 || sel >= bs.length) sel = bs.length - 1;
        const b = bs[sel];
        const max = niceMax(Math.max(...bs.map((x) => x.v)));
        const X = (i) => PAD.l + (bs.length === 1 ? PLOT_W / 2 : i * PLOT_W / (bs.length - 1));
        const Y = (v) => PAD.t + (1 - v / max) * PLOT_H;
        const base = PAD.t + PLOT_H;

        const line = bs.map((x, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(x.v).toFixed(1)}`).join(" ");
        const area = `${line} L${X(bs.length - 1).toFixed(1)},${base} L${X(0).toFixed(1)},${base} Z`;
        const grid = [0, 0.5, 1].map((f) => {
            const y = PAD.t + (1 - f) * PLOT_H;
            return `<line class="pg-grid" x1="${PAD.l}" x2="${W - PAD.r + 4}" y1="${y}" y2="${y}"/>` +
                `<text class="pg-y" x="${W - 2}" y="${y + 4}" text-anchor="end">${fmt(max * f)} ${f === 1 ? unit() : ""}</text>`;
        }).join("");

        let xl = "", lastM = -1;
        bs.forEach((x, i) => {
            let t = "";
            if (period === "week") { const m = x.tick.getMonth(); if (m !== lastM) { t = `THG ${m + 1}`; lastM = m; } }
            else if (period === "month") { if (i % 3 === 0 || i === bs.length - 1) t = `T${x.tick.getMonth() + 1}`; }
            else t = String(x.tick.getFullYear());
            if (period === "month" && i === bs.length - 2) t = "";
            if (t) xl += `<text class="pg-x" x="${X(i)}" y="${H - 8}" text-anchor="${i === 0 ? "start" : i === bs.length - 1 ? "end" : "middle"}">${t}</text>`;
        });

        const dots = bs.map((x, i) => `<circle class="pg-dot" cx="${X(i).toFixed(1)}" cy="${Y(x.v).toFixed(1)}" r="3.4"/>`).join("");
        const sx = X(sel).toFixed(1), sy = Y(b.v).toFixed(1);

        const title = b.now ? b.cur : b.label;
        const metrics = sport === "all"
            ? [["Điểm", fmt(b.p), "đ"], ["Số buổi", String(b.n), ""], ["Ngày tập", String(b.days), ""]]
            : [["Quãng đường", fmt(b.v), "km"], ["Số buổi", String(b.n), ""], ["Điểm", fmt(b.p), "đ"]];

        root.innerHTML =
            `<div class="pg-seg seg" role="tablist">` +
            [["week", "Tuần"], ["month", "Tháng"], ["year", "Năm"]].map(([k, t]) => `<button type="button" role="tab" class="${k === period ? "active" : ""}" data-period="${k}">${t}</button>`).join("") + `</div>` +
            `<div class="pg-title">${title}</div><div class="pg-sub">${b.now ? b.label : ""}</div>` +
            `<div class="pg-metrics">${metrics.map(([l, v, u]) => `<div><div class="pg-l">${l}</div><div class="pg-v num">${v}${u ? ` <small>${u}</small>` : ""}</div></div>`).join("")}</div>` +
            `<svg class="pg-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ tiến trình">` +
            `<defs><linearGradient id="pgFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--pg)" stop-opacity=".42"/><stop offset="1" stop-color="var(--pg)" stop-opacity="0"/></linearGradient></defs>` +
            grid + `<path d="${area}" fill="url(#pgFill)"/><path class="pg-line" d="${line}"/>${dots}` +
            `<line class="pg-sel" x1="${sx}" x2="${sx}" y1="${PAD.t}" y2="${base}"/><circle class="pg-halo" cx="${sx}" cy="${sy}" r="9"/><circle class="pg-dot-sel" cx="${sx}" cy="${sy}" r="5"/>` +
            xl + `</svg>`;
        root.style.setProperty("--pg", sport === "all" ? "var(--accent)" : `var(--${sport})`);
    }

    // ---------- Tương tác ----------
    function pick(e) {
        const svg = root.querySelector(".pg-svg");
        if (!svg) return;
        const r = svg.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width * W;
        const n = buckets().length;
        const i = n === 1 ? 0 : Math.round((x - PAD.l) / (PLOT_W / (n - 1)));
        const next = Math.max(0, Math.min(n - 1, i));
        if (next !== sel) { sel = next; render(); }
    }

    function mount(el) {
        root = el;
        let drag = false;
        root.addEventListener("click", (e) => {
            const b = e.target.closest("[data-period]");
            if (b) { period = b.dataset.period; sel = -1; render(); }
        });
        root.addEventListener("pointerdown", (e) => { if (e.target.closest(".pg-svg")) { drag = true; pick(e); } });
        root.addEventListener("pointermove", (e) => { if (drag) pick(e); });
        ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => root.addEventListener(ev, () => { drag = false; }));
        render();
    }

    function update(list, s) {
        acts = (list || []).filter((a) => a.t > 0);
        sport = s || "all";
        render();
    }

    (window.TLN = window.TLN || {}).progress = { mount, update };
})();
