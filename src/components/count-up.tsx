"use client";

import { useEffect, useState } from "react";

/** Cuenta desde 0 hasta `value`. Con "reducir movimiento" muestra el valor directo. */
export default function CountUp({ value, duracion = 900 }: { value: number; duracion?: number }) {
  const [n, setN] = useState(value);

  useEffect(() => {
    if (value === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(value);
      return;
    }
    let raf = 0;
    const inicio = performance.now();
    const paso = (t: number) => {
      const p = Math.min(1, (t - inicio) / duracion);
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(paso);
    };
    setN(0);
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [value, duracion]);

  return <>{n}</>;
}
