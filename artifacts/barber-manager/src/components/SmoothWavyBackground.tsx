import { useEffect, useRef } from 'react';

type EnergyField = {
  x: number;
  y: number;
  time: number;
  intensity: number;
};

const MAX_ENERGY_FIELDS = 4;
const ENERGY_FIELD_LIFETIME_MS = 4_000;

export function SmoothWavyBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = { x: 0, y: 0, active: false };
    const energyFields: EnergyField[] = [];
    let width = 0;
    let height = 0;
    let time = 0;
    let animationFrame = 0;
    let goldColor = getComputedStyle(document.documentElement)
      .getPropertyValue('--brand-gold')
      .trim() || '44 53% 54%';
    let foregroundColor = getComputedStyle(document.documentElement)
      .getPropertyValue('--foreground')
      .trim() || '0 0% 96%';

    const mouseInfluence = (x: number, y: number) => {
      if (!pointer.active || reducedMotion.matches) return 0;
      const distance = Math.hypot(x - pointer.x, y - pointer.y);
      return Math.max(0, 1 - distance / 200);
    };

    const energyInfluence = (x: number, y: number, now: number) => {
      let total = 0;
      for (const field of energyFields) {
        const age = now - field.time;
        if (age >= ENERGY_FIELD_LIFETIME_MS) continue;
        const distance = Math.hypot(x - field.x, y - field.y);
        const radius = (age / ENERGY_FIELD_LIFETIME_MS) * 300;
        const proximity = Math.max(0, 1 - Math.abs(distance - radius) / 100);
        total += (1 - age / ENERGY_FIELD_LIFETIME_MS) * field.intensity * proximity * 0.5;
      }
      return Math.min(total, 1);
    };

    const draw = (animate: boolean) => {
      context.clearRect(0, 0, width, height);
      if (animate) time += 0.004;
      const now = performance.now();
      for (let index = energyFields.length - 1; index >= 0; index -= 1) {
        if (now - energyFields[index].time >= ENERGY_FIELD_LIFETIME_MS) {
          energyFields.splice(index, 1);
        }
      }

      const horizontalLines = 22;
      for (let index = 0; index < horizontalLines; index += 1) {
        const baseY = ((index + 0.5) / horizontalLines) * height;
        const influence = mouseInfluence(width / 2, baseY);
        const energy = energyInfluence(width / 2, baseY, now);
        const amplitude = 25 + 16 * Math.sin(time * 0.25 + index * 0.15) + influence * 20 + energy * 15;
        const frequency = 0.006 + 0.0015 * Math.sin(time * 0.12 + index * 0.08);
        const speed = time * (0.6 + 0.25 * Math.sin(index * 0.12));
        context.beginPath();
        context.lineWidth = 0.55 + 0.25 * Math.abs(Math.sin(time + index * 0.25)) + influence * 0.35;
        context.strokeStyle = `hsl(${goldColor} / ${0.09 + 0.045 * Math.abs(Math.sin(time * 0.3 + index * 0.18)) + influence * 0.08})`;
        for (let x = 0; x <= width; x += 5) {
          const localInfluence = mouseInfluence(x, baseY);
          const y = baseY
            + amplitude * Math.sin(x * frequency + speed)
            + localInfluence * Math.sin(time * 2 + x * 0.008) * 10
            + energyInfluence(x, baseY, now) * Math.sin(x * 0.018 + speed) * 12;
          if (x === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.stroke();
      }

      const verticalLines = 14;
      for (let index = 0; index < verticalLines; index += 1) {
        const baseX = ((index + 0.5) / verticalLines) * width;
        const influence = mouseInfluence(baseX, height / 2);
        const energy = energyInfluence(baseX, height / 2, now);
        const amplitude = 22 + 12 * Math.sin(time * 0.18 + index * 0.14) + influence * 16 + energy * 12;
        const frequency = 0.007 + 0.002 * Math.cos(time * 0.14 + index * 0.09);
        const speed = time * (0.5 + 0.2 * Math.cos(index * 0.16));
        context.beginPath();
        context.lineWidth = 0.45 + 0.2 * Math.abs(Math.sin(time + index * 0.35)) + influence * 0.3;
        context.strokeStyle = `hsl(${foregroundColor} / ${0.055 + 0.035 * Math.abs(Math.sin(time * 0.28 + index * 0.2)) + influence * 0.06})`;
        for (let y = 0; y <= height; y += 6) {
          const localInfluence = mouseInfluence(baseX, y);
          const x = baseX
            + amplitude * Math.sin(y * frequency + speed)
            + localInfluence * Math.sin(time * 2 + y * 0.008) * 8
            + energyInfluence(baseX, y, now) * Math.cos(y * 0.015 + speed) * 10;
          if (y === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.stroke();
      }

      const accentLines = 9;
      for (let index = 0; index < accentLines; index += 1) {
        const offset = (index / accentLines) * width * 1.5 - width * 0.25;
        const amplitude = 24 + 12 * Math.cos(time * 0.22 + index * 0.12);
        const frequency = 0.01 + 0.003 * Math.sin(time * 0.16 + index * 0.1);
        const phase = time * (0.4 + 0.2 * Math.sin(index * 0.13));
        context.beginPath();
        context.lineWidth = 0.4 + 0.18 * Math.abs(Math.sin(time + index * 0.28));
        context.strokeStyle = `hsl(${goldColor} / ${0.035 + 0.025 * Math.abs(Math.sin(time * 0.24 + index * 0.15))})`;
        for (let step = 0; step <= 90; step += 1) {
          const progress = step / 90;
          const baseX = offset + progress * width;
          const baseY = progress * height + amplitude * Math.sin(progress * 6 + phase);
          const influence = mouseInfluence(baseX, baseY);
          const x = baseX + influence * Math.sin(time * 1.5 + progress * 6) * 7;
          const y = baseY + influence * Math.cos(time * 1.5 + progress * 6) * 7;
          if (step === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.stroke();
      }
    };

    const resize = () => {
      const bounds = canvas.parentElement?.getBoundingClientRect();
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, Math.round(bounds?.width || window.innerWidth));
      height = Math.max(1, Math.round(bounds?.height || window.innerHeight));
      canvas.width = Math.ceil(width * pixelRatio);
      canvas.height = Math.ceil(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      draw(false);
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
      } else if (!document.hidden && !animationFrame) {
        animationFrame = window.requestAnimationFrame(animate);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      pointer.x = event.clientX - bounds.left;
      pointer.y = event.clientY - bounds.top;
      pointer.active = true;
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (reducedMotion.matches) return;
      const bounds = canvas.getBoundingClientRect();
      energyFields.push({
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
        time: performance.now(),
        intensity: 1,
      });
      if (energyFields.length > MAX_ENERGY_FIELDS) energyFields.shift();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (animationFrame) window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      } else {
        startAnimation();
      }
    };

    const updateThemeColors = () => {
      const rootStyle = getComputedStyle(document.documentElement);
      goldColor = rootStyle.getPropertyValue('--brand-gold').trim() || '44 53% 54%';
      foregroundColor = rootStyle.getPropertyValue('--foreground').trim() || '0 0% 96%';
      if (reducedMotion.matches) draw(false);
    };

    const themeObserver = new MutationObserver(updateThemeColors);
    const resizeObserver = new ResizeObserver(resize);
    if (canvas.parentElement) resizeObserver.observe(canvas.parentElement);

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
      resizeObserver.disconnect();
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      energyFields.length = 0;
    };
  }, []);

  return (
    <div
      className="bm-smooth-wave-background absolute inset-0 z-0 overflow-hidden"
      aria-hidden="true"
      data-testid="smooth-wave-background"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
