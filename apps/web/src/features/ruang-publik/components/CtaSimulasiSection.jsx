import React from 'react';
import { Button } from '../../../components';

export const CtaSimulasiSection = ({ onOpenSimulasi }) => {
  return (
    <section className="lp-pad" style={{ paddingTop: '16px' }}>
      <div className="lp-wrap">
        <div className="lp-cta-box">
          <h2 className="lp-h2">Mari jaga ruang bersama</h2>
          <p>
            Menemukan fasilitas yang rusak saat berkunjung? Laporkan sekarang agar ruang publik tetap nyaman.
          </p>
          <Button
            size="lg"
            onClick={() => onOpenSimulasi?.()}
            style={{
              background: 'linear-gradient(135deg, #F59E0B, #D97706)',
              color: '#1F1300',
              fontWeight: 700,
              border: 0,
            }}
          >
            Laporkan Masalah
          </Button>

          <svg
            className="lp-layer"
            data-p="-0.18"
            viewBox="0 0 1000 420"
            preserveAspectRatio="xMidYMax slice"
            aria-hidden="true"
          >
            <path d="M0 360Q250 320 500 350T1000 335V520H0Z" fill="#115E59" />
            <use href="#lp-tree" x="120" y="250" width="70" height="115" />
            <use href="#lp-bench" x="760" y="318" width="120" height="52" />
          </svg>
          <svg
            className="lp-layer"
            data-p="0.2"
            viewBox="0 0 1000 420"
            preserveAspectRatio="xMidYMax slice"
            aria-hidden="true"
            style={{ zIndex: 0 }}
          >
            <circle cx="880" cy="110" r="46" fill="#F59E0B" opacity="0.85" />
          </svg>
        </div>
      </div>
    </section>
  );
};

export default CtaSimulasiSection;

