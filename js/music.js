/* Nhạc nền liền mạch: app chạy trong khung app.html (giữ <audio> sống khi chuyển trang).
   - Trang thường mở trực tiếp → tự chuyển vào app.html.
   - Trang trong khung → dùng bộ phát của khung cha.
   Thêm ?noshell vào địa chỉ để tắt cơ chế khung (gỡ lỗi). */
(function () {
"use strict";
window.TLN = window.TLN || {};
if (TLN.music) return;
const DIR = "music/", DEFAULT_FILE = "nhacnen0.mp3", VOL = 0.4;
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const isShell = document.documentElement.hasAttribute("data-shell");
const framed = window.top !== window.self;

/* Danh sách bài: music/playlist.json (["a.mp3", {"file":"b.mp3","name":"Tên hiển thị"}]); không có thì dò nhacnen0..9.mp3 */
let _tracks = null;
const pretty = (f) => f.replace(/\.mp3$/i, "").replace(/[_-]+/g, " ");
function loadTracks() {
    if (_tracks) return _tracks;
    _tracks = fetch(DIR + "playlist.json", { cache: "no-cache" }).then((r) => { if (!r.ok) throw 0; return r.json(); })
        .then((j) => (Array.isArray(j) ? j : j.tracks || []).map((x) => typeof x === "string" ? { file: x, name: pretty(x) } : { file: x.file, name: x.name || pretty(x.file) }).filter((x) => x.file))
        .catch(() => Promise.all(Array.from({ length: 10 }, (_, i) => `nhacnen${i}.mp3`).map((f) =>
            fetch(DIR + f, { method: "HEAD" }).then((r) => (r.ok ? { file: f, name: "Nhạc nền " + (+f.match(/\d+/)[0] + 1) } : null)).catch(() => null)
        )).then((l) => l.filter(Boolean)));
    return _tracks;
}

function engine() {
    let on = ls.get("tln_music") !== "off";
    let track = ls.get("tln_music_track") || DEFAULT_FILE;
    let random = ls.get("tln_music_random") === "on";   // mở app là nghe bài ngẫu nhiên, hết bài thì sang bài ngẫu nhiên khác
    const a = new Audio(); a.src = DIR + encodeURIComponent(track); a.loop = true; a.preload = "auto"; a.volume = VOL;
    a.loop = !random;
    const pos = random ? 0 : (+ls.get("tln_music_pos") || 0);
    a.addEventListener("loadedmetadata", () => { try { if (pos > 0 && pos < a.duration - 1) a.currentTime = pos; } catch (e) {} }, { once: true });
    let armed = false;
    function pickRandom(now) {
        loadTracks().then((list) => {
            const others = list.filter((t) => t.file !== track);
            const t = (others.length ? others : list)[Math.floor(Math.random() * (others.length || list.length))];
            if (!t) return;
            track = t.file; a.src = DIR + encodeURIComponent(t.file); a.load();
            if (on || now) play();
        }).catch(() => {});
    }
    a.addEventListener("ended", () => { if (random) { pickRandom(); return; } try { a.currentTime = 0; } catch (e) {} if (on) play(); });   // phòng khi loop không chạy (một số trình duyệt)
    a.addEventListener("error", () => { if (on) setTimeout(() => { a.load(); play(); }, 3000); });   // lỗi tải → thử lại
    const play = () => { if (!on || document.hidden) return; const p = a.play(); if (p && p.catch) p.catch(arm); };
    function arm() {
        if (armed) return; armed = true;
        const go = () => { armed = false; ["pointerdown", "keydown", "touchend"].forEach(e => removeEventListener(e, go, true)); play(); };
        ["pointerdown", "keydown", "touchend"].forEach(e => addEventListener(e, go, true));
    }
    const save = () => { if (a.currentTime) ls.set("tln_music_pos", String(a.currentTime)); };
    setInterval(save, 2000); addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", () => { if (document.hidden) { save(); a.pause(); } else play(); });
    if (random) pickRandom(); else play();
    return {
        get on() { return on; },
        set(v) { on = !!v; ls.set("tln_music", on ? "on" : "off"); if (on) play(); else a.pause(); },
        toggle() { this.set(!on); return on; },
        kick: play,                                  // trang con gọi khi người dùng chạm lần đầu
        get track() { return track; },
        get random() { return random; },
        setRandom(v) {
            random = !!v; ls.set("tln_music_random", random ? "on" : "off"); a.loop = !random;
            if (random) pickRandom();
        },
        tracks: loadTracks,
        setTrack(file) {
            if (!file || file === track) return;
            track = file; if (!random) ls.set("tln_music_track", file); ls.set("tln_music_pos", "0");
            a.src = DIR + encodeURIComponent(file); a.load(); if (on) play();
        }
    };
}

if (isShell) { TLN.music = engine(); return; }

if (!framed) {
    // Mở trực tiếp một trang → đưa vào khung để nhạc không bị ngắt khi chuyển trang
    if (!/[?&]noshell\b/.test(location.search)) {
        const file = (location.pathname.split("/").pop() || "index.html") + location.search + location.hash;
        location.replace("app.html#" + file);
        return;
    }
    TLN.music = engine();                            // ?noshell: tự phát ngay trong trang
    return;
}

// Trang con trong khung: dùng bộ phát của khung cha
let host = null;
try { host = window.parent.TLN && window.parent.TLN.music; } catch (e) {}
if (!host) { TLN.music = engine(); return; }
TLN.music = {
    get on() { return host.on; },
    set(v) { host.set(v); },
    toggle() { return host.toggle(); },
    get track() { return host.track; },
    get random() { return host.random; },
    setRandom: (v) => host.setRandom(v),
    tracks: () => host.tracks(),
    setTrack: (f) => host.setTrack(f)
};
["pointerdown", "touchend", "keydown"].forEach(e => addEventListener(e, () => { if (host.on) host.kick(); }, { capture: true, passive: true }));
})();
