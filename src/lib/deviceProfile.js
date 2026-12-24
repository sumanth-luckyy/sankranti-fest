import { useEffect, useState } from 'react';

export function detectWebGLSupport() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    return Boolean(gl && gl instanceof WebGLRenderingContext || gl instanceof WebGL2RenderingContext);
  } catch {
    return false;
  }
}

export function useDeviceProfile() {
  const [profile, setProfile] = useState(() => ({
    isMobile: typeof window !== 'undefined' ? window.innerWidth < 768 : false,
    isTablet: typeof window !== 'undefined' ? window.innerWidth >= 768 && window.innerWidth < 1100 : false,
    isTouch: typeof window !== 'undefined' ? window.matchMedia('(pointer: coarse)').matches : false,
    reducedMotion:
      typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false,
    lowPower:
      typeof navigator !== 'undefined'
        ? (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
          (navigator.deviceMemory && navigator.deviceMemory <= 3)
        : false,
    webglSupported: detectWebGLSupport(),
  }));

  useEffect(() => {
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarseQuery = window.matchMedia('(pointer: coarse)');

    const update = () => {
      const width = window.innerWidth;
      setProfile({
        isMobile: width < 768,
        isTablet: width >= 768 && width < 1100,
        isTouch: coarseQuery.matches,
        reducedMotion: reducedQuery.matches,
        lowPower:
          (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
          (navigator.deviceMemory && navigator.deviceMemory <= 3),
        webglSupported: detectWebGLSupport(),
      });
    };

    window.addEventListener('resize', update);
    reducedQuery.addEventListener?.('change', update);
    coarseQuery.addEventListener?.('change', update);

    return () => {
      window.removeEventListener('resize', update);
      reducedQuery.removeEventListener?.('change', update);
      coarseQuery.removeEventListener?.('change', update);
    };
  }, []);

  return profile;
}
