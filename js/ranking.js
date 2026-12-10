/* js/ranking.js (v2) — Xếp hạng. Phụ thuộc: js/api.js, js/ui.js */
document.addEventListener("DOMContentLoaded", () => {
    "use strict";
    const { escapeHtml: esc, parseNum, renderPaged, debounce } = TLN;
    const $ = (id) => document.getElementById(id);
    const board = $("leaderboardRows"), podium = $("podiumContainer"), search = $("searchBar");
    const cu = (TLN.getUser && TLN.getUser()) || (() => { try { return JSON.parse(localStorage.getItem("triathlon_user")); } catch (_) { return null; } })() || {};
    const meId = String(cu.id || "").toLowerCase(), meName = String(cu.name || "").toLowerCase();

    let members = [], tab = "all";

    function normalize(list) {
        if (!Array.isArray(list)) return [];
        return list.filter(Boolean).map((i) => ({
            id: String(i.id || "").trim(), name: String(i.name || "").trim(),
            swim: parseNum(i.swim), bike: parseNum(i.bike), run: parseNum(i.run),
            points: parseNum(i.points), cup: parseNum(i.cup ?? i.cups),
            deviation: String(i.deviation || "0.00%"), devNum: parseFloat(i.deviation) || 0, dev: String(i.dev || "")
        })).filter((m) => m.id.toUpperCase().startsWith("TL") && m.name && m.name !== "Ẩn danh" && m.name.toLowerCase() !== "null");
    }

    const sorted = (arr) => [...arr].sort((a, b) =>
        tab === "all" ? b.points - a.points || b.cup - a.cup
        : tab === "rank" ? (b.rk - a.rk) || (b.points - a.points)
        : tab === "deviation" ? b.devNum - a.devNum
        : (b[tab] || 0) - (a[tab] || 0));

    function active(m, strict) {
        if (tab === "all") return m.points > 0 || m.cup > 0;
        if (tab === "rank") return m.rk > 0;
        if (tab === "deviation") return strict ? m.dev !== "" || m.deviation !== "0.00%" : true;
        return (m[tab] || 0) > 0;
    }

    const value = (m) => tab === "all" ? `${Math.round(m.points)}đ`
        : tab === "rank" ? `${Math.round(m.rk)}đ`
        : tab === "swim" ? `${(m.swim / 1000).toFixed(1)} km`
        : tab === "bike" ? `${m.bike.toFixed(1)} km`
        : tab === "run" ? `${m.run.toFixed(1)} km` : m.deviation;

    const avatar = (m) => `avatars/avatar/${encodeURIComponent(m.id)}.jpg`;

    function renderPodium() {
        const top = sorted(members.filter((m) => active(m, true))).slice(0, 3);
        const order = [top[1], top[0], top[2]];
        podium.innerHTML = order.map((m, i) => {
            if (!m) return '<div class="pod empty"></div>';
            const r = i === 1 ? 1 : i === 0 ? 2 : 3;
            return `<div class="pod r${r}">` +
                `<img src="${avatar(m)}" loading="lazy" decoding="async" alt="" onerror="this.onerror=null;this.src=TLN.FALLBACK_AVATAR">` +
                `<div class="nm">${esc(m.name)}</div><div class="val num">${esc(value(m))}</div></div>`;
        }).join("");
    }

    // Nhãn rank (cần js/level.js). Thiếu file thì bỏ qua nhãn, không làm hỏng bảng.
    function rankTag(m) {
        if (!window.TLN || typeof TLN.level !== "function") return "";
        const L = TLN.level(m.life ?? m.points);
        return `<small class="lv"><i class="lvl-gem" style="background:${L.color}"></i> ${L.label}</small>`;
    }

    // Bảng Rank: điểm IM 90 ngày gần nhất → bậc + hạng, tên bậc tô theo màu biểu tượng bậc
    function rankTagNow(m) {
        if (!window.TLN || typeof TLN.level !== "function") return "";
        const L = TLN.level(m.rk);
        return `<small class="lv"><i class="lvl-gem" style="background:${L.color}"></i> ${L.label}</small>`;
    }

    function right(m) {
        if (tab === "rank") return `<div class="val num">${Math.round(m.rk)}đ${rankTagNow(m)}</div>`;
        if (tab === "all") return `<div class="val num">${Math.round(m.points)}đ${m.cup > 0 ? `<small>🏆 ${Math.trunc(m.cup)}</small>` : ""}${rankTag(m)}</div>`;
        if (tab === "deviation") { const B = bandOf(m); return `<div class="val num">${esc(m.deviation)}<small class="bd bd-${B.key}">${B.label}</small></div>`; }
        return `<div class="val num">${esc(value(m))}</div>`;
    }

    function renderBoard() {
        const kw = (search.value || "").trim().toLowerCase();
        const all = sorted(members.filter((m) => active(m, false)));
        const rows = all.map((m, i) => ({ m, no: i + 1 })).filter(({ m }) => m.name.toLowerCase().includes(kw) || m.id.toLowerCase().includes(kw));
        if (!rows.length) { board.innerHTML = '<div class="empty">Không tìm thấy thành viên phù hợp</div>'; return; }
        renderPaged(board, rows, ({ m, no }) => {
            const isMe = m.id.toLowerCase() === meId || m.name.toLowerCase() === meName;
            const dev = tab === "deviation" ? (() => { const B = bandOf(m); return `<div class="dev">${B.key === "great" ? "🏅 Xuất sắc (lệch dưới 1%)" : B.key === "std" ? "✅ Đạt chuẩn (lệch dưới 5%)" : `Lệch ${esc(m.deviation)}${m.dev ? " · " + esc(m.dev) : ""}`}</div>`; })() : "";
            return `<div class="row${isMe ? " me" : ""}"><span class="rank-no num${no <= 3 ? " gold" : ""}">${no}</span>` +
                `<div class="grow"><div class="title">${esc(m.name)}</div>${dev}</div>${right(m)}</div>`;
        }, 30, '<div class="empty">Không có dữ liệu</div>');
    }

    const logRow = (it) => {
        const name = it.name || it["Tên"] || "Thành viên", date = it.date || it["Ngày"] || "Gần đây";
        const cat = it.category || it["Loại"] || "Sprint", hist = it.history || it["Thành_tích"] || "", time = it.time || it["Thời_gian"] || "";
        return `<div class="row log"><div class="grow"><div class="title">${esc(name)} <span class="pill">${esc(cat)}</span></div>` +
            `<div class="sub">📅 ${esc(date)}${hist ? " · " + esc(hist) : ""}</div></div>` +
            `${time ? `<b class="num">${esc(time)}</b>` : ""}</div>`;
    };

    const bandOf = (m) => (TLN.devBand ? TLN.devBand(m.devNum) : { dev: m.devNum, key: "std", label: "" });

    function apply(res) {
        let users = res.users; if (users && !Array.isArray(users)) users = users.data;
        members = normalize(users);
        const LM = TLN.lifetimeMap ? TLN.lifetimeMap(res) : new Map();   // cần js/level.js bản mới
        members.forEach((m) => { m.life = LM.get(m.id.toLowerCase()) ?? m.points; });
        const RM = TLN.rankMap ? TLN.rankMap(res) : new Map();   // điểm IM trong 90 ngày gần nhất
        members.forEach((m) => { const r = RM.get(m.id.toLowerCase()); m.rk = r ? r.now : 0; });
        const sum = (k) => members.reduce((t, m) => t + m[k], 0);
        const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
        set("clubSwim", `${(sum("swim") / 1000).toFixed(1)} km`);
        set("clubBike", `${sum("bike").toFixed(1)} km`);
        set("clubRun", `${sum("run").toFixed(1)} km`);
        set("clubCups", Math.trunc(sum("cup")));
        renderPodium(); renderBoard();
        renderPaged($("activityLogsRows"), res.history || res.logs || [], logRow, 20, '<div class="empty">Chưa có dữ liệu nhật ký</div>');
    }

    let rendered = false;
    Promise.resolve(loadCached("getDashboard", {}, (r) => { apply(r); rendered = true; }))
        .catch((e) => console.error(e))
        .finally(() => { if (!rendered) board.innerHTML = '<div class="empty">⚠️ Không tải được dữ liệu, vui lòng thử lại.</div>'; });

    $("rankTabs").addEventListener("click", (e) => {
        const b = e.target.closest(".tab-btn"); if (!b) return;
        document.querySelectorAll(".tab-btn").forEach((x) => x.classList.toggle("active", x === b));
        tab = (b.dataset.type || "all").toLowerCase();
        renderPodium(); renderBoard();
    });
    search.addEventListener("input", debounce(renderBoard, 150));
});
