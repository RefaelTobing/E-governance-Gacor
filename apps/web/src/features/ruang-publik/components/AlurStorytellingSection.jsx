import React, { useEffect, useRef, useState } from 'react';
import { Search, Camera, Check, ShieldCheck, Clock } from 'lucide-react';

const STEPS = [
  {
    num: 1,
    title: 'Eksplorasi lokasi',
    desc: 'Cari taman, RPTRA, atau ruang hijau lewat peta dan filter radius.',
  },
  {
    num: 2,
    title: 'Pantau fasilitas',
    desc: 'Lihat kondisi tiap fasilitas sebelum berkunjung.',
  },
  {
    num: 3,
    title: 'Laporkan kerusakan',
    desc: 'Kirim foto dan keterangan, bisa anonim.',
  },
  {
    num: 4,
    title: 'Tindak lanjut petugas',
    desc: 'Pantau status laporan hingga selesai.',
  },
];

export const AlurStorytellingSection = () => {
  const sectionRef = useRef(null);
  const [activeStep, setActiveStep] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const scrollable = Math.max(1, rect.height - vh);
      const sp = Math.max(0, Math.min(1, -rect.top / scrollable));
      setProgress(sp * 100);
      if (rect.top <= vh * 0.4 && rect.bottom >= vh * 0.2) {
        setActiveStep(Math.min(3, Math.floor(sp * 4)));
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const selectStep = (idx) => {
    setActiveStep(idx);
    setProgress(((idx + 1) / 4) * 100);
  };

  return (
    <section className="lp-story" id="alur" ref={sectionRef}>
      <div className="lp-sticky">
        <div className="lp-wrap lp-sgrid">
          <div>
            <h2 className="lp-h2">Dari menjelajah hingga ditindaklanjuti</h2>
            <p className="lp-lead">Scroll atau klik langkah untuk mengikuti perjalanan satu laporan.</p>
            <ol className="lp-sl">
              {STEPS.map((s, idx) => (
                <li
                  key={s.num}
                  className={activeStep === idx ? 'on' : ''}
                  tabIndex={0}
                  role="button"
                  aria-pressed={activeStep === idx}
                  onClick={() => selectStep(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      selectStep(idx);
                    }
                  }}
                >
                  <b>{s.num}</b>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="lp-bar">
              <i style={{ width: `${Math.max(12, progress)}%` }} />
            </div>
          </div>

          <div className="lp-sr" aria-live="polite">
            <div className={`lp-scene ${activeStep === 0 ? 'on' : ''}`}>
              <div className="lp-mock">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <Search size={16} color="#0F766E" />
                  <span>Taman Suropati</span>
                </div>
                <div className="lp-mock-r"><span>Taman Suropati</span><small>0,4 km</small></div>
                <div className="lp-mock-r"><span>RPTRA Kalijodo</span><small>1,2 km</small></div>
                <div className="lp-mock-r"><span>Buperta Cibubur</span><small>2,8 km</small></div>
              </div>
            </div>

            <div className={`lp-scene ${activeStep === 1 ? 'on' : ''}`}>
              <div className="lp-mock">
                <div style={{ marginBottom: '6px' }}>Fasilitas</div>
                <div className="lp-mock-r"><span>Pohon peneduh</span><span className="lp-badge ok">Baik</span></div>
                <div className="lp-mock-r"><span>Toilet difabel</span><span className="lp-badge warn">Perlu Perhatian</span></div>
                <div className="lp-mock-r"><span>Bangku taman</span><span className="lp-badge bad">Rusak</span></div>
              </div>
            </div>

            <div className={`lp-scene ${activeStep === 2 ? 'on' : ''}`}>
              <div className="lp-mock">
                <div style={{ marginBottom: '6px' }}>Laporan baru</div>
                <div className="lp-mock-ph">
                  <Camera size={34} color="#FFFFFF" />
                </div>
                <div className="lp-mock-r">
                  <span>Lokasi foto cocok</span>
                  <span className="lp-badge ok">≤ 100 m</span>
                </div>
                <div className="lp-mock-r">
                  <span>Identitas</span>
                  <small style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <ShieldCheck size={14} color="#0F766E" /> Anonim
                  </small>
                </div>
              </div>
            </div>

            <div className={`lp-scene ${activeStep === 3 ? 'on' : ''}`}>
              <div className="lp-mock">
                <div style={{ marginBottom: '6px' }}>Status laporan</div>
                <div className="lp-mock-r">
                  <span>Dilaporkan</span>
                  <span className="lp-badge ok"><Check size={12} /></span>
                </div>
                <div className="lp-mock-r">
                  <span>Dalam penanganan</span>
                  <span className="lp-badge ok"><Check size={12} /></span>
                </div>
                <div className="lp-mock-r">
                  <span>Selesai</span>
                  <span className="lp-badge warn">
                    <Clock size={12} /> Hari ini
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AlurStorytellingSection;
