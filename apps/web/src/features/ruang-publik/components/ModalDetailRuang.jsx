import React from 'react';
import { Modal, Button } from '../../../components';
import { getKategoriLabel, normalizeStatusKey } from './RuangPilihanSection';

const STATUS_LABEL = { ok: 'Baik', warn: 'Perlu Perhatian', bad: 'Rusak' };

export const ModalDetailRuang = ({ isOpen, space, onClose, onOpenLapor, onShowOnMap }) => {
  if (!space) return null;

  const kategoriLabel = getKategoriLabel(space);
  const statusKey = normalizeStatusKey(space.status);
  const facilities =
    Array.isArray(space.fasilitas) && space.fasilitas.length > 0
      ? space.fasilitas
      : [
          { nama: 'Penerangan jalur', status: 'ok' },
          { nama: 'Sanitasi & toilet', status: 'warn' },
          { nama: 'Bangku taman', status: 'ok' },
        ];

  const handleShowOnMap = () => {
    onClose?.();
    onShowOnMap?.(space);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={space.nama}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="lp-tag">{kategoriLabel}</span>
          <span className={`lp-badge ${statusKey}`}>Kondisi: {STATUS_LABEL[statusKey] || 'Baik'}</span>
        </div>

        <p style={{ margin: 0, color: 'var(--lp-muted)', fontSize: '14px' }}>
          {space.wilayah || space.alamat || 'DKI Jakarta'} • Titik Terverifikasi Satu Data Jakarta
        </p>

        <h4 style={{ margin: '6px 0 0', fontSize: '15px', color: 'var(--lp-text)' }}>
          Fasilitas & Kondisi Terkini:
        </h4>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          {facilities.map((f, fIdx) => {
            const fSt = normalizeStatusKey(f.status || f.kondisi);
            return (
              <div
                key={f.id || `${f.nama}-${fIdx}`}
                style={{
                  background: 'var(--lp-bg)',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--lp-border)',
                  fontSize: '13px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>{f.nama}</span>
                <span className={`lp-badge ${fSt}`}>{STATUS_LABEL[fSt] || 'Baik'}</span>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: '12px', flexWrap: 'wrap' }}>
          <Button
            variant="primary"
            onClick={() => {
              onClose?.();
              onOpenLapor?.(space);
            }}
          >
            Coba Buat Laporan
          </Button>
          <Button variant="outline" onClick={handleShowOnMap}>
            Tampilkan di Peta
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default ModalDetailRuang;

