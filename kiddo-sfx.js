/* ============================================================
   キ𝗞𝗶𝗱𝗱𝗼シ — kiddo-sfx.js (v3)
   1) Effets sonores tactiles modernes (audio/sfx-*.mp3), préchargés
      en mémoire Web Audio API (0 ms) + repli HTMLAudio instantané
   2) Préchargement intelligent des pages internes au survol / toucher
============================================================ */
(function () {
    'use strict';

    var FILES = {
        tab:   { src: 'audio/sfx-tab.mp3?v=3',   vol: 0.90 },
        click: { src: 'audio/sfx-click.mp3?v=3', vol: 0.92 },
        back:  { src: 'audio/sfx-back.mp3?v=3',  vol: 0.88 },
        ready: { src: 'audio/sfx-ready.mp3?v=3', vol: 0.90 }
    };

    var Ctx = window.AudioContext || window.webkitAudioContext;
    var ctx = null;
    var buffers = {};
    var loading = {};
    var audioPool = {};

    function getCtx() {
        if (!Ctx) return null;
        if (!ctx) {
            try { ctx = new Ctx(); } catch (e) { return null; }
        }
        return ctx;
    }

    function loadBuffer(name) {
        if (buffers[name] || loading[name] || !window.fetch) return;
        var c = getCtx();
        if (!c) return;
        loading[name] = true;
        fetch(FILES[name].src)
            .then(function (r) { return r.ok ? r.arrayBuffer() : null; })
            .then(function (ab) {
                if (!ab || !c) return;
                return c.decodeAudioData(ab);
            })
            .then(function (decoded) {
                if (decoded) buffers[name] = decoded;
            })
            .catch(function () {});
    }

    function getAudioEl(name) {
        if (!audioPool[name]) {
            var a = new Audio(FILES[name].src);
            a.preload = 'auto';
            a.volume = FILES[name].vol;
            audioPool[name] = a;
        }
        return audioPool[name];
    }

    function preloadAll() {
        Object.keys(FILES).forEach(function (name) {
            getAudioEl(name);
            loadBuffer(name);
        });
    }

    function unlock() {
        var c = getCtx();
        if (c && c.state === 'suspended') {
            try { c.resume().catch(function () {}); } catch (e) {}
        }
        preloadAll();
        if (c && c.state === 'running') {
            document.removeEventListener('pointerdown', unlock, true);
            document.removeEventListener('touchstart', unlock, true);
            document.removeEventListener('keydown', unlock, true);
        }
    }
    document.addEventListener('pointerdown', unlock, true);
    document.addEventListener('touchstart', unlock, true);
    document.addEventListener('keydown', unlock, true);

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        setTimeout(preloadAll, 60);
    } else {
        document.addEventListener('DOMContentLoaded', preloadAll, { once: true });
    }

    function play(name) {
        var cfg = FILES[name];
        if (!cfg) return;

        var c = getCtx();
        if (c && c.state === 'suspended') {
            try { c.resume().catch(function () {}); } catch (e) {}
        }

        if (c && c.state === 'running' && buffers[name]) {
            try {
                var src = c.createBufferSource();
                src.buffer = buffers[name];
                var gain = c.createGain();
                gain.gain.value = cfg.vol;
                src.connect(gain);
                gain.connect(c.destination);
                src.start(0);
                return;
            } catch (e) {}
        }

        try {
            var base = getAudioEl(name);
            var inst = base.paused ? base : base.cloneNode(true);
            inst.volume = cfg.vol;
            inst.currentTime = 0;
            var p = inst.play();
            if (p && typeof p.catch === 'function') p.catch(function () {});
            loadBuffer(name);
        } catch (e) {}
    }

    window.kiddoSfx = {
        tab:   function () { play('tab'); },
        click: function () { play('click'); },
        back:  function () { play('back'); },
        ready: function () { play('ready'); }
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
