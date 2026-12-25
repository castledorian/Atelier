import { useEffect, useState } from 'react';
import { countAt } from '../game/countUp';
import { fmt } from '../game/format';
import { motionReduced } from '../game/motion';

/** Un score qui monte (instantané si les animations sont réduites). Le lecteur d'écran ne lit que la valeur finale. */
export function CountUp({ value, ms = 900 }: { value: number; ms?: number }) {
  const [shown, setShown] = useState(() => (motionReduced() ? value : 0));
  useEffect(() => {
    if (motionReduced()) {
      setShown(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = (now - start) / ms;
      setShown(countAt(value, p));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return (
    <>
      <span aria-hidden="true">{fmt(shown)}</span>
      <span className="sr-only">{fmt(value)}</span>
    </>
  );
}

/** Le grand score des écrans de fin à étoiles (Facteur, Pliage, Horloge, Robot). */
export function EndScore({ value }: { value: number }) {
  return (
    <p className="end-score">
      <span className="end-score__n">
        <CountUp value={value} />
      </span>
      <span className="end-score__u">points</span>
    </p>
  );
}
