/* TRIATHLON LỤC NAM - TỦ CÚP (wall.js) — cần nạp sau js/api.js */
document.addEventListener("DOMContentLoaded", () => {
    const cabinet = document.querySelector(".achievement-cabinet");
    if (!cabinet) return;

    const POSITIONS = ["top-left", "top-center", "top-right", "mid-left", "mid-center", "mid-right", "bot-left", "bot-center", "bot-right"];

    const ls = {
        get: (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } },
        set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* bỏ qua */ } }
    };


    // ---------- Khung nút chung ----------
    const CHROME = `<div class="wall-bar"><div class="wall-title"><span class="eyebrow">Bộ sưu tập</span><b>Tủ cúp</b></div></div>`;
    const showMessage = (text, color) => {
        cabinet.innerHTML = `${CHROME}<p class="wall-msg">${text}</p>`;
    };

    // Chạm vùng trống → thu nhỏ cúp đang phóng to
    document.addEventListener("click", () => {
        cabinet.querySelectorAll(".cup-slot.is-full-screen").forEach((el) => el.classList.remove("is-full-screen"));
    });

    // ---------- Hiệu ứng cúp ----------
    function syncSlotMask(slot) {
        const img = slot.querySelector(".avatar-img");
        if (!img) return;
        const apply = () => {
            const src = img.currentSrc || img.getAttribute("src");
            if (src && !src.includes("default.jpg")) slot.style.setProperty("--png-mask", `url("${src}")`);
            else slot.style.removeProperty("--png-mask");
        };
        if (img.complete && img.naturalWidth > 0) apply();
        else img.addEventListener("load", apply, { once: true });
    }

    // ---------- Tạo ô cúp ----------
    function addSlot(medal, index) {
        const safe = medal.replace(/[^a-zA-Z0-9._-]/g, "");
        if (!safe) return;
        const file = safe.includes(".") ? safe : `${safe}.png`;
        const slot = document.createElement("div");
        slot.className = `cup-slot ${POSITIONS[index] || "bot-right"}`;
        const img = new Image();
        img.className = "avatar-img";
        img.alt = "Huy chương";
        img.addEventListener("error", () => { if (!img.dataset.failed) { img.dataset.failed = "1"; img.src = "avatars/default.jpg"; } });
        img.src = `avatars/cup/${encodeURIComponent(file)}`;
        slot.appendChild(img);

        const shine = document.createElement("span");
        shine.className = "avatar-shine";
        shine.setAttribute("aria-hidden", "true");
        slot.appendChild(shine);
        syncSlotMask(slot);

        let tapTimer = null;
        slot.addEventListener("click", (e) => {
            e.stopPropagation();
            if (slot.classList.contains("is-full-screen")) {
                clearTimeout(tapTimer); tapTimer = null;
                slot.classList.remove("is-full-screen");
            } else if (tapTimer) {
                clearTimeout(tapTimer); tapTimer = null;
                cabinet.querySelectorAll(".cup-slot.is-full-screen").forEach((el) => el.classList.remove("is-full-screen"));
                slot.classList.add("is-revealed", "is-full-screen");
            } else {
                tapTimer = setTimeout(() => { tapTimer = null; slot.classList.toggle("is-revealed"); }, 240);
            }
        });
        cabinet.appendChild(slot);
    }

    // ---------- Dữ liệu ----------
    let user = null;
    try { user = JSON.parse(ls.get("triathlon_user") || "null"); } catch (_) { /* bỏ qua */ }
    const userId = user && String(user.id || user.ID || user.ms || user.ma || "").trim().toLowerCase();
    if (!userId) return showMessage("Vui lòng đăng nhập!", "white");

    cabinet.innerHTML = '<div class="loading-spinner">Đang tải huy chương...</div>';
    let rendered = "";

    function render(res) {
        const list = res.users || res.data || [];
        const me = Array.isArray(list) && list.find((m) => String(m.id || m.ID || m.ms || m.ma || "").trim().toLowerCase() === userId);
        if (!me) return showMessage("Không tìm thấy dữ liệu cá nhân.", "white");

        const medals = String(me.medal || "").split(",").map((m) => m.trim()).filter(Boolean);
        const sig = medals.join(",");
        if (sig === rendered) return; // không đổi → không vẽ lại, không giật animation
        rendered = sig;

        cabinet.innerHTML = CHROME;
        medals.forEach(addSlot);
        if (medals.length) cabinet.insertAdjacentHTML("beforeend", `<div class="wall-hint">Chạm: hiện màu · Chạm đúp: phóng to</div>`);
        else cabinet.insertAdjacentHTML("beforeend", `<p class="wall-msg">Chưa có huy chương nào. Hoàn thành cúp đầu tiên nhé!</p>`);
    }

    loadCached("getDashboard", {}, render).then((res) => {
        if (!res || !res.success) showMessage("Lỗi tải dữ liệu vinh danh!", "#EF4444");
    }).catch(() => showMessage("Lỗi tải dữ liệu vinh danh!", "#EF4444"));
});