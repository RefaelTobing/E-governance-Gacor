import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SearchInput, CategoryChip } from '../../../components';
import { burstParticles } from '../utils/landingEffects';

const HERO_CATEGORIES = [
  { id: 'taman-kota', label: 'Taman Kota' },
  { id: 'taman-lingkungan', label: 'Taman Lingkungan' },
  { id: 'rptra', label: 'RPTRA' },
  { id: 'taman-interaktif', label: 'Taman Interaktif' },
];

const TOD_THEMES = {
  siang: null,
  sore: { a: '#FED7AA', b: '#FEF3C7', sun: '#F97316', dy: 110, city: '#9A3412' },
  malam: { a: '#0B1B3A', b: '#134E4A', sun: '#E2E8F0', dy: -40, city: '#7DD3FC', night: true },
};

const TITLE_WORDS = ['Pantau', 'Kondisi', 'Ruang', 'Publik', 'Jakarta'];

export const HeroSection = () => {
  const navigate = useNavigate();
  const heroRef = useRef(null);
  const contentRef = useRef(null);
  const layerRefs = useRef([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState(null);
  const [tod, setTod] = useState('siang');
  const [trees, setTrees] = useState([]);
  const [treeCount, setTreeCount] = useState(0);

  // Bintang tetap deterministik agar tidak berubah saat re-render
  const stars = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        cx: ((i * 197) % 1400) + 20,
        cy: ((i * 89) % 280) + 15,
        r: (0.9 + (i % 3) * 0.45).toFixed(1),
      })),
    []
  );

  useEffect(() => {
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return undefined;

    let mx = 0;
    let my = 0;
    let rafId = null;

    const updateParallax = () => {
      rafId = null;
      const heroEl = heroRef.current;
      if (!heroEl) return;
      const vh = window.innerHeight;
      const hr = heroEl.getBoundingClientRect();

      if (contentRef.current) {
        contentRef.current.style.opacity = String(Math.max(0, 1 - -hr.top / (hr.height * 0.55)));
      }

      if (hr.bottom < -250 || hr.top > vh + 250) return;
      const c = vh / 2 - (hr.top + hr.height / 2);

      layerRefs.current.forEach((el) => {
        if (!el) return;
        const p = parseFloat(el.dataset.p || '0');
        const x = mx * Math.abs(p) * 90;
        const y = c * p + my * Math.abs(p) * 40;
        el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      });
    };

    const req = () => {
      if (!rafId) rafId = requestAnimationFrame(updateParallax);
    };

    const onMove = (e) => {
      mx = e.clientX / window.innerWidth - 0.5;
      my = e.clientY / window.innerHeight - 0.5;
      req();
    };

    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    updateParallax();

    return () => {
      window.removeEventListener('scroll', req);
      window.removeEventListener('pointermove', onMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const handleHeroClick = (e) => {
    if (e.target.closest('a,button,input,.lp-chip,.lp-float,.lp-tod,.chip')) return;
    const heroEl = heroRef.current;
    if (!heroEl) return;
    const rect = heroEl.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = `${Date.now()}-${Math.random()}`;
    setTrees((prev) => [...prev.slice(-23), { id, x, y }]);
    setTreeCount((c) => c + 1);
    burstParticles(heroEl, x, y, 10);

    setTimeout(() => {
      setTrees((prev) => prev.filter((t) => t.id !== id));
    }, 7500);
  };

  const handleSearch = (query) => {
    const q = (query || searchQuery).trim();
    if (q) {
      navigate(`/ruang-publik?q=${encodeURIComponent(q)}`);
    } else {
      navigate('/ruang-publik');
    }
  };

  const handleCategoryClick = (catId) => {
    setActiveCategory(catId);
    navigate(`/ruang-publik?kategori=${catId}`);
  };

  const theme = TOD_THEMES[tod];
  const heroStyle = theme
    ? { '--sky1': theme.a, '--sky2': theme.b, '--city': theme.city }
    : undefined;

  return (
    <header
      ref={heroRef}
      id="top"
      className={`lp-hero ${theme?.night ? 'night' : ''}`}
      style={heroStyle}
      onClick={handleHeroClick}
    >
      {/* Layer 1: Matahari/Bulan & Bintang */}
      <svg
        ref={(el) => { layerRefs.current[0] = el; }}
        className="lp-layer"
        data-p="0.6"
        viewBox="0 0 1440 700"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <circle
          className="lp-sun"
          cx="1130"
          cy="190"
          r="74"
          fill={theme?.sun || '#F59E0B'}
          opacity="0.9"
          style={theme ? { transform: `translateY(${theme.dy}px)` } : undefined}
        />
        {stars.map((s, idx) => (
          <circle key={idx} className="lp-star" cx={s.cx} cy={s.cy} r={s.r} fill="#FFFFFF" />
        ))}
      </svg>

      {/* Layer 2: Awan */}
      <svg
        ref={(el) => { layerRefs.current[1] = el; }}
        className="lp-layer"
        data-p="0.5"
        viewBox="0 0 1440 700"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <g className="lp-clouds" fill="#FFFFFF" opacity="0.85">
          <ellipse cx="260" cy="150" rx="90" ry="22" />
          <ellipse cx="320" cy="135" rx="60" ry="22" />
          <ellipse cx="900" cy="110" rx="80" ry="18" />
          <ellipse cx="960" cy="98" rx="50" ry="18" />
          <ellipse cx="1300" cy="270" rx="70" ry="16" />
        </g>
      </svg>

      {/* Layer 3: Siluet Jakarta & Monas */}
      <svg
        ref={(el) => { layerRefs.current[2] = el; }}
        className="lp-layer"
        data-p="0.4"
        viewBox="0 0 1440 700"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <g fill="var(--city)" opacity="0.22">
          <rect x="60" y="420" width="70" height="300" />
          <rect x="140" y="380" width="60" height="340" />
          <rect x="210" y="450" width="90" height="270" />
          <rect x="330" y="400" width="64" height="320" />
          <rect x="520" y="440" width="80" height="280" />
          <rect x="620" y="360" width="56" height="360" />
          <rect x="760" y="430" width="90" height="290" />
          <rect x="880" y="390" width="60" height="330" />
          <rect x="1010" y="450" width="80" height="270" />
          <rect x="1180" y="400" width="70" height="320" />
          <rect x="1270" y="440" width="90" height="280" />
          <rect x="418" y="330" width="14" height="390" />
          <rect x="408" y="470" width="34" height="250" />
          <ellipse cx="425" cy="318" rx="14" ry="22" fill="#F59E0B" opacity="1" />
        </g>
      </svg>

      {/* Layer 4: Bukit Hijau */}
      <svg
        ref={(el) => { layerRefs.current[3] = el; }}
        className="lp-layer"
        data-p="0.25"
        viewBox="0 0 1440 700"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <path d="M0 560Q300 470 620 545T1440 520V700H0Z" fill="#14B8A6" opacity="0.55" />
        <g fill="#0D9488" opacity="0.7">
          <circle cx="150" cy="520" r="26" />
          <circle cx="210" cy="530" r="20" />
          <circle cx="760" cy="515" r="24" />
          <circle cx="1240" cy="500" r="28" />
          <circle cx="1310" cy="515" r="20" />
        </g>
      </svg>

      {/* Floating Status Badges */}
      <div
        ref={(el) => { layerRefs.current[4] = el; }}
        className="lp-float"
        data-p="0.15"
        style={{ left: '6%', top: '32%' }}
      >
        Taman Bogor Lama
        <small>Jakarta Pusat</small>
        <span className="lp-badge ok">Baik</span>
      </div>

      <div
        ref={(el) => { layerRefs.current[5] = el; }}
        className="lp-float"
        data-p="0.3"
        style={{ right: '6%', top: '28%', animationDelay: '-2s' }}
      >
        Toilet Difabel
        <small>Kondisi: cukup bersih</small>
        <span className="lp-badge warn">Perlu Perhatian</span>
      </div>

      <div
        ref={(el) => { layerRefs.current[6] = el; }}
        className="lp-float"
        data-p="0.1"
        style={{ right: '11%', top: '58%', animationDelay: '-3.5s' }}
      >
        Lampu Taman
        <small>Laporan baru</small>
        <span className="lp-badge bad">Rusak</span>
      </div>

      {/* Pohon yang ditanam user */}
      {trees.map((t) => (
        <div key={t.id} className="lp-spr" style={{ left: `${t.x}px`, top: `${t.y}px` }} aria-hidden="true">
          <svg width="46" height="76" viewBox="0 0 120 200">
            <use href="#lp-tree" width="120" height="200" />
          </svg>
        </div>
      ))}

      {/* Konten Utama Hero */}
      <div
        ref={(el) => {
          contentRef.current = el;
          layerRefs.current[7] = el;
        }}
        className="lp-hero-in"
        data-p="0.2"
      >
        <h1>
          {TITLE_WORDS.map((word, idx) => (
            <React.Fragment key={word}>
              <span className="lp-w" style={{ animationDelay: `${idx * 90}ms` }}>
                {word}
              </span>
              {idx < TITLE_WORDS.length - 1 ? ' ' : ''}
            </React.Fragment>
          ))}
        </h1>
        <p>
          Cari taman atau lapangan olahraga, lihat fasilitasnya, cek kondisinya, dan laporkan masalah jika diperlukan.
        </p>

        <div style={{ maxWidth: '640px', margin: '0 auto' }}>
          <SearchInput
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onSearch={handleSearch}
            placeholder="Cari taman, RPTRA, atau kelurahan..."
          />
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '8px',
            marginTop: '16px',
          }}
        >
          {HERO_CATEGORIES.map((cat) => (
            <CategoryChip
              key={cat.id}
              label={cat.label}
              active={activeCategory === cat.id}
              onClick={() => handleCategoryClick(cat.id)}
            />
          ))}
        </div>

        <p className="lp-hint">
          {treeCount > 0
            ? `🌱 ${treeCount} pohon ditanam. Terus klik!`
            : 'Klik di mana saja di area langit/taman untuk menanam pohon 🌱'}
        </p>

        <div className="lp-tod" role="group" aria-label="Pilih suasana waktu">
          <button type="button" className={tod === 'siang' ? 'on' : ''} onClick={() => setTod('siang')}>
            ☀️ Siang
          </button>
          <button type="button" className={tod === 'sore' ? 'on' : ''} onClick={() => setTod('sore')}>
            🌇 Sore
          </button>
          <button type="button" className={tod === 'malam' ? 'on' : ''} onClick={() => setTod('malam')}>
            🌙 Malam
          </button>
        </div>
      </div>

      {/* Layer 5: Foreground */}
      <svg
        ref={(el) => { layerRefs.current[8] = el; }}
        className="lp-layer"
        data-p="-0.12"
        viewBox="0 0 1440 700"
        preserveAspectRatio="xMidYMax slice"
        style={{ zIndex: 4 }}
        aria-hidden="true"
      >
        <path d="M0 640Q360 585 720 630T1440 600V760H0Z" fill="#0F766E" />
        <use href="#lp-tree" x="190" y="470" width="90" height="150" />
        <use href="#lp-bench" x="1040" y="585" width="150" height="62" />
      </svg>
    </header>
  );
};

export default HeroSection;

