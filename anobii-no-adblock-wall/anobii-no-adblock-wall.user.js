// ==UserScript==
// @name         Anobii - niente muro adblock
// @namespace    local.anobii
// @version      1.1
// @description  Neutralizza i tre controlli anti-adblock di Anobii senza riattivare la pubblicità
// @match        https://www.anobii.com/*
// @match        https://anobii.com/*
// @run-at       document-start
// @inject-into  page
// @grant        none
// ==/UserScript==

(function () {
  function patch() {
    'use strict';

    // 1) Div esca: senza le classi "pubblicitarie" l'adblocker non lo nasconde.
    const appendChild = Node.prototype.appendChild;
    Node.prototype.appendChild = function (node) {
      if (node instanceof HTMLDivElement &&
          node.classList.contains('adsbox') &&
          node.classList.contains('pub_300x250')) {
        node.className = '';
      }
      return appendChild.call(this, node);
    };

    // 2) e 3) Richieste HEAD di prova. Le altre fetch passano intatte.
    const realFetch = window.fetch;
    window.fetch = function (input, init) {
      const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      if (method === 'HEAD') {
        const url = String((input && input.url) || input);
        // Un errore di rete qui non conta come adblock; una risposta sostituita sì.
        if (url.includes('securepubads.g.doubleclick.net/tag/js/gpt.js')) {
          return Promise.reject(new TypeError('Failed to fetch'));
        }
        if (url.includes('/assets/js/flyad.js')) {
          return Promise.resolve(new Response(null, { status: 200 }));
        }
      }
      return realFetch.apply(this, arguments);
    };
  }

  // Greasemonkey isola lo script: va eseguito nella pagina con un tag <script>.
  function inject() {
    const s = document.createElement('script');
    s.textContent = '(' + patch + ')();';
    document.documentElement.appendChild(s);
    s.remove();
  }
  if (document.documentElement) {
    inject();
  } else {
    new MutationObserver(function (_, obs) {
      if (document.documentElement) { obs.disconnect(); inject(); }
    }).observe(document, { childList: true });
  }
})();
