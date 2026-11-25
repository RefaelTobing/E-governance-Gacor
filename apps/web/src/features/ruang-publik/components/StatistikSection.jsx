import React, { useEffect, useRef, useState } from 'react';
import { getHomeStatistics } from '../../../services/statsService';
import { getPublicSpacesStats } from '../../../services/ruangPublikService';

const formatAngka = (val) => {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return '—';
  return Number(val).toLocaleString('id-ID');
};

export const StatistikSection = () => {
  const sectionRef = useRef(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(false);
  const [visible, setVisible] = useState(false);
  const [animated, setAnimated] = useState({
    totalRuangPublik: 0,
    totalLaporanSelesai: 0,
    laporanBulanIni: 0,
    tingkatPenyelesaianPersen: 0,
  });

  const loadStats = async () => {
    setError(false);
    const [homeRes] = await Promise.allSettled([getHomeStatistics(), getPublicSpacesStats()]);
    if (homeRes.status === 'fulfilled' && homeRes.value) {
      setStats(homeRes.value);
    } else {
      setStats(null);
      setError(true);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || !stats) return undefined;
    const targets = {
      totalRuangPublik: Number(stats.totalRuangPublik) || 0,
      totalLaporanSelesai: Number(stats.totalLaporanSelesai) || 0,
      laporanBulanIni: Number(stats.laporanBulanIni) || 0,
      tingkatPenyelesaianPersen: Number(stats.tingkatPenyelesaianPersen) || 0,
    };

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      setAnimated(targets);
      return undefined;
    }

    const start = performance.now();
    const duration = 1200;
    let rafId = null;

    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      setAnimated({
        totalRuangPublik: Math.round(targets.totalRuangPublik * ease),
        totalLaporanSelesai: Math.round(targets.totalLaporanSelesai * ease),
        laporanBulanIni: Math.round(targets.laporanBulanIni * ease),
        tingkatPenyelesaianPersen: Math.round(targets.tingkatPenyelesaianPersen * ease),
      });
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [visible, stats]);

  const items = [
    {
      label: 'Ruang publik',
      value: stats?.totalRuangPublik != null ? formatAngka(animated.totalRuangPublik) : '—',
    },
    {
      label: 'Keluhan ditangani',
      value: stats?.totalLaporanSelesai != null ? formatAngka(animated.totalLaporanSelesai) : '—',
    },
    {
      label: 'Laporan bulanan',
      value: stats?.laporanBulanIni != null ? formatAngka(animated.laporanBulanIni) : '—',
    },
    {
      label: 'Tingkat penyelesaian',
      value:
        stats?.tingkatPenyelesaianPersen != null
          ? `${formatAngka(animated.tingkatPenyelesaianPersen)}%`
          : '—',
    },
  ];

  return (
    <section className="lp-stats" id="statistik" ref={sectionRef}>
      <svg className="lp-dec" data-p="0.5" style={{ left: '6%', top: '14%', width: '38px', height: '38px' }} aria-hidden="true"><use href="#lp-pin" /></svg>
      <svg className="lp-dec" data-p="-0.3" style={{ left: '92%', top: '58%', width: '52px', height: '52px' }} aria-hidden="true"><use href="#lp-leaf" /></svg>
      <svg className="lp-dec" data-p="0.35" style={{ left: '48%', top: '6%', width: '30px', height: '30px' }} aria-hidden="true"><use href="#lp-leaf" /></svg>
      <div className="lp-wrap">
        <h2 className="lp-h2 lp-rv">Platform keterbukaan fasilitas publik Jakarta</h2>
        <p className="lp-lead lp-rv">
          Melengkapi JAKI dan JakLapor dengan direktori ruang publik dan riwayat kondisi fasilitas tiap lokasi.
        </p>

        {error && (
          <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '14px', color: '#FEF3C7' }}>Gagal memuat statistik terbaru dari server.</span>
            <button
              type="button"
              onClick={loadStats}
              className="lp-chip"
              style={{ background: '#FFFFFF', color: '#0F766E' }}
            >
              Coba lagi
            </button>
          </div>
        )}

        <div className="lp-stats-grid">
          {items.map((item) => (
            <div key={item.label}>
              <div className="lp-stat-num">{item.value}</div>
              <div className="lp-stat-label">{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default StatistikSection;

