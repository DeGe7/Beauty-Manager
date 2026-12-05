import { useEffect, useRef } from 'react';

type Dot = {
  x: number;
  y: number;
  phase: number;
};

type Ripple = {
  x: number;
  y: number;
  startedAt: number;
};

const GRID_SPACING = 44;
const MAX_DOTS = 900;
const MAX_RIPPLES = 6;
const RIPPLE_LIFETIME_MS = 3_000;

export function InteractiveDotsBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const dots: Dot[] = [];
    const ripples: Ripple[] = [];
    const pointer = { x: 0, y: 0, active: false };
    let width = 0;
    let height = 0;
    let phase = 0;
    let animationFrame = 0;
    let brandGold = getComputedStyle(document.documentElement)
      .getPropertyValue('--brand-gold')
      .trim() || '44 53% 54%';

    const resize = () => {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.ceil(width * pixelRatio);
      canvas.height = Math.ceil(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      const spacing = Math.max(GRID_SPACING, Math.sqrt((width * height) / MAX_DOTS));
      const columns = Math.ceil(width / spacing);
      const rows = Math.ceil(height / spacing);
      dots.length = 0;
      for (let column = 0; column <= columns; column += 1) {
        for (let row = 0; row <= rows; row += 1) {
          dots.push({
            x: column * spacing + spacing / 2,
            y: row * spacing + spacing / 2,
            phase: Math.random() * Math.PI * 2,
          });
        }
      }
      draw(false);
    };

    const draw = (animate: boolean) => {
      context.clearRect(0, 0, width, height);
      if (animate) phase += 0.012;
      const now = performance.now();
      const activeRipples = ripples.filter(ripple => now - ripple.startedAt < RIPPLE_LIFETIME_MS);
      ripples.splice(0, ripples.length, ...activeRipples);

      for (const dot of dots) {
        let mouseInfluence = 0;
        if (pointer.active && !reducedMotion.matches) {
          const distance = Math.hypot(dot.x - pointer.x, dot.y - pointer.y);
          mouseInfluence = Math.max(0, 1 - distance / 150);
        }

        let rippleInfluence = 0;
        if (!reducedMotion.matches) {
          for (const ripple of ripples) {
            const age = now - ripple.startedAt;
            const progress = age / RIPPLE_LIFETIME_MS;
            const distance = Math.hypot(dot.x - ripple.x, dot.y - ripple.y);
            const radius = progress * 300;
            const distanceFromWave = Math.abs(distance - radius);
            const waveWidth = 54;
            if (distanceFromWave < waveWidth) {
              rippleInfluence += (1 - progress) * (1 - distanceFromWave / waveWidth);
            }
          }
        }

        const shimmer = Math.abs(Math.sin(phase * 0.5 + dot.phase));
        const radius = 1.15 + mouseInfluence * 1.7 + Math.min(rippleInfluence, 1) * 1.2
          + (animate ? Math.sin(phase + dot.phase) * 0.12 : 0);
        const opacity = Math.min(0.38, 0.12 + shimmer * 0.035 + mouseInfluence * 0.2 + rippleInfluence * 0.16);
        context.beginPath();
        context.arc(dot.x, dot.y, Math.max(0.7, radius), 0, Math.PI * 2);
        context.fillStyle = `hsl(${brandGold} / ${opacity})`;
        context.fill();
      }
    };

    const animate = () => {
      animationFrame = 0;
      if (document.hidden || reducedMotion.matches) return;
      draw(true);
      animationFrame = window.requestAnimationFrame(animate);
    };

    const startAnimation = () => {
      if (reducedMotion.matches) {
        if (animationFrame) window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
        draw(false);
        return;
      }
      if (!document.hidden && !animationFrame) {
        animationFrame = window.requestAnimationFrame(animate);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (reducedMotion.matches) return;
      ripples.push({ x: event.clientX, y: event.clientY, startedAt: performance.now() });
      if (ripples.length > MAX_RIPPLES) ripples.shift();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (animationFrame) window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      } else {
        startAnimation();
      }
    };

    const themeObserver = new MutationObserver(() => {
      brandGold = getComputedStyle(document.documentElement)
        .getPropertyValue('--brand-gold')
        .trim() || '44 53% 54%';
      if (reducedMotion.matches) draw(false);
    });

    resize();
    startAnimation();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    reducedMotion.addEventListener('change', startAnimation);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      reducedMotion.removeEventListener('change', startAnimation);
      themeObserver.disconnect();
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      ripples.length = 0;
      dots.length = 0;
    };
  }, []);

  return (
    <div
      className="bm-interactive-dots-background absolute inset-0 z-0 overflow-hidden"
      aria-hidden="true"
      data-testid="interactive-dots-background"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
