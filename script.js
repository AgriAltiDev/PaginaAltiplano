document.addEventListener('DOMContentLoaded', () => {
  // Año actual en footer
  const yearEl = document.getElementById('currentYear');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Sombra en header al hacer scroll
  const header = document.getElementById('header');
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 12);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Menú móvil
  const navToggle = document.getElementById('navToggle');
  const navMenu = document.getElementById('navMenu');

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const isOpen = navMenu.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    navMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navMenu.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Tarjetas colapsables de líneas de producto (sincronizadas por fila en escritorio)
  const productCardsList = Array.from(document.querySelectorAll('#productsGrid .product-card'));
  const firstRowCards = productCardsList.slice(0, 3);
  let userInteractedWithFirstRow = false;

  const setCardOpen = (card, open) => {
    card.classList.toggle('is-open', open);
    const btn = card.querySelector('.product-toggle');
    if (btn) btn.setAttribute('aria-expanded', String(open));
  };

  const autoCloseTimer = firstRowCards.length
    ? setTimeout(() => {
        if (!userInteractedWithFirstRow) {
          firstRowCards.forEach((c) => setCardOpen(c, false));
        }
      }, 60000)
    : null;

  productCardsList.forEach((card, index) => {
    const btn = card.querySelector('.product-toggle');
    if (!btn) return;

    btn.addEventListener('click', () => {
      const nextState = !card.classList.contains('is-open');
      const isDesktopGrid = window.innerWidth > 980;
      const visibleCards = productCardsList.filter((c) => !c.classList.contains('hidden'));
      const visibleIndex = visibleCards.indexOf(card);

      let targets = [card];
      if (isDesktopGrid && visibleIndex !== -1) {
        const rowStart = Math.floor(visibleIndex / 3) * 3;
        targets = visibleCards.slice(rowStart, rowStart + 3);
      }

      if (index < 3) {
        userInteractedWithFirstRow = true;
        if (autoCloseTimer) clearTimeout(autoCloseTimer);
      }

      targets.forEach((target) => setCardOpen(target, nextState));
    });
  });

  // Filtro de líneas de producto
  const filterButtons = document.querySelectorAll('.filter-btn');
  const productCards = document.querySelectorAll('.product-card');

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.getAttribute('data-filter') || 'all';

      filterButtons.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');

      productCards.forEach((card) => {
        const category = card.getAttribute('data-category');
        const show = filter === 'all' || category === filter;
        card.classList.toggle('hidden', !show);
      });
    });
  });

  // Acordeón de preguntas frecuentes
  const faqQuestions = document.querySelectorAll('.faq-question');
  faqQuestions.forEach((question) => {
    question.addEventListener('click', () => {
      const item = question.closest('.faq-item');
      if (!item) return;

      const isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item').forEach((el) => {
        el.classList.remove('open');
        const btn = el.querySelector('.faq-question');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      });

      if (!isOpen) {
        item.classList.add('open');
        question.setAttribute('aria-expanded', 'true');
      }
    });
  });

  // Carrusel infinito de colaboradores
  const track = document.getElementById('carouselTrack');
  const viewport = document.getElementById('carouselViewport');
  const prevBtn = document.getElementById('carouselPrev');
  const nextBtn = document.getElementById('carouselNext');

  if (track && viewport) {
    // Duplicamos los logos para un desplazamiento continuo sin cortes
    track.innerHTML += track.innerHTML;

    let offset = 0;
    let paused = false;
    const speed = 0.6;

    const getHalfWidth = () => track.scrollWidth / 2;

    const tick = () => {
      if (!paused) {
        offset += speed;
        const half = getHalfWidth();
        if (offset >= half) offset -= half;
        track.style.transform = `translate3d(-${offset}px, 0, 0)`;
      }
      requestAnimationFrame(tick);
    };

    viewport.addEventListener('mouseenter', () => { paused = true; });
    viewport.addEventListener('mouseleave', () => { paused = false; });

    const stepBy = (delta) => {
      const half = getHalfWidth();
      offset = (offset + delta + half) % half;
      track.style.transform = `translate3d(-${offset}px, 0, 0)`;
    };

    if (prevBtn) prevBtn.addEventListener('click', () => stepBy(-200));
    if (nextBtn) nextBtn.addEventListener('click', () => stepBy(200));

    requestAnimationFrame(tick);
  }

  // Verificación automática de zona de cobertura por IP (Hidalgo, EdoMex, Tlaxcala, Puebla, CDMX)
  const normalizeText = (value) =>
    String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

  const ALLOWED_REGIONS = new Set([
    'hidalgo',
    'estado de mexico',
    'state of mexico',
    'mexico',
    'tlaxcala',
    'puebla',
    'ciudad de mexico',
    'mexico city',
    'cdmx',
    'distrito federal',
  ]);

  const checkCoverageZone = async () => {
    try {
      const response = await fetch('https://ipwho.is/');
      if (!response.ok) return;
      const data = await response.json();
      if (!data || data.success === false || data.country_code !== 'MX') return;

      const regionNorm = normalizeText(data.region);
      if (ALLOWED_REGIONS.has(regionNorm)) {
        document.querySelectorAll('.coverage-cta').forEach((el) => el.classList.remove('is-hidden'));
        const statusBox = document.getElementById('coverageStatus');
        const statusText = document.getElementById('coverageText');
        const emailBtn = document.getElementById('coverageEmailBtn');
        const contactEmail = ['avilaventas', 'hotmail.com'].join('@');

        if (statusText && data.region) {
          statusText.textContent = `Cobertura disponible en tu zona (${data.region}).`;
        }
        if (emailBtn) {
          emailBtn.href = `mailto:${contactEmail}?subject=${encodeURIComponent('Solicitud de información - Agrícola del Altiplano')}`;
          emailBtn.textContent = contactEmail;
        }
        if (statusBox) {
          statusBox.classList.remove('is-hidden');
        }
      }
    } catch {
      // Si la consulta falla o está bloqueada, el botón permanece oculto
    }
  };

  checkCoverageZone();
});
