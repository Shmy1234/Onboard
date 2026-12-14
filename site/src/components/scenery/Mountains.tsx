"use client";

import { useEffect, useRef } from "react";
import { CAMPS, HEIGHT, LAYERS, TRAIL, WIDTH } from "./ridges";

export function Mountains({ still = false, camps = true, className = "" }: { still?: boolean; camps?: boolean; className?: string }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element || still || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layers = Array.from(element.querySelectorAll<SVGGElement>("[data-depth]"));
    let visible = true;
    let frame = 0;
    const paint = () => {
      frame = 0;
      const offset = Math.min(window.scrollY, 900);
      for (const layer of layers) {
        layer.style.transform = `translate3d(0, ${(offset * Number(layer.dataset.depth)).toFixed(1)}px, 0)`;
      }
    };
    const onScroll = () => {
      if (visible && !frame) frame = requestAnimationFrame(paint);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
    });
    observer.observe(element);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [still]);

  return (
    <div ref={root} className={`landscape pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMax slice" className="h-full w-full">
        <defs>
          <linearGradient id="mist-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--mist)" stopOpacity="0" />
            <stop offset="0.5" stopColor="var(--mist)" />
            <stop offset="1" stopColor="var(--mist)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width={WIDTH} height={HEIGHT} fill="var(--sky)" />
        {LAYERS.map((layer, i) => (
          <g key={layer.seed} data-depth={layer.depth} style={{ willChange: still ? undefined : "transform" }}>
            <path d={layer.d} fill={layer.fill} />
            {i === 2 ? <rect className={still ? "" : "mist-drift"} x={-60} y={layer.base - 40} width={WIDTH + 120} height={70} fill="url(#mist-fade)" /> : null}
          </g>
        ))}
        {camps ? (
          <g data-depth={0.3}>
                <path d={TRAIL} fill="none" stroke="var(--accent)" strokeWidth={2.2} strokeDasharray="2 9" strokeLinecap="round" />
                {!still && <path className="trail-signal" d={TRAIL} pathLength="100" fill="none" stroke="var(--on-accent)" strokeWidth="5" strokeLinecap="round" />}
                {CAMPS.map((camp, n) => (
                  <g key={camp.label} transform={`translate(${camp.x} ${camp.y})`}>
                    <circle r={n === CAMPS.length - 1 ? 7 : 5} fill="var(--bg)" stroke="var(--accent)" strokeWidth={2.4} />
                    <text stroke="var(--bg)" strokeWidth="5" paintOrder="stroke" strokeLinejoin="round" x={12} y={-10} fontSize={15} fontFamily="var(--font-jetbrains), monospace" fill="var(--text)">
                      {camp.label}
                    </text>
                  </g>
                ))}
              </g>
        ) : null}
      </svg>
    </div>
  );
}
