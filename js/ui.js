/* ==========================================================================
   TRIATHLON LỤC NAM — UI v2 (js/ui.js)
   Sáng/Tối · 20 màu nhấn · thanh tab · bottom sheet · toast · cài đặt.
   Nạp sau js/api.js (defer). Trang v2 đặt <html data-ui="v2"> và dán đoạn
   "chống nháy màu" (xem EARLY_SNIPPET ở cuối file) trong <head>.
   ========================================================================== */
(function () {
    "use strict";
    const TLN = (window.TLN = window.TLN || {});
    const $ = (s, r = document) => r.querySelector(s);
    const LS = {
        get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
        set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* bỏ qua */ } }
    };

    /* ---------- 1. Màu nhấn (20 theme cũ → 20 màu) ---------- */
    const ACCENTS = [
        null,
        ["Chanh", "#c6f432"], ["Xám thép", "#94a3b8"], ["Lá", "#34d399"], ["Chàm", "#818cf8"],
        ["Tím", "#a78bfa"], ["Hồng đào", "#fb7185"], ["Hổ phách", "#fbbf24"], ["Lam ngọc", "#22d3ee"],
        ["Trời", "#38bdf8"], ["Mòng két", "#2dd4bf"], ["Sen", "#e879f9"], ["Cốm", "#a3e635"],
        ["Cam", "#fb923c"], ["Đỏ", "#f87171"], ["Vàng", "#facc15"], ["Tía", "#c084fc"],
        ["Trắng", "#f4f4f5"], ["Băng", "#7dd3fc"], ["Dracula", "#bd93f9"], ["Nâu", "#d6a77a"]
    ];

    const lum = (hex) => {
        const c = [1, 3, 5].map((i) => parseInt(hex.substr(i, 2), 16) / 255)
            .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const accentId = () => {
        const n = parseInt(LS.get("app_theme"), 10);
        return n >= 1 && n <= 20 ? n : 1;
    };
    const modePref = () => { const m = LS.get("tln_mode"); return m === "light" || m === "dark" ? m : "auto"; };

    /* ---------- 2. Áp giao diện ---------- */
    function isLight() {
        const m = modePref();
        return m === "light" || (m === "auto" && window.matchMedia("(prefers-color-scheme: light)").matches);
    }

    function applyAppearance() {
        const root = document.documentElement;
        const m = modePref();
        if (m === "auto") root.removeAttribute("data-mode"); else root.setAttribute("data-mode", m);

        const hex = ACCENTS[accentId()][1];
        root.style.setProperty("--accent", hex);
        root.style.setProperty("--on-accent", lum(hex) > 0.35 ? "#10130a" : "#ffffff");

        // Màu thanh trạng thái iPhone theo nền
        let meta = $('meta[name="theme-color"]');
        if (!meta) { meta = document.createElement("meta"); meta.name = "theme-color"; document.head.appendChild(meta); }
        meta.content = isLight() ? "#f3f2ee" : "#0a0b0d";
    }

    function setAccent(n) { LS.set("app_theme", String(n)); applyAppearance(); }
    function setMode(m) { LS.set("tln_mode", m); applyAppearance(); }

    /* ---------- 3. Thanh tab ---------- */
    const TABS = [
        { href: "profile.html", key: "profile", icon: "fa-id-badge", label: "Hồ sơ" },
        { href: "member.html", key: "member", icon: "fa-user", label: "Cá nhân" },
        { href: "ranking.html", key: "ranking", icon: "fa-trophy", label: "Xếp hạng" },
        { href: "wall.html", key: "wall", icon: "fa-medal", label: "Tủ cúp" },
        { href: "admin.html", key: "admin", icon: "fa-shield-halved", label: "Admin", adminOnly: true }
    ];

    function currentRole() {
        try { return String((JSON.parse(LS.get("triathlon_user") || "null") || {}).role || "").toUpperCase(); }
        catch (_) { return ""; }
    }

    function renderTabbar() {
        const nav = $(".tabbar[data-active]");
        if (!nav) return;
        const active = nav.dataset.active;
        const admin = currentRole() === "ADMIN";
        nav.innerHTML = TABS.filter((t) => !t.adminOnly || admin).map((t) =>
            `<a href="${t.href}"${t.key === active ? ' class="active" aria-current="page"' : ""}>` +
            `<i class="fa-solid ${t.icon}"></i><span>${t.label}</span></a>`).join("");
    }

    /* ---------- 4. Bottom sheet ---------- */
    let sheetEl = null, backdropEl = null, lastFocus = null;

    function ensureSheet() {
        if (sheetEl) return;
        backdropEl = document.createElement("div");
        backdropEl.className = "sheet-backdrop";
        sheetEl = document.createElement("div");
        sheetEl.className = "sheet";
        sheetEl.setAttribute("role", "dialog");
        sheetEl.setAttribute("aria-modal", "true");
        document.body.append(backdropEl, sheetEl);
        backdropEl.addEventListener("click", closeSheet);
        document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });
    }

    /** Mở sheet. content: chuỗi HTML hoặc Node. Trả về phần tử sheet để gắn sự kiện. */
    function openSheet(content, opts = {}) {
        ensureSheet();
        lastFocus = document.activeElement;
        sheetEl.innerHTML = "";
        if (typeof content === "string") sheetEl.innerHTML = content; else sheetEl.appendChild(content);
        sheetEl._onClose = opts.onClose || null;
        requestAnimationFrame(() => { sheetEl.classList.add("open"); backdropEl.classList.add("open"); });
        document.body.style.overflow = "hidden";
        return sheetEl;
    }

    function closeSheet() {
        if (!sheetEl || !sheetEl.classList.contains("open")) return;
        sheetEl.classList.remove("open");
        backdropEl.classList.remove("open");
        document.body.style.overflow = "";
        const cb = sheetEl._onClose; sheetEl._onClose = null;
        if (cb) cb();
        if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    /* ---------- 5. Toast ---------- */
    function toast(msg, kind = "ok", ms = 2600) {
        const el = document.createElement("div");
        el.className = `toast ${kind}`;
        el.setAttribute("role", "status");
        el.textContent = msg;
        document.body.appendChild(el);
        requestAnimationFrame(() => el.classList.add("show"));
        setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.remove(), 300); }, ms);
    }

    /* ---------- 6. Cài đặt (màu nhấn, sáng/tối, đăng xuất) ---------- */
    function openSettings() {
        const cur = accentId(), mode = modePref();
        const modes = [["auto", "Tự động"], ["light", "Sáng"], ["dark", "Tối"]];
        const sh = openSheet(
            `<h2 class="sheet-title">Giao diện</h2>
             <div class="cap" style="margin-bottom:8px">CHẾ ĐỘ</div>
             <div class="seg" data-role="mode">${modes.map(([v, t]) =>
                 `<button type="button" data-mode="${v}" class="${v === mode ? "active" : ""}">${t}</button>`).join("")}</div>
             <div class="cap" style="margin:18px 0 10px">MÀU NHẤN</div>
             <div class="swatches" data-role="accent">${ACCENTS.slice(1).map(([name, hex], i) =>
                 `<button type="button" class="swatch${i + 1 === cur ? " active" : ""}" data-accent="${i + 1}" ` +
                 `style="--s:${hex}" aria-label="${name}" title="${name}"></button>`).join("")}</div>
             <div style="margin-top:22px"><button type="button" class="btn danger" data-role="logout">Đăng xuất</button></div>`);

        sh.onclick = (e) => {
            const m = e.target.closest("button[data-mode]"); // không dùng [data-mode] trần: <html> cũng mang thuộc tính này khi ép sáng/tối
            if (m) {
                setMode(m.dataset.mode);
                sh.querySelectorAll("button[data-mode]").forEach((b) => b.classList.toggle("active", b === m));
                return;
            }
            const a = e.target.closest("[data-accent]");
            if (a) {
                setAccent(a.dataset.accent);
                sh.querySelectorAll(".swatch").forEach((b) => b.classList.toggle("active", b === a));
                return;
            }
            if (e.target.closest('[data-role="logout"]')) {
                if (TLN.logout) TLN.logout(); else { LS.set("triathlon_user", ""); location.href = "index.html"; }
            }
        };
    }

    /* ---------- 7. Khởi động ---------- */
    TLN.ui = { ACCENTS, applyAppearance, setAccent, setMode, renderTabbar, openSheet, closeSheet, toast, openSettings };

    applyAppearance();
    window.matchMedia("(prefers-color-scheme: light)").addEventListener?.("change", applyAppearance);
    window.addEventListener("storage", (e) => { if (e.key === "app_theme" || e.key === "tln_mode") applyAppearance(); });

    document.addEventListener("DOMContentLoaded", () => {
        renderTabbar();
        document.addEventListener("click", (e) => { if (e.target.closest("[data-open-settings]")) openSettings(); });
    });

    /* EARLY_SNIPPET — dán nguyên đoạn này vào <head> mỗi trang (trước CSS) để không bị nháy màu:
    <script>try{var l=localStorage,m=l.getItem('tln_mode'),n=+l.getItem('app_theme')||1,
    A=['','#c6f432','#94a3b8','#34d399','#818cf8','#a78bfa','#fb7185','#fbbf24','#22d3ee','#38bdf8','#2dd4bf','#e879f9','#a3e635','#fb923c','#f87171','#facc15','#c084fc','#f4f4f5','#7dd3fc','#bd93f9','#d6a77a'],
    r=document.documentElement;if(m==='light'||m==='dark')r.setAttribute('data-mode',m);
    r.style.setProperty('--accent',A[n]||A[1]);}catch(e){}</script>
    (--on-accent do ui.js tính ngay khi tải xong; chữ trên nút có thể nháy 1 khung hình rất ngắn.) */
})();
