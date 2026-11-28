/**
 * Anti-AdBlock — キ𝗞𝗶𝗱𝗱𝗼シ
 * Détecte les bloqueurs de pub (extensions ET DNS type AdGuard/NextDNS)
 * et affiche une popup bloquante tant qu'ils sont actifs.
 *
 * Comment ça marche :
 * 1) "Bait div" — un faux bloc pub (classes ciblées par les filtres
 *    des extensions) est ajouté puis on vérifie s'il a été masqué.
 * 2) Chargement réel du script publicitaire Monetag — si AdGuard DNS
 *    (ou toute autre solution DNS) bloque le domaine, le <script>
 *    échoue au chargement (onerror) : c'est justement ce qui permet
 *    de détecter un blocage au niveau DNS, pas seulement au niveau
 *    du navigateur.
 * Les deux méthodes sont combinées pour couvrir un maximum de cas.
 */
(function () {
    'use strict';

    var AD_TEST_URL     = 'https://quge5.com/88/tag.min.js'; // même domaine que la pub Monetag du site
    var CHECK_DELAY_MS  = 400;    // délai avant la 1ère vérification (juste assez pour laisser les filtres s'appliquer)
    var RECHECK_MS      = 3000;   // nouvelle vérification périodique tant que c'est bloqué
    var SCRIPT_TIMEOUT  = 1800;   // au-delà, on considère que ça a échoué (marge gardée pour la 4G lente)
    var RELOAD_KEY       = 'aab_auto_reload_at';
    var RELOAD_COOLDOWN  = 4000;  // évite les boucles de rechargement
    var wasBlocked       = false; // état précédent, pour détecter la transition bloqué → débloqué

    function canAutoReload() {
        try {
            var last = sessionStorage.getItem(RELOAD_KEY);
            if (!last) return true;
            return (Date.now() - parseInt(last, 10)) > RELOAD_COOLDOWN;
        } catch (e) { return true; }
    }
    function markAutoReload() {
        try { sessionStorage.setItem(RELOAD_KEY, String(Date.now())); } catch (e) {}
    }

    function injectStyle() {
        if (document.getElementById('aab-style')) return;
        var style = document.createElement('style');
        style.id = 'aab-style';
        style.textContent =
            'html.aab-locked,body.aab-locked{overflow:hidden!important;overscroll-behavior:none;}' +
            '#aab-overlay{position:fixed;inset:0;z-index:2147483647;' +
            'background:rgba(14,42,74,0.48);backdrop-filter:blur(8px);' +
            '-webkit-backdrop-filter:blur(8px);overscroll-behavior:contain;display:flex;align-items:center;' +
            'justify-content:center;padding:20px;font-family:Poppins,Arial,sans-serif;}' +
            '#aab-box{max-width:390px;width:100%;text-align:center;background:#ffffff;' +
            'border:1px solid #d6e6f7;border-radius:22px;padding:28px 22px 24px;' +
            'box-shadow:0 20px 50px rgba(14,42,74,0.22);color:#0e2a4a;}' +
            '#aab-box .aab-icon{width:64px;height:64px;margin:0 auto 14px;border-radius:18px;' +
            'background:#fff3f3;border:1px solid #fad2d2;display:flex;align-items:center;justify-content:center;color:#e03131;}' +
            '#aab-box h2{font-size:1.05rem;margin:0 0 10px;font-weight:700;color:#0e2a4a;}' +
            '#aab-box p{font-size:0.82rem;color:#5b7a9d;line-height:1.6;margin:0 0 16px;}' +
            '#aab-voice{display:flex;align-items:center;gap:12px;background:#f4f9ff;border:1px solid #d6e6f7;' +
            'border-radius:16px;padding:11px 14px;margin-bottom:18px;text-align:left;}' +
            '#aab-play{width:40px;height:40px;border-radius:50%;border:none;flex-shrink:0;' +
            'background:linear-gradient(135deg,#0a84ff,#0066d6);color:#ffffff;cursor:pointer;' +
            'display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(10,132,255,0.25);}' +
            '#aab-play:active{transform:scale(0.95);}' +
            '.aab-vtrack{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px;}' +
            '.aab-vbars{display:flex;align-items:center;gap:3px;height:22px;cursor:pointer;}' +
            '.aab-vbars span{flex:1;border-radius:999px;background:#bfdcf9;transition:background 0.15s ease;}' +
            '.aab-vbars span.played{background:#0a84ff;}' +
            '#aab-voice.playing .aab-vbars span{animation:aabWave 0.9s ease-in-out infinite alternate;}' +
            '#aab-voice.playing .aab-vbars span:nth-child(odd){animation-delay:0.18s;}' +
            '#aab-voice.playing .aab-vbars span:nth-child(3n){animation-delay:0.35s;}' +
            '@keyframes aabWave{from{transform:scaleY(0.72);}to{transform:scaleY(1.12);}}' +
            '.aab-vmeta{display:flex;justify-content:space-between;font-size:0.7rem;font-weight:600;color:#5b7a9d;}' +
            '#aab-retry{width:100%;background:linear-gradient(135deg,#0a84ff,#0066d6);border:none;' +
            'color:#ffffff;font-weight:700;padding:13px 24px;border-radius:13px;' +
            'cursor:pointer;font-size:0.9rem;font-family:inherit;box-shadow:0 6px 18px rgba(10,132,255,0.25);}' +
            '#aab-retry:hover{filter:brightness(1.06);}' +
            '#aab-retry:active{transform:scale(0.98);}';
        document.head.appendChild(style);
    }

    var PLAY_SVG  = '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M4 2.5v11l9-5.5-9-5.5z"/></svg>';
    var PAUSE_SVG = '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M3 2.5h3.5v11H3v-11zm6.5 0H13v11H9.5v-11z"/></svg>';
    var WARN_SVG  = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';

    function fmtTime(sec) {
        var s = Math.max(0, Math.floor(sec || 0));
        return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
    }

    function showOverlay() {
        injectStyle();
        if (document.getElementById('aab-overlay')) return;
        var heights = [35, 60, 45, 85, 55, 95, 70, 40, 80, 100, 65, 50, 90, 60, 75, 45, 85, 55, 70, 40, 65, 50];
        var barsHtml = '';
        for (var i = 0; i < heights.length; i++) {
            barsHtml += '<span style="height:' + heights[i] + '%"></span>';
        }

        var overlay = document.createElement('div');
        overlay.id = 'aab-overlay';
        overlay.innerHTML =
            '<div id="aab-box">' +
                '<div class="aab-icon">' + WARN_SVG + '</div>' +
                '<h2>Chargement du site impossible</h2>' +
                '<p>Vérifie si tu n\'as pas de <strong>DNS</strong> activé (comme AdGuard DNS) ou de <strong>VPN</strong>. ' +
                'Désactive-les le temps de naviguer sur le site, tu pourras les réactiver ensuite. ' +
                'Si rien n\'est activé, vérifie ta connexion internet puis clique sur Actualiser.</p>' +
                '<div id="aab-voice">' +
                    '<button type="button" id="aab-play" aria-label="Écouter le message vocal">' + PLAY_SVG + '</button>' +
                    '<div class="aab-vtrack">' +
                        '<div class="aab-vbars" id="aab-vbars">' + barsHtml + '</div>' +
                        '<div class="aab-vmeta"><span>Message vocal</span><span id="aab-vtimer">0:00</span></div>' +
                    '</div>' +
                '</div>' +
                '<button id="aab-retry">Actualiser</button>' +
            '</div>';
        document.body.appendChild(overlay);
        document.documentElement.classList.add('aab-locked');
        document.body.classList.add('aab-locked');

        overlay.addEventListener('touchmove', function (e) {
            var box = e.target.closest && e.target.closest('#aab-box');
            if (!box || box.scrollHeight <= box.clientHeight) e.preventDefault();
        }, { passive: false });

        var audio = document.createElement('audio');
        audio.id = 'aab-audio';
        audio.preload = 'auto';
        audio.src = 'audio/anti-ads.mp3';
        overlay.appendChild(audio);

        var voiceBox = document.getElementById('aab-voice');
        var playBtn  = document.getElementById('aab-play');
        var vBars    = document.getElementById('aab-vbars');
        var vTimer   = document.getElementById('aab-vtimer');

        function syncVoice() {
            var playing = !audio.paused && !audio.ended;
            voiceBox.classList.toggle('playing', playing);
            playBtn.innerHTML = playing ? PAUSE_SVG : PLAY_SVG;
            var dur = audio.duration || 0;
            var cur = audio.currentTime || 0;
            var ratio = dur > 0 ? cur / dur : 0;
            var spans = vBars.querySelectorAll('span');
            var active = Math.round(ratio * spans.length);
            for (var j = 0; j < spans.length; j++) {
                spans[j].classList.toggle('played', j < active);
            }
            if (dur > 0) {
                vTimer.textContent = (playing || cur > 0) ? (fmtTime(cur) + ' / ' + fmtTime(dur)) : fmtTime(dur);
            }
        }

        audio.addEventListener('loadedmetadata', syncVoice);
        audio.addEventListener('timeupdate', syncVoice);
        audio.addEventListener('play', syncVoice);
        audio.addEventListener('pause', syncVoice);
        audio.addEventListener('ended', function () { audio.currentTime = 0; syncVoice(); });

        playBtn.addEventListener('click', function () {
            if (audio.paused || audio.ended) audio.play().catch(function () {});
            else audio.pause();
        });
        vBars.addEventListener('click', function (e) {
            if (!audio.duration) return;
            var rect = vBars.getBoundingClientRect();
            var r = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            audio.currentTime = r * audio.duration;
        });

        // Tente la lecture automatique (et si bloquée au 1er chargement, le bouton Play reste prêt)
        audio.play().catch(function () {});

        document.getElementById('aab-retry').addEventListener('click', function () {
            window.location.reload();
        });
    }

    function hideOverlay() {
        var overlay = document.getElementById('aab-overlay');
        if (overlay) {
            var a = overlay.querySelector('#aab-audio');
            if (a) a.pause();
            overlay.remove();
        }
        document.documentElement.classList.remove('aab-locked');
        document.body.classList.remove('aab-locked');
    }

    // Méthode 1 — bait div (attrape la plupart des extensions)
    function detectViaBait(callback) {
        var bait = document.createElement('div');
        bait.className = 'ads ad ad-banner adsbox doubleclick ad-placement adbadge ' +
                          'pub_300x250 pub_728x90 text-ad textAd text_ad adsbygoogle';
        bait.style.cssText = 'position:absolute!important;top:-9999px!important;' +
                              'left:-9999px!important;width:1px!important;height:1px!important;';
        document.body.appendChild(bait);
        setTimeout(function () {
            var blocked = !bait.offsetParent ||
                          bait.offsetHeight === 0 ||
                          getComputedStyle(bait).display === 'none' ||
                          getComputedStyle(bait).visibility === 'hidden';
            bait.remove();
            callback(blocked);
        }, 100);
    }

    // Méthode 2 — sonde réseau vers le domaine de la pub (détecte aussi les blocages DNS type AdGuard).
    // On utilise fetch() : rien n'est exécuté ni ajouté à la page. (Avant, un nouveau <script> Monetag
    // était injecté toutes les 3 s sans jamais être retiré → des dizaines de copies, des clics
    // détournés en boucle et des requêtes inutiles vers Monetag.)
    function detectViaScriptLoad(callback) {
        var settled = false;
        var ctrl = ('AbortController' in window) ? new AbortController() : null;
        var timer = setTimeout(function () {
            if (settled) return;
            settled = true;
            if (ctrl) { try { ctrl.abort(); } catch (e) {} }
            callback(true);
        }, SCRIPT_TIMEOUT);

        function done(blocked) {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            callback(blocked);
        }
        try {
            fetch(AD_TEST_URL + '?_=' + Date.now(), {
                method: 'GET', mode: 'no-cors', cache: 'no-store', credentials: 'omit',
                signal: ctrl ? ctrl.signal : undefined
            }).then(function () { done(false); }, function () { done(true); });
        } catch (e) { done(false); }
    }

    var recheckTimer = null;
    var lastRun = 0;

    function runCheck() {
        clearTimeout(recheckTimer);
        lastRun = Date.now();
        detectViaBait(function (baitBlocked) {
            detectViaScriptLoad(function (scriptBlocked) {
                var blocked = baitBlocked || scriptBlocked;

                if (blocked) {
                    wasBlocked = true;
                    showOverlay();
                    // Tant que c'est bloqué on revérifie, pour recharger dès que le bloqueur est coupé
                    recheckTimer = setTimeout(runCheck, RECHECK_MS);
                    return;
                }

                if (wasBlocked && canAutoReload()) {
                    // Le bloqueur vient d'être désactivé : le script pub chargé dans le <head> a
                    // échoué et ne réessaiera pas tout seul → on recharge la page.
                    markAutoReload();
                    window.location.reload();
                    return;
                }

                // Pas de blocage : on s'arrête là (plus de vérification permanente en arrière-plan)
                wasBlocked = false;
                hideOverlay();
            });
        });
    }

    function start() {
        setTimeout(runCheck, CHECK_DELAY_MS);
        // Au retour sur l'onglet (ex. après avoir désactivé le bloqueur), une nouvelle vérification
        document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'visible' && Date.now() - lastRun > 30000) runCheck();
        });
    }

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        start();
    } else {
        document.addEventListener('DOMContentLoaded', start);
    }
})();
