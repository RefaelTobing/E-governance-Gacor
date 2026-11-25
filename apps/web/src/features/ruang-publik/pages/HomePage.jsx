import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import '../styles/landingPage.css';

import HeroSection from '../components/HeroSection';
import StatistikSection from '../components/StatistikSection';
import MarqueeSection from '../components/MarqueeSection';
import AlurStorytellingSection from '../components/AlurStorytellingSection';
import CekFasilitasSection from '../components/CekFasilitasSection';
import RuangPilihanSection from '../components/RuangPilihanSection';
import PetaSimulasiSection from '../components/PetaSimulasiSection';
import FiturDemoSection from '../components/FiturDemoSection';
import FaqSection from '../components/FaqSection';
import CtaSimulasiSection from '../components/CtaSimulasiSection';
import ModalDetailRuang from '../components/ModalDetailRuang';
import ModalSimulasiLapor from '../components/ModalSimulasiLapor';

export const HomePage = () => {
  const location = useLocation();
  const rootRef = useRef(null);
  const ringRef = useRef(null);
  const [scrollScale, setScrollScale] = useState(0);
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
    const onScroll = () => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      setScrollScale(Math.min(1, Math.max(0, window.scrollY / max)));

      const root = rootRef.current;
      if (!root) return;
      const reduce =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) return;

      const vh = window.innerHeight;
      root.querySelectorAll('.lp-cta-box .lp-layer[data-p]').forEach((el) => {
        const host = el.closest('.lp-cta-box');
        if (!host) return;
        const r = host.getBoundingClientRect();
        if (r.bottom < -150 || r.top > vh + 150) return;
        const c = vh / 2 - (r.top + r.height / 2);
        const p = parseFloat(el.dataset.p || '0');
        el.style.translate = `0px ${(c * p).toFixed(1)}px`;
      });

      root.querySelectorAll('.lp-giant').forEach((el) => {
        const host = el.closest('section');
        if (!host) return;
        const r = host.getBoundingClientRect();
        if (r.bottom < -150 || r.top > vh + 150) return;
        const c = vh / 2 - (r.top + r.height / 2);
        el.style.translate = `${(c * 0.25).toFixed(1)}px 0px`;
      });

      root.querySelectorAll('.lp-dec[data-p]').forEach((el) => {
        const host = el.closest('section');
        if (!host) return;
        const r = host.getBoundingClientRect();
        if (r.bottom < -250 || r.top > vh + 250) return;
        const c = vh / 2 - (r.top + r.height / 2);
        const p = parseFloat(el.dataset.p || '0');
        el.style.translate = `0px ${(c * p).toFixed(1)}px`;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Scroll-reveal (.lp-rv) via IntersectionObserver
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return undefined;
    const els = Array.from(root.querySelectorAll('.lp-rv'));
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
    els.forEach((el, i) => {
      el.style.transitionDelay = `${(i % 4) * 80}ms`;
      io.observe(el);
    });
    return () => io.disconnect();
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

    let tx = -100;
    let ty = -100;
    let rx = -100;
    let ry = -100;
    let rafId = null;

    const onPointerMove = (e) => {
      tx = e.clientX;
      ty = e.clientY;
      const ring = ringRef.current;
      if (ring) {
        ring.style.opacity = '0.7';
        const isTarget = !!e.target.closest(
          'a,button,.lp-card,.lp-chip,.lp-pin,.lp-mini-pill,select,input'
        );
        ring.classList.toggle('big', isTarget);
      }
    };

    const loop = () => {
      rx += (tx - rx) * 0.18;
      ry += (ty - ry) * 0.18;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate(${rx.toFixed(1)}px, ${ry.toFixed(1)}px)`;
      }
      rafId = requestAnimationFrame(loop);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    rafId = requestAnimationFrame(loop);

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
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) cancelAnimationFrame(rafId);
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
      <div
        className="lp-progress"
        style={{ transform: `scaleX(${scrollScale})` }}
        aria-hidden="true"
      />

      {/* Cursor Ring Follower */}
      <div ref={ringRef} className="lp-ring" aria-hidden="true" />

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
      <AlurStorytellingSection />

      {/* Seksi 5: Cek Kondisi Fasilitas */}
      <CekFasilitasSection />

      {/* Seksi 6: Ruang Publik Pilihan (Horizontal Sticky Track) */}
      <RuangPilihanSection
        onOpenDetail={(space) => setDetailSpace(space)}
        onOpenLapor={(space) => handleOpenSimulasi(space)}
        onToast={showToast}
      />

      {/* Seksi 7: Peta Interaktif & Simulasi Haversine */}
      <PetaSimulasiSection
        focusedSpace={focusedMapSpace}
        onOpenDetail={(space) => setDetailSpace(space)}
        onOpenLapor={(space) => handleOpenSimulasi(space)}
        onToast={showToast}
      />

      {/* Seksi 8: Fitur Utama Platform */}
      <FiturDemoSection onToast={showToast} />

      {/* Seksi 9: FAQ Interaktif */}
      <FaqSection onToast={showToast} />

      {/* Seksi 10: Banner CTA */}
      <CtaSimulasiSection onOpenSimulasi={() => handleOpenSimulasi(null)} />

      {/* Modals */}
      <ModalDetailRuang
        isOpen={!!detailSpace}
        space={detailSpace}
        onClose={() => setDetailSpace(null)}
        onOpenLapor={(space) => handleOpenSimulasi(space)}
        onShowOnMap={(space) => {
          setFocusedMapSpace({ ...space, _ts: Date.now() });
          const petaEl = document.getElementById('peta');
          if (petaEl) petaEl.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      <ModalSimulasiLapor
        isOpen={simulasiOpen}
        initialSpace={simulasiSpace}
        onClose={() => setSimulasiOpen(false)}
        onToast={showToast}
      />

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
