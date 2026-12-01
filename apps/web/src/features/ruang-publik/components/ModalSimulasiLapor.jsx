import React, { useEffect, useRef, useState } from 'react';
import { Target, AlertTriangle, Camera, CheckCircle2, Clock, Loader } from 'lucide-react';
import { Modal, Button } from '../../../components';
import { DEMO_SPACES } from './RuangPilihanSection';
import { burstParticles } from '../utils/landingEffects';

export const ModalSimulasiLapor = ({ isOpen, initialSpace, onClose, onToast }) => {
  const boxRef = useRef(null);
  const [selectedSpace, setSelectedSpace] = useState(DEMO_SPACES[0].nama);
  const [facilityIssue, setFacilityIssue] = useState('Ayunan atau permainan rusak');
  const [distance, setDistance] = useState(40);
  const [exifState, setExifState] = useState('idle');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSubmitted(false);
      setExifState('idle');
      if (initialSpace?.nama) {
        setSelectedSpace(initialSpace.nama);
      }
    }
  }, [isOpen, initialSpace]);

  const isWithinRadius = distance <= 100;

  const handleScanExif = () => {
    setExifState('scanning');
    setTimeout(() => {
      setExifState('done');
      onToast?.('Metadata GPS foto terverifikasi valid!');
    }, 450);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (isWithinRadius && boxRef.current) {
      burstParticles(boxRef.current, boxRef.current.offsetWidth / 2, 70, 24);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Coba kirim laporan">
      <div ref={boxRef} style={{ position: 'relative' }}>
        {submitted ? (
          <div style={{ textAlign: 'center', padding: '12px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '10px' }}>
              {isWithinRadius ? (
                <CheckCircle2 size={44} color="#10B981" />
              ) : (
                <Clock size={44} color="#F59E0B" />
              )}
            </div>
            <h3 style={{ margin: '8px 0', color: 'var(--lp-text)' }}>
              {isWithinRadius ? 'Terverifikasi' : 'Menunggu Verifikasi'}
            </h3>
            <p style={{ color: 'var(--lp-muted)', fontSize: '14px', margin: '0 auto 18px', maxWidth: '380px' }}>
              {isWithinRadius
                ? `Jarak ${distance} m dari ${selectedSpace}. Laporan langsung tayang di halaman ruang publik.`
                : `Jarak ${distance} m melebihi batas 100 m. Laporan masuk antrean moderasi petugas, tidak langsung ditolak.`}
            </p>
            <Button variant="outline" onClick={() => setSubmitted(false)}>
              Coba lagi
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--lp-muted)' }}>
              Simulasi validasi lokasi. Tidak ada data yang dikirim ke server.
            </p>

            <label style={{ fontSize: '14px', fontWeight: 600 }}>
              Ruang publik
              <select
                value={selectedSpace}
                onChange={(e) => setSelectedSpace(e.target.value)}
                style={{
                  width: '100%',
                  marginTop: '6px',
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid var(--lp-border)',
                  background: 'var(--lp-bg)',
                  color: 'var(--lp-text)',
                  fontFamily: 'inherit',
                }}
              >
                {DEMO_SPACES.map((s) => (
                  <option key={s.id} value={s.nama}>
                    {s.nama}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ fontSize: '14px', fontWeight: 600 }}>
              Fasilitas bermasalah
              <select
                value={facilityIssue}
                onChange={(e) => setFacilityIssue(e.target.value)}
                style={{
                  width: '100%',
                  marginTop: '6px',
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid var(--lp-border)',
                  background: 'var(--lp-bg)',
                  color: 'var(--lp-text)',
                  fontFamily: 'inherit',
                }}
              >
                <option>Ayunan atau permainan rusak</option>
                <option>Lampu taman mati</option>
                <option>Toilet kotor atau rusak</option>
                <option>Bangku taman rusak</option>
              </select>
            </label>

            <label style={{ fontSize: '14px', fontWeight: 600 }}>
              Jarak lokasimu dari titik ruang publik: <b>{distance} m</b>
              <input
                type="range"
                min="0"
                max="500"
                step="10"
                value={distance}
                onChange={(e) => setDistance(Number(e.target.value))}
                style={{ width: '100%', marginTop: '8px', accentColor: '#0F766E' }}
              />
            </label>

            <div className={`lp-radar-box ${isWithinRadius ? 'valid' : 'invalid'}`}>
              {isWithinRadius ? <Target size={20} /> : <AlertTriangle size={20} />}
              <div>
                <div>
                  {isWithinRadius
                    ? `Validasi Lokasi: Terverifikasi (${distance} m)`
                    : `Validasi Lokasi: Di Luar Batas (${distance} m)`}
                </div>
                <div style={{ fontSize: '11px', fontWeight: 400, opacity: 0.9 }}>
                  {isWithinRadius
                    ? 'Dalam radius ≤100m. Laporan langsung tayang tanpa moderasi manual.'
                    : 'Melebihi 100m. Laporan masuk antrean verifikasi manual petugas.'}
                </div>
              </div>
            </div>

            <button type="button" className="lp-dropzone" onClick={handleScanExif}>
              <span style={{ display: 'flex', justifyContent: 'center', marginBottom: '6px' }}>
                <Camera size={22} color="#0F766E" />
              </span>
              <b>Klik untuk simulasi unggah foto bukti</b>
              <div style={{ fontSize: '11px', marginTop: '2px', opacity: 0.85 }}>
                Simulasi auto-ekstrak metadata GPS EXIF kamera
              </div>
            </button>

            {exifState !== 'idle' && (
              <div
                style={{
                  background: 'var(--lp-surface)',
                  border: '1px solid var(--lp-border)',
                  borderRadius: '10px',
                  padding: '10px 14px',
                  fontSize: '12px',
                }}
              >
                {exifState === 'scanning' ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Loader size={14} /> Memindai metadata EXIF & koordinat GPS foto...
                  </span>
                ) : (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: '#047857' }}>
                      <CheckCircle2 size={14} /> Metadata EXIF GPS Valid
                    </div>
                    <div style={{ color: 'var(--lp-muted)', fontSize: '11px', marginTop: '2px' }}>
                      Kamera: Ponsel Cerdas · Koordinat: -6.1984, 106.8326 · Selisih Jarak: 14 m · Anti-Fake GPS: PASS
                    </div>
                  </>
                )}
              </div>
            )}

            <Button type="submit" variant="primary">
              Kirim laporan
            </Button>
          </form>
        )}
      </div>
    </Modal>
  );
};

export default ModalSimulasiLapor;
