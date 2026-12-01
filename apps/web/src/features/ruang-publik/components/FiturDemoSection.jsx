import React, { useState } from 'react';
import {
  MapPin,
  Search,
  CheckCircle2,
  Zap,
  FlaskConical,
  Lightbulb,
  Droplets,
  Armchair,
  Ruler,
  AlertTriangle,
} from 'lucide-react';
import { DEMO_SPACES } from './RuangPilihanSection';

const STATUS_LABEL = { ok: 'Baik', warn: 'Perhatian', bad: 'Rusak' };
const STATUS_NEXT = { ok: 'warn', warn: 'bad', bad: 'ok' };
const STATUS_SCORE = { ok: 1, warn: 0.5, bad: 0 };

export const FiturDemoSection = ({ onToast }) => {
  const [selectedDemoSpace, setSelectedDemoSpace] = useState(null);
  const [facState, setFacState] = useState({
    Penerangan: 'ok',
    Toilet: 'warn',
    Bangku: 'bad',
  });
  const [dist, setDist] = useState(60);

  const handleSearchDemo = (keyword) => {
    const found = DEMO_SPACES.find((s) => s.nama.toLowerCase().includes(keyword.toLowerCase()));
    if (found) {
      setSelectedDemoSpace(found);
      onToast?.(`Lokasi ditemukan: ${found.nama}`);
    }
  };

  const toggleFacility = (name) => {
    setFacState((prev) => {
      const next = STATUS_NEXT[prev[name]];
      onToast?.(`Kondisi ${name} diganti jadi ${STATUS_LABEL[next]}`);
      return { ...prev, [name]: next };
    });
  };

  const keys = Object.keys(facState);
  const totalScore = keys.reduce((acc, k) => acc + STATUS_SCORE[facState[k]], 0);
  const healthPct = Math.round((totalScore / keys.length) * 100);
  const healthGrade = healthPct >= 80 ? 'Sangat Baik' : healthPct >= 50 ? 'Cukup' : 'Perlu Perhatian';

  return (
    <section className="lp-pad lp-band" id="fitur">
      <svg className="lp-dec" data-p="0.45" style={{ left: '3%', top: '20%', width: '40px', height: '40px' }} aria-hidden="true"><use href="#lp-pin" /></svg>
      <svg className="lp-dec" data-p="-0.35" style={{ left: '95%', top: '75%', width: '56px', height: '56px' }} aria-hidden="true"><use href="#lp-leaf" /></svg>
      <svg className="lp-dec" data-p="0.3" style={{ left: '60%', top: '4%', width: '30px', height: '30px' }} aria-hidden="true"><use href="#lp-leaf" /></svg>
      <div className="lp-giant" aria-hidden="true" style={{ top: '3%' }}>
        Lapor
      </div>
      <div className="lp-wrap">
        <h2 className="lp-h2 lp-rv">Fitur utama platform</h2>

        <div className="lp-cards lp-big">
          <div className="lp-card lp-rv">
            <div className="lp-ico" aria-hidden="true">
              <MapPin size={22} color="#FFFFFF" />
            </div>
            <h3>Direktori ruang publik Jakarta</h3>
            <p>
              Informasi taman, RPTRA, dan lapangan dari data resmi Satu Data Jakarta, lengkap dengan peta interaktif dan pencarian radius.
            </p>
            <div className="lp-demo-box">
              <div style={{ fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Zap size={14} color="#0F766E" />
                <span>Coba pencarian cepat:</span>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button type="button" className="lp-mini-pill" onClick={() => handleSearchDemo('Menteng')}>
                  Taman Menteng
                </button>
                <button type="button" className="lp-mini-pill" onClick={() => handleSearchDemo('Kalijodo')}>
                  RPTRA Kalijodo
                </button>
                <button type="button" className="lp-mini-pill" onClick={() => handleSearchDemo('Monumen')}>
                  Monas
                </button>
              </div>
              <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--lp-teal)', fontWeight: 600 }}>
                {selectedDemoSpace
                  ? `${selectedDemoSpace.nama} (${selectedDemoSpace.kategori}, ${selectedDemoSpace.wilayah}) · Terhubung ke Satu Data Jakarta`
                  : 'Klik salah satu taman untuk melihat respon instan.'}
              </div>
            </div>
          </div>

          <div className="lp-card lp-rv">
            <div className="lp-ico" aria-hidden="true">
              <Search size={22} color="#0F766E" />
            </div>
            <h3>Status kondisi terbuka</h3>
            <p>Setiap fasilitas punya status dan riwayat yang bisa dibaca siapa saja.</p>
            <div className="lp-demo-box">
              <div style={{ fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <FlaskConical size={14} color="#0F766E" />
                <span>Simulasi status (klik fasilitas):</span>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[
                  { name: 'Penerangan', Icon: Lightbulb },
                  { name: 'Toilet', Icon: Droplets },
                  { name: 'Bangku', Icon: Armchair },
                ].map(({ name, Icon }) => {
                  const st = facState[name];
                  return (
                    <button
                      key={name}
                      type="button"
                      className="lp-mini-pill"
                      onClick={() => toggleFacility(name)}
                    >
                      <Icon size={13} color="#0F766E" />
                      <span>{name}:</span>
                      <b>{STATUS_LABEL[st]}</b>
                    </button>
                  );
                })}
              </div>
              <div style={{ marginTop: '8px', fontSize: '12px', fontWeight: 700 }}>
                Indeks Kesehatan Fasilitas: {healthPct}% ({healthGrade})
              </div>
            </div>
          </div>

          <div className="lp-card lp-rv">
            <div className="lp-ico" aria-hidden="true">
              <CheckCircle2 size={22} color="#0F766E" />
            </div>
            <h3>Validasi lokasi otomatis</h3>
            <p>Laporan dicek lewat GPS dan foto dalam radius 100 meter, lalu dimoderasi petugas.</p>
            <div className="lp-demo-box">
              <div style={{ fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Ruler size={14} color="#0F766E" />
                <span>Tes Jarak Haversine:</span>
              </div>
              <input
                type="range"
                min="20"
                max="300"
                step="10"
                value={dist}
                aria-label="Simulasi jarak Haversine dalam meter"
                onChange={(e) => setDist(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#0F766E' }}
              />
              <div
                style={{
                  marginTop: '6px',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: dist <= 100 ? '#047857' : '#92400E',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                {dist <= 100 ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                <span>
                  Jarak: {dist} m — {dist <= 100 ? 'Dalam Radius (Auto-Tayang Langsung)' : 'Di Luar Batas 100m (Antrean Petugas)'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FiturDemoSection;
