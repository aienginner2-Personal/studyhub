import React, { useRef, useState, useEffect } from 'react';

/**
 * Lightweight GPU-accelerated 3D hover tilt card with subtle cursor specular glare.
 * Automatically disables tilt tracking on touch devices and prefers-reduced-motion.
 */
export default function TiltCard({
  children,
  className = '',
  maxTilt = 6,
  glare = true,
  scale = 1.015
}) {
  const cardRef = useRef(null);
  const [canTilt, setCanTilt] = useState(false);
  const [style, setStyle] = useState({});
  const [glareStyle, setGlareStyle] = useState({ opacity: 0 });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setCanTilt(finePointer && !reduced);
  }, []);

  const handleMouseMove = (e) => {
    if (!canTilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = x / rect.width;
    const py = y / rect.height;

    const rotateY = (px - 0.5) * (maxTilt * 2);
    const rotateX = (0.5 - py) * (maxTilt * 2);

    setStyle({
      transform: `perspective(950px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(${scale}, ${scale}, 1)`,
      transition: 'transform 0.1s ease-out'
    });

    if (glare) {
      setGlareStyle({
        opacity: 1,
        background: `radial-gradient(circle 220px at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(255, 255, 255, 0.42), rgba(255, 255, 255, 0) 68%)`
      });
    }
  };

  const handleMouseLeave = () => {
    if (!canTilt) return;
    setStyle({
      transform: 'perspective(950px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
      transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)'
    });
    setGlareStyle({ opacity: 0 });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={style}
      className={`relative will-change-transform ${className}`}
    >
      {children}
      {canTilt && glare && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
          style={glareStyle}
        />
      )}
    </div>
  );
}
