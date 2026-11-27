import { useEffect, useState } from "react";

const reducedMotion = "(prefers-reduced-motion: reduce)";

export default function useMotionOnce(enabled) {
  const [playing, setPlaying] = useState(
    () => enabled && !window.matchMedia(reducedMotion).matches,
  );
  useEffect(() => {
    if (!playing) return;
    const preference = window.matchMedia(reducedMotion);
    const finish = () => setPlaying(false);
    if (preference.matches) finish();
    preference.addEventListener("change", finish);
    return () => preference.removeEventListener("change", finish);
  }, [playing]);
  return [playing, () => setPlaying(false)];
}
