'use strict';

/**
 * Transcore Logistics — Static Site Interactions
 * Zero backend required. Optionally add a Formspree endpoint below
 * if you want direct inbox submissions without opening email/WhatsApp.
 */
const SITE_CONFIG = {
  companyName: 'Transcore Logistics',
  email: 'operations.transcorelogistics@gmail.com',
  whatsappNumber: '919664874523', // Country code + primary number
  formspreeEndpoint: '', // e.g. 'https://formspree.io/f/your-real-id'
};

/* ---------- Popover Polyfill (conditional) ---------- */
if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
  import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {});
}

/* ---------- Responsive Navbar (auto-collapses when links don't fit) ---------- */
function initNavbar() {
  const header = document.querySelector('.site-header');
  const inner = header?.querySelector('.header-inner');
  const menu = document.getElementById('site-menu');
  if (!header || !inner || !menu) return;

  let lastCollapsedWidth = 0;

  const measure = () => {
    const wasOpen = menu.matches(':popover-open');
    header.classList.add('is-measuring', 'is-wide');
    menu.removeAttribute('popover');

    const fits = inner.scrollWidth <= inner.clientWidth + 1;

    if (fits) {
      header.classList.add('is-wide');
    } else {
      header.classList.remove('is-wide');
      menu.setAttribute('popover', 'auto');
      lastCollapsedWidth = header.clientWidth;
      if (wasOpen && typeof menu.showPopover === 'function') {
        try {
          menu.showPopover();
        } catch (_) {}
      }
    }

    requestAnimationFrame(() => header.classList.remove('is-measuring'));
  };

  measure();

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => {
      if (header.classList.contains('is-wide') || header.clientWidth > lastCollapsedWidth) {
        measure();
      }
    });
    ro.observe(header);
    ro.observe(menu);
  } else {
    window.addEventListener('resize', measure, { passive: true });
  }

  // Close mobile popover when clicking an in-page link
  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      if (!header.classList.contains('is-wide') && menu.matches(':popover-open')) {
        try {
          menu.hidePopover();
        } catch (_) {}
      }
    });
  });

  // Scroll shadow + back-to-top button
  const backTopBtn = document.querySelector('[data-back-top-btn]');
  const onScroll = () => {
    const scrolled = window.scrollY > 40;
    header.classList.toggle('is-scrolled', scrolled);
    backTopBtn?.classList.toggle('is-visible', window.scrollY > 360);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

/* ---------- Scroll Reveal Fallback (only if CSS view() timeline unsupported) ---------- */
function initScrollReveal() {
  const supportsViewTimeline =
    CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
  const prefersMotion = matchMedia('(prefers-reduced-motion: no-preference)').matches;
  if (supportsViewTimeline || !prefersMotion || typeof IntersectionObserver === 'undefined') {
    return;
  }

  const els = document.querySelectorAll('.reveal');
  if (!els.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
  );

  els.forEach((el) => {
    el.classList.add('io-ready');
    observer.observe(el);
  });
}

/* ---------- Stat Counters (runs once, respects reduced motion) ---------- */
function initCounters() {
  const counters = document.querySelectorAll('[data-count]');
  if (!counters.length) return;

  const formatVal = (val, suffix) => val.toLocaleString('en-IN') + suffix;
  const prefersMotion = matchMedia('(prefers-reduced-motion: no-preference)').matches;

  const runCounter = (el) => {
    const target = Number(el.dataset.count) || 0;
    const suffix = el.dataset.suffix || '';
    if (!prefersMotion) {
      el.textContent = formatVal(target, suffix);
      return;
    }

    const duration = 900;
    const start = performance.now();

    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = formatVal(Math.round(target * eased), suffix);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if (typeof IntersectionObserver === 'undefined') {
    counters.forEach(runCounter);
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          runCounter(entry.target);
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.4 }
  );

  counters.forEach((el) => io.observe(el));
}

/* ---------- Marquee Pause / Play Control (WCAG 2.2.2) ---------- */
function initMarqueeControls() {
  const btn = document.querySelector('[data-marquee-toggle]');
  const viewport = document.querySelector('[data-marquee-viewport]');
  if (!btn || !viewport) return;

  const label = btn.querySelector('[data-label]');
  const pauseIcon = btn.querySelector('[data-icon-pause]');
  const playIcon = btn.querySelector('[data-icon-play]');

  btn.addEventListener('click', () => {
    const paused = viewport.classList.toggle('is-paused');
    if (label) label.textContent = paused ? 'Play' : 'Pause';
    btn.setAttribute(
      'aria-label',
      paused ? 'Play scrolling client list' : 'Pause scrolling client list'
    );
    if (pauseIcon) pauseIcon.toggleAttribute('hidden', paused);
    if (playIcon) playIcon.toggleAttribute('hidden', !paused);
  });
}

/* ---------- Accessible :user-invalid ARIA Sync + Fallback ---------- */
function initFormAccessibility() {
  const forms = document.querySelectorAll('form[data-validate]');
  if (!forms.length) return;

  const linkError = (el, shown) => {
    const errorId = el.dataset?.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.classList.add('visually-hidden');
  document.body.append(announcer);
  let announceTimer;
  let announcedField;

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy.querySelectorAll('[role="img"][aria-label]').forEach((n) =>
      n.replaceWith(`${n.getAttribute('aria-label')}: `)
    );
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  const announceError = (el) => {
    const error = el.dataset?.error ? document.getElementById(el.dataset.error) : null;
    if (!error) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announcedField = el;
    announceTimer = setTimeout(() => {
      announcer.textContent = label + spokenText(error);
    }, 500);
  };

  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
  const flagged = new WeakSet();
  const announced = new WeakSet();
  const dirty = new WeakMap();

  const syncAria = (el, announce = false, forceInvalid = false) => {
    if (!el.matches?.('input, select, textarea')) return;
    const invalid = supportsUserInvalid
      ? el.matches(':user-invalid')
      : forceInvalid || (dirty.get(el)?.hasBlurred && !el.validity.valid);

    if (!supportsUserInvalid && (dirty.get(el)?.hasBlurred || forceInvalid)) {
      el.classList.toggle('user-invalid-fallback', !el.validity.valid);
      el.classList.toggle('user-valid-fallback', el.validity.valid);
    }

    if (invalid) {
      if (announce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = '';
      }
    }
  };

  forms.forEach((form) => {
    form.querySelectorAll('input, select, textarea').forEach((el) => syncAria(el));

    form.addEventListener(
      'blur',
      (e) => {
        const state = dirty.get(e.target) || { interacted: false, hasBlurred: false };
        state.hasBlurred = true;
        dirty.set(e.target, state);
        syncAria(e.target, true);
      },
      true
    );

    form.addEventListener('input', (e) => {
      const state = dirty.get(e.target) || { interacted: false, hasBlurred: false };
      state.interacted = true;
      dirty.set(e.target, state);
      if (e.target.hasAttribute('aria-invalid')) syncAria(e.target);
    });

    form.addEventListener(
      'change',
      (e) => {
        const state = dirty.get(e.target) || { interacted: false, hasBlurred: false };
        state.interacted = true;
        state.hasBlurred = true;
        dirty.set(e.target, state);
        syncAria(e.target, true);
      },
      true
    );

    form.addEventListener(
      'invalid',
      (e) => {
        announced.add(e.target);
        syncAria(e.target, false, true);
      },
      true
    );

    form.addEventListener(
      'reset',
      () => {
        setTimeout(() => {
          [...form.elements].forEach((el) => {
            dirty.delete(el);
            el.classList.remove('user-invalid-fallback', 'user-valid-fallback');
            syncAria(el);
          });
          const status = form.querySelector('.form-status');
          if (status) status.hidden = true;
        });
      },
      true
    );
  });
}

/* ---------- Toast Helper ---------- */
function showToast(message, type = 'info') {
  document.querySelector('.toast')?.remove();
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const text = document.createElement('span');
  text.textContent = message;

  const close = document.createElement('button');
  close.type = 'button';
  close.setAttribute('aria-label', 'Dismiss notification');
  close.textContent = '×';
  close.addEventListener('click', () => toast.remove());

  toast.append(text, close);
  document.body.append(toast);

  setTimeout(() => toast.remove(), 6000);
}

/* ---------- Static Form Submission Helper (Email / WhatsApp / optional Formspree) ---------- */
function buildMessage(heading, entries) {
  const lines = [heading, ''];
  for (const [label, value] of entries) {
    if (value && String(value).trim()) {
      lines.push(`${label}: ${String(value).trim()}`);
    }
  }
  lines.push('', `Submitted via ${SITE_CONFIG.companyName} website`);
  return lines.join('\n');
}

function renderStatusBox(form, title, description, subject, messageText) {
  let box = form.querySelector('.form-status');
  if (!box) {
    box = document.createElement('div');
    box.className = 'form-status';
    box.setAttribute('role', 'status');
    form.append(box);
  }

  const mailtoUrl = `mailto:${SITE_CONFIG.email}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(messageText)}`;
  const waUrl = `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(
    messageText
  )}`;

  box.replaceChildren();
  const h4 = document.createElement('h4');
  h4.textContent = title;
  const p = document.createElement('p');
  p.textContent = description;

  const actions = document.createElement('div');
  actions.className = 'form-status-actions';

  const waLink = document.createElement('a');
  waLink.href = waUrl;
  waLink.target = '_blank';
  waLink.rel = 'noopener noreferrer';
  waLink.className = 'btn btn-whatsapp';
  waLink.textContent = 'Send via WhatsApp';

  const mailLink = document.createElement('a');
  mailLink.href = mailtoUrl;
  mailLink.className = 'btn btn-navy';
  mailLink.textContent = 'Send via Email';

  actions.append(waLink, mailLink);
  box.append(h4, p, actions);
  box.hidden = false;
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function handleStaticSubmit(form, subject, messageText, formData) {
  const submitBtn = form.querySelector('button[type="submit"]');
  const origText = submitBtn?.textContent;

  if (SITE_CONFIG.formspreeEndpoint) {
    try {
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }
      const res = await fetch(SITE_CONFIG.formspreeEndpoint, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData,
      });
      if (res.ok) {
        showToast('Submitted! Our team will reach out shortly.', 'success');
        form.reset();
        return;
      }
      throw new Error('Submission failed');
    } catch (_) {
      showToast('Could not send automatically — use WhatsApp or Email below.', 'error');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    }
  }

  renderStatusBox(
    form,
    'Ready to send!',
    'Choose WhatsApp for the fastest response or Email to send your details to our team.',
    subject,
    messageText
  );
  showToast('Details prepared — choose WhatsApp or Email to send.', 'success');
}

function initForms() {
  // Quote / Requirement form
  const reqForm = document.getElementById('requirementForm');
  reqForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!reqForm.checkValidity()) {
      reqForm.querySelector(':invalid')?.focus();
      return;
    }
    const fd = new FormData(reqForm);
    const data = Object.fromEntries(fd);
    const msg = buildMessage('New Freight Quote Request', [
      ['Name', data.customerName],
      ['Phone', data.customerPhone],
      ['Email', data.customerEmail],
      ['Company', data.companyName],
      ['Pickup Location', data.pickupLocation],
      ['Delivery Location', data.deliveryLocation],
      ['Service Type', data.shipmentType],
      ['Truck Type', data.truckType],
      ['Weight (tons)', data.weight],
      ['Dimensions (L×W×H ft)', [data.length, data.width, data.height].filter(Boolean).join(' × ')],
      ['Urgency', data.urgency],
      ['Budget Range', data.budget],
      ['Cargo Description', data.cargoDescription],
      ['Special Requirements', data.specialRequirements],
    ]);
    handleStaticSubmit(reqForm, `Quote Request - ${data.customerName}`, msg, fd);
  });

  // Contact form
  const contactForm = document.getElementById('contactForm');
  contactForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!contactForm.checkValidity()) {
      contactForm.querySelector(':invalid')?.focus();
      return;
    }
    const fd = new FormData(contactForm);
    const data = Object.fromEntries(fd);
    const msg = buildMessage('New Website Inquiry', [
      ['Name', data.name],
      ['Email', data.email],
      ['Phone', data.phone],
      ['Company', data.company],
      ['Service Needed', data.service],
      ['Message', data.message],
    ]);
    handleStaticSubmit(contactForm, `Inquiry - ${data.name}`, msg, fd);
  });

  // Career application form
  const appForm = document.getElementById('applicationForm');
  appForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!appForm.checkValidity()) {
      appForm.querySelector(':invalid')?.focus();
      return;
    }
    const fd = new FormData(appForm);
    const data = Object.fromEntries(fd);
    const msg = buildMessage('New Job Application', [
      ['Applicant', data.fullName],
      ['Email', data.email],
      ['Phone', data.phone],
      ['Position', data.position],
      ['Experience', data.experience],
      ['Education', data.education],
      ['Why Transcore', data.motivation],
    ]);
    handleStaticSubmit(
      appForm,
      `Job Application: ${data.position} - ${data.fullName}`,
      msg,
      fd
    );
  });

  // Newsletter form
  const newsletterForm = document.getElementById('newsletterForm');
  newsletterForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!newsletterForm.checkValidity()) {
      newsletterForm.querySelector(':invalid')?.focus();
      return;
    }
    const email = new FormData(newsletterForm).get('email_address');
    const mailtoUrl = `mailto:${SITE_CONFIG.email}?subject=${encodeURIComponent(
      'Newsletter Subscription'
    )}&body=${encodeURIComponent(`Please subscribe ${email} to Transcore Logistics updates and offers.`)}`;
    window.location.href = mailtoUrl;
    showToast('Opening your email app to confirm subscription.', 'success');
    newsletterForm.reset();
  });
}

/* ---------- Careers Filter & Apply Buttons ---------- */
function initCareers() {
  const filterBtns = document.querySelectorAll('[data-job-filter]');
  const jobCards = document.querySelectorAll('[data-job-category]');
  if (filterBtns.length && jobCards.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const category = btn.dataset.jobFilter;
        filterBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        jobCards.forEach((card) => {
          card.hidden = category !== 'all' && card.dataset.jobCategory !== category;
        });
      });
    });
  }

  document.querySelectorAll('[data-apply-position]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const select = document.getElementById('appPosition');
      if (select) {
        select.value = btn.dataset.applyPosition;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
      document.getElementById('application-section')?.scrollIntoView({ behavior: 'smooth' });
      select?.focus({ preventScroll: true });
    });
  });
}

/* ---------- Dynamic Footer Year ---------- */
function initYear() {
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initScrollReveal();
  initCounters();
  initMarqueeControls();
  initFormAccessibility();
  initForms();
  initCareers();
  initYear();
});
