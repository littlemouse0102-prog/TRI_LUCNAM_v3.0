/* TRIATHLON LỤC NAM — Trang Cá nhân (v2) · js/member.js
   Nạp sau js/api.js và js/ui.js. Giữ nguyên dữ liệu & luật tính điểm của bản cũ. */
(function () {
    "use strict";

    const { escapeHtml: esc, parseNum, fmtDateTime, calcPoints, renderPaged } = TLN;
    const $ = (id) => document.getElementById(id);
    const setText = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    const n2 = (n) => String(Math.round(n * 100) / 100);
    const lower = (v) => String(v ?? "").trim().toLowerCase();
    const toast = (m, k, ms) => TLN.ui.toast(m, k, ms);

    let currentUser = null;
    let myTotals = { swim: 0, bike: 0, run: 0, points: 0 };
    let myCup = null, myRank = null;

    /* ---------- Cúp kế tiếp ----------
       • Cúp thứ k đạt khi hoàn thành cự ly IM (Bơi 1,9 km · Đạp 90 km · Chạy 21,1 km) × k (cộng dồn).
       • Cúp 1, 2: còn đạt được khi đủ 100 / 200 điểm IM → tiến độ = max(% điểm, % cự ly).
       • Từ cúp 3: tiến độ = trung bình cộng % của 3 môn (môn đã đủ tính 100%, môn thiếu tính theo tỷ lệ).
       Muốn đổi quy định chỉ cần sửa các hằng số / hàm này. */
    const IM_DIST = { swim: 1900, bike: 90, run: 21.1 };   // bơi tính bằng mét
    const POINT_CUPS = { 1: 100, 2: 200 };                 // cúp có thể đạt bằng điểm IM

    function cupProgress(cups, points, swim, bike, run) {
        const k = Math.trunc(cups) + 1;
        const ratio = (v, t) => Math.min(1, Math.max(0, v) / t);
        const parts = [
            { key: "swim", label: "🏊 Bơi", cur: swim / 1000, tar: IM_DIST.swim * k / 1000, r: ratio(swim, IM_DIST.swim * k) },
            { key: "bike", label: "🚴 Đạp", cur: bike, tar: IM_DIST.bike * k, r: ratio(bike, IM_DIST.bike * k) },
            { key: "run", label: "🏃 Chạy", cur: run, tar: IM_DIST.run * k, r: ratio(run, IM_DIST.run * k) }
        ];
        const distAvg = parts.reduce((t, p) => t + p.r, 0) / 3;
        const byPoints = POINT_CUPS[k] !== undefined;
        const pointsRatio = byPoints ? ratio(points, POINT_CUPS[k]) : 0;
        const r = byPoints ? Math.max(pointsRatio, distAvg) : distAvg;
        return { k, parts, distAvg, byPoints, pointTarget: POINT_CUPS[k], pointsRatio, points, pct: Math.floor(r * 100 + 1e-9) };
    }

    function openRankSheet() {
        if (!myRank) return;
        const { rk, L, L7 } = myRank, W = TLN.WINDOW_DAYS, f0 = (v) => Math.round(v).toLocaleString("vi-VN");
        const f1 = (v) => (Math.round(v * 10) / 10).toLocaleString("vi-VN");
        const rows = TLN.TIERS.map((t) => {
            const on = t.key === L.tier;
            return `<div class="rk-row${on ? " on" : ""}"><span class="rk-name"><i class="lvl-gem" style="background:${t.color}"></i>${t.name}</span><b class="num">${f0(t.start)}${t.step ? " – " + f0(t.start + t.step * 4 - 1) : "+"}đ</b></div>`;
        }).join("");
        TLN.ui.openSheet(
            `<h2 class="sheet-title"><i class="lvl-gem" style="background:${L.color}"></i> ${L.label}</h2>` +
            `<p class="hint left">Điểm rank của bạn: <b>${f0(rk.now)}đ</b> (${W} ngày gần nhất). ` +
            (L.max ? "Bạn đang ở bậc cao nhất." : `Còn <b>${f0(L.toNext)}đ</b> để lên <b>${L.nextLabel}</b>.`) + `</p>` +
            (L7.lv < L.lv ? `<p class="rk-warn">⚠️ Nếu 7 ngày tới bạn không tập, điểm còn khoảng ${f0(rk.in7)}đ và rank sẽ xuống <b>${L7.label}</b>.</p>` : "") +
            `<div class="cup-sub">Cách tính</div><div class="tr-help">` +
            `<p><b>1. Điểm nỗ lực</b> = bơi (m) × 0,008 + đạp (km) × 0,6 + chạy (km) × 1,4, cộng cho mọi buổi trong ${W} ngày gần nhất. Của bạn: <b>${f1(rk.eff)}</b>.</p>` +
            `<p><b>2. Độ lệch</b> = trung bình chênh lệch giữa tỷ trọng thực tế và tỷ trọng chuẩn 30% bơi · 45% đạp · 25% chạy. Của bạn: <b>${f1(rk.dev * 100)}%</b>.</p>` +
            `<p><b>3. Điểm rank</b> = điểm nỗ lực × (1 − độ lệch) = <b>${f0(rk.now)}đ</b>.</p>` +
            `<p><b>Giữ rank:</b> chỉ ${W} ngày gần nhất được tính. Buổi tập cũ hơn tự trôi ra ngoài, nên ngừng tập thì điểm giảm dần và rank tụt. Bậc càng cao, mỗi hạng càng rộng nên càng khó lên.</p></div>` +
            `<div class="cup-sub">Các bậc (điểm trong ${W} ngày)</div><div class="rk-list">${rows}</div>` +
            `<p class="hint left">Mỗi bậc đến Kim Cương chia 4 hạng IV → I. Rank chỉ là danh hiệu hiển thị, không ảnh hưởng thứ tự bảng xếp hạng và số cúp.</p>`);
    }

    function openCupSheet() {
        if (!myCup) return;
        const c = myCup, f = (v) => (Math.round(v * 10) / 10).toString().replace(".", ",");
        const bar = (label, text, r, key) =>
            `<div class="cup-row"><div class="cup-line"><span>${label}</span><b class="num">${text}</b></div>` +
            `<div class="bar${key ? " k-" + key : ""}"><i style="width:${Math.round(r * 100)}%"></i></div></div>`;
        const sports = c.parts.map((p) => bar(p.label, `${f(p.cur)} / ${f(p.tar)} km · ${p.r >= 1 ? "✅ đủ" : Math.floor(p.r * 100) + "%"}`, p.r, p.key)).join("");
        const rule = c.byPoints
            ? `Cúp ${c.k} đạt khi đủ <b>${c.pointTarget} điểm IM</b> hoặc hoàn thành cự ly IM (Bơi 1,9 km · Đạp 90 km · Chạy 21,1 km).`
            : `Từ cúp 3, tiến độ là <b>trung bình cộng</b> của 3 môn so với cự ly IM × ${c.k} (Bơi ${f(IM_DIST.swim * c.k / 1000)} km · Đạp ${f(IM_DIST.bike * c.k)} km · Chạy ${f(IM_DIST.run * c.k)} km). Môn đã đủ tính 100%.`;
        const sheet = TLN.ui.openSheet(
            `<h2 class="sheet-title">Cúp thứ ${c.k} · ${c.pct}%</h2><p class="hint left">${rule}</p>` +
            (c.byPoints ? bar("⭐ Điểm IM", `${Math.round(c.points)} / ${c.pointTarget} đ · ${c.pointsRatio >= 1 ? "✅ đủ" : Math.floor(c.pointsRatio * 100) + "%"}`, c.pointsRatio, "") : "") +
            `<div class="cup-sub">${c.byPoints ? "Hoặc theo cự ly IM" : "Theo từng môn"}</div>` + sports +
            `<p class="hint left">${c.byPoints ? "Tiến độ hiển thị là mức cao hơn giữa hai cách." : `Trung bình 3 môn: ${Math.floor(c.distAvg * 100)}%.`}</p>`);
        return sheet;
    }
    const sortedCache = new WeakMap();

    /* ---------- Dữ liệu hiển thị ---------- */
    function sortedActivities(res) {
        let v = sortedCache.get(res);
        if (!v) {
            v = (res.activities || [])
                .map((a) => ({ a, t: Date.parse(a.date) || 0, uid: lower(a.userId ?? a.id), nm: lower(a.name) }))
                .sort((x, y) => y.t - x.t);
            sortedCache.set(res, v);
        }
        return v;
    }

    function activityRow(x, team) {
        const a = x.a;
        const s = parseNum(a.swim), b = parseNum(a.bike), r = parseNum(a.run);
        const parts = [];
        if (s > 0) parts.push(`🏊 ${n2(s)}m`);
        if (b > 0) parts.push(`🚴 ${n2(b)}km`);
        if (r > 0) parts.push(`🏃 ${n2(r)}km`);
        const hr = parseNum(a.hr), mn = parseNum(a.min);
        if (hr > 0) parts.push(`❤️ ${Math.round(hr)}`);
        if (mn > 0) parts.push(`⏱ ${mn >= 60 ? Math.floor(mn / 60) + "h" + String(Math.round(mn % 60)).padStart(2, "0") : Math.round(mn) + "p"}`);
        const title = team ? esc(a.name || "Thành viên") : esc(fmtDateTime(a.date));
        const sub = team ? `${esc(fmtDateTime(a.date))} · ${esc(parts.join("  "))}` : esc(parts.join("  "));
        return `<div class="row"><div class="grow"><div class="title">${title}</div><div class="sub">${sub}</div></div>` +
            `<span class="pill accent num pts">+${calcPoints(s, b, r).toFixed(1)}đ</span></div>`;
    }

    function renderDashboard(res) {
        const uid = lower(currentUser.id), nm = lower(currentUser.name);
        const users = Array.isArray(res.users) ? res.users : [];
        const me = users.find((u) => lower(u.id) === uid || lower(u.name) === nm);

        const all = sortedActivities(res);
        const mine = all.filter((x) => x.uid === uid || (x.nm && x.nm === nm));
        const sum = (k) => mine.reduce((t, x) => t + parseNum(x.a[k]), 0);

        const swim = me?.swim ?? sum("swim");
        const bike = me?.bike ?? sum("bike");
        const run = me?.run ?? sum("run");
        const points = me ? parseNum(me.points) : 0;
        myTotals = { swim: parseNum(swim), bike: parseNum(bike), run: parseNum(run), points };
        const cups = me ? parseNum(me.cups ?? me.cup) : 0;

        $("userTotalScore").innerHTML = `${points.toFixed(0)}<span class="unit">đ</span>`;
        setText("userGlobalRank", me ? (me.rank ? `Hạng #${me.rank}` : "Hạng N/A") : "Hạng #--");
        setText("userCups", cups > 0 ? "🏆".repeat(Math.trunc(cups)) : "0 🏆");
        setText("userTotalSwim", (parseNum(swim) / 1000).toFixed(1));
        setText("userTotalBike", parseNum(bike).toFixed(1));
        setText("userTotalRun", parseNum(run).toFixed(1));

        const rk = TLN.rankMap(res).get(String(uid).toLowerCase()) || { now: points, in7: points };   // điểm IM trong cửa sổ 90 ngày
        const life = rk.now;
        myRank = { rk, L: TLN.level(rk.now), L7: TLN.level(rk.in7) };
        const L = TLN.level(life), L7 = TLN.level(rk.in7);
        setText("lvlName", L.label);
        $("lvlGem").style.background = L.color;
        setText("lvlTotal", `${TLN.WINDOW_DAYS} ngày: ${Math.round(life).toLocaleString("vi-VN")}đ`);
        const warn = L7.lv < L.lv;   // nếu 7 ngày tới không tập, rank sẽ tụt
        $("lvlBox").classList.toggle("warn", warn);
        setText("lvlNext", warn
            ? `⚠️ Không tập 7 ngày tới sẽ xuống ${L7.label}`
            : (L.max ? "Đã đạt cấp cao nhất" : `Còn ${L.toNext.toLocaleString("vi-VN")}đ lên ${L.nextLabel}`));
        $("lvlFill").style.width = `${L.pct}%`;

        // Vòng tiến độ tới cúp kế tiếp (quy tắc ở cupProgress)
        myCup = cupProgress(cups, points, parseNum(swim), parseNum(bike), parseNum(run));
        $("cupRing").style.setProperty("--p", myCup.pct);
        setText("cupPct", `${myCup.pct}%`);
        setText("cupCap", `Cúp thứ ${myCup.k}`);

        setText("userDeviation", me?.deviation || "--");
        setText("userEffort", me ? `${calcPoints(parseNum(swim), parseNum(bike), parseNum(run)).toFixed(0)}đ` : "--");
        setText("deviationStatus", me
            ? (me.deviation ? (() => { const B = TLN.devBand && TLN.devBand(parseFloat(me.deviation)); return `Độ lệch: ${me.deviation}` + (B ? ` · ${B.label}` : ""); })() : "Đang cập nhật chỉ số độ lệch...")
            : "Chưa có dữ liệu phân tích.");
        setText("trainingSuggestion", me
            ? (me.missing || "Chưa có đề xuất tập luyện mới.")
            : "Hãy cập nhật thành tích để nhận đề xuất tối ưu!");

        renderPaged($("historyLogList"), mine, (x) => activityRow(x, false), 30,
            '<div class="empty">Bạn chưa có hoạt động nào gần đây.<br>Tập luyện và ghi kết quả ngay nhé!</div>');
        TLN.training.mount($("trainingStatus"), mine.map((x) => x.a));
        renderPaged($("activityList"), all, (x) => activityRow(x, true), 30,
            '<div class="empty">Chưa có hoạt động nào từ team.</div>');
    }

    async function loadDashboard() {
        let rendered = false;
        const fail = (msg) => {
            if (!rendered) $("historyLogList").innerHTML = `<div class="empty">⚠️ Không thể tải dữ liệu: ${esc(msg || "Lỗi kết nối")}</div>`;
        };
        try {
            // Hiện ngay dữ liệu đã lưu, cập nhật ngầm khi có dữ liệu mới
            const res = await loadCached("getDashboard", {}, (r) => { renderDashboard(r); rendered = true; });
            if (!rendered) fail(res?.msg);
        } catch (err) {
            console.error("Lỗi tải dashboard:", err);
            fail(err?.message);
        }
    }

    /* ---------- Tab Cá nhân / Team ---------- */
    function initTabs() {
        const seg = $("logSeg");
        seg.addEventListener("click", (e) => {
            const b = e.target.closest("[data-tab]");
            if (!b) return;
            seg.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
            $("historyLogList").hidden = b.dataset.tab !== "personal";
            $("activityList").hidden = b.dataset.tab !== "team";
        });
    }

    /* ---------- Sheet ghi buổi tập ---------- */
    /* Điểm IM = điểm thô × (1 − độ lệch); độ lệch = trung bình lệch 3 môn so với tỷ lệ tối ưu 30/45/25.
       Nếu công thức trong Google Sheet khác, chỉ cần sửa hàm này. */
    function imScore(swimM, bikeKm, runKm) {
        const s = swimM * 0.008, b = bikeKm * 0.6, r = runKm * 1.4, t = s + b + r;
        if (!t) return 0;
        const dev = (Math.abs(s / t - 0.30) + Math.abs(b / t - 0.45) + Math.abs(r / t - 0.25)) / 3;
        return t * (1 - dev);
    }

    /* ---------- Đồng bộ Intervals.icu ---------- */
    function setSyncCard(text) { const el = document.getElementById("syncCardSub"); if (el) el.textContent = text; }

    async function refreshSyncCard() {
        try {
            const r = await callSystemAPI("intervalsStatus", {}, 0);
            if (r && r.success) setSyncCard(r.connected ? "Đã kết nối" + (r.lastSync ? " · đồng bộ " + r.lastSync : "") : "Kết nối Intervals.icu để buổi tập tự cập nhật");
        } catch (_) { /* im lặng: chỉ là trạng thái phụ */ }
    }

    async function openSyncSheet() {
        const sheet = TLN.ui.openSheet(document.getElementById("syncTpl").content.cloneNode(true));
        const q = (id) => sheet.querySelector("#" + id);
        const state = (n) => sheet.querySelectorAll("[data-state]").forEach((el) => { el.hidden = el.dataset.state !== n; });

        const showOn = (st) => { q("syncOnId").textContent = "Athlete ID: " + (st.athleteId || "--"); q("syncOnLast").textContent = st.lastSync ? "Đồng bộ lần cuối: " + st.lastSync : "Chưa đồng bộ lần nào"; state("on"); };
        const busy = (btn, text, on) => { if (on) { btn.dataset.t = btn.innerHTML; btn.innerHTML = text; } else btn.innerHTML = btn.dataset.t; btn.disabled = on; };

        try {
            const st = await callSystemAPI("intervalsStatus", {}, 0);
            if (!st || !st.success) { toast((st && st.msg) || "Không kiểm tra được kết nối", "err"); return TLN.ui.closeSheet(); }
            st.connected ? showOn(st) : state("off");
        } catch (_) { toast("Lỗi kết nối máy chủ, vui lòng thử lại", "err"); return TLN.ui.closeSheet(); }

        q("syncForm").addEventListener("submit", async (e) => {
            e.preventDefault();
            const athleteId = q("syncAthlete").value.trim(), apiKey = q("syncKey").value.trim();
            if (!athleteId || !apiKey) return toast("Vui lòng nhập Athlete ID và API Key", "err");
            const btn = q("syncSubmit");
            busy(btn, "Đang kết nối và đồng bộ...", true);
            try {
                const r = await callSystemAPI("connectIntervals", { athleteId, apiKey }, 0);
                if (r && r.success) {
                    toast(r.msg || "Đã kết nối");
                    TLN.ui.closeSheet();
                    refreshSyncCard();
                    localStorage.removeItem("cache_getDashboard_{}");
                    loadCached("getDashboard", {}, (d) => renderDashboard(d));
                    return;
                }
                toast((r && r.msg) || "Không kết nối được", "err", 3600);
            } catch (_) { toast("Lỗi kết nối máy chủ, vui lòng thử lại", "err"); }
            busy(btn, "", false);
        });

        q("syncNow").addEventListener("click", async () => {
            const btn = q("syncNow");
            busy(btn, "Đang đồng bộ...", true);
            try {
                const r = await callSystemAPI("syncIntervalsNow", {}, 0);
                toast((r && r.msg) || "Xong", r && r.success ? "ok" : "err", 3200);
                if (r && r.success) {
                    localStorage.removeItem("cache_getDashboard_{}");
                    loadCached("getDashboard", {}, (d) => renderDashboard(d));
                    const st = await callSystemAPI("intervalsStatus", {}, 0);
                    if (st && st.success) showOn(st);
                    refreshSyncCard();
                }
            } catch (_) { toast("Lỗi kết nối máy chủ, vui lòng thử lại", "err"); }
            busy(btn, "", false);
        });

        q("syncOff").addEventListener("click", async () => {
            if (!confirm("Ngắt kết nối Intervals.icu? Các buổi tập đã đồng bộ vẫn được giữ.")) return;
            const btn = q("syncOff");
            busy(btn, "Đang ngắt...", true);
            try {
                const r = await callSystemAPI("disconnectIntervals", {}, 0);
                toast((r && r.msg) || "Xong", r && r.success ? "ok" : "err");
                if (r && r.success) { TLN.ui.closeSheet(); refreshSyncCard(); return; }
            } catch (_) { toast("Lỗi kết nối máy chủ, vui lòng thử lại", "err"); }
            busy(btn, "", false);
        });
    }

    function openLogSheet() {
        const sheet = TLN.ui.openSheet(document.getElementById("logSheetTpl").content.cloneNode(true));
        const q = (id) => sheet.querySelector("#" + id);
        const step = (n) => sheet.querySelectorAll("[data-step]").forEach((el) => { el.hidden = el.dataset.step !== String(n); });
        let pending = { swim: 0, bike: 0, run: 0 };
        let level = "Bình thường";

        // Chỉ cho nhập số (và 1 dấu , hoặc .)
        sheet.addEventListener("input", (e) => {
            const t = e.target;
            if (["swimInput", "bikeInput", "runInput"].includes(t.id)) {
                let s = t.value.replace(/[^0-9.,]/g, "");
                const i = s.search(/[,.]/);
                if (i !== -1) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/[,.]/g, "");
                t.value = t.id === "swimInput" ? s.replace(/[,.]/g, "") : s;
                const sw = parseNum(q("swimInput").value), bk = parseNum(q("bikeInput").value), rn = parseNum(q("runInput").value);
                q("livePts").textContent = calcPoints(sw, bk, rn).toFixed(1) + "đ";
                const after = imScore(myTotals.swim + sw, myTotals.bike + bk, myTotals.run + rn);
                q("liveIm").textContent = (sw || bk || rn) ? after.toFixed(1) + "đ" : "--";
                q("liveImDelta").textContent = (sw || bk || rn) ? `${after - myTotals.points >= 0 ? "+" : ""}${(after - myTotals.points).toFixed(1)} so với hiện tại` : "";
            }
        });

        q("logForm").addEventListener("submit", (e) => {
            e.preventDefault();
            const swim = parseNum(q("swimInput").value), bike = parseNum(q("bikeInput").value), run = parseNum(q("runInput").value);
            if (!swim && !bike && !run) return toast("Vui lòng nhập thành tích!", "err");
            if ((swim > 0 && swim < 100) || (bike > 0 && bike < 10) || (run > 0 && run < 5)) {
                return toast("Tối thiểu: Bơi 100m · Đạp 10km · Chạy 5km", "err", 3400);
            }
            pending = { swim, bike, run };
            step(2);
        });

        q("levelChips").addEventListener("click", (e) => {
            const c = e.target.closest(".chip");
            if (!c) return;
            level = c.dataset.v;
            q("levelChips").querySelectorAll(".chip").forEach((x) => x.classList.toggle("active", x === c));
        });
        q("btnBack").addEventListener("click", () => step(1));
        q("btnSend").addEventListener("click", () => submitActivity(sheet, pending, level));
        setTimeout(() => q("swimInput").focus(), 380);
    }

    async function submitActivity(sheet, data, level) {
        const btn = sheet.querySelector("#btnSend");
        const goal = sheet.querySelector("#inputGoal").value.trim();
        const injury = sheet.querySelector("#inputInjury").value.trim() || "Không";
        const note = sheet.querySelector("#inputNote").value.trim();
        const idle = btn.textContent;
        btn.classList.add("busy"); btn.textContent = "Đang ghi nhận...";

        // Server lưu một cột ghi chú → gộp các chi tiết vào đó
        const noteText = [
            level && `Mức độ: ${level}`,
            goal && `Mục tiêu: ${goal}`,
            injury && injury !== "Không" && `Chấn thương: ${injury}`,
            note && `Ghi chú: ${note}`
        ].filter(Boolean).join(" | ");

        try {
            const res = await uploadActivityData({
                id: currentUser.id, name: currentUser.name,
                swim: data.swim, bike: data.bike, run: data.run,
                level, goal, injury, note: noteText
            });
            if (res && res.success) {
                const prevCup = myCup && myCup.k;
                TLN.ui.closeSheet();
                toast("🎉 Ghi nhận thành công!");
                await loadDashboard();
                if (TLN.fx) { TLN.fx.confetti(); if (prevCup && myCup && myCup.k > prevCup) setTimeout(TLN.fx.fireworks, 600); }
            } else {
                toast("❌ " + (res?.msg || "Không thể kết nối hệ thống"), "err", 3600);
            }
        } catch (err) {
            console.error("Lỗi khi gửi thành tích:", err);
            toast("❌ " + (err?.message || "Lỗi hệ thống, vui lòng thử lại."), "err", 3600);
        } finally {
            btn.classList.remove("busy"); btn.textContent = idle;
        }
    }

    /* ---------- Khởi tạo ---------- */
    document.addEventListener("DOMContentLoaded", () => {
        currentUser = getCurrentUser();
        if (!currentUser || !currentUser.id) { location.replace("index.html"); return; }

        setText("userEyebrow", `Xin chào, ${currentUser.name || "thành viên"} · ${currentUser.id}`);
        initTabs();
        $("openLogBtn").addEventListener("click", openLogSheet);
        $("openSyncBtn").addEventListener("click", openSyncSheet);
        $("cupTile").addEventListener("click", openCupSheet);
        $("lvlBox").addEventListener("click", openRankSheet);
        $("lvlBox").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openRankSheet(); } });
        $("cupTile").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openCupSheet(); } });
        refreshSyncCard();
        $("logoutBtn").addEventListener("click", () => TLN.logout());
        loadDashboard();
    });
})();
