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

    /* Phong cách theo thương hiệu: giao diện (nền, thẻ, bo góc, chữ) ở css/app.css mục 9; màu nhấn gợi ý theo số thứ tự trong ACCENTS */
    const STYLES = [
        ["default", "Mặc định", 1], ["spotify", "Spotify", 3], ["nike", "Nike", 13], ["apple", "Apple", 9],
        ["linear", "Linear", 4], ["notion", "Notion", 2], ["stripe", "Stripe", 5], ["airbnb", "Airbnb", 6],
        ["tesla", "Tesla", 14], ["strava", "Strava", 13]
    ];
    const stylePref = () => { const v = LS.get("tln_style"); return STYLES.some((x) => x[0] === v) ? v : "default"; };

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

        const st = stylePref();
        if (st === "default") root.removeAttribute("data-style"); else root.setAttribute("data-style", st);

        // Font riêng của phong cách (tải khi chọn; chưa tải xong thì dùng font dự phòng)
        const spec = window.TLN && TLN.STYLE_SPEC && TLN.STYLE_SPEC[st], fid = "tln-font";
        let fl = document.getElementById(fid);
        if (spec && spec.gf) {
            if (!fl) { fl = document.createElement("link"); fl.id = fid; fl.rel = "stylesheet"; document.head.appendChild(fl); }
            if (fl.href !== spec.gf) fl.href = spec.gf;
        } else if (fl) fl.remove();

        const hex = ACCENTS[accentId()][1];
        root.style.setProperty("--accent", hex);
        root.style.setProperty("--on-accent", lum(hex) > 0.35 ? "#10130a" : "#ffffff");

        // Màu thanh trạng thái iPhone theo nền
        let meta = $('meta[name="theme-color"]');
        if (!meta) { meta = document.createElement("meta"); meta.name = "theme-color"; document.head.appendChild(meta); }
        meta.content = (getComputedStyle(root).getPropertyValue("--bg").trim()) || (isLight() ? "#f3f2ee" : "#0a0b0d");
    }

    function setAccent(n) { LS.set("app_theme", String(n)); applyAppearance(); }
    function setStyle(id) {
        const st = STYLES.find((x) => x[0] === id) || STYLES[0];
        LS.set("tln_style", st[0]);
        LS.set("app_theme", String(st[2]));   // màu nhấn đặc trưng của phong cách, vẫn đổi lại được ở ô chọn màu
        applyAppearance();
    }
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
        try { const u = JSON.parse(LS.get("triathlon_user") || "null") || {}; return String(u.role || u.role2 || "").trim().toUpperCase(); }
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
    function fxBlock() {
        if (!(window.TLN && TLN.fx)) return "";
        const c = TLN.fx.cfg;
        const modes = [["auto", "Tự động"], ["season", "Theo mùa"], ["manual", "Thủ công"], ["off", "Tắt"]];
        const ints = [[1, "Nhẹ"], [2, "Vừa"], [3, "Nhiều"]];
        return `<div class="set-sec"><div class="cap" style="margin-bottom:10px">THỜI TIẾT</div>
             <div class="wx3" data-role="wx3">${["Lục Nam", "Hà Nội", "Thái Bình"].map((n) => `<div class="wx"><b>${n}</b><span class="wx-t">--°</span><small>Đang tải…</small></div>`).join("")}</div>
             <div class="cap" style="margin:16px 0 8px">HIỆU ỨNG</div>
             <div class="seg" data-role="fxmode">${modes.map(([v, t]) =>
                 `<button type="button" data-fxmode="${v}" class="${v === c.mode ? "active" : ""}">${t}</button>`).join("")}</div>
             <select data-role="fxmanual" class="input" style="margin-top:10px;width:100%;${c.mode === "manual" ? "" : "display:none"}">${TLN.fx.presets.map(([v, t]) =>
                 `<option value="${v}"${v === c.manual ? " selected" : ""}>${t}</option>`).join("")}</select>
             <div class="seg" data-role="fxint" style="margin-top:10px">${ints.map(([v, t]) =>
                 `<button type="button" data-fxint="${v}" class="${v === c.inten ? "active" : ""}">${t}</button>`).join("")}</div>
             <div style="font-size:12px;opacity:.65;margin-top:6px">Tự động: theo dự báo Lục Nam (tuyết, mưa, nắng, lá rơi…), Tết và 2/9 có hiệu ứng riêng.</div></div>`;
    }

    const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
    const inl = (t) => esc(t).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
    function mdToHtml(md) {
        const out = []; let list = false, tbl = false;
        const close = () => { if (list) { out.push("</ul>"); list = false; } if (tbl) { out.push("</table>"); tbl = false; } };
        md.split("\n").forEach((ln) => {
            if (/^\|[-| ]+\|$/.test(ln)) return;
            if (ln.startsWith("|")) { if (!tbl) { close(); out.push('<table class="sg-t">'); tbl = true; } out.push("<tr>" + ln.split("|").slice(1, -1).map((c) => `<td>${inl(c.trim())}</td>`).join("") + "</tr>"); return; }
            if (ln.startsWith("- ")) { if (!list) { close(); out.push("<ul>"); list = true; } out.push(`<li>${inl(ln.slice(2))}</li>`); return; }
            close();
            if (ln.startsWith("# ")) return;
            if (ln.startsWith("## ")) out.push(`<h3 class="sg-h">${inl(ln.slice(3))}</h3>`);
            else if (ln.trim()) out.push(`<p>${inl(ln)}</p>`);
        });
        close(); return out.join("");
    }
    function openStyleGuide() {
        const st = stylePref(), spec = window.TLN && TLN.STYLE_SPEC && TLN.STYLE_SPEC[st];
        if (!spec) return;
        openSheet(`<h2 class="sheet-title">Phong cách ${esc(spec.name)}</h2><div class="sg">${mdToHtml(spec.md)}</div>`);
    }

    function modeBox(modes, mode) {
        return stylePref() === "default"
            ? `<div class="seg" data-role="mode">${modes.map(([v, t]) =>
                `<button type="button" data-mode="${v}" class="${v === mode ? "active" : ""}">${t}</button>`).join("")}</div>`
            : `<div style="font-size:13px;opacity:.7">Phong cách này đã có sẵn nền sáng hoặc tối riêng. Chọn "Mặc định" để đổi Sáng/Tối.</div>`;
    }

    function openSettings() {
        const cur = accentId(), mode = modePref();
        const modes = [["auto", "Tự động"], ["light", "Sáng"], ["dark", "Tối"]];
        const sh = openSheet(
            `<h2 class="sheet-title">Giao diện</h2>
             <div class="cap" style="margin-bottom:8px">PHONG CÁCH</div>
             <div class="chips" data-role="style">${STYLES.map(([v, t]) =>
                 `<button type="button" class="chip${v === stylePref() ? " active" : ""}" data-style-id="${v}">${t}</button>`).join("")}</div>
             <button type="button" data-role="styleguide" style="margin-top:8px;font-size:13px;font-weight:600;color:var(--accent-ink)">Xem 8 mục thiết kế của phong cách này ›</button>
             <div class="cap" style="margin:18px 0 8px">CHẾ ĐỘ</div>
             <div data-role="modebox">${modeBox(modes, mode)}</div>
             <div class="cap" style="margin:18px 0 10px">MÀU NHẤN</div>
             <div class="swatches" data-role="accent">${ACCENTS.slice(1).map(([name, hex], i) =>
                 `<button type="button" class="swatch${i + 1 === cur ? " active" : ""}" data-accent="${i + 1}" ` +
                 `style="--s:${hex}" aria-label="${name}" title="${name}"></button>`).join("")}</div>
             <div class="set-sec" data-role="musicsec">
                 <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
                     <div class="cap">NHẠC NỀN</div>
                     ${window.TLN && TLN.music ? `<span style="display:inline-flex;gap:8px"><button type="button" data-role="musicrandom" aria-label="Ngẫu nhiên" aria-pressed="${!!TLN.music.random}" style="display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 14px;border-radius:999px;border:1px solid ${TLN.music.random ? "var(--accent-ink)" : "var(--line)"};background:${TLN.music.random ? "color-mix(in srgb, var(--accent-ink) 18%, var(--surface))" : "var(--surface)"};color:inherit;font-size:14px;font-weight:600"><i class="fa-solid fa-shuffle"></i> Ngẫu nhiên</button><button type="button" data-role="music" aria-label="Nhạc nền" aria-pressed="${TLN.music.on}" style="display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 14px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:inherit;font-size:14px;font-weight:600"><i class="fa-solid ${TLN.music.on ? "fa-volume-high" : "fa-volume-xmark"}"></i> ${TLN.music.on ? "Nhạc: Bật" : "Nhạc: Tắt"}</button></span>` : ""}
                 </div>
                 <div data-role="musicbox"></div>
             </div>
             ${fxBlock()}
             <div style="margin-top:22px"><button type="button" class="btn danger" data-role="logout">Đăng xuất</button></div>`);

        const wx = sh.querySelector('[data-role="wx3"]');
        if (wx && window.TLN && TLN.fx && TLN.fx.cities) {
            TLN.fx.cities().then((list) => {
                if (!list || !list.length) { wx.querySelectorAll("small").forEach((x) => { x.textContent = "Chưa có dữ liệu"; }); return; }
                wx.innerHTML = list.map((c, i) => `<div class="wx${i === 0 ? " main" : ""}"><b>${c.name}</b><span class="wx-t">${c.temp}°</span><small>${c.icon} ${c.label}</small><small>💨 ${c.wind} m/s</small><small>💧 ${c.hum}%</small></div>`).join("");
            }).catch(() => {});
        }
        const mb = sh.querySelector('[data-role="musicbox"]');
        if (mb && window.TLN && TLN.music && TLN.music.tracks) {
            TLN.music.tracks().then((list) => {
                if (!list.length) return;
                mb.innerHTML = `<select data-role="musictrack" style="width:100%;min-height:44px;padding:0 12px;font-size:16px;font-weight:600;border-radius:var(--r-sm);border:1px solid var(--line);background:var(--surface-2);color:var(--text)">${list.map((t) => `<option value="${esc(t.file)}"${t.file === TLN.music.track ? " selected" : ""}>${esc(t.name)}</option>`).join("")}</select>`;
            }).catch(() => {});
        }
        sh.addEventListener("change", (e) => {
            const mt = e.target.closest('[data-role="musictrack"]');
            if (mt && TLN.music) { TLN.music.setTrack(mt.value); if (!TLN.music.on) TLN.music.set(true); } const o = e.target.closest('[data-role="fxmanual"]'); if (o && TLN.fx) TLN.fx.set({ manual: o.value }); });
        sh.onclick = (e) => {
            const m = e.target.closest("button[data-mode]"); // không dùng [data-mode] trần: <html> cũng mang thuộc tính này khi ép sáng/tối
            if (m) {
                setMode(m.dataset.mode);
                sh.querySelectorAll("button[data-mode]").forEach((b) => b.classList.toggle("active", b === m));
                return;
            }
            if (e.target.closest('[data-role="styleguide"]')) { openStyleGuide(); return; }
            const sc = e.target.closest("[data-style-id]");
            if (sc) {
                setStyle(sc.dataset.styleId);
                sh.querySelectorAll("[data-style-id]").forEach((b) => b.classList.toggle("active", b === sc));
                sh.querySelector('[data-role="modebox"]').innerHTML = modeBox(modes, modePref());
                sh.querySelectorAll(".swatch").forEach((b) => b.classList.toggle("active", +b.dataset.accent === accentId()));
                return;
            }
            const mr = e.target.closest('[data-role="musicrandom"]');
            if (mr && TLN.music) {
                const r = !TLN.music.random;
                TLN.music.setRandom(r);
                mr.setAttribute("aria-pressed", r);
                mr.style.borderColor = r ? "var(--accent-ink)" : "var(--line)";
                mr.style.background = r ? "color-mix(in srgb, var(--accent-ink) 18%, var(--surface))" : "var(--surface)";
                setTimeout(() => { const sel = sh.querySelector('[data-role="musictrack"]'); if (sel) sel.value = TLN.music.track; }, 400);
                return;
            }
            const mu = e.target.closest('[data-role="music"]');
            if (mu && TLN.music) {
                const on = TLN.music.toggle();
                mu.setAttribute("aria-pressed", on);
                mu.innerHTML = `<i class="fa-solid ${on ? "fa-volume-high" : "fa-volume-xmark"}"></i> ${on ? "Nhạc: Bật" : "Nhạc: Tắt"}`;
                return;
            }
            const fm = e.target.closest("[data-fxmode]");
            if (fm && TLN.fx) {
                TLN.fx.set({ mode: fm.dataset.fxmode });
                sh.querySelectorAll("[data-fxmode]").forEach((b) => b.classList.toggle("active", b === fm));
                const sel = sh.querySelector('[data-role="fxmanual"]'); if (sel) sel.style.display = fm.dataset.fxmode === "manual" ? "" : "none";
                return;
            }
            const fi = e.target.closest("[data-fxint]");
            if (fi && TLN.fx) {
                TLN.fx.set({ inten: +fi.dataset.fxint });
                sh.querySelectorAll("[data-fxint]").forEach((b) => b.classList.toggle("active", b === fi));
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
    TLN.ui = { STYLES, setStyle, ACCENTS, applyAppearance, setAccent, setMode, renderTabbar, openSheet, closeSheet, toast, openSettings };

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
