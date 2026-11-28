/* ============================================================
   キ𝗞𝗶𝗱𝗱𝗼シ — kiddo-sfx.js (v2)
   1) Vrais effets sonores MP3 locaux (audio/sfx-*.mp3), préchargés
      en mémoire Web Audio API (0 ms) + repli HTMLAudio instantané
   2) Préchargement intelligent des pages internes au survol / toucher
============================================================ */
(function () {
    'use strict';

    var FILES = {
        tab:   { src: 'audio/sfx-tab.mp3?v=2',   vol: 0.90 },
        click: { src: 'audio/sfx-click.mp3?v=2', vol: 0.90 },
        back:  { src: 'audio/sfx-back.mp3?v=2',  vol: 0.90 },
        ready: { src: 'audio/sfx-ready.mp3?v=2', vol: 0.95 },
        intro: { src: 'audio/sfx-intro.mp3?v=2', vol: 0.85 }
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
        setTimeout(preloadAll, 80);
    } else {
        document.addEventListener('DOMContentLoaded', preloadAll, { once: true });
    }

    function playFallbackSynth(name) {
        var c = getCtx();
        if (!c || c.state !== 'running') return;
        try {
            var now = c.currentTime;
            var osc = c.createOscillator();
            var gain = c.createGain();
            var f0 = name === 'back' ? 660 : (name === 'ready' ? 880 : 620);
            var f1 = name === 'back' ? 320 : (name === 'ready' ? 1175 : 940);
            var dur = name === 'ready' ? 0.22 : 0.12;
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f0, now);
            osc.frequency.exponentialRampToValueAtTime(f1, now + dur);
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(0.45, now + 0.006);
            gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
            osc.connect(gain);
            gain.connect(c.destination);
            osc.start(now);
            osc.stop(now + dur + 0.02);
        } catch (e) {}
    }

    function play(name) {
        var cfg = FILES[name];
        if (!cfg) return;

        var c = getCtx();
        if (c && c.state === 'suspended') {
            try { c.resume().catch(function () {}); } catch (e) {}
        }

        /* 1) Chemin principal ultra rapide : Web Audio AudioBuffer déjà décodé */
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

        /* 2) Chemin immédiat au premier clic ou si AudioBuffer charge encore : HTMLAudio */
        try {
            var base = getAudioEl(name);
            var inst = base.paused ? base : base.cloneNode(true);
            inst.volume = cfg.vol;
            inst.currentTime = 0;
            var p = inst.play();
            if (p && typeof p.catch === 'function') {
                p.catch(function () { playFallbackSynth(name); });
            }
            loadBuffer(name);
            return;
        } catch (e) {}

        playFallbackSynth(name);
    }

    window.kiddoSfx = {
        tab:   function () { play('tab'); },
        click: function () { play('click'); },
        back:  function () { play('back'); },
        ready: function () { play('ready'); },
        intro: function () { play('intro'); }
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
