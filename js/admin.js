/* js/admin.js (v2) — Trang Admin. Nạp sau js/api.js và js/ui.js */
(function () {
    "use strict";
    const { escapeHtml: esc, parseNum, fmtDateTime } = TLN;
    const $ = (id) => document.getElementById(id);
    let users = [], activities = [];
    const ui = () => TLN.ui;
    const toast = (m, k) => ui().toast(m, k);

    // ---------- Phân quyền (máy chủ vẫn kiểm tra lại bằng token) ----------
    function getAdmin() {
        try {
            const u = JSON.parse(localStorage.getItem("triathlon_user") || "null");
            if (!u) return null;
            const role = String(u.role || "MEMBER").trim().toUpperCase();
            return role === "ADMIN" ? { ...u, role } : null;
        } catch (_) { return null; }
    }

    // ---------- Render tổng quan ----------
    const km = (v) => { const n = Number(v) || 0; return `${n >= 1000 ? Math.round(n).toLocaleString("vi-VN") : n.toFixed(1)} <small>km</small>`; };
    const setHtml = (id, html) => { const el = $(id); if (el) el.innerHTML = html; };

    function renderProfile(a) {
        $("adminName").textContent = a.name || "Quản trị viên";
        $("adminCode").textContent = `Mã số: ${a.id || "AD--"}`;
        const av = $("adminCardAvatar");
        av.onerror = () => { av.onerror = null; av.src = TLN.FALLBACK_AVATAR || "avatars/default.png"; };
        if (a.id) av.src = `avatars/avatar/${encodeURIComponent(a.id)}.jpg`;
        const d = new Date(), p = (n) => String(n).padStart(2, "0");
        $("currentDate").textContent = `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
    }

    function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }

    function renderStats(res) {
        const s = res.summary || {};
        setHtml("statMembers", String(users.length));
        const now = new Date();
        const today = activities.filter((a) => { const d = new Date(a.date); return !isNaN(d) && sameDay(d, now); });
        setHtml("statActivities", String(today.length));
        // Bơi / Đạp / Chạy của ngày hôm nay (bơi lưu bằng mét → km)
        const sumToday = (k) => today.reduce((t, a) => t + parseNum(a[k]), 0);
        setHtml("statSwim", km(sumToday("swim") / 1000));
        setHtml("statBike", km(sumToday("bike")));
        setHtml("statRun", km(sumToday("run")));
        // Tổng điểm hôm nay = bơi(m)×0.008 + đạp(km)×0.6 + chạy(km)×1.4 (điểm nỗ lực, chưa nhân độ lệch)
        const pts = sumToday("swim") * 0.008 + sumToday("bike") * 0.6 + sumToday("run") * 1.4;
        setHtml("statPoints", (Math.round(pts * 10) / 10).toString().replace(".", ","));

        if (!users.length) return;
        const top = (key, factor, nameId, valId) => {
            let best = users[0];
            for (const u of users) if (parseNum(u[key]) > parseNum(best[key])) best = u;
            $(nameId).textContent = best.name || "--";
            $(valId).textContent = `${(parseNum(best[key]) / factor).toFixed(1)} km`;
        };
        top("swim", 1000, "topSwimName", "topSwimVal");
        top("bike", 1, "topBikeName", "topBikeVal");
        top("run", 1, "topRunName", "topRunVal");
    }

    // ---------- Tải dữ liệu ----------
    async function load(force) {
        const res = await loadCached("getDashboard", force ? { forceRefresh: true } : {}, (data) => {
            users = data.users || [];
            activities = data.activities || [];
            renderStats(data);
        });
        if (!res || !res.success) toast("Không thể tải dữ liệu: " + ((res && res.msg) || "Lỗi không xác định"), "err");
    }

    // ---------- Bảng trượt ----------
    const tpl = (id) => $(id).content.cloneNode(true);
    const avatarSrc = (id) => `avatars/avatar/${encodeURIComponent(id || "default")}.jpg`;
    const FALLBACK = () => TLN.FALLBACK_AVATAR || "avatars/default.png";

    function openMembers() {
        const sh = ui().openSheet(tpl("membersTpl"));
        const box = sh.querySelector("#membersContainerList"), q = sh.querySelector("#memberSearch");
        const draw = () => {
            const kw = q.value.trim().toLowerCase();
            const rows = users.filter((u) => !kw || String(u.name).toLowerCase().includes(kw) || String(u.id).toLowerCase().includes(kw));
            box.innerHTML = rows.length ? rows.map((u) =>
                `<div class="row"><img class="avatar-s" src="${avatarSrc(u.id)}" loading="lazy" alt="">` +
                `<div class="grow"><div class="title">${esc(u.name || "Không tên")}</div><div class="sub">${esc(u.id)} · ${Math.round(parseNum(u.points))}đ</div></div></div>`
            ).join("") : '<div class="empty">Không tìm thấy thành viên</div>';
            box.querySelectorAll("img").forEach((im) => { im.onerror = () => { im.onerror = null; im.src = FALLBACK(); }; });
        };
        q.addEventListener("input", draw); draw();
    }

    // Gửi form chung: kiểm tra → gọi API → toast → tải lại
    async function submitForm(btn, busy, action, payload, okClose = true) {
        const old = btn.textContent;
        btn.disabled = true; btn.textContent = busy;
        try {
            const res = await callSystemAPI(action, payload, 0);
            if (res && res.success) {
                toast(res.msg || "Thành công");
                if (okClose) ui().closeSheet();
                await load(true);
                return true;
            }
            toast((res && res.msg) || "Có lỗi xảy ra", "err");
        } catch (err) {
            console.error(err);
            toast("Lỗi kết nối đến máy chủ, vui lòng thử lại!", "err");
        } finally { btn.disabled = false; btn.textContent = old; }
        return false;
    }

    function openAdd() {
        const sh = ui().openSheet(tpl("addTpl"));
        sh.querySelector("#addMemberForm").addEventListener("submit", (e) => {
            e.preventDefault();
            const name = sh.querySelector("#addName").value.trim(), pin = sh.querySelector("#addPin").value.trim(), role = sh.querySelector("#addRole").value;
            if (!name || !pin) return toast("Vui lòng điền đầy đủ thông tin!", "err");
            if (!/^\d{4,6}$/.test(pin)) return toast("Mã PIN phải là 4 đến 6 chữ số!", "err");
            submitForm(e.submitter || e.target.querySelector("button[type=submit]"), "Đang xử lý...", "addMember", { name, pin, role });
        });
    }

    function openPin() {
        const sh = ui().openSheet(tpl("pinTpl"));
        sh.querySelector("#resetUserSelect").innerHTML = '<option value="">-- Chọn thành viên --</option>' +
            users.map((u) => `<option value="${esc(u.id)}">${esc(u.name)} (${esc(u.id)})</option>`).join("");
        sh.querySelector("#resetPinForm").addEventListener("submit", (e) => {
            e.preventDefault();
            const userId = sh.querySelector("#resetUserSelect").value, newPin = sh.querySelector("#resetNewPin").value.trim();
            if (!userId || !newPin) return toast("Vui lòng chọn thành viên và nhập PIN mới!", "err");
            if (!/^\d{4,6}$/.test(newPin)) return toast("Mã PIN mới phải là 4 đến 6 chữ số!", "err");
            submitForm(e.target.querySelector("button[type=submit]"), "Đang cập nhật...", "resetPin", { userId, newPin });
        });
    }

    function openActivities() {
        const sh = ui().openSheet(tpl("actListTpl"));
        const box = sh.querySelector("#actListBox"), q = sh.querySelector("#actSearch");
        let shown = 40;
        const draw = () => {
            const kw = q.value.trim().toLowerCase();
            const rows = activities.filter((a) => !kw || String(a.name).toLowerCase().includes(kw) || String(a.userId).toLowerCase().includes(kw));
            if (!rows.length) { box.innerHTML = '<div class="empty">Không có thành tích phù hợp</div>'; return; }
            box.innerHTML = rows.slice(0, shown).map((a, i) => {
                const parts = [parseNum(a.swim) > 0 ? `🏊 ${parseNum(a.swim)}m` : "", parseNum(a.bike) > 0 ? `🚴 ${parseNum(a.bike)}km` : "", parseNum(a.run) > 0 ? `🏃 ${parseNum(a.run)}km` : ""].filter(Boolean).join("  ") || "Không có số liệu";
                return `<div class="row"><div class="grow"><div class="title">${esc(a.name || a.userId)}</div>` +
                    `<div class="sub">${esc(fmtDateTime(a.date))}<br>${esc(parts)}</div></div>` +
                    `<button type="button" class="btn ghost sm edit-btn" data-row="${esc(a.row)}">Sửa</button></div>`;
            }).join("") + (rows.length > shown ? '<button type="button" class="btn ghost more" data-more>Xem thêm</button>' : "");
        };
        q.addEventListener("input", () => { shown = 40; draw(); });
        box.addEventListener("click", (e) => {
            if (e.target.closest("[data-more]")) { shown += 40; draw(); return; }
            const b = e.target.closest("[data-row]");
            if (!b) return;
            const act = activities.find((a) => String(a.row) === b.dataset.row);
            if (act) openEdit(act);
        });
        draw();
    }

    function openEdit(act) {
        const sh = ui().openSheet(tpl("editTpl"));
        const q = (id) => sh.querySelector("#" + id);
        q("editWho").textContent = `${act.name || act.userId} · ${fmtDateTime(act.date)}`;
        q("editSwim").value = parseNum(act.swim) || 0;
        q("editBike").value = parseNum(act.bike) || 0;
        q("editRun").value = parseNum(act.run) || 0;
        q("editBack").addEventListener("click", openActivities);
        q("editActivityForm").addEventListener("submit", async (e) => {
            e.preventDefault();
            const ok = await submitForm(e.target.querySelector("button[type=submit]"), "Đang cập nhật...", "editActivity", {
                rowIndex: act.row, userId: act.userId,
                swim: parseNum(q("editSwim").value), bike: parseNum(q("editBike").value), run: parseNum(q("editRun").value)
            }, false);
            if (ok) openActivities();
        });
    }

    // ---------- Khởi động ----------
    document.addEventListener("DOMContentLoaded", () => {
        const admin = getAdmin();
        if (!admin) {
            localStorage.removeItem("triathlon_user");
            location.replace("index.html");
            return;
        }
        renderProfile(admin);
        $("logoutBtn").addEventListener("click", () => TLN.logout());
        document.querySelector(".manage").addEventListener("click", (e) => {
            const b = e.target.closest("[data-act]");
            if (!b) return;
            ({ members: openMembers, add: openAdd, pin: openPin, activities: openActivities })[b.dataset.act]();
        });
        load(false);
    });
})();
