/* ============================================================
   DEBORATO CHAUDHURY — PORTFOLIO  |  script.js  v2.0
   Features: Preloader, Cursor, Scroll Reveal, Parallax,
             Hero Canvas, Scramble Text, Tilt Cards,
             Magnetic Buttons, Horizontal Drag Scroll,
             Scroll Progress, Nav Shrink, Active Nav,
             Counter Animations, Contact Form, Scroll Top,
             Mobile Menu, Click Sound
   ============================================================ */

'use strict';

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE_POINTER = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ─────────────────────────────────────────────
   1. PRELOADER
───────────────────────────────────────────── */
(function initPreloader() {
  const preNum    = document.getElementById('preloader-num');
  const preBar    = document.getElementById('preloader-bar');
  const preloader = document.getElementById('preloader');
  if (!preloader) return;

  // Show the full loading animation only once per session
  let seen = false;
  try { seen = sessionStorage.getItem('preloaded') === '1'; } catch (_) {}
  if (seen || REDUCED) {
    preloader.style.display = 'none';
    setTimeout(startScrambles, 0);
    return;
  }
  try { sessionStorage.setItem('preloaded', '1'); } catch (_) {}

  let count = 0;
  const tick = setInterval(() => {
    count += Math.floor(Math.random() * 8) + 2;
    if (count >= 100) count = 100;
    preNum.textContent = String(count).padStart(2, '0');
    preBar.style.width = count + '%';
    if (count === 100) {
      clearInterval(tick);
      setTimeout(() => {
        preloader.style.transition = 'opacity 0.6s ease';
        preloader.style.opacity    = '0';
        setTimeout(() => {
          preloader.style.display = 'none';
          // Trigger page-in curtain
          const curtain = document.getElementById('curtain');
          if (curtain) {
            curtain.classList.add('out');
            setTimeout(() => curtain.classList.remove('out'), 500);
          }
          startScrambles();
        }, 600);
      }, 300);
    }
  }, 35);
})();

/* ─────────────────────────────────────────────
   2. CUSTOM CURSOR  (smooth lag ring)
───────────────────────────────────────────── */
(function initCursor() {
  const dot  = document.getElementById('cursor');
  const ring = document.getElementById('cursor-ring');
  const txt  = document.getElementById('cursor-text');
  if (!dot || !FINE_POINTER) return;

  let mx = -100, my = -100;
  let rx = -100, ry = -100;

  document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });

  (function loop() {
    rx += (mx - rx) * 0.15;
    ry += (my - ry) * 0.15;
    dot.style.transform  = `translate(${mx - 5}px,${my - 5}px)`;
    ring.style.transform = `translate(${rx - 18}px,${ry - 18}px)`;
    txt.style.transform  = `translate(${mx + 14}px,${my - 14}px)`;
    requestAnimationFrame(loop);
  })();

  // Hover expand
  document.querySelectorAll('a, button, .proj-card, .skill-card, .project-item').forEach(el => {
    el.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
    el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
  });

  // Drag label on scroll wrapper
  const wrapper = document.querySelector('.projects-scroll-wrapper');
  if (wrapper) {
    wrapper.addEventListener('mouseenter', () => {
      txt.textContent = 'Drag';
      document.body.classList.add('cursor-drag', 'cursor-text-show');
    });
    wrapper.addEventListener('mouseleave', () => {
      document.body.classList.remove('cursor-drag', 'cursor-text-show');
    });
  }
})();

/* ─────────────────────────────────────────────
   3. HERO 3D GLOBE  (canvas, no library)
───────────────────────────────────────────── */
(function initHero3D() {
  // A lightweight 3D wireframe globe with an orbiting ring, drawn on a 2D
  // canvas (no 3D library). It slowly rotates, tilts toward the mouse,
  // pauses when the hero is off screen, and draws a single still frame
  // for visitors who prefer reduced motion.
  const canvas = document.getElementById('heroCanvas');
  const hero   = document.getElementById('hero');
  if (!canvas || !hero) return;
  const ctx   = canvas.getContext('2d');
  const DPR   = Math.min(window.devicePixelRatio || 1, 2);
  const small = window.matchMedia('(max-width: 768px)').matches;
  const ACCENT = '200,240,96';

  // Points evenly spread on a sphere (Fibonacci lattice)
  const N = small ? 240 : 480;
  const pts = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const t = golden * i;
    pts.push([Math.cos(t) * r, y, Math.sin(t) * r]);
  }

  // Connect each point to its close neighbours once, so it reads as a mesh
  const spacing = Math.sqrt((4 * Math.PI) / N);
  const maxD2   = Math.pow(spacing * 1.45, 2);
  const edges   = [];
  for (let i = 0; i < N; i++) {
    for (let j = i + 1; j < N; j++) {
      const dx = pts[i][0] - pts[j][0], dy = pts[i][1] - pts[j][1], dz = pts[i][2] - pts[j][2];
      if (dx * dx + dy * dy + dz * dz < maxD2) edges.push(i, j);
    }
  }

  // Orbit ring particles
  const RING = small ? 40 : 70;
  const ring = [];
  for (let i = 0; i < RING; i++) ring.push((i / RING) * Math.PI * 2);

  let W, H, cx, cy, R;
  function resize() {
    W = canvas.offsetWidth; H = canvas.offsetHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (small) { R = W * 0.36; cx = W * 0.72; cy = H * 0.2; }
    else       { R = Math.min(W * 0.21, H * 0.34); cx = W * 0.76; cy = H * 0.45; }
  }
  resize();
  window.addEventListener('resize', resize);

  let rotY = 0.6, tiltX = 0.35, tiltY = 0, targetX = 0.35, targetY = 0, ringT = 0;
  if (FINE_POINTER && !small) {
    window.addEventListener('mousemove', e => {
      targetY = (e.clientX / window.innerWidth  - 0.5) * 0.6;
      targetX = 0.35 + (e.clientY / window.innerHeight - 0.5) * 0.4;
    }, { passive: true });
  }

  const proj = new Float32Array(N * 3);
  const FOV  = 2.8;
  const fade = small ? 0.55 : 1;

  function project(x, y, z, ay, ax, out, k) {
    // rotate around Y, then X
    const cosY = Math.cos(ay), sinY = Math.sin(ay);
    const x1 = x * cosY + z * sinY, z1 = -x * sinY + z * cosY;
    const cosX = Math.cos(ax), sinX = Math.sin(ax);
    const y2 = y * cosX - z1 * sinX, z2 = y * sinX + z1 * cosX;
    const f = FOV / (FOV - z2);
    out[k] = cx + x1 * R * f; out[k + 1] = cy + y2 * R * f; out[k + 2] = (z2 + 1) / 2; // depth 0 (back) → 1 (front)
  }

  function frame() {
    ctx.clearRect(0, 0, W, H);
    tiltX += (targetX - tiltX) * 0.05;
    tiltY += (targetY - tiltY) * 0.05;
    const ay = rotY + tiltY;

    // soft glow behind the globe
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.6);
    g.addColorStop(0, `rgba(${ACCENT},${0.07 * fade})`);
    g.addColorStop(1, `rgba(${ACCENT},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(cx - R * 1.6, cy - R * 1.6, R * 3.2, R * 3.2);

    for (let i = 0; i < N; i++) project(pts[i][0], pts[i][1], pts[i][2], ay, tiltX, proj, i * 3);

    // mesh lines, batched into depth bands so there are only a few draw calls
    const BANDS = 4;
    ctx.lineWidth = 0.6;
    for (let band = 0; band < BANDS; band++) {
      ctx.beginPath();
      for (let e = 0; e < edges.length; e += 2) {
        const a = edges[e] * 3, b = edges[e + 1] * 3;
        const d = (proj[a + 2] + proj[b + 2]) / 2;
        if (Math.min(BANDS - 1, Math.floor(d * BANDS)) !== band) continue;
        ctx.moveTo(proj[a], proj[a + 1]);
        ctx.lineTo(proj[b], proj[b + 1]);
      }
      ctx.strokeStyle = `rgba(${ACCENT},${(0.025 + 0.11 * (band / (BANDS - 1))) * fade})`;
      ctx.stroke();
    }

    // points
    for (let i = 0; i < N; i++) {
      const k = i * 3, d = proj[k + 2];
      ctx.fillStyle = `rgba(${ACCENT},${(0.12 + 0.6 * d * d) * fade})`;
      const s = 0.5 + 1.5 * d;
      ctx.fillRect(proj[k] - s / 2, proj[k + 1] - s / 2, s, s);
    }

    // orbit ring on a tilted plane
    const tmp = [0, 0, 0];
    for (let i = 0; i < RING; i++) {
      const t = ring[i] + ringT;
      const x = Math.cos(t) * 1.32, z = Math.sin(t) * 1.32, y = Math.sin(t) * 0.3;
      project(x, y, z, ay * 0.4 + 0.3, tiltX + 0.25, tmp, 0);
      const d = tmp[2];
      ctx.fillStyle = `rgba(${ACCENT},${(0.08 + 0.5 * d) * fade})`;
      ctx.beginPath();
      ctx.arc(tmp[0], tmp[1], 0.6 + 1.6 * d, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (REDUCED) { frame(); window.addEventListener('resize', frame); return; }

  let running = false, raf = 0;
  function loop() {
    rotY  += 0.0022;
    ringT += 0.004;
    frame();
    raf = requestAnimationFrame(loop);
  }
  // Only animate while the hero is visible
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !running) { running = true; loop(); }
    else if (!entry.isIntersecting && running) { running = false; cancelAnimationFrame(raf); }
  }, { threshold: 0 }).observe(hero);
})();

/* ─────────────────────────────────────────────
   4. TEXT SCRAMBLE  (hero title)
───────────────────────────────────────────── */
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';

function scrambleElement(el, delay = 0) {
  const original = el.dataset.text || el.textContent;
  el.textContent = original;
  let frame = 0;
  const totalFrames = 20;
  setTimeout(() => {
    const iv = setInterval(() => {
      el.textContent = original
        .split('')
        .map((ch, i) => {
          if (ch === ' ') return ' ';
          if (i < (frame / totalFrames) * original.length) return ch;
          return CHARS[Math.floor(Math.random() * CHARS.length)];
        })
        .join('');
      frame++;
      if (frame > totalFrames) { el.textContent = original; clearInterval(iv); }
    }, 40);
  }, delay);
}

function startScrambles() {
  if (REDUCED) return;
  document.querySelectorAll('.scramble-word').forEach((el, i) => scrambleElement(el, i * 180));
}

/* ─────────────────────────────────────────────
   5. SCROLL REVEAL
───────────────────────────────────────────── */
(function initReveal() {
  const els = document.querySelectorAll('.reveal');
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        // Trigger counter if needed
        if (e.target.querySelector('.counter')) {
          e.target.querySelectorAll('.counter').forEach(animateCounter);
        }
        if (e.target.classList.contains('counter')) {
          animateCounter(e.target);
        }
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });
  els.forEach(el => obs.observe(el));
})();

/* ─────────────────────────────────────────────
   6. ANIMATED COUNTERS
───────────────────────────────────────────── */
function animateCounter(el) {
  const target  = parseInt(el.dataset.target, 10);
  const dur     = 1200;
  const start   = performance.now();
  (function tick(now) {
    const progress = Math.min((now - start) / dur, 1);
    const ease     = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.floor(ease * target) + '+';
    if (progress < 1) requestAnimationFrame(tick);
    else el.textContent = target + '+';
  })(start);
}

/* ─────────────────────────────────────────────
   7. HERO PARALLAX
───────────────────────────────────────────── */
(function initParallax() {
  const bgText = document.getElementById('heroBgText');
  if (!bgText || REDUCED) return;
  window.addEventListener('scroll', () => {
    bgText.style.transform = `translate(-50%, calc(-50% + ${window.scrollY * 0.28}px))`;
  }, { passive: true });
})();

/* ─────────────────────────────────────────────
   8. SCROLL PROGRESS BAR
───────────────────────────────────────────── */
(function initScrollProgress() {
  const bar = document.getElementById('scroll-progress');
  if (!bar) return;
  window.addEventListener('scroll', () => {
    const pct = (window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100;
    bar.style.width = Math.min(pct, 100) + '%';
  }, { passive: true });
})();

/* ─────────────────────────────────────────────
   9. NAV: shrink on scroll + active highlight
───────────────────────────────────────────── */
(function initNav() {
  const nav     = document.getElementById('nav');
  const links   = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('section[id]');

  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });

  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        links.forEach(l => l.classList.remove('active'));
        const active = document.querySelector(`.nav-link[href="#${e.target.id}"]`);
        if (active) active.classList.add('active');
      }
    });
  }, { rootMargin: '-40% 0px -55% 0px' });

  sections.forEach(s => obs.observe(s));
})();

/* ─────────────────────────────────────────────
   10. MOBILE HAMBURGER MENU
───────────────────────────────────────────── */
(function initMobileMenu() {
  const btn  = document.getElementById('hamburger');
  const menu = document.getElementById('mobileMenu');
  if (!btn || !menu) return;

  function toggle() {
    const isOpen = btn.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(isOpen));
    btn.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
    menu.style.display = isOpen ? 'flex' : 'none';
    setTimeout(() => { if (isOpen) menu.classList.add('open'); }, 10);
    document.body.style.overflow = isOpen ? 'hidden' : '';
  }

  btn.addEventListener('click', toggle);

  document.querySelectorAll('.mob-link').forEach(l => {
    l.addEventListener('click', () => {
      btn.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-label', 'Open menu');
      menu.classList.remove('open');
      setTimeout(() => { menu.style.display = 'none'; }, 400);
      document.body.style.overflow = '';
    });
  });
})();

/* ─────────────────────────────────────────────
   11. 3D TILT ON SKILL CARDS
───────────────────────────────────────────── */
(function initTilt() {
  if (REDUCED) return;
  document.querySelectorAll('[data-tilt]').forEach(card => {
    card.addEventListener('mousemove', e => {
      const { left, top, width, height } = card.getBoundingClientRect();
      const x = (e.clientX - left) / width  - 0.5;
      const y = (e.clientY - top)  / height - 0.5;
      card.style.transform  = `perspective(600px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) scale(1.02)`;
      card.style.boxShadow  = `${-x * 12}px ${y * 12}px 30px rgba(200,240,96,0.08)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
      card.style.boxShadow = '';
    });
  });
})();

/* ─────────────────────────────────────────────
   12. MAGNETIC BUTTONS
───────────────────────────────────────────── */
(function initMagnetic() {
  if (REDUCED || !FINE_POINTER) return;
  document.querySelectorAll('.magnetic').forEach(el => {
    el.addEventListener('mousemove', e => {
      const { left, top, width, height } = el.getBoundingClientRect();
      const cx = left + width  / 2;
      const cy = top  + height / 2;
      const dx = (e.clientX - cx) * 0.35;
      const dy = (e.clientY - cy) * 0.35;
      el.style.transform = `translate(${dx}px, ${dy}px)`;
    });
    el.addEventListener('mouseleave', () => { el.style.transform = ''; });
  });
})();

/* ─────────────────────────────────────────────
   13. HORIZONTAL DRAG SCROLL (Projects)
───────────────────────────────────────────── */
(function initDragScroll() {
  const wrapper = document.querySelector('.projects-scroll-wrapper');
  const track   = document.getElementById('projectsTrack');
  if (!wrapper || !track) return;
  // On phones the cards are stacked vertically (see CSS), so there's nothing to drag.
  if (window.matchMedia('(max-width: 768px)').matches) return;

  let isDown = false, startX, scrollLeft;

  wrapper.addEventListener('mousedown', e => {
    isDown = true; startX = e.pageX - wrapper.offsetLeft;
    scrollLeft = wrapper.scrollLeft;
    document.body.classList.add('cursor-drag');
  });
  window.addEventListener('mouseup', () => {
    isDown = false;
    document.body.classList.remove('cursor-drag');
  });
  wrapper.addEventListener('mousemove', e => {
    if (!isDown) return;
    e.preventDefault();
    const x    = e.pageX - wrapper.offsetLeft;
    const walk = (x - startX) * 1.4;
    wrapper.scrollLeft = scrollLeft - walk;
  });

  // Touch support
  let touchStartX, touchScrollLeft;
  wrapper.addEventListener('touchstart', e => {
    touchStartX  = e.touches[0].pageX;
    touchScrollLeft = wrapper.scrollLeft;
  }, { passive: true });
  wrapper.addEventListener('touchmove', e => {
    const walk = (e.touches[0].pageX - touchStartX) * 1.4;
    wrapper.scrollLeft = touchScrollLeft - walk;
  }, { passive: true });
})();

/* ─────────────────────────────────────────────
   14. SCROLL TO TOP BUTTON
───────────────────────────────────────────── */
(function initScrollTop() {
  const btn = document.getElementById('scrollTop');
  if (!btn) return;

  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 500);
  }, { passive: true });

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();

/* ─────────────────────────────────────────────
   15. CONTACT FORM  (sends real email via Resend, through /api/contact)
───────────────────────────────────────────── */
(function initForm() {
  const form    = document.getElementById('contactForm');
  const success = document.getElementById('formSuccess');
  const errorEl = document.getElementById('formError');
  const mailto  = document.getElementById('formMailto');
  if (!form) return;

  const ENDPOINT = '/api/contact';
  const MY_EMAIL = 'deboratochaudhury2023@gmail.com';
  const btn      = form.querySelector('.form-submit');
  const btnText  = btn.querySelector('.form-submit-text');

  function setBusy(busy) {
    btn.disabled = busy;
    btnText.textContent = busy ? 'Sending…' : 'Send Message';
  }

  // If the API can't send, offer the same message pre-filled in the visitor's email app.
  function showFallback(p) {
    const subject = `Portfolio message from ${p.name}`;
    const body    = `${p.message}\n\n— ${p.name} (${p.email})`;
    mailto.href = `mailto:${MY_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    errorEl.style.display = 'block';
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    errorEl.style.display = 'none';
    success.style.display = 'none';

    const payload = {
      name:    form.querySelector('[name="name"]').value.trim(),
      email:   form.querySelector('[name="email"]').value.trim(),
      message: form.querySelector('[name="message"]').value.trim(),
      company: form.querySelector('[name="company"]').value   // honeypot
    };

    // Bot filled the hidden field: pretend it worked, send nothing.
    if (payload.company) {
      form.reset();
      success.style.display = 'block';
      return;
    }

    setBusy(true);
    const ctrl  = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal
    })
      .then(res => { if (!res.ok) throw new Error('Request failed'); return res.json(); })
      .then(() => {
        form.reset();
        success.style.display = 'block';
        setTimeout(() => { success.style.display = 'none'; }, 6000);
      })
      .catch(() => showFallback(payload))
      .finally(() => { clearTimeout(timer); setBusy(false); });
  });
})();

/* ─────────────────────────────────────────────
   16. PROJECT DEMO VIDEOS  (play in view + lightbox)
───────────────────────────────────────────── */
(function initProjectVideos() {
  const vids = document.querySelectorAll('.proj-video');
  if (!vids.length) return;

  // Play a card's clip only while it is on screen; pause it otherwise.
  // With reduced motion on, cards just show the poster image.
  if (!REDUCED && 'IntersectionObserver' in window) {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) e.target.play().catch(() => {});
        else e.target.pause();
      });
    }, { threshold: 0.5 });
    vids.forEach(v => obs.observe(v));
  }

  const box   = document.getElementById('videoLightbox');
  if (!box) return;
  const video = box.querySelector('video');
  const close = box.querySelector('.video-lightbox-close');

  function open(src, poster) {
    video.innerHTML = `<source src="${src}.mp4" type="video/mp4">`;
    video.poster = poster;
    video.load();
    box.hidden = false;
    document.body.style.overflow = 'hidden';
    vids.forEach(v => v.pause());
    video.play().catch(() => {});
    close.focus();
  }
  function shut() {
    video.pause();
    video.removeAttribute('src');
    video.innerHTML = '';
    box.hidden = true;
    document.body.style.overflow = '';
  }

  document.querySelectorAll('.proj-expand').forEach(btn => {
    btn.addEventListener('mousedown', e => e.stopPropagation()); // don't start drag-scroll
    btn.addEventListener('click', e => {
      e.stopPropagation();
      open(btn.dataset.video, btn.dataset.poster);
    });
  });
  close.addEventListener('click', shut);
  box.addEventListener('click', e => { if (e.target === box) shut(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) shut(); });
})();

/* ─────────────────────────────────────────────
   17. CLICK SOUND  (subtle tick)
───────────────────────────────────────────── */
(function initSound() {
  let ctx = null;
  function playTick() {
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type = 'sine'; osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
      osc.start(); osc.stop(ctx.currentTime + 0.08);
    } catch (_) { /* AudioContext not available */ }
  }

  document.querySelectorAll('a, button').forEach(el => {
    el.addEventListener('click', playTick);
  });
})();