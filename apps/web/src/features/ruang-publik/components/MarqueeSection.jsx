import React, { useEffect, useRef } from 'react';
import { Database, Ruler, ShieldCheck, CheckCircle2, Map } from 'lucide-react';

const MARQUEE_ITEMS = [
  { text: 'Data resmi Satu Data Jakarta', Icon: Database },
  { text: 'Validasi lokasi 100 meter', Icon: Ruler },
  { text: 'Laporan bisa anonim', Icon: ShieldCheck },
  { text: 'Status transparan', Icon: CheckCircle2 },
  { text: 'Peta interaktif', Icon: Map },
];

export const MarqueeSection = ({ onOpenSimulasi, onToast }) => {
  const trackRef = useRef(null);
  const animRef = useRef(null);
  const repeated = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof el.animate !== 'function') return undefined;

    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return undefined;

    const anim = el.animate(
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }],
      { duration: 40000, iterations: Infinity }
    );
    animRef.current = anim;

    let rate = 1;
    let tgt = 1;
    let lastY = window.scrollY;
    let rafId = null;

    const onScroll = () => {
      tgt = 1 + Math.min(8, Math.abs(window.scrollY - lastY) / 2.5);
      lastY = window.scrollY;
    };

    const loop = () => {
      rate += (tgt - rate) * 0.08;
      tgt += (1 - tgt) * 0.05;
      if (animRef.current) {
        animRef.current.playbackRate = rate;
      }
      rafId = requestAnimationFrame(loop);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    rafId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
      anim.cancel();
    };
  }, []);

  const handlePillClick = (text) => {
    if (text.includes('100 meter')) {
      onOpenSimulasi?.();
      onToast?.('Membuka simulasi radius validasi 100 meter');
    } else if (text.includes('anonim')) {
      onOpenSimulasi?.();
      onToast?.('Pelaporan warga mendukung mode anonim');
    } else if (text.includes('Peta')) {
      const petaEl = document.getElementById('peta');
      if (petaEl) petaEl.scrollIntoView({ behavior: 'smooth' });
      onToast?.('Menavigasi ke peta ruang publik');
    } else {
      onToast?.(`Informasi platform: ${text}`);
    }
  };

  return (
    <div className="lp-mq" aria-label="Keunggulan platform RukaJakarta">
      <div
        ref={trackRef}
        className="lp-mq-track"
        onMouseEnter={() => animRef.current?.pause()}
        onMouseLeave={() => animRef.current?.play()}
      >
        {repeated.map(({ text, Icon }, idx) => (
          <button
            key={`${text}-${idx}`}
            type="button"
            className="lp-stk"
            onClick={() => handlePillClick(text)}
          >
            <Icon size={15} color="#0F766E" />
            <span>{text}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default MarqueeSection;
