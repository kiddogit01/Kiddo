/* ============================================================
   キKiddoシ — ad-sidebars.js
   Bannières latérales AdSterra 160x600 (gauche & droite) sur PC.
   - Affichées uniquement sur grands écrans (>= 1240x640 px) pour
     ne jamais toucher ni masquer le contenu central ni le mobile.
   - Chaque bannière tourne dans son propre iframe isolé afin
     d'éviter toute collision sur la variable globale atOptions.
   - La bannière droite est légèrement abaissée pour laisser
     la place à la Social Bar en haut à droite.
============================================================ */
(function () {
    'use strict';

    var AD_KEY    = '84fa10bb2797af519d50d66a72a4e6b5';
    var AD_SRC    = 'https://bauval.org/22/84fa10bb2797af519d50d66a72a4e6b5';
    var AD_W      = 160;
    var AD_H      = 600;
    var MQL_QUERY = '(min-width: 1240px) and (min-height: 640px)';

    var mounted = false;

    function detectContentHalfWidth() {
        var el = document.querySelector('.page') || document.getElementById('game-container') || document.querySelector('.ks-inner');
        if (el) {
            var w = el.getBoundingClientRect().width;
            if (w > 400 && w < 1100) return Math.round(w / 2);
        }
        return 440;
    }

    function injectStyles() {
        if (document.getElementById('kiddo-side-slot-css')) return;
        var st = document.createElement('style');
        st.id = 'kiddo-side-slot-css';
        st.textContent =
            '.kiddo-side-slot{' +
                'position:fixed;' +
                'z-index:40;' +
                'width:160px;' +
                'height:600px;' +
                'border-radius:16px;' +
                'overflow:hidden;' +
                'background:rgba(255,255,255,0.55);' +
                'border:1px solid rgba(214,230,247,0.92);' +
                'box-shadow:0 10px 28px rgba(14,42,74,0.10);' +
                'backdrop-filter:blur(10px);' +
                '-webkit-backdrop-filter:blur(10px);' +
            '}' +
            '.kiddo-side-slot--left{' +
                'left:max(12px,calc((50vw - var(--kiddo-side-half,440px) - 160px) / 2));' +
                'top:max(16px,calc(50vh - 300px));' +
            '}' +
            '.kiddo-side-slot--right{' +
                'right:max(12px,calc((50vw - var(--kiddo-side-half,440px) - 160px) / 2));' +
                'top:clamp(16px,calc(50vh - 240px),calc(100vh - 616px));' +
            '}' +
            '.kiddo-side-slot iframe{' +
                'display:block;' +
                'width:160px;' +
                'height:600px;' +
                'border:0;' +
                'background:transparent;' +
            '}' +
            '@media (max-width:1239px),(max-height:639px){' +
                '.kiddo-side-slot{display:none!important;}' +
            '}';
        document.head.appendChild(st);
    }

    function createBannerSlot(side) {
        var wrap = document.createElement('aside');
        wrap.className = 'kiddo-side-slot kiddo-side-slot--' + side;
        wrap.setAttribute('aria-label', 'Publicité latérale ' + (side === 'left' ? 'gauche' : 'droite'));

        var iframe = document.createElement('iframe');
        iframe.width = String(AD_W);
        iframe.height = String(AD_H);
        iframe.scrolling = 'no';
        iframe.setAttribute('frameborder', '0');
        iframe.setAttribute('title', 'Publicité');
        wrap.appendChild(iframe);
        document.body.appendChild(wrap);

        try {
            var doc = iframe.contentWindow.document;
            doc.open();
            doc.write(
                '<!DOCTYPE html><html><head><meta charset="utf-8">' +
                '<style>html,body{margin:0;padding:0;overflow:hidden;background:transparent;}</style>' +
                '</head><body>' +
                '<script>atOptions=' + JSON.stringify({
                    key: AD_KEY,
                    format: 'iframe',
                    height: AD_H,
                    width: AD_W,
                    params: {}
                }) + ';<\/script>' +
                '<script data-cfasync="false" src="' + AD_SRC + '"><\/script>' +
                '</body></html>'
            );
            doc.close();
        } catch (e) {}
    }

    function updateHalfVar() {
        document.documentElement.style.setProperty('--kiddo-side-half', detectContentHalfWidth() + 'px');
    }

    function mountIfWide() {
        if (mounted || !document.body) return;
        if (!window.matchMedia || !window.matchMedia(MQL_QUERY).matches) return;
        mounted = true;
        injectStyles();
        updateHalfVar();
        createBannerSlot('left');
        createBannerSlot('right');
    }

    function init() {
        if (!window.matchMedia) return;
        var mql = window.matchMedia(MQL_QUERY);
        mountIfWide();
        window.addEventListener('resize', function () {
            if (mounted) updateHalfVar();
            else mountIfWide();
        }, { passive: true });
        if (mql.addEventListener) mql.addEventListener('change', mountIfWide);
        else if (mql.addListener) mql.addListener(mountIfWide);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
