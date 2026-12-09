import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { LazyViewport } from './LazyViewport';

describe('LazyViewport', () => {
  const originalIO = globalThis.IntersectionObserver;

  afterEach(() => {
    globalThis.IntersectionObserver = originalIO;
    vi.restoreAllMocks();
  });

  it('menunda render anak hingga elemen masuk viewport lalu menampilkannya', () => {
    let observerCallback = null;
    const disconnect = vi.fn();

    globalThis.IntersectionObserver = vi.fn((cb) => {
      observerCallback = cb;
      return {
        observe: vi.fn(),
        disconnect,
      };
    });

    render(
      <LazyViewport fallback={<div data-testid="placeholder">Memuat...</div>}>
        <div data-testid="konten-asli">Konten Siap</div>
      </LazyViewport>
    );

    expect(screen.getByTestId('placeholder')).toBeInTheDocument();
    expect(screen.queryByTestId('konten-asli')).not.toBeInTheDocument();

    act(() => {
      observerCallback([{ isIntersecting: true }]);
    });

    expect(screen.getByTestId('konten-asli')).toBeInTheDocument();
    expect(disconnect).toHaveBeenCalled();
  });

  it('langsung merender anak jika IntersectionObserver tidak tersedia', () => {
    delete globalThis.IntersectionObserver;

    render(
      <LazyViewport>
        <div data-testid="konten-fallback">Langsung Tampil</div>
      </LazyViewport>
    );

    expect(screen.getByTestId('konten-fallback')).toBeInTheDocument();
  });
});
