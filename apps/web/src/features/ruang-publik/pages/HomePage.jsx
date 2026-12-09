import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { LazyViewport } from '../../../components';
import '../styles/landingPage.css';

import HeroSection from '../components/HeroSection';
import StatistikSection from '../components/StatistikSection';
import MarqueeSection from '../components/MarqueeSection';

const AlurStorytellingSection = lazy(() => import('../components/AlurStorytellingSection'));
const CekFasilitasSection = lazy(() => import('../components/CekFasilitasSection'));
const RuangPilihanSection = lazy(() => import('../components/RuangPilihanSection'));
const PetaSimulasiSection = lazy(() => import('../components/PetaSimulasiSection'));
const FiturDemoSection = lazy(() => import('../components/FiturDemoSection'));
const FaqSection = lazy(() => import('../components/FaqSection'));
const CtaSimulasiSection = lazy(() => import('../components/CtaSimulasiSection'));
const ModalDetailRuang = lazy(() => import('../components/ModalDetailRuang'));
const ModalSimulasiLapor = lazy(() => import('../components/ModalSimulasiLapor'));

export const HomePage = () => {
  const location = useLocation();
  const rootRef = useRef(null);
  const progressRef = useRef(null);
  const petaAnchorRef = useRef(null);
  const [detailSpace, setDetailSpace] = useState(null);
  const [focusedMapSpace, setFocusedMapSpace] = useState(null);
  const [simulasiOpen, setSimulasiOpen] = useState(false);
  const [simulasiSpace, setSimulasiSpace] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = (msg, icon = '') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ msg, icon });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 2800);
  };

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    // Kumpulkan elemen parallax sekali, bukan querySelectorAll di tiap event scroll.
    const ctaLayers = Array.from(root.querySelectorAll('.lp-cta-box .lp-layer[data-p]')).map(
      (el) => ({
        el,
        host: el.closest('.lp-cta-box'),
        strength: parseFloat(el.dataset.p || '0'),
      })
    );
    const giants = Array.from(root.querySelectorAll('.lp-giant')).map((el) => ({
      el,
      host: el.closest('section'),
    }));
    const decorations = Array.from(root.querySelectorAll('.lp-dec[data-p]')).map((el) => ({
      el,
      host: el.closest('section'),
      strength: parseFloat(el.dataset.p || '0'),
    }));

    let rafId = null;

    const applyScrollEffects = () => {
      rafId = null;

      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${Math.min(
          1,
          Math.max(0, window.scrollY / max)
        )})`;
      }

      const reduce =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) return;

      const vh = window.innerHeight;

      ctaLayers.forEach(({ el, host, strength }) => {
        if (!host) return;
        const r = host.getBoundingClientRect();
        if (r.bottom < -150 || r.top > vh + 150) return;
        const c = vh / 2 - (r.top + r.height / 2);
        el.style.translate = `0px ${(c * strength).toFixed(1)}px`;
      });

      giants.forEach(({ el, host }) => {
        if (!host) return;
        const r = host.getBoundingClientRect();
        if (r.bottom < -150 || r.top > vh + 150) return;
        const c = vh / 2 - (r.top + r.height / 2);
        el.style.translate = `${(c * 0.25).toFixed(1)}px 0px`;
      });

      decorations.forEach(({ el, host, strength }) => {
        if (!host) return;
        const r = host.getBoundingClientRect();
        if (r.bottom < -250 || r.top > vh + 250) return;
        const c = vh / 2 - (r.top + r.height / 2);
        el.style.translate = `0px ${(c * strength).toFixed(1)}px`;
      });
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(applyScrollEffects);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    applyScrollEffects();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  // Scroll-reveal (.lp-rv) via IntersectionObserver + MutationObserver untuk section lazy
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    const amatiElemen = () => {
      root.querySelectorAll('.lp-rv:not(.in):not([data-rv-watched])').forEach((el, i) => {
        el.dataset.rvWatched = '1';
        el.style.transitionDelay = `${(i % 4) * 80}ms`;
        io.observe(el);
      });
    };

    amatiElemen();
    const mo = typeof MutationObserver !== 'undefined' ? new MutationObserver(amatiElemen) : null;
    if (mo) mo.observe(root, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      if (mo) mo.disconnect();
    };
  }, []);

  // Efek desktop interaktif: cursor ring, 3D tilt kartu, tombol magnetik, dan parallax layer CTA
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof window === 'undefined') return undefined;

    const reduce =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine =
      window.matchMedia && window.matchMedia('(pointer: fine)').matches;

    if (reduce || !fine) return undefined;

    // 3D Tilt pada .lp-card
    const cards = Array.from(root.querySelectorAll('.lp-card'));
    const cardCleanups = cards.map((card) => {
      const onMove = (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(700px) rotateX(${(-py * 8).toFixed(2)}deg) rotateY(${(px * 10).toFixed(2)}deg) translateY(-4px)`;
      };
      const onLeave = () => {
        card.style.transform = '';
      };
      card.addEventListener('pointermove', onMove);
      card.addEventListener('pointerleave', onLeave);
      return () => {
        card.removeEventListener('pointermove', onMove);
        card.removeEventListener('pointerleave', onLeave);
      };
    });

    // Magnetic buttons
    const btns = Array.from(root.querySelectorAll('button.btn, .lp-chip'));
    const btnCleanups = btns.map((btn) => {
      btn.classList.add('lp-mg');
      const onMove = (e) => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - r.left - r.width / 2) * 0.22;
        const dy = (e.clientY - r.top - r.height / 2) * 0.3;
        btn.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
      };
      const onLeave = () => {
        btn.style.translate = '';
      };
      btn.addEventListener('pointermove', onMove);
      btn.addEventListener('pointerleave', onLeave);
      return () => {
        btn.removeEventListener('pointermove', onMove);
        btn.removeEventListener('pointerleave', onLeave);
      };
    });

    return () => {
      cardCleanups.forEach((fn) => fn());
      btnCleanups.forEach((fn) => fn());
    };
  }, []);

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.replace('#', '');
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash]);

  const handleOpenSimulasi = (space = null) => {
    setSimulasiSpace(space);
    setSimulasiOpen(true);
  };

  return (
    <div className="lp-root" ref={rootRef}>
      {/* SVG Symbols untuk Hero, Kartu Ruang, dan Dekorasi */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <symbol id="lp-tree" viewBox="0 0 120 200">
            <rect x="55" y="90" width="10" height="110" rx="5" fill="#0F766E" />
            <circle cx="60" cy="60" r="56" fill="#F59E0B" />
          </symbol>
          <symbol id="lp-bench" viewBox="0 0 160 70">
            <rect x="0" y="8" width="160" height="12" rx="6" fill="#F59E0B" />
            <rect x="14" y="20" width="8" height="40" fill="#F59E0B" />
            <rect x="138" y="20" width="8" height="40" fill="#F59E0B" />
          </symbol>
          <symbol id="lp-leaf" viewBox="0 0 40 40">
            <path d="M4 36C4 14 18 4 36 4c0 20-10 32-32 32Z" fill="#10B981" />
            <path d="M6 34 28 12" stroke="#0F766E" strokeWidth="2" />
          </symbol>
          <symbol id="lp-pin" viewBox="0 0 32 44">
            <path
              d="M16 0C7 0 0 7 0 16c0 12 16 28 16 28s16-16 16-28C32 7 25 0 16 0Z"
              fill="#F59E0B"
            />
            <circle cx="16" cy="16" r="6" fill="#fff" />
          </symbol>
        </defs>
      </svg>

      {/* Scroll Progress Bar */}
      <div className="lp-progress" ref={progressRef} aria-hidden="true" />

      {/* Cursor Ring Follower */}
      {/* Seksi 1: Hero SVG Parallax Interaktif */}
      <HeroSection />

      {/* Seksi 2: Statistik Platform */}
      <StatistikSection />

      {/* Seksi 3: Marquee Ticker Dinamis */}
      <MarqueeSection
        onOpenSimulasi={() => handleOpenSimulasi(null)}
        onToast={showToast}
      />

      {/* Seksi 4: Alur Partisipasi Warga */}
      <LazyViewport height="420px">
        <AlurStorytellingSection />
      </LazyViewport>

      {/* Seksi 5: Cek Kondisi Fasilitas */}
      <LazyViewport height="380px">
        <CekFasilitasSection />
      </LazyViewport>

      {/* Seksi 6: Ruang Publik Pilihan (Horizontal Sticky Track) */}
      <LazyViewport height="520px">
        <RuangPilihanSection
          onOpenDetail={(space) => setDetailSpace(space)}
          onOpenLapor={(space) => handleOpenSimulasi(space)}
          onToast={showToast}
        />
      </LazyViewport>

      {/* Seksi 7: Peta Interaktif & Simulasi Haversine */}
      <div ref={petaAnchorRef}>
        <LazyViewport height="560px">
          <PetaSimulasiSection
            focusedSpace={focusedMapSpace}
            onOpenDetail={(space) => setDetailSpace(space)}
            onOpenLapor={(space) => handleOpenSimulasi(space)}
            onToast={showToast}
          />
        </LazyViewport>
      </div>

      {/* Seksi 8: Fitur Utama Platform */}
      <LazyViewport height="420px">
        <FiturDemoSection onToast={showToast} />
      </LazyViewport>

      {/* Seksi 9: FAQ Interaktif */}
      <LazyViewport height="380px">
        <FaqSection onToast={showToast} />
      </LazyViewport>

      {/* Seksi 10: Banner CTA */}
      <LazyViewport height="300px">
        <CtaSimulasiSection onOpenSimulasi={() => handleOpenSimulasi(null)} />
      </LazyViewport>

      {/* Modals (hanya diunduh saat dibuka) */}
      {detailSpace && (
        <Suspense fallback={null}>
          <ModalDetailRuang
            isOpen={!!detailSpace}
            space={detailSpace}
            onClose={() => setDetailSpace(null)}
            onOpenLapor={(space) => handleOpenSimulasi(space)}
            onShowOnMap={(space) => {
              setFocusedMapSpace({ ...space, _ts: Date.now() });
              const petaEl = document.getElementById('peta') || petaAnchorRef.current;
              if (petaEl) petaEl.scrollIntoView({ behavior: 'smooth' });
            }}
          />
        </Suspense>
      )}

      {simulasiOpen && (
        <Suspense fallback={null}>
          <ModalSimulasiLapor
            isOpen={simulasiOpen}
            initialSpace={simulasiSpace}
            onClose={() => setSimulasiOpen(false)}
            onToast={showToast}
          />
        </Suspense>
      )}

      {toast && (
        <div className="lp-toast" role="status" aria-live="polite">
          {toast.icon && <span>{toast.icon}</span>}
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
};

export default HomePage;
