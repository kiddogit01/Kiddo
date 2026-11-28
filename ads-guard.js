/* ============================================================
   キKiddoシ — ads-guard.js
   Garde-fou des pubs "au clic" (Monetag).
   À charger EN PREMIER dans le <head>, avant les scripts de pub.

   Ce qu'il règle :
   1) Un tap sur un lien / une carte / le bouton retour n'ouvre
      JAMAIS de pub : la navigation passe toujours.
   2) Une seule pub "popup" à la fois et au plus une toutes les
      CAP_MS — plus de popups en rafale bloqués par le navigateur.
   3) Pas de pub dans les GRACE_MS qui suivent l'arrivée sur la page.
   4) Les ouvertures de liens du site passent par kiddoOpen() : elles
      ne sont jamais prises pour une pub. Si le navigateur bloque un
      lien ouvert après un compte à rebours, un bouton "Ouvrir le
      lien" s'affiche (kiddoOpenWithFallback).

   Rien n'est retiré : le tag Monetag, la Vignette et le push
   restent actifs. Réglages ci-dessous.
============================================================ */
(function () {
    'use strict';

    var CFG = {
        CAP_MS:   90000,  // délai minimum entre deux pubs popup (90 s)
        GRACE_MS: 3000    // aucune pub popup juste après l'arrivée sur la page
    };
    // Éléments de navigation : un clic dessus ne déclenche jamais de pub popup
    var NAV_SELECTOR = 'a[href], .event-card, .back-btn, .link-item, .step-btn';

    var KEY = 'kiddo_ad_last';
    var t0 = Date.now();
    var nativeOpen = window.open;
    var nativeAnchorClick = HTMLAnchorElement.prototype.click;
    var depth = 0; // > 0 pendant une ouverture "maison"

    function lastAd() { try { return parseInt(localStorage.getItem(KEY) || '0', 10) || 0; } catch (e) { return 0; } }
    function markAd() { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {} }

    function isNavigationClick() {
        var ev = window.event;
        if (!ev || ev.type !== 'click' || !ev.target || !ev.target.closest) return false;
        return !!ev.target.closest(NAV_SELECTOR);
    }
    function allowAd() {
        if (isNavigationClick()) return false;
        if (Date.now() - t0 < CFG.GRACE_MS) return false;
        if (Date.now() - lastAd() < CFG.CAP_MS) return false;
        markAd();
        return true;
    }

    /* Ouverture de lien par le site lui-même (jamais traitée comme une pub) */
    window.kiddoOpen = function (url, target) {
        depth++;
        try {
            var w = nativeOpen.call(window, url, target || '_blank');
            if (w) { try { w.opener = null; } catch (e) {} }
            return w;
        } finally { depth--; }
    };

    /* Même chose, avec un bouton de secours si le navigateur a bloqué l'ouverture */
    window.kiddoOpenWithFallback = function (url) {
        var w = window.kiddoOpen(url);
        if (!w) showFallback(url);
        return w;
    };
    function showFallback(url) {
        var old = document.getElementById('kiddo-open-fb');
        if (old) old.remove();
        var box = document.createElement('div');
        box.id = 'kiddo-open-fb';
        box.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:20px;z-index:2147483000;' +
            'width:calc(100% - 24px);max-width:460px;display:flex;align-items:center;gap:12px;' +
            'padding:12px 14px 12px 16px;border-radius:16px;background:#ffffff;' +
            'border:1px solid #d6e6f7;box-shadow:0 12px 32px rgba(14,42,74,0.18);' +
            'font-family:Poppins,Arial,sans-serif;color:#0e2a4a;font-size:.84rem;font-weight:500;';
        var txt = document.createElement('span');
        txt.style.cssText = 'flex:1;line-height:1.4;';
        txt.textContent = "Le lien n'a pas pu s'ouvrir automatiquement.";
        var a = document.createElement('a');
        a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.textContent = 'Ouvrir le lien';
        a.style.cssText = 'padding:10px 16px;border-radius:11px;font-weight:700;text-decoration:none;color:#ffffff;' +
            'background:linear-gradient(135deg,#0a84ff,#0066d6);box-shadow:0 4px 12px rgba(10,132,255,0.24);white-space:nowrap;flex-shrink:0;';
        a.addEventListener('click', function () { setTimeout(function () { box.remove(); }, 300); });
        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.setAttribute('aria-label', 'Fermer');
        closeBtn.textContent = '×';
        closeBtn.style.cssText = 'width:30px;height:30px;border-radius:50%;border:1px solid #d6e6f7;' +
            'background:#f4f9ff;color:#5b7a9d;font-size:1rem;line-height:1;cursor:pointer;flex-shrink:0;' +
            'display:flex;align-items:center;justify-content:center;';
        closeBtn.addEventListener('click', function () { box.remove(); });
        box.appendChild(txt); box.appendChild(a); box.appendChild(closeBtn);
        document.body.appendChild(box);
        setTimeout(function () { if (box.parentNode) box.remove(); }, 30000);
    }

    /* window.open appelé par un script de pub */
    window.open = function () {
        if (depth > 0) return nativeOpen.apply(window, arguments);
        if (!allowAd()) return null;
        return nativeOpen.apply(window, arguments);
    };

    /* Autre technique des pubs : <a target=_blank> détaché du DOM puis .click() */
    HTMLAnchorElement.prototype.click = function () {
        if (depth === 0 && !this.isConnected && /^_blank$/i.test(this.target || '')) {
            if (!allowAd()) return;
        }
        return nativeAnchorClick.apply(this, arguments);
    };

    /* Protection globale des images : blocage du clic droit, de l'appui long et du glisser-déposer */
    var IMG_GUARD_SELECTOR = 'img, picture, .banner, .banner-fade, .avatar-wrap, .card-media, .video-frame:not(.has-video), .ks-cover-art';

    function isProtectedImageTarget(target) {
        var el = target && target.nodeType === 1 ? target : (target && target.parentElement);
        return !!(el && el.closest && el.closest(IMG_GUARD_SELECTOR));
    }

    document.addEventListener('contextmenu', function (e) {
        if (isProtectedImageTarget(e.target)) {
            e.preventDefault();
            e.stopPropagation();
        }
    }, true);

    document.addEventListener('dragstart', function (e) {
        if (isProtectedImageTarget(e.target)) {
            e.preventDefault();
        }
    }, true);

    if (document.head && !document.getElementById('kiddo-img-guard-css')) {
        var guardStyle = document.createElement('style');
        guardStyle.id = 'kiddo-img-guard-css';
        guardStyle.textContent =
            'img, picture, .banner, .banner-fade, .avatar-wrap, .card-media, .video-frame:not(.has-video), .ks-cover-art {' +
            '-webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }' +
            'img { -webkit-user-drag: none; user-drag: none; }';
        document.head.appendChild(guardStyle);
    }
})();
