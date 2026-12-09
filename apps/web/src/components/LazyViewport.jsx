import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Skeleton } from './Skeleton';

/**
 * Menunda mount + unduhan chunk komponen berat sampai mendekati viewport.
 * Memakai tinggi cadangan agar posisi scroll tidak melompat saat dimuat.
 */
export const LazyViewport = ({
  children,
  height = '320px',
  rootMargin = '250px',
  fallback = null,
  style = {},
}) => {
  const hostRef = useRef(null);
  const [terlihat, setTerlihat] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (terlihat) return undefined;
    const elemen = hostRef.current;
    if (!elemen || typeof IntersectionObserver === 'undefined') {
      setTerlihat(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setTerlihat(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(elemen);
    return () => observer.disconnect();
  }, [terlihat, rootMargin]);

  const placeholder = fallback || (
    <Skeleton width="100%" height={height} borderRadius="var(--radius-lg)" />
  );

  return (
    <div
      ref={hostRef}
      style={{
        minHeight: terlihat ? undefined : height,
        ...style,
      }}
    >
      {terlihat ? (
        <Suspense fallback={placeholder}>{children}</Suspense>
      ) : (
        placeholder
      )}
    </div>
  );
};

export default LazyViewport;
