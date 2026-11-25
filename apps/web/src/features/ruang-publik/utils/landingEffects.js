/**
 * Memunculkan efek letupan partikel warna-warni di dalam container.
 * Menghormati preferensi prefers-reduced-motion.
 */
const PARTICLE_COLORS = ['#10B981', '#F59E0B', '#0F766E', '#0284C7'];

export const burstParticles = (container, x, y, count = 12) => {
  if (!container || typeof window === 'undefined') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  for (let i = 0; i < count; i += 1) {
    const dot = document.createElement('i');
    dot.className = 'lp-pt';
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    dot.style.background = PARTICLE_COLORS[i % PARTICLE_COLORS.length];
    container.appendChild(dot);

    const angle = Math.random() * Math.PI * 2;
    const dist = 40 + Math.random() * 90;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 30;

    if (typeof dot.animate === 'function') {
      const anim = dot.animate(
        [
          { transform: 'translate(0,0) scale(1)', opacity: 1 },
          { transform: `translate(${dx}px,${dy}px) scale(0.3)`, opacity: 0 },
        ],
        { duration: 700 + Math.random() * 500, easing: 'ease-out' }
      );
      anim.onfinish = () => dot.remove();
    } else {
      setTimeout(() => dot.remove(), 800);
    }
  }
};
