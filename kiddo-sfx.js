/* ============================================================
   キ𝗞𝗶𝗱𝗱𝗼シ — kiddo-sfx.js
   1) Effets sonores instantanés (0 ms, Web Audio API, zéro requête réseau)
   2) Préchargement intelligent des pages internes au survol / toucher
============================================================ */
(function () {
    'use strict';

    var Ctx = window.AudioContext || window.webkitAudioContext;
    var ctx = null;

    function getCtx() {
        if (!Ctx) return null;
        if (!ctx) {
            try { ctx = new Ctx(); } catch (e) { return null; }
        }
        if (ctx.state === 'suspended') {
            try { ctx.resume(); } catch (e) {}
        }
        return ctx;
    }

    function unlock() {
        var c = getCtx();
        if (c && c.state === 'running') {
            document.removeEventListener('pointerdown', unlock, true);
            document.removeEventListener('touchstart', unlock, true);
            document.removeEventListener('keydown', unlock, true);
        }
    }
    document.addEventListener('pointerdown', unlock, true);
    document.addEventListener('touchstart', unlock, true);
    document.addEventListener('keydown', unlock, true);

    function playTone(f0, f1, dur, type, peak, delay) {
        var c = getCtx();
        if (!c || c.state === 'closed') return;
        try {
            var now = c.currentTime + (delay || 0);
            var osc = c.createOscillator();
            var gain = c.createGain();
            osc.type = type || 'sine';
            osc.frequency.setValueAtTime(f0, now);
            if (f1 && f1 !== f0) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
            }
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(peak || 0.07, now + 0.008);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
            osc.connect(gain);
            gain.connect(c.destination);
            osc.start(now);
            osc.stop(now + dur + 0.015);
        } catch (e) {}
    }

    window.kiddoSfx = {
        tab: function () {
            playTone(460, 640, 0.055, 'sine', 0.075, 0);
            playTone(920, 1180, 0.035, 'sine', 0.02, 0.005);
        },
        click: function () {
            playTone(580, 820, 0.042, 'triangle', 0.065, 0);
        },
        back: function () {
            playTone(520, 350, 0.055, 'sine', 0.06, 0);
        },
        ready: function () {
            playTone(587.33, 620, 0.10, 'sine', 0.065, 0);
            playTone(880, 900, 0.18, 'sine', 0.075, 0.075);
        },
        intro: function () {
            playTone(523.25, 523.25, 0.16, 'sine', 0.055, 0);
            playTone(783.99, 783.99, 0.20, 'sine', 0.05, 0.08);
            playTone(1046.5, 1046.5, 0.28, 'sine', 0.045, 0.16);
        }
    };

    /* Préchargement spéculatif au survol / toucher pour navigation instantanée */
    var prefetched = {};
    function prefetchUrl(url) {
        if (!url || prefetched[url]) return;
        try {
            var conn = navigator.connection;
            if (conn && (conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g')) return;
        } catch (e) {}
        prefetched[url] = true;
        var link = document.createElement('link');
        link.rel = 'prefetch';
        link.as = 'document';
        link.href = url;
        document.head.appendChild(link);
    }

    function onIntent(e) {
        var el = e.target && e.target.closest ? e.target.closest('a[href], #kiddo-services-btn') : null;
        if (!el) return;
        if (el.id === 'kiddo-services-btn') {
            prefetchUrl('Kiddo_Services.html');
            return;
        }
        var href = el.getAttribute('href');
        if (href && /\.html($|\?|#)/i.test(href) && !/^https?:/i.test(href)) {
            prefetchUrl(href);
        }
    }
    document.addEventListener('pointerenter', onIntent, { capture: true, passive: true });
    document.addEventListener('touchstart', onIntent, { capture: true, passive: true });
})();
