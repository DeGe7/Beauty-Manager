import { useRef, type PointerEvent, type ReactNode } from 'react';

type SpotlightCardProps = {
  children: ReactNode;
  className?: string;
};

export function SpotlightCard({ children, className = '' }: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (!card) return;
    const bounds = card.getBoundingClientRect();
    const pointerX = event.clientX - bounds.left;
    const pointerY = event.clientY - bounds.top;
    card.style.setProperty('--spotlight-x', `${pointerX}px`);
    card.style.setProperty('--spotlight-y', `${pointerY}px`);
    card.style.setProperty('--spotlight-opacity', '1');

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tiltEnabled = event.pointerType !== 'touch' && !reduceMotion;
    const rotateX = tiltEnabled ? ((0.5 - pointerY / bounds.height) * 8) : 0;
    const rotateY = tiltEnabled ? ((pointerX / bounds.width - 0.5) * 8) : 0;
    card.style.setProperty('--card-rotate-x', `${rotateX.toFixed(2)}deg`);
    card.style.setProperty('--card-rotate-y', `${rotateY.toFixed(2)}deg`);
    card.dataset.tilting = String(tiltEnabled && (rotateX !== 0 || rotateY !== 0));
  };

  const handlePointerLeave = () => {
    const card = cardRef.current;
    if (!card) return;
    card.style.setProperty('--spotlight-opacity', '0');
    card.style.setProperty('--card-rotate-x', '0deg');
    card.style.setProperty('--card-rotate-y', '0deg');
    card.dataset.tilting = 'false';
  };

  return (
    <div
      ref={cardRef}
      className={`bm-spotlight-card ${className}`}
      data-testid="spotlight-card"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className="bm-spotlight-card__glow" aria-hidden="true" />
      {children}
    </div>
  );
}
