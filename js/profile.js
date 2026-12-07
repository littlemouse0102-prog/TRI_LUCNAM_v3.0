/**
 * profile.js - Hồ sơ vận động viên: tab, biểu đồ, hoạt động, thành tích
 * Phụ thuộc: js/api.js (TLN, loadCached, getCurrentUser)
 */
(function () {
    "use strict";

    const { escapeHtml: esc, parseNum, fmtDateTime, calcPoints, renderPaged } = TLN;
    const $ = (id) => document.getElementById(id);
    const lower = (v) => String(v ?? "").trim().toLowerCase();

    let clubMembers = [];
    let loggedInUser = null;
    let viewedMember = null;
    let activities = [];
    let achievements = [];
    let activeSport = "all";

    const FALLBACK_USER = { id: "TL3", name: "Hưng Vũ", location: "Lục Nam" };
    const EMPTY_BOX = (msg) => `<div class="empty">${msg}</div>`;

    /* ---------- Chuẩn hóa dữ liệu ---------- */
    function mapMember(item) {
        const swim = parseNum(item.swim), bike = parseNum(item.bike), run = parseNum(item.run);
        let points = parseNum(item.points);
        if (!points) points = calcPoints(swim, bike, run);
        return {
            id: String(item.id ?? "").trim(),
            name: String(item.name ?? "").trim(),
            location: item.location || "Lục Nam",
            swim, bike, run,
            points: Math.round(points),
            rank: item.rank ?? "--",
            cup: parseNum(item.cup ?? item.cups)
        };
    }

    function applyData(res) {
        const keepId = viewedMember?.id ?? loggedInUser.id;

        if (res) {
            activities = (res.activities || [])
                .map((a) => {
                    const note = String(a.note || a.chiTiet || a.ghiChu || "");
                    return {
                        a, note,
                        noteLower: note.toLowerCase(),
                        t: Date.parse(a.date) || 0,
                        uid: lower(a.userId || a.id),
                        nm: lower(a.name)
                    };
                })
                .sort((x, y) => y.t - x.t);
            achievements = res.achievement || [];

            let users = res.users;
            if (users && users.data) users = users.data;
            clubMembers = Array.isArray(users) ? users.map(mapMember).filter((m) => m.id && m.name) : [];
            const LM = TLN.lifetimeMap ? TLN.lifetimeMap(res) : new Map();   // cần js/level.js bản mới
            clubMembers.forEach((m) => { m.life = LM.get(m.id.toLowerCase()) ?? m.points; });
        } else {
            activities = [];
            achievements = [];
            clubMembers = [];
        }

        if (!clubMembers.length) {
            clubMembers = [{ ...loggedInUser, swim: 0, bike: 0, run: 0, points: 0 }];
        }

        viewedMember = clubMembers.find((m) => lower(m.id) === lower(keepId)) || clubMembers[0];
        renderCarousel();
        renderAll();
    }

    function renderProgress() {
        const u = viewedMember || loggedInUser;
        if (!u || !TLN.progress) return;
        const uid = lower(u.id), nm = lower(u.name);
        TLN.progress.update(activities
            .filter((x) => x.uid === uid || (x.nm && x.nm === nm))
            .map((x) => ({ t: x.t, swim: parseNum(x.a.swim), bike: parseNum(x.a.bike), run: parseNum(x.a.run) })), activeSport);
    }

    function renderAll() {
        renderBasicProfile();
        showMetrics();
        renderProgress();
        renderActivities();
        renderAchievements();
        updatePieChart();
    }

    async function loadClub() {
        let rendered = false;
        try {
            await loadCached("getDashboard", {}, (res) => { applyData(res); rendered = true; });
        } catch (err) {
            console.error("Lỗi tải danh sách thành viên:", err);
        }
        if (!rendered) applyData(null);
    }

    /* ---------- Danh sách thành viên ---------- */
    function renderCarousel() {
        const sel = $("member-select");
        if (!sel) return;
        const cur = lower((viewedMember || {}).id);
        sel.innerHTML = clubMembers.map((m) =>
            `<option value="${esc(m.id)}"${lower(m.id) === cur ? " selected" : ""}>${esc(m.name)}</option>`).join("");
    }

    window.selectMember = function (memberId) {
        const m = clubMembers.find((x) => lower(x.id) === lower(memberId));
        if (!m) return;
        viewedMember = m;
        renderCarousel();
        renderAll();
    };

    function renderBasicProfile() {
        const u = viewedMember || loggedInUser;
        const nameEl = $("user-name"), locEl = $("user-location");
        if (nameEl) nameEl.textContent = u.name || "Thành viên";
        if (locEl) locEl.textContent = u.location || "Lục Nam";
        const lvEl = $("user-level");
        if (lvEl) { const L = (TLN.level ? TLN.level(u.life ?? u.points) : { label: "", color: "" }); lvEl.textContent = L.label; lvEl.style.background = L.color; lvEl.hidden = false; }

        if (!u.id) return;
        ["user-avatar"].forEach((id) => {
            const img = $(id);
            if (!img) return;
            img.onerror = function () { this.onerror = null; this.src = TLN.FALLBACK_AVATAR; };
            img.src = `avatars/avatar/${encodeURIComponent(u.id)}.jpg`;
        });
    }

    /* ---------- Số liệu theo môn ---------- */
    function showMetrics() {
        const distEl = $("val-distance"), scoreEl = $("val-time");
        const u = viewedMember || loggedInUser;
        if (!u) {
            if (distEl) distEl.textContent = "0 km";
            if (scoreEl) scoreEl.textContent = "0";
            return;
        }

        const swimKm = (u.swim || 0) / 1000; // dữ liệu bơi luôn tính bằng mét
        const bikeKm = u.bike || 0;
        const runKm = u.run || 0;
        let dist, score, icon = "";

        switch (activeSport) {
            case "swim": dist = swimKm; score = swimKm * 8; icon = " 🏊"; break;
            case "bike": dist = bikeKm; score = bikeKm * 0.6; icon = " 🚴"; break;
            case "run": dist = runKm; score = runKm * 1.4; icon = " 🏃"; break;
            default:
                dist = swimKm + bikeKm + runKm;
                score = u.points > 0 ? u.points : swimKm * 8 + bikeKm * 0.6 + runKm * 1.4;
        }
        if (distEl) distEl.textContent = `${(Number.isFinite(dist) ? dist : 0).toFixed(2)} km${icon}`;
        if (scoreEl) scoreEl.textContent = String(Math.round(Number.isFinite(score) ? score : 0));
    }

    function filterSport(sport) {
        document.querySelectorAll("#sportChips .chip").forEach((c) => c.classList.toggle("active", c.dataset.sport === sport));
        activeSport = sport;
        showMetrics();
        renderProgress();
    }

    /* ---------- Hoạt động ---------- */
    const activityCard = (x) => {
        const a = x.a;
        const sw = parseNum(a.swim), b = parseNum(a.bike), r = parseNum(a.run);
        const parts = [sw > 0 ? `🏊 ${sw}m` : "", b > 0 ? `🚴 ${b}km` : "", r > 0 ? `🏃 ${r}km` : ""].filter(Boolean).join("  ");
        return `<div class="row act"><div class="grow"><div class="title">${esc(parts || "Hoạt động")}</div>` +
            `<div class="sub">🕒 ${esc(fmtDateTime(a.date))}</div>` +
            (x.note ? `<div class="note">📝 ${esc(x.note)}</div>` : "") + `</div>` +
            `<span class="pill accent num">+${calcPoints(sw, b, r).toFixed(1)}đ</span></div>`;
    };

    function renderActivities() {
        const c = $("activities-list-container");
        const u = viewedMember || loggedInUser;
        if (!c || !u) return;

        const uid = lower(u.id), nm = lower(u.name);
        const q = ($("activity-search-input")?.value || "").trim().toLowerCase();
        const list = activities.filter((x) =>
            (x.uid === uid || (x.nm && x.nm === nm)) && (!q || x.noteLower.includes(q)));

        renderPaged(c, list, activityCard, 20, EMPTY_BOX("Chưa có hoạt động nào được ghi nhận."));
    }

    /* ---------- Thành tích các tháng ---------- */
    const MONTHS = [["m6", "Tháng 6"], ["m7", "Tháng 7"], ["m8", "Tháng 8"], ["m9", "Tháng 9"],
                    ["m10", "Tháng 10"], ["m11", "Tháng 11"], ["m12", "Tháng 12"]];

    function renderAchievements() {
        const c = $("user-achievement-container");
        const u = viewedMember || loggedInUser;
        if (!c) return;
        const note = (msg) => `<div class="empty">${msg}</div>`;

        if (!u || !achievements.length) { c.innerHTML = note("Chưa có dữ liệu thành tích."); return; }

        const ach = achievements.find((i) => lower(i.id) === lower(u.id) || lower(i.name) === lower(u.name));
        if (!ach) { c.innerHTML = note("Thành viên này chưa có dữ liệu thành tích các tháng."); return; }

        // Từ tháng gần nhất đến xa nhất
        const html = [...MONTHS].reverse()
            .filter(([k]) => {
                const v = ach[k];
                return v !== undefined && v !== null && v !== "" && String(v).trim() !== "--" && String(v).trim() !== "0";
            })
            .map(([k, label], i) =>
                `<div class="ach-row${i === 0 ? " latest" : ""}"><span class="m">${esc(label)}${i === 0 ? '<em>Mới nhất</em>' : ""}</span>` +
                `<b class="v num">${esc(ach[k])}</b></div>`)
            .join("");

        c.innerHTML = html || note("Chưa có dữ liệu thành tích các tháng.");
    }

    /* ---------- Tab chính ---------- */
    function switchMainTab(tab) {
        const isAct = tab === "activities";
        $("tab-progress").hidden = isAct;
        $("tab-activities").hidden = !isAct;
        document.querySelectorAll("#mainSeg button").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
        if (isAct) renderActivities();
    }

    /* ---------- Biểu đồ tỷ lệ ba môn ---------- */
    function updatePieChart() {
        const u = viewedMember || loggedInUser;
        if (!u) return;

        const swimS = (u.swim || 0) * 0.008;
        const bikeS = (u.bike || 0) * 0.6;
        const runS = (u.run || 0) * 1.4;
        const total = swimS + bikeS + runS;

        const sp = total ? (swimS / total) * 100 : 0;
        const bp = total ? (bikeS / total) * 100 : 0;
        const rp = total ? (runS / total) * 100 : 0;
        const bikeEnd = sp + bp;

        const pie = document.querySelector(".pie-chart");
        if (pie) {
            pie.style.background = total === 0
                ? "var(--surface-2)"
                : `conic-gradient(var(--swim) 0% ${sp.toFixed(1)}%, var(--bike) ${sp.toFixed(1)}% ${bikeEnd.toFixed(1)}%, var(--run) ${bikeEnd.toFixed(1)}% 100%)`;
        }

        const legend = document.querySelectorAll(".pie-legend .legend-item strong");
        if (legend.length >= 3) {
            legend[0].textContent = `${Math.round(sp)}%`;
            legend[1].textContent = `${Math.round(bp)}%`;
            legend[2].textContent = `${Math.round(rp)}%`;
        }
    }

    /* ---------- Khởi tạo ---------- */
    document.addEventListener("DOMContentLoaded", () => {
        loggedInUser = getCurrentUser() || FALLBACK_USER;

        $("member-select")?.addEventListener("change", (e) => window.selectMember(e.target.value));

        $("activity-search-input")?.addEventListener("input", TLN.debounce(renderActivities, 200));

        $("mainSeg").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) switchMainTab(b.dataset.tab); });
        $("sportChips").addEventListener("click", (e) => { const b = e.target.closest(".chip"); if (b) filterSport(b.dataset.sport); });

        if (TLN.progress) TLN.progress.mount($("progressMount"));
        loadClub();
    });
})();
