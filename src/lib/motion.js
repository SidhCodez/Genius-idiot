import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

// Shared, reduced-motion-safe reveal for page blocks marked with data-reveal.
export function usePageReveal(scopeRef, dependencies = []) {
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const items = gsap.utils.toArray('[data-reveal]', scopeRef.current);
      if (!items.length) return;
      gsap.from(items, {
        opacity: 0,
        y: 14,
        duration: 0.55,
        stagger: 0.055,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    });
    return () => mm.revert();
  }, { scope: scopeRef, dependencies, revertOnUpdate: true });
}

export { gsap, useGSAP };
