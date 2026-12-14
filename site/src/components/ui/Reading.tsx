"use client";

import { useEffect, useRef } from "react";

export function Reading({ value }: { value: string }) {
  const output = useRef<HTMLSpanElement>(null);
  const match = /^(\d+(?:\.\d+)?)(%.*)?$/.exec(value);
  const number = match?.[1];
  const suffix = match?.[2] ?? "";

  useEffect(() => {
    const node = output.current;
    if (!node || !number || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const precision = number.split(".")[1]?.length ?? 0;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      function draw(now: number) {
        const t = Math.min(1, Math.max(0, (now - start) / 650));
        if (node) node.textContent = (Number(number) * (1 - (1 - t) ** 3)).toFixed(precision) + suffix;
        if (t < 1) frame = requestAnimationFrame(draw);
      }
      frame = requestAnimationFrame(draw);
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      node.textContent = value;
    };
  }, [number, suffix, value]);

  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" ref={output}>{value}</span>
      {suffix.startsWith("%") && (
        <span className="mt-3 block h-1 overflow-hidden rounded-full bg-divider" aria-hidden="true">
          <span className="reading-bar block h-full rounded-full bg-accent" style={{ width: number + "%" }} />
        </span>
      )}
    </>
  );
}
