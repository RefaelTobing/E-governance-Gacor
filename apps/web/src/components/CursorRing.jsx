import React, { useEffect, useRef } from 'react';

const INTERACTIVE_SELECTOR = [
  'a',
  'button',
  'select',
  'input',
  'textarea',
  '[role="button"]',
  '.lp-card',
  '.lp-chip',
  '.lp-pin',
  '.lp-mini-pill',
  '.rp-place-card',
  '.rp-metric-card',
  '.rp-radius-preset-btn',
  '.rp-view-btn',
  '.chip',
].join(',');

/**
 * Kursor cincin interaktif untuk seluruh halaman publik & akun warga.
 * Nonaktif otomatis pada perangkat sentuh atau saat prefers-reduced-motion aktif.
 */
export const CursorRing = () => {
  const ringRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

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
        const isTarget = !!(e.target && e.target.closest && e.target.closest(INTERACTIVE_SELECTOR));
        ring.classList.toggle('big', isTarget);
      }
    };

    const onPointerLeave = () => {
      if (ringRef.current) {
        ringRef.current.style.opacity = '0';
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
    document.addEventListener('mouseleave', onPointerLeave);
    rafId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return <div ref={ringRef} className="lp-ring" aria-hidden="true" />;
};

export default CursorRing;
