/* TRIATHLON LỤC NAM — Trang Cá nhân (v2) · js/member.js
   Nạp sau js/api.js và js/ui.js. Giữ nguyên dữ liệu & luật tính điểm của bản cũ. */
(function () {
    "use strict";

    const { escapeHtml: esc, parseNum, fmtDateTime, calcPoints, renderPaged } = TLN;
    const $ = (id) => document.getElementById(id);
    const setText = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    const n2 = (n) => String(Math.round(n * 100) / 100);
    const lower = (v) => String(v ?? "").trim().toLowerCase();
    const toast = (m, k) => TLN.ui.toast(m, k);

    let currentUser = null;
    let myTotals = { swim: 0, bike: 0, run: 0, points: 0 };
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

        // Vòng tiến độ tới cúp kế tiếp: mỗi 🏆 = 100 điểm IM, tối đa 2 cúp
        const pct = points >= 200 ? 100 : Math.round(points % 100);
        $("cupRing").style.setProperty("--p", pct);
        setText("cupPct", `${pct}%`);

        setText("userDeviation", me?.deviation || "--");
        setText("userEffort", me ? `${calcPoints(parseNum(swim), parseNum(bike), parseNum(run)).toFixed(0)}đ` : "--");
        setText("deviationStatus", me
            ? (me.deviation ? `Điểm IM chênh lệch so với điểm lỗ lực: ${me.deviation}` : "Đang cập nhật chỉ số độ lệch...")
            : "Chưa có dữ liệu phân tích.");
        setText("trainingSuggestion", me
            ? (me.missing || "Chưa có đề xuất tập luyện mới.")
            : "Hãy cập nhật thành tích để nhận đề xuất tối ưu!");

        renderPaged($("historyLogList"), mine, (x) => activityRow(x, false), 30,
            '<div class="empty">Bạn chưa có hoạt động nào gần đây.<br>Tập luyện và ghi kết quả ngay nhé!</div>');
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
                TLN.ui.closeSheet();
                toast("🎉 Ghi nhận thành công!");
                await loadDashboard();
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
        $("logoutBtn").addEventListener("click", () => TLN.logout());
        loadDashboard();
    });
})();
