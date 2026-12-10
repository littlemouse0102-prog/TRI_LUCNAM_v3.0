/* TRIATHLON LỤC NAM - TÌNH TRẠNG LUYỆN TẬP (training.js) — giao diện & cách tính theo COROS
   Tải mỗi buổi = tải do Intervals.icu tính (nếu có), ngược lại = điểm nỗ lực: bơi(m)×0.008 + đạp(km)×0.6 + chạy(km)×1.4 (chưa nhân độ lệch).
   • Tải ngắn hạn  = trung bình tải/ngày của 7 ngày gần nhất
   • Tải dài hạn   = trung bình tải/ngày của 42 ngày (6 tuần) gần nhất
   • Tỉ lệ tải     = ngắn hạn / dài hạn
   • Tải hàng tuần = tổng tải từ Thứ 2 đến Chủ nhật; đề xuất = 7 × tải dài hạn × (1,0 … 1,5)
   • Phục hồi      = bộ đếm tối đa 96 giờ như COROS (xem hàm recovery) */
(function () {
    "use strict";
    const T = (window.TLN = window.TLN || {});
    const CFG = { shortDays: 7, longDays: 42, recoveryMax: 96, recoveryCap: 6, minBase: 20 };
    const DAY = 86400000, WD = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    const ZONES = [   // theo tỉ lệ tải (%), từ cao xuống thấp
        { key: "over", min: 150, name: "Quá mức", range: "≥150%", color: "color-mix(in srgb, var(--accent-ink) 55%, var(--text))", desc: "Tập luyện gần đây có thể gây quá tải" },
        { key: "opt", min: 100, name: "Tối ưu", range: "100%-149%", color: "var(--accent-ink)", desc: "Tải tập luyện đã tăng lên trong bảy ngày qua và Tải dài hạn đang được cải thiện" },
        { key: "keep", min: 80, name: "Đang duy trì", range: "80%-99%", color: "color-mix(in srgb, var(--accent-ink) 78%, var(--muted))", desc: "Tải tập luyện 7 ngày qua ổn định, Tải dài hạn được duy trì" },
        { key: "back", min: 50, name: "Tập trở lại/Thi đấu", range: "50%-79%", color: "color-mix(in srgb, var(--accent-ink) 56%, var(--muted))", desc: "\"Tập trở lại\" nghĩa là việc tăng Tải tập luyện gần đây giúp tăng thể lực của bạn.\n\"Thi đấu\" nghĩa là việc giảm Tải tập luyện 7 ngày qua đưa cơ thể bạn vào trạng thái sẵn sàng cho một hoạt động gắng sức đáng kể" },
        { key: "down", min: 0, name: "Đang giảm", range: "0%-49%", color: "color-mix(in srgb, var(--accent-ink) 34%, var(--muted))", desc: "Tải tập luyện gần đây thấp, Tải dài hạn đang giảm dần" }
    ];

    const dk = (d) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    const sod = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
    const r0 = (v) => String(Math.round(v));
    const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
    const nl2br = (s) => esc(s).replace(/\n/g, "<br>");
    const mondayOf = (d) => addDays(sod(d), -((d.getDay() + 6) % 7));
    const dm = (d) => `${d.getDate()} thg ${d.getMonth() + 1}`;

    function build(acts, now) {
        const parse = T.parseNum || Number, pts = T.calcPoints || ((s, b, r) => s * 0.008 + b * 0.6 + r * 1.4);
        const by = new Map(), events = [];
        (acts || []).forEach((a) => {
            const t = Date.parse(a.date); if (!t) return;
            const icu = parse(a.load), load = icu > 0 ? icu : pts(parse(a.swim), parse(a.bike), parse(a.run)); if (!(load > 0)) return; // ưu tiên tải của Intervals.icu (có tính nhịp tim, cường độ)
            events.push({ t, load }); const k = dk(new Date(t)); by.set(k, (by.get(k) || 0) + load);
        });
        const today = sod(now);
        const load = (d) => by.get(dk(d)) || 0;
        const sumDays = (end, n) => { let s = 0; for (let i = 0; i < n; i++) s += load(addDays(end, -i)); return s; };
        const atl = (d) => sumDays(d, CFG.shortDays) / CFG.shortDays;
        const ctl = (d) => sumDays(d, CFG.longDays) / CFG.longDays;
        const ratio = (d) => { const c = ctl(d); return c > 0.5 ? (atl(d) / c) * 100 : null; };
        return { events, load, atl, ctl, ratio, today, now, has: events.length > 0 };
    }

    function zoneOf(p, M) {
        if (p == null) return { key: "none", name: "Chưa đủ dữ liệu", color: "var(--muted)" };
        const z = ZONES.find((x) => p >= x.min);
        if (z.key === "back") {   // Tập trở lại (thể lực nền đang tăng) hay Thi đấu (đang giảm tải)
            const up = M.ctl(M.today) >= M.ctl(addDays(M.today, -7));
            return Object.assign({}, z, { name: up ? "Tập trở lại" : "Thi đấu" });
        }
        return z;
    }

    /* Phục hồi thể chất theo bộ đếm của COROS: thời gian phục hồi tối đa 96 giờ.
       Mỗi buổi cộng thêm thời gian cần hồi phục tỉ lệ với tải buổi đó so với tải ngày trung bình dài hạn
       (tải = 1× trung bình → ~16 giờ, 3× → 48 giờ, ≥6× → 96 giờ); thời gian còn lại giảm theo giờ thực.
       Phục hồi % = 100 × (1 − giờ còn lại / 96). Mốc: 0–29% nên nghỉ · 30–89% bài nhẹ · 90–100% bài nặng. */
    function recovery(M) {
        const base = Math.max(M.ctl(M.today), CFG.minBase), H = CFG.recoveryMax;
        // gom các buổi theo ngày để một ngày nhiều buổi không bị cộng chồng quá mức
        const ev = M.events.slice().sort((a, b) => a.t - b.t);
        let remain = 0, last = ev.length ? ev[0].t : 0;
        ev.forEach((e) => {
            remain = Math.max(0, remain - (e.t - last) / 3600000); last = e.t;
            remain = Math.min(H, remain + H * Math.min(1, e.load / (CFG.recoveryCap * base)));
        });
        if (ev.length) remain = Math.max(0, remain - Math.max(0, M.now - last) / 3600000);
        const pct = Math.max(0, Math.min(100, Math.round(100 * (1 - remain / H))));
        const tier = pct >= 90 ? { key: "go", text: "Sẵn sàng cho bài tập nặng" } : pct >= 30 ? { key: "easy", text: "Sẵn sàng cho bài tập nhẹ" } : { key: "rest", text: "Nên nghỉ thêm" };
        return { pct, hours: Math.ceil(remain), tier };
    }

    /* ---------- thành phần giao diện ---------- */
    function slots(vals, labels, max, hi) {
        return `<div class="tr-slots">${vals.map((v, i) =>
            `<div class="tr-slot"><span class="tr-bar"><i style="height:${v > 0 ? Math.max(8, Math.min(100, (v / max) * 100)) : 0}%"></i></span><em${i === hi ? ' class="cur"' : ""}>${labels[i]}</em></div>`).join("")}</div>`;
    }

    function recBar(pct, big, tier) {
        return `<div class="tr-rbar t-${tier}${big ? " big" : ""}" role="img" aria-label="Phục hồi ${pct}%"><span class="fill" style="width:${pct}%"></span><i style="left:30%"></i><i style="left:90%"></i></div>` +
            `<div class="tr-rscale"><span>0</span><span>30</span><span>90</span><span>100%</span></div>`;
    }

    function niceMax(v) {
        if (v <= 0) return 60;
        const step = Math.pow(10, Math.floor(Math.log10(v / 3))), f = (v / 3) / step;
        const n = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
        return n * step * 3;
    }

    function chart(w, h, padR, ticks, max, drawFn, xlabels) {
        const iw = w - padR, y = (v) => h - 24 - (v / max) * (h - 34);
        return `<svg class="tr-chart" viewBox="0 0 ${w} ${h}" role="img">` +
            ticks.map((v) => `<line x1="0" x2="${iw}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" ${v === 0 ? "" : 'stroke-dasharray="3 4"'}/><text x="${w}" y="${y(v) + 4}" text-anchor="end" class="ax">${v}</text>`).join("") +
            drawFn(iw, y) + xlabels(iw, h) + `</svg>`;
    }

    /* ---------- trang chủ (3 thẻ) ---------- */
    function homeHtml(M) {
        const mon = mondayOf(M.today), wk = [0, 1, 2, 3, 4, 5, 6].map((i) => M.load(addDays(mon, i)));
        const weekly = wk.reduce((a, b) => a + b, 0), c = M.ctl(M.today), lo = c * 7, hi = c * 7 * 1.5;
        const l7 = [6, 5, 4, 3, 2, 1, 0].map((i) => addDays(M.today, -i)), v7 = l7.map((d) => M.load(d));
        const ra = M.ratio(M.today), z = zoneOf(ra, M), rec = recovery(M);
        const scale = Math.max(...wk, ...v7, c * 2, 1);
        return `<button type="button" class="tile tr-card" data-open="weekly"><div class="tr-title"><i class="fa-solid fa-gauge-high"></i>Tải tập luyện hàng tuần</div>` +
            `<div class="tr-split"><div><b class="tr-num tr-xl">${r0(weekly)}</b><div class="tr-sub">${c > 0.5 ? `Đề xuất ${r0(lo)}-${r0(hi)}` : "Chưa có đề xuất"}</div></div>` +
            slots(wk, ["T2", "T3", "T4", "T5", "T6", "T7", "CN"], scale, (M.today.getDay() + 6) % 7) + `</div></button>` +

            `<button type="button" class="tile tr-card" data-open="status"><div class="tr-title"><i class="fa-solid fa-stairs"></i>Tình trạng luyện tập</div>` +
            `<div class="tr-split"><div><b class="tr-state" style="color:${z.color}">${z.name}</b><div class="tr-sub">Tải tập luyện 7 ngày <b>${r0(v7.reduce((a, b) => a + b, 0))}</b></div></div>` +
            slots(v7, l7.map((d) => WD[d.getDay()]), scale, 6) + `</div>` +
            `<div class="tr-stats"><div><b class="tr-num">${r0(M.atl(M.today))}</b><span>Tải ngắn hạn</span></div><div><b class="tr-num">${r0(c)}</b><span>Tải dài hạn</span></div><div><b class="tr-num">${ra == null ? "--" : r0(ra) + "%"}</b><span>Tỉ lệ tải</span></div></div></button>` +

            `<button type="button" class="tile tr-card" data-open="recovery"><div class="tr-title"><i class="fa-solid fa-clock-rotate-left"></i>Hồi phục thể chất</div>` +
            `<div class="tr-rhead"><b class="tr-num tr-xl">${rec.pct}%</b><div class="tr-sub">${rec.pct >= 100 ? "Hồi phục hoàn toàn" : rec.hours > 0 ? `Đầy đủ sau khoảng ${rec.hours} giờ` : "Gần hồi phục hoàn toàn"}</div></div>` +
            recBar(rec.pct, false, rec.tier.key) + `<div class="tr-tier t-${rec.tier.key}">${rec.tier.text}</div></button>`;
    }

    /* ---------- trang chi tiết ---------- */
    const explain = (icon, title, body) => `<details class="tr-explain" open><summary><i class="fa-solid ${icon}"></i>${title}</summary><p>${body}</p></details>`;
    const nav = (title) => `<div class="tr-nav"><button type="button" data-act="close" aria-label="Đóng"><i class="fa-solid fa-chevron-left"></i></button><b>${title}</b><span></span></div>`;
    const segs = (items, cur) => `<div class="seg tr-seg">${items.map(([k, t]) => `<button type="button" data-mode="${k}" class="${k === cur ? "active" : ""}">${t}</button>`).join("")}</div>`;
    const pager = (label, off) => `<div class="tr-pager"><button type="button" data-act="prev" aria-label="Trước"><i class="fa-solid fa-chevron-left"></i></button><b>${label}</b><button type="button" data-act="next" aria-label="Sau" ${off <= 0 ? "disabled" : ""}><i class="fa-solid fa-chevron-right"></i></button></div>`;

    function weeklyHtml(M, st) {
        const t = M.today; let bars = [], labels = [], label, total, right;
        if (st.mode === "week") {
            const mon = addDays(mondayOf(t), -7 * st.off);
            bars = [0, 1, 2, 3, 4, 5, 6].map((i) => M.load(addDays(mon, i))); labels = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Cn"];
            const e = addDays(mon, 6); label = `${mon.getDate()}–${e.getDate()} thg ${e.getMonth() + 1}, ${e.getFullYear()}`;
            total = bars.reduce((a, b) => a + b, 0); const c = M.ctl(addDays(mon, 6) > t ? t : addDays(mon, 6));
            right = ["Đề xuất", c > 0.5 ? `${r0(c * 7)}-${r0(c * 10.5)}` : "--"];
        } else if (st.mode === "month") {
            const m = new Date(t.getFullYear(), t.getMonth() - st.off, 1), n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
            bars = Array.from({ length: n }, (_, i) => M.load(new Date(m.getFullYear(), m.getMonth(), i + 1)));
            labels = bars.map((_, i) => ((i + 1) % 5 === 0 || i === 0) ? String(i + 1) : "");
            label = `Tháng ${m.getMonth() + 1}, ${m.getFullYear()}`; total = bars.reduce((a, b) => a + b, 0);
            right = ["Trung bình/tuần", r0(total / (n / 7))];
        } else {
            const y = t.getFullYear() - st.off;
            bars = Array.from({ length: 12 }, (_, mi) => { let s = 0; const n = new Date(y, mi + 1, 0).getDate(); for (let d = 1; d <= n; d++) s += M.load(new Date(y, mi, d)); return s; });
            labels = bars.map((_, i) => `T${i + 1}`); label = `Năm ${y}`; total = bars.reduce((a, b) => a + b, 0);
            right = ["Trung bình/tuần", r0(total / 52)];
        }
        const mx = niceMax(Math.max(...bars, 0)), ticks = [0, mx / 3, (2 * mx) / 3, mx].map((v) => +v.toFixed(1)).map((v) => (v % 1 ? v : Math.round(v)));
        const svg = chart(340, 220, 34, ticks, mx, (iw, y) => {
            const sw = iw / bars.length, bw = Math.min(26, sw * 0.62);
            return bars.map((v, i) => v > 0 ? `<rect x="${(i * sw + (sw - bw) / 2).toFixed(1)}" y="${y(v).toFixed(1)}" width="${bw.toFixed(1)}" height="${(y(0) - y(v)).toFixed(1)}" rx="${Math.min(4, bw / 2)}" fill="var(--accent)"/>` : "").join("");
        }, (iw, h) => labels.map((l, i) => l ? `<text x="${((i + 0.5) * iw / bars.length).toFixed(1)}" y="${h - 4}" text-anchor="middle" class="ax">${l}</text>` : "").join(""));
        return nav("Tải tập luyện") + segs([["week", "Tuần"], ["month", "Tháng"], ["year", "Năm"]], st.mode) + pager(label, st.off) +
            `<div class="tr-kv"><div><span>${st.mode === "week" ? "Tải t.luyện hàng tuần" : st.mode === "month" ? "Tải trong tháng" : "Tải trong năm"}</span><b class="tr-num">${r0(total)}</b></div><div><span>${right[0]}</span><b class="tr-num">${right[1]}</b></div></div>` + svg +
            explain("fa-gauge-high", "Tìm hiểu Tải tập luyện", "Tải tập luyện phản ánh tác động của việc luyện tập lên cơ thể. Mỗi buổi được tính bằng điểm nỗ lực: bơi (m) × 0,008 + đạp (km) × 0,6 + chạy (km) × 1,4. Mức đề xuất cho tuần là 1,0 đến 1,5 lần (7 × Tải dài hạn).");
    }

    function statusHtml(M, st) {
        const N = { m: 30, d90: 90, m6: 180, y: 365 }[st.mode], end = addDays(M.today, -st.off * N), start = addDays(end, -(N - 1));
        const pts = Array.from({ length: N }, (_, i) => { const d = addDays(start, i); return { d, a: M.atl(d), c: M.ctl(d), r: M.ratio(d) }; });
        const mx = niceMax(Math.max(...pts.map((p) => Math.max(p.a, p.c)), 0)), ticks = [0, mx / 3, (2 * mx) / 3, mx].map((v) => Math.round(v));
        const X = (iw) => (i) => (i / (N - 1)) * iw;
        const xl = (iw, h) => [0, 0.25, 0.5, 0.75, 1].map((f) => { const p = pts[Math.round(f * (N - 1))].d; return `<text x="${(f * iw).toFixed(1)}" y="${h - 4}" text-anchor="${f === 0 ? "start" : f === 1 ? "end" : "middle"}" class="ax">${p.getMonth() + 1}/${p.getDate()}</text>`; }).join("");
        const line = (key, color, iw, y) => `<polyline fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" points="${pts.map((p, i) => `${X(iw)(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join(" ")}"/>`;
        const c1 = chart(340, 200, 34, ticks, mx, (iw, y) => line("a", "var(--accent-ink)", iw, y) + line("c", "var(--muted)", iw, y), xl);
        const RM = 180, rt = [0, 50, 80, 100, 150, 180];
        const c2 = `<svg class="tr-chart" viewBox="0 0 340 230" role="img">` + (() => {
            const iw = 306, y = (v) => 230 - 24 - (Math.min(v, RM) / RM) * 196;
            return rt.map((v) => `<line x1="8" x2="${iw}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" ${v === 0 ? "" : 'stroke-dasharray="3 4"'}/><text x="340" y="${y(v) + 4}" text-anchor="end" class="ax">${v}%</text>`).join("") +
                `<rect x="8" y="${y(150)}" width="${iw - 8}" height="${y(100) - y(150)}" fill="color-mix(in srgb, var(--accent) 22%, transparent)"/>` +
                ZONES.map((z, i) => { const top = i === 0 ? RM : ZONES[i - 1].min, bot = z.min; return `<rect x="0" y="${y(top)}" width="3" height="${y(bot) - y(top) - 2}" rx="1.5" fill="${z.color}"/>`; }).join("") +
                `<polyline fill="none" stroke="var(--text)" stroke-width="2.2" stroke-linejoin="round" points="${pts.filter((p) => p.r != null).map((p) => `${(8 + (pts.indexOf(p) / (N - 1)) * (iw - 8)).toFixed(1)},${y(p.r).toFixed(1)}`).join(" ")}"/>` +
                xl(iw, 230);
        })() + `</svg>`;
        const label = `${dm(start)}–${dm(end)}, ${end.getFullYear()}`;
        return nav("Tình trạng luyện tập") + segs([["m", "Tháng"], ["d90", "90 ngày"], ["m6", "6 tháng"], ["y", "Năm"]], st.mode) + pager(label, st.off) +
            `<div class="tr-legend"><span><i style="background:#3b6cff"></i>Tải ngắn hạn</span><span><i style="background:var(--muted)"></i>Tải dài hạn</span></div>` + c1 +
            `<div class="tr-legend"><span><i style="background:var(--text)"></i>Tỉ lệ tải</span><span><i style="background:var(--accent-ink)"></i>Khuyến nghị</span></div>` + c2 +
            `<div class="tr-zones">${ZONES.map((z) => `<div><b><i style="background:${z.color}"></i>${z.name} <small>(${z.range})</small></b><p>${nl2br(z.desc)}</p></div>`).join("")}</div>` +
            explain("fa-stairs", "Tìm hiểu Tình trạng luyện tập", "Tải dài hạn: khối lượng tập luyện cơ thể đang thích nghi, tính từ 6 tuần gần nhất.<br>Tải ngắn hạn: lượng tải cơ thể phải chịu trong 7 ngày qua.<br>Tình trạng luyện tập: tỉ lệ giữa Tải ngắn hạn và Tải dài hạn, cho biết mức kích thích cơ thể nhận được trong 7 ngày vừa qua. Kích thích nằm trong phạm vi chịu đựng giúp cải thiện thể lực nhanh; vượt quá có thể làm tăng nguy cơ chấn thương.");
    }

    function recoveryHtml(M) {
        const r = recovery(M);
        return nav("Hồi phục thể chất") + `<div class="tr-recbig"><b class="tr-num tr-xl">${r.pct}%</b>` +
            `<div class="tr-sub">${r.pct >= 100 ? "Hồi phục hoàn toàn" : r.hours > 0 ? `Hồi phục đầy đủ sau khoảng ${r.hours} giờ` : "Gần hồi phục hoàn toàn"}</div>${recBar(r.pct, true, r.tier.key)}<div class="tr-tier t-${r.tier.key}">${r.tier.text}</div></div>` +
            explain("fa-clock-rotate-left", "Tìm hiểu Hồi phục thể chất", "Giống COROS, thời gian hồi phục tối đa là 96 giờ (4 ngày). Mỗi buổi tập làm tăng thời gian cần hồi phục tùy tải buổi đó so với tải dài hạn của bạn, rồi giảm dần theo thời gian thực. Phục hồi = 100% trừ phần thời gian còn lại trên 96 giờ. 0–29%: nên nghỉ thêm · 30–89%: sẵn sàng cho bài tập nhẹ · 90–100%: sẵn sàng cho bài tập nặng. Tải buổi tập lấy từ Intervals.icu (có tính nhịp tim) khi có.");
    }

    function openDetail(M, kind) {
        const st = { mode: kind === "weekly" ? "week" : "m", off: 0 };
        const draw = () => { sheet.innerHTML = kind === "weekly" ? weeklyHtml(M, st) : kind === "status" ? statusHtml(M, st) : recoveryHtml(M); };
        const sheet = T.ui.openSheet("", { onClose: () => { sheet.onclick = null; sheet.classList.remove("tr-sheet"); } });
        sheet.classList.add("tr-sheet"); draw();
        sheet.onclick = (e) => {
            const b = e.target.closest("button"); if (!b || b.disabled) return;
            if (b.dataset.act === "close") return T.ui.closeSheet();
            if (b.dataset.mode) { st.mode = b.dataset.mode; st.off = 0; draw(); }
            else if (b.dataset.act === "prev") { st.off++; draw(); }
            else if (b.dataset.act === "next" && st.off > 0) { st.off--; draw(); }
        };
    }

    /** Vẽ 3 thẻ vào el và gắn sự kiện mở trang chi tiết. acts = các buổi tập của thành viên. */
    function mount(el, acts) {
        if (!el) return;
        const M = build(acts, new Date());
        if (!M.has) { el.innerHTML = '<div class="empty">Chưa đủ dữ liệu. Hãy ghi vài buổi tập để xem tình trạng luyện tập.</div>'; return; }
        el.innerHTML = homeHtml(M);
        el.onclick = (e) => { const c = e.target.closest("[data-open]"); if (c) openDetail(M, c.dataset.open); };
    }

    T.training = { mount, CFG };
})();
