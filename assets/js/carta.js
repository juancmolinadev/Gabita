/* carta.js - renderiza contenido.json en la carta y gestiona la apertura. */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  // Iconos simples monocromos (se dibujan con fill="currentColor").
  var ICONOS = {
    youtube: [['path', {
      'fill-rule': 'evenodd',
      d: 'M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.3 5 12 5 12 5s-6.3 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2C2 8.76 2 12 2 12s0 3.24.4 4.8a2.5 2.5 0 0 0 1.76 1.77C5.7 19 12 19 12 19s6.3 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77C22 15.24 22 12 22 12s0-3.24-.4-4.8zM10 15V9l5.2 3z'
    }]],
    spotify: [['path', {
      'fill-rule': 'evenodd',
      d: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.6 14.4a.62.62 0 0 1-.86.2c-2.35-1.44-5.3-1.76-8.78-.96a.62.62 0 1 1-.28-1.2c3.8-.87 7.07-.5 9.7 1.1.3.18.4.57.22.86zm1.22-2.7a.78.78 0 0 1-1.08.26c-2.7-1.66-6.8-2.14-9.98-1.17a.78.78 0 1 1-.45-1.5c3.64-1.1 8.15-.57 11.25 1.34.37.22.48.7.26 1.07zm.1-2.83C14.7 8.96 9.4 8.8 6.3 9.74a.94.94 0 1 1-.55-1.8c3.55-1.08 9.4-.87 13.1 1.33a.94.94 0 0 1-.93 1.6z'
    }]],
    tiktok: [['path', {
      d: 'M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.27 0 .53.04.77.12V9.77a5.7 5.7 0 1 0 4.93 5.63V9.1a7.3 7.3 0 0 0 4.2 1.33V7.4a4.3 4.3 0 0 1-3.1-1.6z'
    }]],
    web: [
      ['circle', { cx: 12, cy: 12, r: 9, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }],
      ['ellipse', { cx: 12, cy: 12, rx: 4, ry: 9, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }],
      ['path', { d: 'M3 11h18v2H3z' }]
    ]
  };

  var HOSTS = {
    youtube: ['youtube.com', 'youtu.be'],
    spotify: ['open.spotify.com', 'spotify.link', 'spotify.com'],
    tiktok: ['tiktok.com']
  };

  function urlSegura(texto) {
    try {
      var u = new URL(texto, location.href);
      return (u.protocol === 'https:' || u.protocol === 'http:') ? u : null;
    } catch (e) { return null; }
  }

  function plataforma(u) {
    var h = u.hostname.toLowerCase();
    for (var nombre in HOSTS) {
      var lista = HOSTS[nombre];
      for (var i = 0; i < lista.length; i++) {
        if (h === lista[i] || h.slice(-(lista[i].length + 1)) === '.' + lista[i]) return nombre;
      }
    }
    return 'web';
  }

  function crearIcono(nombre) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '20');
    svg.setAttribute('height', '20');
    svg.setAttribute('fill', 'currentColor');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('class', 'icono');
    ICONOS[nombre].forEach(function (par) {
      var el = document.createElementNS(SVG_NS, par[0]);
      for (var k in par[1]) el.setAttribute(k, par[1][k]);
      svg.appendChild(el);
    });
    return svg;
  }

  function slot(nombre) { return document.querySelector('[data-slot="' + nombre + '"]'); }

  var body = document.body;
  var main = document.querySelector('main.carta');
  var sobre = document.querySelector('.sobre');
  var modo = body.getAttribute('data-apertura') === 'ninguna' ? 'ninguna' : 'sobre';
  var reducido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var abierto = false;

  function bloquear() {
    if (!main) return;
    main.setAttribute('aria-hidden', 'true');
    main.setAttribute('inert', '');
  }
  function revelar() {
    if (main) {
      main.removeAttribute('aria-hidden');
      main.removeAttribute('inert');
      main.setAttribute('tabindex', '-1');
      try { main.focus({ preventScroll: true }); } catch (e) { /* noop */ }
    }
    body.classList.add('abierta');
  }
  function quitarSobre() {
    if (sobre && sobre.parentNode) sobre.parentNode.removeChild(sobre);
    sobre = null;
  }

  function render(data) {
    var titulo = slot('titulo');
    var cuerpo = slot('cuerpo');
    var firma = slot('firma');
    var enlace = slot('enlace');
    var enlaceTexto = slot('enlace-texto');
    var pie = enlace ? enlace.parentNode : null;
    var revs = [];

    if (typeof data.titulo === 'string' && data.titulo) {
      document.title = data.titulo;
      if (titulo) { titulo.textContent = data.titulo; revs.push(titulo); }
    }

    if (cuerpo) {
      cuerpo.textContent = '';
      (Array.isArray(data.cuerpo) ? data.cuerpo : []).forEach(function (t) {
        var p = document.createElement('p');
        p.textContent = String(t);
        cuerpo.appendChild(p);
        revs.push(p);
      });
    }

    if (firma) {
      var f = typeof data.firma === 'string' ? data.firma.trim() : '';
      if (f) { firma.textContent = f; firma.hidden = false; revs.push(firma); }
      else { firma.textContent = ''; firma.hidden = true; }
    }

    if (enlace) {
      var e = data.enlace || {};
      var u = (typeof e.url === 'string' && e.url.trim()) ? urlSegura(e.url.trim()) : null;
      if (u) {
        var plat = plataforma(u);
        enlace.href = u.href;
        enlace.setAttribute('data-plataforma', plat);
        enlace.removeAttribute('target'); // misma pestaña: iOS abre la app (universal links)
        if (enlaceTexto) enlaceTexto.textContent = e.titulo || 'Escúchala aquí';
        var viejo = enlace.querySelector('svg.icono');
        if (viejo) enlace.removeChild(viejo);
        enlace.insertBefore(crearIcono(plat), enlace.firstChild);
        if (pie) { pie.hidden = false; revs.push(pie); }
      } else if (pie) {
        pie.hidden = true;
      }
    }

    revs.forEach(function (el, i) {
      el.classList.add('rev');
      el.style.setProperty('--i', i);
    });
  }

  function mostrarError() {
    if (!main) return;
    main.textContent = '';
    var p = document.createElement('p');
    p.className = 'carta-error';
    p.textContent = 'No pude abrir esta carta. Intenta de nuevo en un momento.';
    main.appendChild(p);
  }

  var cargada = fetch('contenido.json', { cache: 'no-cache' })
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function (data) { render(data); return true; })
    .catch(function () { mostrarError(); return false; });

  function abrir() {
    if (abierto) return;
    abierto = true;
    cargada.then(function (ok) {
      if (!ok) { revelar(); quitarSobre(); return; }
      if (!sobre) { revelar(); return; }
      if (reducido) {
        revelar();
        sobre.classList.add('saliendo');
        setTimeout(quitarSobre, 350);
        return;
      }
      sobre.classList.add('abriendo');
      setTimeout(function () {
        revelar();
        sobre.classList.add('saliendo');
        setTimeout(quitarSobre, 600);
      }, 550);
    });
  }

  if (modo === 'ninguna' || !sobre) {
    quitarSobre();
    cargada.then(function () {
      requestAnimationFrame(function () { requestAnimationFrame(revelar); });
    });
  } else {
    bloquear();
    sobre.addEventListener('click', abrir);
  }
})();
