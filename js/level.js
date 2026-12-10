/* TRIATHLON LỤC NAM - XẾP HẠNG KIỂU LIÊN MINH HUYỀN THOẠI (level.js) — tính từ ĐIỂM IM tích lũy. */
(function () {
    "use strict";
    const T = (window.TLN = window.TLN || {});
    /* Bậc xếp hạng kiểu Liên Minh Huyền Thoại, tính từ điểm IM tích lũy.
       Mỗi bậc (đến Kim Cương) có 4 hạng IV → I; từ Cao Thủ trở lên không chia hạng.
       Rank tính trên điểm IM của WINDOW_DAYS ngày gần nhất nên phải tập đều mới giữ được rank.
       start = điểm bắt đầu của bậc, step = số điểm cho mỗi hạng. Muốn đổi độ khó chỉ cần sửa bảng này. */
    const WINDOW_DAYS = 90;   // chỉ tính điểm IM trong 90 ngày gần nhất → ngừng tập thì điểm cũ trôi ra khỏi cửa sổ và rank tụt dần
    const TIERS = [   // điểm IM trong WINDOW_DAYS ngày; bậc càng cao khoảng cách mỗi hạng càng lớn
        { key: "iron",        name: "Sắt",           color: "#8b8e94", start: 0,    step: 37.5 },
        { key: "bronze",      name: "Đồng",          color: "#c0764a", start: 150,  step: 50 },
        { key: "silver",      name: "Bạc",           color: "#b8c4d0", start: 350,  step: 62.5 },
        { key: "gold",        name: "Vàng",          color: "#f2c230", start: 600,  step: 75 },
        { key: "platinum",    name: "Bạch Kim",      color: "#3fc7c0", start: 900,  step: 87.5 },
        { key: "emerald",     name: "Lục Bảo",  color: "#2fbf71", start: 1250, step: 100 },
        { key: "diamond",     name: "Kim Cương",     color: "#5b8dff", start: 1650, step: 112.5 },
        { key: "master",      name: "Cao Thủ",       color: "#b05cf0", start: 2100 },
        { key: "grandmaster", name: "Đại Cao Thủ",   color: "#ef4c5b", start: 2700 },
        { key: "challenger",  name: "Thách Đấu",     color: "#4cc9f0", start: 3400 }
    ];
    const ROMAN = ["IV", "III", "II", "I"];
    const LADDER = [];   // từng nấc: bậc + hạng + điểm tối thiểu
    TIERS.forEach((t) => {
        if (t.step) ROMAN.forEach((r, d) => LADDER.push({ min: t.start + d * t.step, tier: t, div: r }));
        else LADDER.push({ min: t.start, tier: t, div: "" });
    });
    const labelOf = (n) => n.tier.name + (n.div ? " " + n.div : "");

    function level(points) {
        const p = Math.max(0, Number(points) || 0);
        let i = 0;
        while (i + 1 < LADDER.length && p >= LADDER[i + 1].min) i++;
        const cur = LADDER[i], next = LADDER[i + 1] || null;
        return {
            lv: i + 1, tier: cur.tier.key, tierName: cur.tier.name, color: cur.tier.color, div: cur.div,
            label: labelOf(cur), name: labelOf(cur), max: !next,
            pct: next ? Math.min(100, Math.floor(((p - cur.min) / (next.min - cur.min)) * 100)) : 100,
            toNext: next ? Math.max(1, Math.ceil(next.min - p)) : 0,
            nextLabel: next ? labelOf(next) : "", nextName: next ? labelOf(next) : ""
        };
    }

    /** Điểm IM trong cửa sổ WINDOW_DAYS ngày gần nhất của mọi thành viên, cùng công thức "điểm IM dự kiến" ở trang Cá nhân:
          tổng điểm nỗ lực = bơi(m)×0.008 + đạp(km)×0.6 + chạy(km)×1.4
          độ lệch = trung bình |tỷ trọng thực − chuẩn 30/45/25| của 3 môn (tính trên chính cửa sổ này)
          điểm IM = tổng điểm nỗ lực × (1 − độ lệch)
        Trả về Map(mã viết thường → { now, in7, eff, dev }); in7 = điểm IM nếu 7 ngày tới không tập thêm (dùng cảnh báo tụt hạng). */
    function imOf(s, b, r) {
        const t = s + b + r; if (!(t > 0)) return { eff: 0, dev: 0, im: 0 };
        const dev = (Math.abs(s / t - 0.30) + Math.abs(b / t - 0.45) + Math.abs(r / t - 0.25)) / 3;
        return { eff: t, dev, im: t * (1 - dev) };
    }
    function rankMap(res, nowDate) {
        const now = (nowDate || new Date()).getTime(), DAY = 86400000;
        const from = now - WINDOW_DAYS * DAY, from7 = now + 7 * DAY - WINDOW_DAYS * DAY;
        const n = (v) => { const x = Number(String(v == null ? "" : v).replace(",", ".")); return isFinite(x) ? x : 0; };
        const acc = new Map();
        ((res && res.activities) || []).forEach((a) => {
            const id = String(a.userId || a.id || "").trim().toLowerCase(), t = Date.parse(a.date);
            if (!id || !t || t <= from || t > now + DAY) return;
            const x = acc.get(id) || { a: [0, 0, 0], b: [0, 0, 0] };
            const v = [n(a.swim) * 0.008, n(a.bike) * 0.6, n(a.run) * 1.4];
            v.forEach((e, k) => { x.a[k] += e; if (t > from7) x.b[k] += e; });
            acc.set(id, x);
        });
        let users = res && res.users; if (users && !Array.isArray(users)) users = users.data;
        const out = new Map();
        (Array.isArray(users) ? users : []).forEach((u) => {
            const id = String(u.id || "").trim().toLowerCase(); if (!id) return;
            const x = acc.get(id) || { a: [0, 0, 0], b: [0, 0, 0] }, A = imOf(...x.a), B = imOf(...x.b);
            out.set(id, { now: A.im, in7: B.im, eff: A.eff, dev: A.dev });
        });
        return out;
    }
    /** Giữ tên cũ cho ranking/profile: Map(mã → điểm IM trong cửa sổ) */
    function lifetimeMap(res) { const m = new Map(); rankMap(res).forEach((v, k) => m.set(k, v.now)); return m; }

    /* Độ lệch giữa 3 môn và tỷ lệ 30/45/25: dưới 1% xuất sắc, dưới 5% đạt chuẩn; 5% – 50% chia thành các mức, từ 50% trở lên là rất lệch. */
    const BANDS = [
        { max: 1,  key: "great", label: "Xuất sắc",   note: "dưới 1%" },
        { max: 5,  key: "std",   label: "Đạt chuẩn",  note: "1% – 5%" },
        { max: 10, key: "near",  label: "Gần chuẩn",  note: "5% – 10%" },
        { max: 20, key: "mild",  label: "Hơi lệch",   note: "10% – 20%" },
        { max: 30, key: "off",   label: "Lệch",       note: "20% – 30%" },
        { max: 50, key: "far",   label: "Lệch nhiều", note: "30% – 50%" },
        { max: Infinity, key: "bad", label: "Rất lệch", note: "từ 50%" }
    ];
    function devBand(devPercent) {   // devPercent: 3.2 nghĩa là lệch 3,2%
        const d = Math.max(0, parseFloat(devPercent) || 0);
        return Object.assign({ dev: d }, BANDS.find((x) => d < x.max));
    }
    T.devBand = devBand; T.DEV_BANDS = BANDS;
    T.rankMap = rankMap;
    T.lifetimeMap = lifetimeMap;
    T.WINDOW_DAYS = WINDOW_DAYS;
    T.level = level;
    T.TIERS = TIERS;
})();
