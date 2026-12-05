/* ================================================
   Visual Point Panamá — main.js
   Contadores animados, AOS init, scroll suave
================================================ */

(function () {
  'use strict';

  // ---- Inicializar AOS ----
  document.addEventListener('DOMContentLoaded', function () {
    if (typeof AOS !== 'undefined') {
      AOS.init({
        duration: 650,
        easing: 'ease-out-cubic',
        once: true,
        offset: 60,
        delay: 0,
      });
    }
  });

  // ---- Contador animado ----
  function animateCounter(el) {
    const target   = parseInt(el.dataset.target, 10);
    const suffix   = el.dataset.suffix || '';
    const duration = 1800;
    const steps    = 60;
    const interval = duration / steps;
    let current    = 0;

    const timer = setInterval(function () {
      current += target / steps;
      if (current >= target) {
        current = target;
        clearInterval(timer);
      }
      el.textContent = Math.floor(current).toLocaleString('es-PA') + suffix;
    }, interval);
  }

  // ---- Observer para contadores ----
  function initCounters() {
    const counters = document.querySelectorAll('[data-target]');
    if (!counters.length) return;

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && !entry.target.dataset.counted) {
            entry.target.dataset.counted = 'true';
            animateCounter(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );

    counters.forEach(function (el) {
      observer.observe(el);
    });
  }

  // ---- AOS personalizado (fallback si no carga CDN) ----
  function initCustomAOS() {
    if (typeof AOS !== 'undefined') return; // ya cargó la librería

    const elements = document.querySelectorAll('[data-aos]');
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            const delay = entry.target.dataset.aosDelay || 0;
            setTimeout(function () {
              entry.target.classList.add('aos-animate');
            }, parseInt(delay, 10));
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    elements.forEach(function (el) {
      observer.observe(el);
    });
  }

  // ---- Scroll suave para anclas ----
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
      anchor.addEventListener('click', function (e) {
        var targetEl = document.querySelector(this.getAttribute('href'));
        if (targetEl) {
          e.preventDefault();
          var promoEl = document.getElementById('promo-bar');
          var promoH  = (promoEl && promoEl.style.display !== 'none') ? promoEl.offsetHeight : 0;
          var navEl   = document.querySelector('.navbar');
          var navH    = navEl ? navEl.offsetHeight : 60;
          var top     = targetEl.getBoundingClientRect().top + window.scrollY - promoH - navH - 8;
          window.scrollTo({ top: top, behavior: 'smooth' });
        }
      });
    });
  }

  // ---- Filtros de productos (tabs) ----
  function initProductFilters() {
    const filterBtns = document.querySelectorAll('[data-filter]');
    const productCards = document.querySelectorAll('[data-category]');

    if (!filterBtns.length) return;

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        filterBtns.forEach(function (b) { b.classList.remove('active'); });
        this.classList.add('active');

        const filter = this.dataset.filter;

        productCards.forEach(function (card) {
          if (filter === 'all' || card.dataset.category === filter) {
            card.style.display = '';
            card.style.animation = 'fadeIn 0.3s ease';
          } else {
            card.style.display = 'none';
          }
        });
      });
    });
  }

  // ---- Formularios (contacto / cotización corporativa) → WhatsApp ----
  const WHATSAPP_CENTRAL = '50760964657';

  function initContactForm() {
    const forms = document.querySelectorAll('.contact-form');
    if (!forms.length) return;

    forms.forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();

        const submitBtn = form.querySelector('[type="submit"]');
        const originalText = submitBtn.textContent;

        const lines = [];
        form.querySelectorAll('input[name], select[name], textarea[name]').forEach(function (field) {
          const value = field.value.trim();
          if (!value) return;
          const label = form.querySelector('label[for="' + field.id + '"]');
          const fieldLabel = label ? label.textContent.trim() : field.name;
          lines.push(fieldLabel + ': ' + value);
        });

        const heading = form.classList.contains('cotizacion-form-card')
          ? 'Solicitud de cotización empresarial — Visual Point'
          : 'Nuevo mensaje desde visualpointopticas.com';

        const message = heading + '\n\n' + lines.join('\n');
        const url = 'https://wa.me/' + WHATSAPP_CENTRAL + '?text=' + encodeURIComponent(message);

        submitBtn.disabled = true;
        submitBtn.textContent = 'Abriendo WhatsApp...';

        window.open(url, '_blank');
        form.reset();

        setTimeout(function () {
          submitBtn.disabled = false;
          submitBtn.textContent = originalText;
        }, 1500);
      });
    });
  }

  // ---- Inicializar todo al cargar el DOM ----
  document.addEventListener('DOMContentLoaded', function () {
    initCounters();
    initCustomAOS();
    initSmoothScroll();
    initProductFilters();
    initContactForm();
  });

})();

// ---- Mapa Leaflet — carga diferida ----
(function () {
  var mapEl = document.getElementById('vp-map');
  if (!mapEl) return;

  var loaded = false;

  var sucursales = [
    { nombre: 'Súpercentro El Dorado',            sub: 'Piso 1, frente a las escaleras del cine',   lat:  9.0095, lng: -79.5345 },
    { nombre: 'Altaplaza Mall',                    sub: 'Planta baja, entre Swarovski y Félix',       lat:  9.0288, lng: -79.5343 },
    { nombre: 'Albrook Mall — Pasillo Central',    sub: 'Segundo piso, frente a Zara',               lat:  8.9746, lng: -79.5523 },
    { nombre: 'Albrook Mall — Pasillo Dinosaurio', sub: 'Pasillo del Dinosaurio',                     lat:  8.9742, lng: -79.5519 },
    { nombre: 'Los Pueblos',                       sub: 'Entre Súper 99 y Credichips',                lat:  9.0465, lng: -79.4493 },
    { nombre: 'Westland Mall',                     sub: 'Entrada 1, al lado de la panadería Mambo',   lat:  8.9295, lng: -79.6975 }, // pin aproximado
    { nombre: 'Los Andes',                         sub: 'Frente a la estación del metro',             lat:  9.0494, lng: -79.5086 },
    { nombre: 'David, Chiriquí',                   sub: 'Al lado del Hotel Ciudad de David',          lat:  8.4292, lng: -82.4254 },
    { nombre: 'Costa del Este',                    sub: 'Green Plaza, Av. Centenario',               lat:  9.0151, lng: -79.4764 },
  ];

  function initLeafletMap() {
    if (loaded) return;
    loaded = true;

    // Cargar CSS de Leaflet
    var css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(css);

    // Cargar JS de Leaflet
    var script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = function () { buildMap(); };
    script.onerror = function () {
      var fb = mapEl.querySelector('.map-loading-placeholder');
      if (fb) { fb.innerHTML = '<i class="fas fa-map-location-dot"></i><span>Mapa no disponible</span>'; }
    };
    document.head.appendChild(script);
  }

  function buildMap() {
    // Quitar placeholder
    var placeholder = mapEl.querySelector('.map-loading-placeholder');
    if (placeholder) placeholder.remove();

    var map = L.map('vp-map', {
      zoomControl: true,
      scrollWheelZoom: false,
    }).setView([9.01, -79.54], 11);

    // Tiles OpenStreetMap — sin API key
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 18,
    }).addTo(map);

    // Icono personalizado (pin dorado)
    var pinIcon = L.divIcon({
      className: '',
      html: '<div class="vp-map-pin"><i class="fas fa-location-dot"></i></div>',
      iconSize: [32, 32],
      iconAnchor: [16, 32],
      popupAnchor: [0, -34],
    });

    sucursales.forEach(function (s) {
      L.marker([s.lat, s.lng], { icon: pinIcon })
        .bindPopup(
          '<div class="vp-popup-title">' + s.nombre + '</div>' +
          '<div class="vp-popup-sub">' + s.sub + '</div>'
        )
        .addTo(map);
    });
  }

  // Cargar Leaflet solo cuando el mapa entra en viewport
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        observer.disconnect();
        initLeafletMap();
      }
    }, { rootMargin: '300px' });
    observer.observe(mapEl);
  } else {
    // Fallback para browsers sin IntersectionObserver
    initLeafletMap();
  }
})();

// ---- Preloader (pantalla de las gafas) ----
// Sale solo la primera vez por pestaña (en las demás, el <head> pone
// vp-sin-intro y el CSS la oculta). Se va cuando la página está lista:
// mínimo 0,8 s (lo que tarda en dibujarse) y máximo 1,6 s.
(function () {
  var loader = document.getElementById('page-loader');
  if (!loader) return;

  var hecho = false;
  function quitar() {
    if (hecho) return;
    hecho = true;
    loader.classList.add('loader-hidden'); // corporativo.js espera esta clase
    setTimeout(function () {
      if (loader.parentNode) loader.parentNode.removeChild(loader);
    }, 400);
  }

  // Oculta (otra página de la misma visita o "reducir movimiento"): fuera ya
  if (getComputedStyle(loader).display === 'none') { quitar(); return; }

  var MINIMO = 800, MAXIMO = 1600;
  var desde = window.performance && performance.now ? performance.now() : 0;
  function cuandoEsteLista() { setTimeout(quitar, Math.max(0, MINIMO - desde)); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () {
    desde = window.performance && performance.now ? performance.now() : MINIMO;
    cuandoEsteLista();
  });
  else cuandoEsteLista();
  setTimeout(quitar, Math.max(0, MAXIMO - desde));
})();
