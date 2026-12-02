(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Cabecera: borde al hacer scroll + menú móvil */
  var cab = document.querySelector('.cab');
  if (cab) {
    var onScroll = function () { cab.toggleAttribute('data-scrolled', window.scrollY > 8); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');
  if (burger && nav) {
    var cerrar = function () { burger.setAttribute('aria-expanded', 'false'); nav.removeAttribute('data-abierto'); };
    burger.addEventListener('click', function () {
      var abierto = burger.getAttribute('aria-expanded') === 'true';
      burger.setAttribute('aria-expanded', String(!abierto));
      nav.toggleAttribute('data-abierto', !abierto);
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) cerrar(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrar(); });
  }

  /* Sección activa en el menú (solo portada) */
  var secciones = document.querySelectorAll('main section[id]');
  if (secciones.length && nav && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        nav.querySelectorAll('a[href^="#"]').forEach(function (a) {
          if (a.getAttribute('href') === '#' + en.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secciones.forEach(function (s) { io.observe(s); });
  }

  /* Formularios (Formspree) con mensaje de estado en la propia página */
  document.querySelectorAll('form[data-formspree]').forEach(function (form) {
    var estado = form.querySelector('.estado');
    var btn = form.querySelector('button[type=submit]');
    var textoBtn = btn.textContent;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      btn.disabled = true; btn.textContent = 'Enviando…';
      estado.textContent = '';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) {
          if (!r.ok) throw new Error('fallo');
          form.reset();
          estado.textContent = form.getAttribute('data-ok');
          btn.textContent = 'Enviado';
        })
        .catch(function () {
          estado.textContent = 'No se ha podido enviar. Escríbeme a juanjo@juanjocastellvi.com o por WhatsApp.';
          btn.disabled = false; btn.textContent = textoBtn;
        });
    });
  });

  /* Portada: calendario de tarifas ilustrativo */
  var rej = document.getElementById('rejilla');
  if (rej) {
    var ANIO = 2027;
    var MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    var BASE = [0.15, 0.2, 0.3, 0.45, 0.5, 0.6, 0.8, 0.92, 0.6, 0.45, 0.22, 0.2];
    var PRECIO = [-25, -10, 0, 25, 55];
    var NOMBRE = ['muy floja', 'floja', 'media', 'alta', 'muy alta'];
    var fmt = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
    var dias = [];

    function demanda(m, d) {
      var f = new Date(ANIO, m, d), dow = f.getDay();
      var t = m + (d - 1) / 30;               // posición dentro del año en meses
      var a = Math.floor(t - 0.5), b = a + 1, k = t - 0.5 - a;
      var va = BASE[(a + 12) % 12], vb = BASE[b % 12];
      var v = va + (vb - va) * k;
      if (dow === 5 || dow === 6) v += 0.12;
      v += (Math.abs(Math.sin(m * 12.9898 + d * 78.233) * 43758.5453) % 1) * 0.05;
      var ev = function (mm, d1, d2, val) { if (m === mm && d >= d1 && d <= d2) v = Math.max(v, val); };
      ev(2, 22, 28, 0.86);   // Semana Santa
      ev(3, 30, 30, 0.7); ev(4, 1, 2, 0.72);  // puente de mayo
      ev(7, 13, 15, 0.98);   // 15 de agosto
      ev(9, 9, 12, 0.7);     // puente de octubre
      ev(11, 6, 8, 0.72);    // puente de diciembre
      ev(11, 23, 31, 0.78); ev(0, 1, 3, 0.7); // Navidad y Año Nuevo
      return Math.max(0, Math.min(1, v));
    }
    function nivel(v) { return v < 0.2 ? 0 : v < 0.4 ? 1 : v < 0.62 ? 2 : v < 0.86 ? 3 : 4; }

    var frag = document.createDocumentFragment();
    for (var m = 0; m < 12; m++) {
      var fila = document.createElement('div'); fila.className = 'cal__mes';
      var et = document.createElement('span'); et.textContent = MESES[m]; et.setAttribute('aria-hidden', 'true');
      fila.appendChild(et);
      var nd = new Date(ANIO, m + 1, 0).getDate();
      for (var d = 1; d <= 31; d++) {
        var c = document.createElement('div'); c.className = 'cal__dia';
        if (d > nd) { c.setAttribute('data-vacio', ''); }
        else {
          var n = nivel(demanda(m, d));
          c.dataset.real = n; c.dataset.m = m; c.dataset.d = d;
          c.style.setProperty('--d', Math.round((m * 14 + d * 9) * 1.1) + 'ms');
          dias.push(c);
        }
        c.dataset.n = '2';
        fila.appendChild(c);
      }
      frag.appendChild(fila);
    }
    rej.appendChild(frag);

    var lectura = document.getElementById('lectura');
    var botones = document.querySelectorAll('.cal__modos button');
    var modo = 'plano';
    var TXT = {
      plano: 'Un único precio todo el año: la misma tarifa una noche de agosto que un martes de enero.',
      rm: 'Cada noche con su precio: más en las fechas de mucha demanda, menos para llenar las flojas.'
    };
    function aplica(nuevo) {
      modo = nuevo;
      dias.forEach(function (c) { c.dataset.n = nuevo === 'rm' ? c.dataset.real : '2'; });
      botones.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.modo === nuevo)); });
      lectura.textContent = TXT[nuevo];
    }
    botones.forEach(function (b) { b.addEventListener('click', function () { aplica(b.dataset.modo); }); });

    var activo = null;
    function muestra(c) {
      if (!c || c.hasAttribute('data-vacio') || !c.dataset.real) return;
      if (activo) activo.removeAttribute('data-activo');
      activo = c; c.setAttribute('data-activo', '');
      var f = new Date(ANIO, +c.dataset.m, +c.dataset.d);
      var real = +c.dataset.real;
      var p = modo === 'rm' ? PRECIO[real] : 0;
      var signo = p > 0 ? '+' + p + '%' : p < 0 ? '−' + Math.abs(p) + '%' : 'tu tarifa base';
      var extra = modo === 'plano' && real >= 3 ? ' Aquí estás cobrando de menos.' : modo === 'plano' && real <= 1 ? ' Aquí sobra casa.' : '';
      lectura.innerHTML = '<b>' + fmt.format(f).replace(/^./, function (s) { return s.toUpperCase(); }) + '.</b> Demanda ' + NOMBRE[real] + '. Precio: ' + signo + '.' + extra;
    }
    rej.addEventListener('pointerover', function (e) { muestra(e.target.closest('.cal__dia')); });
    rej.addEventListener('pointerdown', function (e) { muestra(e.target.closest('.cal__dia')); });
    rej.addEventListener('pointerleave', function () { if (activo) activo.removeAttribute('data-activo'); lectura.textContent = TXT[modo]; });

    lectura.textContent = TXT.plano;
    if (reduce) aplica('rm');
    else {
      // Un solo momento coreografiado: el año empieza plano y se ordena según la demanda.
      var lanzado = false;
      var lanza = function () { if (lanzado) return; lanzado = true; aplica('rm'); };
      setTimeout(lanza, 1100);
      botones.forEach(function (b) { b.addEventListener('click', function () { lanzado = true; }); });
    }
  }

  /* Libro: inclinación según el puntero (solo con ratón y sin reducir movimiento) */
  var escena = document.querySelector('.libro__escena');
  if (escena && !reduce && window.matchMedia('(hover: hover)').matches) {
    var portada = escena.querySelector('.libro__portada');
    escena.addEventListener('pointermove', function (e) {
      var r = escena.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      escena.setAttribute('data-mueve', '');
      portada.style.setProperty('--ry', (-14 + x * 24).toFixed(1) + 'deg');
      portada.style.setProperty('--rx', (4 - y * 18).toFixed(1) + 'deg');
    });
    escena.addEventListener('pointerleave', function () {
      escena.removeAttribute('data-mueve');
      portada.style.removeProperty('--ry'); portada.style.removeProperty('--rx');
    });
  }
})();
