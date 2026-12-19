import React, { useRef, useState, useEffect } from 'react';
import { BookOpen, FileCheck2, HelpCircle, Sparkles, ShieldCheck, Layers } from 'lucide-react';

/**
 * Interactive CSS-3D Floating Academic Scene for the Home Hero section.
 * Zero heavy WebGL / Three.js dependency (~0 KB library bloat, silky on low-end phones).
 * Reacts gently to cursor parallax on desktop and degrades cleanly for reduced motion / mobile.
 */
export default function Hero3DScene({ totalResources = 57, totalPYQs = 17 }) {
  const stageRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 6, ry: -10 });
  const [interactive, setInteractive] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setInteractive(fine && !reduced);
  }, []);

  const handleMove = (e) => {
    if (!interactive || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: 10 - py * 14,
      ry: -14 + px * 22
    });
  };

  const handleLeave = () => {
    if (!interactive) return;
    setTilt({ rx: 6, ry: -10 });
  };

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      aria-hidden="true"
      className="relative w-full h-[310px] sm:h-[360px] lg:h-[390px] flex items-center justify-center perspective-stage select-none"
    >
      {/* Ambient Radial Halo Glow */}
      <div className="absolute w-64 h-64 sm:w-80 sm:h-80 rounded-full bg-gradient-to-tr from-sage/25 via-palesage/40 to-terracotta/20 blur-3xl animate-orb-pulse pointer-events-none" />

      {/* Main 3D Stage */}
      <div
        className="relative w-[260px] sm:w-[310px] h-[250px] sm:h-[290px] preserve-3d transition-transform duration-300 ease-out"
        style={{
          transform: `rotateX(${tilt.rx.toFixed(1)}deg) rotateY(${tilt.ry.toFixed(1)}deg)`
        }}
      >
        {/* Orbiting 3D Ring */}
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
          style={{ transform: 'translateZ(-18px)' }}
        >
          <div className="w-[270px] sm:w-[330px] h-[270px] sm:h-[330px] rounded-full border-2 border-dashed border-sage/35 animate-orbit-slow" />
        </div>

        {/* Back Extruded Deck Sheet (PYQs Layer) */}
        <div
          className="absolute inset-x-4 top-6 bottom-5 rounded-3xl bg-gradient-to-br from-terracotta/90 to-terracotta-dark text-white p-5 shadow-terra-glow border border-white/25"
          style={{
            transform: 'translate3d(26px, -16px, -36px) rotateZ(7deg)'
          }}
        >
          <div className="flex items-center justify-between text-[11px] font-mono opacity-90">
            <span>AKTU • PYQs</span>
            <HelpCircle className="w-4 h-4" />
          </div>
          <div className="mt-auto pt-24 sm:pt-32">
            <div className="text-lg font-display font-extrabold leading-tight">
              {totalPYQs > 0 ? `${totalPYQs}+` : 'PYQ'} Papers
            </div>
            <div className="text-[11px] opacity-85">Mid-Sem &amp; End-Sem</div>
          </div>
        </div>

        {/* Middle Extruded Deck Sheet (Labs Layer) */}
        <div
          className="absolute inset-x-3 top-5 bottom-4 rounded-3xl bg-gradient-to-br from-forest to-[#2B3F34] text-alabaster p-5 shadow-3d-float border border-white/15"
          style={{
            transform: 'translate3d(-22px, 14px, -14px) rotateZ(-6deg)'
          }}
        >
          <div className="flex items-center justify-between text-[11px] font-mono text-sage-light">
            <span>LABS • MANUALS</span>
            <FileCheck2 className="w-4 h-4" />
          </div>
          <div className="mt-3 flex gap-1.5">
            <span className="h-1.5 w-10 rounded-full bg-sage-light/60" />
            <span className="h-1.5 w-6 rounded-full bg-white/25" />
          </div>
        </div>

        {/* Hero Front 3D Glass Notes Textbook */}
        <div
          className="absolute inset-x-1 top-3 bottom-3 rounded-3xl glass-3d p-5 sm:p-6 flex flex-col justify-between animate-float-3d border border-white/80"
          style={{
            transform: 'translateZ(18px)',
            boxShadow:
              '0 28px 54px -18px rgba(28, 38, 33, 0.28), 0 6px 0 rgba(203, 213, 206, 0.8), -5px 8px 0 rgba(74, 124, 89, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.98)'
          }}
        >
          {/* Simulated Book Spine Accent */}
          <div className="absolute left-0 top-5 bottom-5 w-1.5 rounded-r-full bg-gradient-to-b from-sage via-sage-dark to-forest opacity-85" />

          <div className="flex items-start justify-between gap-2 pl-2">
            <div className="w-11 h-11 rounded-2xl icon-cube-sage text-alabaster flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <span className="px-2.5 py-1 rounded-full bg-sage/12 border border-sage/25 text-sage-dark font-mono text-[10px] font-bold">
              B.TECH • CSE/AI
            </span>
          </div>

          <div className="pl-2 space-y-2">
            <div className="text-[11px] font-mono font-semibold text-terracotta uppercase tracking-wider">
              BSACET • Mathura
            </div>
            <div className="text-xl sm:text-2xl font-display font-extrabold text-forest leading-tight">
              Notes, Labs &amp; PYQs
            </div>
            <div className="text-xs text-forest/65 leading-relaxed">
              Verified 1st to 4th Year syllabus repository with fast streaming PDF viewer.
            </div>
          </div>

          <div className="pl-2 pt-3 border-t border-[#CBD5CE]/60 flex items-center justify-between text-[11px]">
            <span className="font-mono font-bold text-forest flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-sage" />
              {totalResources > 0 ? `${totalResources} PDFs` : 'Curated PDFs'}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-palesage text-sage-dark font-semibold">
              Units 1–5
            </span>
          </div>
        </div>

        {/* Floating Depth Badge — Top Right */}
        <div
          className="absolute -top-4 -right-4 sm:-right-8 px-3.5 py-2 rounded-2xl glass-3d flex items-center gap-2 shadow-3d-float animate-float-3d-slow"
          style={{ transform: 'translateZ(52px)' }}
        >
          <div className="w-7 h-7 rounded-lg icon-cube-terra text-white flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div className="text-left leading-tight">
            <div className="text-[10px] font-mono text-forest/55">AI Powered</div>
            <div className="text-xs font-bold text-forest">Smart Notes</div>
          </div>
        </div>

        {/* Floating Depth Badge — Bottom Left */}
        <div
          className="absolute -bottom-3 -left-3 sm:-left-9 px-3.5 py-2 rounded-2xl glass-3d flex items-center gap-2 shadow-3d-float animate-float-3d-reverse"
          style={{ transform: 'translateZ(62px)' }}
        >
          <div className="w-7 h-7 rounded-lg icon-cube-sage text-white flex items-center justify-center">
            <ShieldCheck className="w-3.5 h-3.5" />
          </div>
          <div className="text-left leading-tight">
            <div className="text-[10px] font-mono text-forest/55">Verified</div>
            <div className="text-xs font-bold text-forest">AKTU Ready</div>
          </div>
        </div>
      </div>
    </div>
  );
}
