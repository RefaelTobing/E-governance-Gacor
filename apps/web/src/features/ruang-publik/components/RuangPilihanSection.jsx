import React, { useEffect, useRef, useState } from 'react';
import { getPublicSpaces } from '../../../services/ruangPublikService';
import { Button, Skeleton } from '../../../components';
import { burstParticles } from '../utils/landingEffects';

export const DEMO_SPACES = [
  {
    id: 'demo-buperta',
    nama: 'Buperta Cibubur',
    kategori: 'Taman Lingkungan',
    wilayah: 'Jakarta Timur',
    status: 'ok',
    lat: -6.3645,
    lng: 106.8961,
    mapX: 84,
    mapY: 70,
    fasilitas: [
      { nama: 'Arena bermain', status: 'ok' },
      { nama: 'Jalur lari', status: 'ok' },
      { nama: 'Toilet', status: 'warn' },
    ],
  },
  {
    id: 'demo-monas',
    nama: 'Monumen Nasional',
    kategori: 'Taman Kota',
    wilayah: 'Jakarta Pusat',
    status: 'ok',
    lat: -6.1754,
    lng: 106.8272,
    mapX: 48,
    mapY: 42,
    fasilitas: [
      { nama: 'Penerangan', status: 'ok' },
      { nama: 'Toilet', status: 'warn' },
      { nama: 'Bangku', status: 'ok' },
    ],
  },
  {
    id: 'demo-kalijodo',
    nama: 'RPTRA Kalijodo',
    kategori: 'RPTRA',
    wilayah: 'Penjaringan, Jakarta Utara',
    status: 'ok',
    lat: -6.1401,
    lng: 106.7903,
    mapX: 40,
    mapY: 17,
    fasilitas: [
      { nama: 'Arena bermain', status: 'ok' },
      { nama: 'Toilet', status: 'ok' },
      { nama: 'Penerangan', status: 'ok' },
    ],
  },
  {
    id: 'demo-menteng',
    nama: 'Taman Menteng',
    kategori: 'Taman Kota',
    wilayah: 'Jakarta Pusat',
    status: 'warn',
    lat: -6.1964,
    lng: 106.8295,
    mapX: 53,
    mapY: 60,
    fasilitas: [
      { nama: 'Penerangan', status: 'warn' },
      { nama: 'Bangku', status: 'warn' },
      { nama: 'Toilet', status: 'ok' },
    ],
  },
  {
    id: 'demo-cideng',
    nama: 'RPTRA Cideng',
    kategori: 'RPTRA',
    wilayah: 'Jakarta Pusat',
    status: 'bad',
    lat: -6.1705,
    lng: 106.8091,
    mapX: 34,
    mapY: 48,
    fasilitas: [
      { nama: 'Ayunan', status: 'bad' },
      { nama: 'Toilet', status: 'warn' },
      { nama: 'Penerangan', status: 'ok' },
    ],
  },
  {
    id: 'demo-langsat',
    nama: 'Taman Langsat',
    kategori: 'Taman Kota',
    wilayah: 'Jakarta Selatan',
    status: 'ok',
    lat: -6.2442,
    lng: 106.7924,
    mapX: 42,
    mapY: 80,
    fasilitas: [
      { nama: 'Bangku', status: 'ok' },
      { nama: 'Penerangan', status: 'ok' },
      { nama: 'Toilet', status: 'ok' },
    ],
  },
  {
    id: 'demo-pluit',
    nama: 'Taman Waduk Pluit',
    kategori: 'Taman Lingkungan',
    wilayah: 'Jakarta Utara',
    status: 'ok',
    lat: -6.1157,
    lng: 106.7932,
    mapX: 24,
    mapY: 27,
    fasilitas: [
      { nama: 'Jalur lari', status: 'ok' },
      { nama: 'Bangku', status: 'ok' },
      { nama: 'Penerangan', status: 'warn' },
    ],
  },
];

const STATUS_LABEL = { ok: 'Baik', warn: 'Perlu Perhatian', bad: 'Rusak' };
const FILTER_TABS = ['Semua Kategori', 'Taman Kota', 'RPTRA', 'Taman Lingkungan'];

export const getKategoriLabel = (space) => {
  if (!space) return 'Taman Kota';
  if (typeof space.kategori === 'object' && space.kategori !== null) {
    return space.kategori.label || space.kategori_id || 'Taman Kota';
  }
  return space.kategori || space.kategori_id || 'Taman Kota';
};

export const normalizeStatusKey = (s) => {
  if (!s) return 'ok';
  const v = String(s).toLowerCase();
  if (v === 'ok' || v === 'baik') return 'ok';
  if (v === 'warn' || v === 'perlu_perhatian' || v === 'perhatian' || v === 'perlu perhatian') return 'warn';
  if (v === 'bad' || v === 'rusak') return 'bad';
  return 'ok';
};

const computeScore = (space) => {
  if (space.stats) {
    const { baik = 0, perluPerhatian = 0, rusak = 0 } = space.stats;
    const total = baik + perluPerhatian + rusak;
    if (total > 0) return Math.round(((baik + perluPerhatian * 0.5) / total) * 100);
  }
  const list = Array.isArray(space.fasilitas) ? space.fasilitas : [];
  if (!list.length) return 85;
  const sum = list.reduce((acc, f) => {
    const k = normalizeStatusKey(f.status || f.kondisi);
    return acc + (k === 'ok' ? 1 : k === 'warn' ? 0.5 : 0);
  }, 0);
  return Math.round((sum / list.length) * 100);
};

const getStatusKey = (space) => {
  if (space.status) return normalizeStatusKey(space.status);
  const sc = computeScore(space);
  return sc >= 80 ? 'ok' : sc >= 50 ? 'warn' : 'bad';
};

const ParkSvgArt = ({ index }) => {
  if (index % 3 === 1) {
    return (
      <svg viewBox="0 0 300 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <path d="M0 135Q100 110 300 130V160H0Z" fill="#14B8A6" opacity="0.5" />
        <rect x="140" y="30" width="10" height="110" fill="#0F766E" />
        <ellipse cx="145" cy="26" rx="9" ry="14" fill="#F59E0B" />
      </svg>
    );
  }
  if (index % 3 === 2) {
    return (
      <svg viewBox="0 0 300 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <path d="M0 125Q150 95 300 125V160H0Z" fill="#14B8A6" opacity="0.5" />
        <use href="#lp-tree" x="60" y="40" width="55" height="95" />
        <use href="#lp-bench" x="170" y="108" width="80" height="35" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 300 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d="M0 130Q80 100 160 125T300 110V160H0Z" fill="#14B8A6" opacity="0.5" />
      <use href="#lp-tree" x="190" y="30" width="60" height="100" />
      <use href="#lp-bench" x="50" y="105" width="80" height="35" />
    </svg>
  );
};

export const RuangPilihanSection = ({ onOpenDetail, onOpenLapor, onToast }) => {
  const secRef = useRef(null);
  const stickyRef = useRef(null);
  const trackRef = useRef(null);
  const cardRefs = useRef([]);
  const decRefs = useRef([]);
  const [spaces, setSpaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('Semua Kategori');
  const [favorites, setFavorites] = useState({});
  const [activeCardIdx, setActiveCardIdx] = useState(0);
  const progressRef = useRef(null);
  const cachedRef = useRef({ cards: [], medias: [], decs: [] });
  const lastActiveRef = useRef(0);

  useEffect(() => {
    let mounted = true;
    const fetchSpaces = async () => {
      try {
        const data = await getPublicSpaces({ limit: 7 });
        if (mounted) {
          setSpaces(Array.isArray(data) && data.length > 0 ? data : DEMO_SPACES);
        }
      } catch {
        if (mounted) setSpaces(DEMO_SPACES);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchSpaces();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (loading || spaces.length === 0) return undefined;
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return undefined;

    let dist = 0;
    let sh = 0;
    let rafId = null;
    let visible = true;

    const updateTrack = () => {
      rafId = null;
      const sec = secRef.current;
      const track = trackRef.current;
      if (!sec || !track) return;
      const vh = window.innerHeight;
      const r = sec.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) return;

      const p = Math.max(0, Math.min(1, (64 - r.top) / Math.max(1, r.height - sh)));
      track.style.transform = `translate3d(${-p * dist}px, 0, 0)`;
      if (progressRef.current) progressRef.current.style.width = `${p * 100}%`;

      // Dekorasi melayang ikut bergerak horizontal + sinusoidal
      const decOffsets = [220, -160, 300, -250];
      cachedRef.current.decs.forEach((decEl, i) => {
        if (!decEl) return;
        const dx = -p * (decOffsets[i] || 0);
        const dy = Math.sin(p * 8 + i) * 18;
        decEl.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
      });

      // Baca semua posisi dulu, baru tulis style, supaya tidak memicu
      // layout thrash di setiap frame scroll.
      const vw = window.innerWidth;
      const cards = cachedRef.current.cards;
      const rects = cards.map((card) => card.getBoundingClientRect());
      const offsets = rects.map((rect) => (rect.left + rect.width / 2 - vw / 2) / vw);

      const medias = cachedRef.current.medias;
      for (let i = 0; i < medias.length; i += 1) {
        const media = medias[i];
        if (media && Math.abs(offsets[i]) < 1.5) {
          media.style.translate = `${(-offsets[i] * 60).toFixed(1)}px 0px`;
        }
      }

      // Cari kartu yang paling dekat ke tengah viewport
      let best = 0;
      let bd = 1e9;
      for (let i = 0; i < rects.length; i += 1) {
        const d = Math.abs(rects[i].left + rects[i].width / 2 - vw / 2);
        if (d < bd) {
          bd = d;
          best = i;
        }
      }
      if (best !== lastActiveRef.current) {
        lastActiveRef.current = best;
        setActiveCardIdx(best);
      }
    };

    const measure = () => {
      const sec = secRef.current;
      const st = stickyRef.current;
      const track = trackRef.current;
      if (!sec || !st || !track) return;
      const cards = cardRefs.current.filter(Boolean);
      cachedRef.current = {
        cards,
        medias: cards.map((card) =>
          card.querySelector('.lp-place-img svg, .lp-place-img img')
        ),
        decs: decRefs.current.filter(Boolean),
      };
      dist = Math.max(0, track.scrollWidth - window.innerWidth);
      sh = st.offsetHeight;
      sec.style.height = `${dist + sh}px`;
      updateTrack();
    };

    const req = () => {
      if (!visible) return;
      if (!rafId) rafId = requestAnimationFrame(updateTrack);
    };

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visible = entries[0].isIntersecting;
              if (visible) req();
            },
            { rootMargin: '200px 0px' }
          )
        : null;
    if (io && stickyRef.current) io.observe(stickyRef.current);

    measure();
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', measure);

    return () => {
      window.removeEventListener('scroll', req);
      window.removeEventListener('resize', measure);
      if (io) io.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      if (secRef.current) secRef.current.style.height = '';
    };
  }, [loading, spaces.length]);

  const toggleFavorite = (e, space, cardIdx) => {
    e.stopPropagation();
    const key = space.id || space.nama;
    const next = !favorites[key];
    setFavorites((prev) => ({ ...prev, [key]: next }));

    if (next) {
      const cardEl = cardRefs.current[cardIdx];
      if (cardEl) {
        const rect = cardEl.getBoundingClientRect();
        burstParticles(cardEl, e.clientX - rect.left, e.clientY - rect.top, 12);
      }
      onToast?.(`${space.nama} disimpan ke daftar favorit`);
    } else {
      onToast?.(`${space.nama} dihapus dari favorit`);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    onToast?.(`Filter kategori: ${tab}`);
  };

  return (
    <section className="lp-hs" id="ruang" ref={secRef}>
      <div className="lp-sticky2" ref={stickyRef}>
        <svg ref={(el) => { decRefs.current[0] = el; }} className="lp-dec" style={{ left: '8%', top: '72%', width: '48px', height: '48px' }} aria-hidden="true"><use href="#lp-leaf" /></svg>
        <svg ref={(el) => { decRefs.current[1] = el; }} className="lp-dec" style={{ left: '42%', top: '8%', width: '34px', height: '34px' }} aria-hidden="true"><use href="#lp-pin" /></svg>
        <svg ref={(el) => { decRefs.current[2] = el; }} className="lp-dec" style={{ left: '70%', top: '78%', width: '40px', height: '40px' }} aria-hidden="true"><use href="#lp-leaf" /></svg>
        <svg ref={(el) => { decRefs.current[3] = el; }} className="lp-dec" style={{ left: '90%', top: '22%', width: '30px', height: '30px' }} aria-hidden="true"><use href="#lp-pin" /></svg>
        <div className="lp-giant" aria-hidden="true" style={{ top: '4%' }}>
          Jakarta
        </div>

        <div className="lp-wrap">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px', flexWrap: 'wrap' }}>
            <div>
              <h2 className="lp-h2">Ruang publik pilihan</h2>
              <p className="lp-lead" style={{ marginTop: '6px' }}>
                Lokasi dengan informasi fasilitas terlengkap di Jakarta.
              </p>
            </div>
            <a href="#peta" style={{ color: 'var(--lp-teal)', fontWeight: 700, fontSize: '14px' }}>
              Lihat peta interaktif
            </a>
          </div>

          <div className="lp-filters" role="tablist" aria-label="Filter kategori ruang publik">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeTab === tab}
                className={`lp-chip ${activeTab === tab ? 'on' : ''}`}
                onClick={() => handleTabChange(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div
            className="lp-wrap"
            style={{ marginTop: '24px', width: '100%' }}
            role="status"
            aria-label="Memuat ruang publik pilihan"
          >
            <div className="lp-cards lp-c3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="lp-card">
                  <Skeleton height="160px" />
                  <div style={{ marginTop: '12px' }}>
                    <Skeleton height="20px" width="70%" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="lp-track" ref={trackRef}>
              {spaces.map((space, idx) => {
                const key = space.id || space.nama;
                const kategori = getKategoriLabel(space);
                const isMatch =
                  activeTab === 'Semua Kategori' ||
                  kategori.toLowerCase() === activeTab.toLowerCase();
                const statusKey = getStatusKey(space);
                const score = computeScore(space);
                const scoreColor =
                  score >= 80 ? 'var(--lp-green)' : score >= 50 ? 'var(--lp-yellow)' : 'var(--lp-red)';
                const isFav = !!favorites[key];
                const facilities =
                  Array.isArray(space.fasilitas) && space.fasilitas.length > 0
                    ? space.fasilitas
                    : [
                        { nama: 'Penerangan', status: 'ok' },
                        { nama: 'Toilet', status: 'warn' },
                        { nama: 'Bangku', status: 'ok' },
                      ];

                return (
                  <article
                    key={key}
                    ref={(el) => { cardRefs.current[idx] = el; }}
                    className={`lp-place ${activeCardIdx === idx ? 'act' : ''} ${isMatch ? '' : 'dimmed'}`}
                    onPointerMove={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
                      e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
                    }}
                  >
                    <div className="lp-place-img">
                      {space.image ? (
                        <img src={space.image} alt={space.nama} loading="lazy" decoding="async" />
                      ) : (
                        <ParkSvgArt index={idx} />
                      )}
                      <span className={`lp-badge ${statusKey} lp-place-st`}>
                        {STATUS_LABEL[statusKey]}
                      </span>
                      <b className="lp-img-idx" aria-hidden="true">
                        {String(idx + 1).padStart(2, '0')}
                      </b>
                      <button
                        type="button"
                        className={`lp-place-sv ${isFav ? 'on' : ''}`}
                        aria-label={`Simpan ${space.nama}`}
                        aria-pressed={isFav}
                        onClick={(e) => toggleFavorite(e, space, idx)}
                      >
                        {isFav ? '♥' : '♡'}
                      </button>
                    </div>

                    <div className="lp-place-body">
                      <span className="lp-tag">{kategori}</span>
                      <h3 style={{ margin: 0, fontSize: '22px', letterSpacing: '-0.02em', color: 'var(--lp-text)' }}>
                        {space.nama}
                      </h3>
                      <p style={{ margin: 0, fontSize: '13px', color: 'var(--lp-muted)' }}>
                        {space.wilayah || space.alamat || 'DKI Jakarta'}
                      </p>

                      <div className="lp-fcs">
                        {facilities.slice(0, 3).map((f, fIdx) => {
                          const fSt = normalizeStatusKey(f.status || f.kondisi);
                          return (
                            <span key={f.id || `${f.nama}-${fIdx}`} className="lp-fc">
                              <i className={fSt} />
                              {f.nama}
                            </span>
                          );
                        })}
                      </div>

                      <div className="lp-sc">
                        <span>Skor kondisi fasilitas</span>
                        <b>{score}%</b>
                      </div>
                      <div className="lp-scb">
                        <i style={{ width: `${score}%`, background: scoreColor }} />
                      </div>

                      <div style={{ display: 'flex', gap: '8px', marginTop: 'auto', paddingTop: '8px', flexWrap: 'wrap' }}>
                        <Button size="sm" variant="primary" onClick={() => onOpenDetail?.(space)}>
                          Lihat Detail
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => onOpenLapor?.(space)}>
                          Lapor
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="lp-hp">
              <i ref={progressRef} />
            </div>
            <p className="lp-hc">
              {activeCardIdx + 1} / {spaces.length} • scroll untuk geser
            </p>
          </>
        )}
      </div>
    </section>
  );
};

export default RuangPilihanSection;

