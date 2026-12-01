import React from 'react';
import { Armchair, Gamepad2, TreePine, Trees } from 'lucide-react';

/**
 * Tampilan pengganti saat ruang publik belum punya foto.
 *
 * Warna memakai token semantik yang sudah ada supaya tetap terbaca di mode
 * gelap. Ikon mengikuti kategori agar kartu satu halaman tidak tampil seragam.
 */
const TAMPILAN_KATEGORI = {
  'taman-lingkungan': {
    Icon: Trees,
    background: 'var(--color-primary-light)',
    color: 'var(--color-primary)',
  },
  'taman-kota': {
    Icon: TreePine,
    background: 'var(--color-info-light)',
    color: 'var(--color-info-text)',
  },
  'taman-interaktif': {
    Icon: Gamepad2,
    background: 'var(--color-warning-light)',
    color: 'var(--color-warning-text)',
  },
  rptra: {
    Icon: Armchair,
    background: 'var(--color-success-light)',
    color: 'var(--color-success-text)',
  },
};

const TAMPILAN_BAWAAN = {
  Icon: Trees,
  background: 'var(--color-bg-main)',
  color: 'var(--color-text-muted)',
};

export const FotoRuangPlaceholder = ({ kategoriId, iconSize = 28, style = {} }) => {
  const { Icon, background, color } = TAMPILAN_KATEGORI[kategoriId] || TAMPILAN_BAWAAN;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        backgroundColor: background,
        color,
        overflow: 'hidden',
        ...style,
      }}
    >
      {/* Siluet lanskap taman kota di bagian bawah agar tidak tampak polos */}
      <svg
        viewBox="0 0 360 110"
        fill="none"
        aria-hidden="true"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          width: '100%',
          height: '58%',
          opacity: 0.14,
          pointerEvents: 'none',
        }}
      >
        <path
          d="M0 90 Q60 55 130 76 T260 66 T360 80 L360 110 L0 110 Z"
          fill="currentColor"
        />
        <rect x="28" y="42" width="22" height="48" rx="3" fill="currentColor" />
        <rect x="56" y="28" width="26" height="62" rx="3" fill="currentColor" />
        <circle cx="295" cy="54" r="18" fill="currentColor" />
        <circle cx="322" cy="60" r="14" fill="currentColor" />
      </svg>

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          width: '48px',
          height: '48px',
          borderRadius: '12px',
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <Icon size={iconSize} strokeWidth={1.75} color={color} aria-hidden="true" />
      </div>
      <span style={{ position: 'relative', zIndex: 1, fontSize: '12px', fontWeight: 700 }}>
        Foto belum tersedia
      </span>
    </div>
  );
};

export default FotoRuangPlaceholder;
