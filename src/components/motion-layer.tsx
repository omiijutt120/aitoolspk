'use client';

import { useEffect } from 'react';

/**
 * Lightweight, progressive motion layer for the storefront.
 * Content remains visible without JavaScript; motion is an enhancement only.
 */
export function MotionLayer() {
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;

    // Scroll progress is a tiny transform-only update, not a layout read.
    let ticking = false;
    const updateProgress = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        const progress = scrollable > 0 ? window.scrollY / scrollable : 0;
        document.documentElement.style.setProperty('--scroll-progress', String(progress));
        ticking = false;
      });
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);

    // Reveal only non-essential sections as they enter the viewport.
    const revealTargets = document.querySelectorAll<HTMLElement>(
      '.home-section-heading, .store-proof-strip, .home-categories, .home-selection, .collection-card, .api-spotlight, .home-method, .home-ordering, .home-faq, .blog-section, .store-support, .footer-top'
    );
    let observer: IntersectionObserver | undefined;
    if (!reduceMotion && 'IntersectionObserver' in window) {
      revealTargets.forEach((element) => element.classList.add('motion-ready'));
      observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('motion-visible');
            observer?.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -48px 0px' });
      revealTargets.forEach((element) => observer?.observe(element));
    }

    // Desktop-only soft cursor halo; never replaces the native cursor.
    let halo: HTMLDivElement | undefined;
    let moveHandler: ((event: PointerEvent) => void) | undefined;\n    let leaveHandler: (() => void) | undefined;
    if (!reduceMotion && finePointer) {
      halo = document.createElement('div');
      halo.className = 'lux-cursor-halo';
      halo.setAttribute('aria-hidden', 'true');
      document.body.appendChild(halo);
      moveHandler = (event: PointerEvent) => {
        document.documentElement.style.setProperty('--pointer-x', event.clientX + 'px');
        document.documentElement.style.setProperty('--pointer-y', event.clientY + 'px');
        halo?.classList.add('is-active');
      };
      leaveHandler = () => halo?.classList.remove('is-active');
      window.addEventListener('pointermove', moveHandler, { passive: true });
      window.addEventListener('pointerleave', leaveHandler);
    }

    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
      observer?.disconnect();
      if (moveHandler) window.removeEventListener('pointermove', moveHandler);\n      if (leaveHandler) window.removeEventListener('pointerleave', leaveHandler);
      halo?.remove();
      document.documentElement.style.removeProperty('--scroll-progress');
    };
  }, []);

  return <div className="lux-scroll-progress" aria-hidden="true" />;
}
