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


  // ---------- Lluvia de partículas (canvas, Path2D) ----------
  var FORMAS = {
    corazon: 'M12 21s-7.5-4.6-9.6-9.4C.9 8 3 4.5 6.5 4.5c2.1 0 3.8 1.2 5.5 3.3 1.7-2.1 3.4-3.3 5.5-3.3 3.5 0 5.6 3.5 4.1 7.1C19.5 16.4 12 21 12 21z',
    nota: 'M19 2L9 4.5v11.3a3.5 3.5 0 1 0 2 3.2V8.6l6-1.5v6.7a3.5 3.5 0 1 0 2 3.2z',
    estrella: 'M12 2l2.9 6.6 7.1.7-5.3 4.8 1.5 7-6.2-3.7-6.2 3.7 1.5-7L2 9.3l7.1-.7z',
    petalo: 'M12 2C17 6 19 11 12 22 5 11 7 6 12 2z',
    gota: 'M12 2C16 8 19 12 19 15a7 7 0 0 1-14 0c0-3 3-7 7-13z'
  };

  function crearLluvia(body, reducido) {
    var attr = (body.getAttribute('data-lluvia') || '').trim().toLowerCase();
    var tokens = attr ? attr.split(/\s+/) : [];
    var apagada = reducido || typeof Path2D === 'undefined' || tokens.indexOf('ninguna') > -1;
    var nombres = tokens.filter(function (t) { return FORMAS[t]; });
    if (!nombres.length) nombres = ['corazon'];
    var paths = {};
    var colores = null;
    var cvs = null, ctx = null, dpr = 1, W = 0, H = 0;
    var parts = [], raf = 0, last = 0;
    var MAX = 120;

    function rnd(a, b) { return a + Math.random() * (b - a); }
    function elegir(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

    function leerColores() {
      if (colores) return colores;
      var cs = getComputedStyle(document.documentElement);
      var sonda = document.createElement('span');
      sonda.style.display = 'none';
      body.appendChild(sonda);
      colores = ['--lluvia-1', '--lluvia-2', '--lluvia-3'].map(function (v) {
        sonda.style.color = '';
        sonda.style.color = cs.getPropertyValue(v).trim();
        return getComputedStyle(sonda).color || '#ffffff';
      });
      body.removeChild(sonda);
      return colores;
    }

    function medir() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      cvs.width = Math.round(W * dpr);
      cvs.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function asegurar() {
      if (cvs) return;
      cvs = document.createElement('canvas');
      cvs.className = 'lluvia-canvas';
      cvs.setAttribute('aria-hidden', 'true');
      body.appendChild(cvs);
      ctx = cvs.getContext('2d');
      medir();
    }
    window.addEventListener('resize', function () { if (cvs) medir(); });

    function parar() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      parts.length = 0;
      if (cvs) {
        ctx.clearRect(0, 0, W, H);
        if (cvs.parentNode) cvs.parentNode.removeChild(cvs);
      }
      cvs = ctx = null;
    }

    function base(tipo, x, y, vx, vy, size, alpha) {
      var nombre = elegir(nombres);
      if (!paths[nombre]) paths[nombre] = new Path2D(FORMAS[nombre]);
      return {
        tipo: tipo, x: x, y: y, x0: x, vx: vx, vy: vy, g: 0,
        rot: rnd(0, 6.28), vr: rnd(-3, 3), size: size, alpha: alpha,
        path: paths[nombre], color: elegir(leerColores()),
        edad: 0, vida: 2, delay: 0, fase: rnd(0, 6.28), freq: rnd(1, 2.2), amp: rnd(14, 40)
      };
    }

    function arranca() {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function frame(t) {
      var dt = Math.min((t - last) / 1000, 0.05);
      last = t;
      ctx.clearRect(0, 0, W, H);
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        if (p.delay > 0) { p.delay -= dt; continue; }
        p.edad += dt;
        var a = p.alpha;
        if (p.tipo === 'caida') {
          p.y += p.vy * dt;
          p.fase += dt * p.freq;
          p.x = p.x0 + Math.sin(p.fase) * p.amp;
          p.rot += p.vr * dt;
          a *= Math.min(1, p.edad / 0.4);
          if (p.y > H + 40) { parts.splice(i, 1); continue; }
        } else {
          p.vy += p.g * dt;
          var d = Math.max(0, 1 - 0.9 * dt);
          p.vx *= d;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vr * dt;
          var f = p.edad / p.vida;
          if (f >= 1) { parts.splice(i, 1); continue; }
          if (f > 0.6) a *= (1 - f) / 0.4;
        }
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        var k = p.size / 24;
        ctx.scale(k, k);
        ctx.translate(-12, -12);
        ctx.fill(p.path);
        ctx.restore();
      }
      if (parts.length) raf = requestAnimationFrame(frame);
      else parar();
    }

    return {
      activa: !apagada,
      // estallido desde el centro del sobre + caída desde arriba
      abrir: function (origen) {
        if (apagada) return;
        asegurar();
        var r = origen ? origen.getBoundingClientRect() : null;
        var ox = r ? r.left + r.width / 2 : window.innerWidth / 2;
        var oy = r ? r.top + r.height / 3 : window.innerHeight / 2;
        var i, p, ang, v;
        for (i = 0; i < 28; i++) {
          ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
          v = rnd(380, 760);
          p = base('estallido', ox, oy, Math.cos(ang) * v, Math.sin(ang) * v, rnd(10, 22), rnd(0.7, 1));
          p.g = 900;
          p.vida = rnd(1.6, 2.2);
          parts.push(p);
        }
        for (i = 0; i < 34; i++) {
          p = base('caida', rnd(0, window.innerWidth), -30, 0, rnd(170, 300), rnd(10, 26), rnd(0.4, 0.95));
          p.delay = rnd(0, 1.3);
          parts.push(p);
        }
        arranca();
      },
      // pequeño toque en la hoja
      toque: function (x, y) {
        if (apagada || parts.length >= MAX) return;
        asegurar();
        var n = 6 + Math.floor(Math.random() * 3);
        for (var i = 0; i < n && parts.length < MAX; i++) {
          var ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
          var v = rnd(120, 320);
          var p = base('toque', x, y, Math.cos(ang) * v, Math.sin(ang) * v, rnd(8, 14), rnd(0.7, 1));
          p.g = 600;
          p.vida = rnd(0.9, 1.4);
          parts.push(p);
        }
        arranca();
      }
    };
  }

  // ---------- Parallax multiplano: giroscopio, con ratón o dedo como alternativa ----------
  // Se mueve todo elemento de .decor con data-prof="0..1" (0 = fondo lejano, 1 = primer plano).
  // Usa la propiedad `translate`, que se suma a las animaciones CSS basadas en `transform`.
  function crearParallax(reducido) {
    var MAX_X = 30, MAX_Y = 16;   // px de recorrido con profundidad 1 (la escena debe sobrar eso)
    var RANGO = 0.25;             // inclinación (~15-20°) que lleva al recorrido máximo
    var capas = Array.prototype.map.call(document.querySelectorAll('.decor [data-prof]'), function (el) {
      return { el: el, prof: parseFloat(el.getAttribute('data-prof')) || 0 };
    });
    if (reducido || !capas.length || !('translate' in document.documentElement.style)) {
      return { activar: function () { return Promise.resolve(); } };
    }

    var metaX = 0, metaY = 0, x = 0, y = 0, raf = 0, last = 0;
    var base = null, ultimo = 0, haySensor = false, escuchando = false;
    var toqueX = 0, toqueY = 0;

    function limitar(v) { return Math.max(-1, Math.min(1, v)); }

    function mover(nx, ny) {
      metaX = limitar(nx);
      metaY = limitar(ny);
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }
    function frame(t) {
      var dt = Math.max(0, Math.min((t - last) / 1000, 0.05));
      last = t;
      var k = 1 - Math.exp(-dt * 8);
      x += (metaX - x) * k;
      y += (metaY - y) * k;
      var quieto = Math.abs(metaX - x) < 0.002 && Math.abs(metaY - y) < 0.002;
      if (quieto) { x = metaX; y = metaY; }
      capas.forEach(function (c) {
        c.el.style.translate = (-x * c.prof * MAX_X).toFixed(2) + 'px ' + (-y * c.prof * MAX_Y).toFixed(2) + 'px';
      });
      raf = quieto ? 0 : requestAnimationFrame(frame);
    }

    function anguloPantalla() {
      var a = window.screen && screen.orientation ? screen.orientation.angle : window.orientation;
      return ((a || 0) + 360) % 360;
    }
    function orientacion(e) {
      if (typeof e.beta !== 'number' || typeof e.gamma !== 'number') return; // escritorio sin sensor
      var b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180;
      // Componentes de la gravedad: no saltan con el móvil vertical, como sí lo hace gamma.
      var gx = Math.cos(b) * Math.sin(g), gy = Math.sin(b);
      var a = anguloPantalla();
      var sx = a === 90 ? gy : a === 270 ? -gy : a === 180 ? -gx : gx;
      var sy = a === 90 ? -gx : a === 270 ? gx : a === 180 ? -gy : gy;
      var ahora = performance.now();
      if (!base || base.angulo !== a) base = { x: sx, y: sy, angulo: a };
      // El punto neutro sigue despacio a la postura en que se sostiene el móvil.
      var k = 1 - Math.exp(-Math.min((ahora - ultimo) / 1000, 0.1) / 5);
      ultimo = ahora;
      base.x += (sx - base.x) * k;
      base.y += (sy - base.y) * k;
      haySensor = true;
      mover((sx - base.x) / RANGO, (sy - base.y) / RANGO);
    }
    function escuchar() {
      if (escuchando) return;
      escuchando = true;
      window.addEventListener('deviceorientation', orientacion);
    }

    // Alternativa mientras no lleguen datos del sensor.
    window.addEventListener('pointermove', function (e) {
      if (haySensor || e.pointerType !== 'mouse') return;
      mover(e.clientX / window.innerWidth * 2 - 1, e.clientY / window.innerHeight * 2 - 1);
    });
    document.documentElement.addEventListener('mouseleave', function () { if (!haySensor) mover(0, 0); });
    window.addEventListener('touchstart', function (e) {
      toqueX = e.touches[0].clientX;
      toqueY = e.touches[0].clientY;
    }, { passive: true });
    window.addEventListener('touchmove', function (e) {
      if (haySensor) return;
      mover((e.touches[0].clientX - toqueX) / (window.innerWidth * 0.4),
            (e.touches[0].clientY - toqueY) / (window.innerHeight * 0.25));
    }, { passive: true });
    function soltar() { if (!haySensor) mover(0, 0); }
    window.addEventListener('touchend', soltar, { passive: true });
    window.addEventListener('touchcancel', soltar, { passive: true });

    return {
      // Llamar dentro de un gesto del usuario: iOS solo así muestra el permiso de movimiento.
      activar: function () {
        var D = window.DeviceOrientationEvent;
        if (!D) return Promise.resolve();
        if (typeof D.requestPermission !== 'function') { escuchar(); return Promise.resolve(); }
        try {
          return D.requestPermission().then(function (r) { if (r === 'granted') escuchar(); }, function () { /* sin permiso: queda el dedo */ });
        } catch (e) { return Promise.resolve(); }
      }
    };
  }

  var body = document.body;
  var main = document.querySelector('main.carta');
  var sobre = document.querySelector('.sobre');
  var modo = body.getAttribute('data-apertura') === 'ninguna' ? 'ninguna' : 'sobre';
  var reducido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var abierto = false;
  var lluvia = crearLluvia(body, reducido);
  var parallax = crearParallax(reducido);
  var pidiendo = false;
  var destacados = [];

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
    observarDestacados();
  }
  function quitarSobre() {
    if (sobre && sobre.parentNode) sobre.parentNode.removeChild(sobre);
    sobre = null;
  }


  // Envuelve la primera coincidencia literal de la frase en <span class="destacado"> (solo nodos, sin innerHTML).
  function destacar(cuerpo, frase) {
    if (typeof frase !== 'string' || !frase) return;
    var ps = cuerpo.querySelectorAll('p');
    for (var i = 0; i < ps.length; i++) {
      var nodo = ps[i].firstChild;
      if (!nodo || nodo.nodeType !== 3) continue;
      var txt = nodo.nodeValue;
      var k = txt.indexOf(frase);
      if (k < 0) continue;
      var span = document.createElement('span');
      span.className = 'destacado';
      span.textContent = frase;
      var despues = document.createTextNode(txt.slice(k + frase.length));
      nodo.nodeValue = txt.slice(0, k);
      ps[i].appendChild(span);
      ps[i].appendChild(despues);
      destacados.push(span);
      return;
    }
  }
  function observarDestacados() {
    destacados.forEach(function (el) {
      if (!('IntersectionObserver' in window)) { el.classList.add('en-vista'); return; }
      var io = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('en-vista'); io.disconnect(); }
        });
      }, { threshold: 0.6 });
      io.observe(el);
    });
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
      destacar(cuerpo, data.destacar);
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

  // El sello se parte en dos mitades: se clona y cada copia se recorta con CSS.
  function partirSello() {
    var sello = sobre && sobre.querySelector('.sobre-sello');
    if (!sello) return;
    ['izq', 'der'].forEach(function (lado) {
      var c = sello.cloneNode(true);
      c.classList.add('mitad', lado);
      sello.parentNode.appendChild(c);
    });
  }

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
      partirSello();
      sobre.classList.add('abriendo');
      setTimeout(function () { lluvia.abrir(sobre.querySelector('.sobre-caja')); }, 1000);
      setTimeout(function () {
        revelar();
        sobre.classList.add('saliendo');
        setTimeout(quitarSobre, 700);
      }, 1400);
    });
  }

  if (modo === 'ninguna' || !sobre) {
    // Sin sobre no hay gesto de apertura: el permiso se pide en el primer toque de la página.
    var primerToque = function (e) {
      if (e.target.closest && e.target.closest('a')) return;
      document.removeEventListener('click', primerToque);
      parallax.activar();
    };
    document.addEventListener('click', primerToque);
    quitarSobre();
    cargada.then(function () {
      requestAnimationFrame(function () { requestAnimationFrame(revelar); });
    });
  } else {
    bloquear();
    sobre.addEventListener('click', function () {
      if (pidiendo) return;
      pidiendo = true;
      // El permiso va primero para que el diálogo de iOS no tape la animación de apertura.
      parallax.activar().then(abrir);
    });
  }

  // Tocar la hoja: pequeña lluvia desde el punto tocado.
  if (main) {
    main.addEventListener('click', function (e) {
      if (!body.classList.contains('abierta') || !lluvia.activa) return;
      if (e.target.closest && e.target.closest('a')) return;
      lluvia.toque(e.clientX, e.clientY);
    });
  }
})();
