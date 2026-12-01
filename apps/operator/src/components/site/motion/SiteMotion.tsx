'use client';
import * as React from 'react';
import { usePathname } from 'next/navigation';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

const HEADER_OFFSET = -76;

/**
 * The public site's motion layer: Lenis smooth scrolling driven by GSAP's ticker, and scroll-linked reveals declared in the
 * markup with data attributes. Pages stay plain server components; this component reads:
 *   data-reveal            fade/slide in when scrolled into view (siblings with the same parent stagger)
 *   data-split             split a heading into lines and lift them in
 *   data-scrub-words       light up a paragraph word by word as it scrolls through
 *   data-parallax="0.15"   drift at a fraction of scroll speed
 *   data-draw              draw an SVG path's stroke as its section scrolls
 * Visitors who prefer reduced motion get none of it (and the CSS never hides anything for them).
 */
export function SiteMotion() {
  const pathname = usePathname();

  React.useEffect(() => {
    const root = document.documentElement;
    if (root.getAttribute('data-motion') !== 'on') return; // reduced motion, or the watchdog already gave up: leave the page static

    const lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1, smoothWheel: true });
    const raf = (time: number) => lenis.raf(time * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    // In-page anchors ("#how-it-works" or "/#how-it-works" while on "/") glide instead of jumping, then move focus there.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.('a[href*="#"]') as HTMLAnchorElement | null;
      if (!a) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
      const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!target) return;
      e.preventDefault();
      history.pushState(null, '', url.hash);
      lenis.scrollTo(target, {
        offset: HEADER_OFFSET,
        duration: 1.2,
        onComplete: () => {
          if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: true });
        },
      });
    };
    document.addEventListener('click', onClick);

    const splits: SplitText[] = [];
    const ctx: gsap.Context = gsap.context(() => {
      // Plain reveals, batched so items entering together stagger.
      const reveals = gsap.utils.toArray<HTMLElement>('[data-reveal]');
      ScrollTrigger.batch(reveals, {
        start: 'top 90%',
        once: true,
        onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, overwrite: true }),
      });

      // Headline line reveals. Split once fonts are ready so line breaks are measured with the real typeface.
      document.fonts.ready.then(() =>
        ctx.add(() => {
          gsap.utils.toArray<HTMLElement>('[data-split]').forEach((el) => {
            const split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'split-line', aria: 'auto' });
            splits.push(split);
            gsap.set(el, { visibility: 'visible' });
            gsap.from(split.lines, {
              yPercent: 110,
              duration: 1.05,
              ease: 'expo.out',
              stagger: 0.09,
              scrollTrigger: el.dataset.split === 'now' ? undefined : { trigger: el, start: 'top 88%', once: true },
              delay: el.dataset.split === 'now' ? 0.1 : 0,
            });
          });

          gsap.utils.toArray<HTMLElement>('[data-scrub-words]').forEach((el) => {
            const split = SplitText.create(el, { type: 'words', aria: 'auto' });
            splits.push(split);
            // GSAP cannot interpolate var() values, so resolve the two tokens to real colours first.
            const css = getComputedStyle(document.documentElement);
            const from = css.getPropertyValue('--color-dim').trim() || '#7d8e9b';
            const to = css.getPropertyValue('--color-on-night').trim() || '#f1f5f4';
            gsap.fromTo(split.words, { color: from }, { color: to, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 45%', scrub: 0.6 } });
          });
          ScrollTrigger.refresh();
        }),
      );

      gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
        const f = Number(el.dataset.parallax) || 0.12;
        gsap.fromTo(el, { yPercent: f * 50 }, { yPercent: -f * 50, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
      });

      gsap.utils.toArray<SVGPathElement>('[data-draw]').forEach((path) => {
        const len = path.getTotalLength();
        gsap.fromTo(
          path,
          { strokeDasharray: len, strokeDashoffset: len },
          { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: path.closest('[data-draw-scope]') ?? path, start: 'top 75%', end: 'center 45%', scrub: 0.8 } },
        );
      });
    });

    root.setAttribute('data-motion-ready', '');
    return () => {
      document.removeEventListener('click', onClick);
      splits.forEach((s) => s.revert());
      ctx.revert();
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, [pathname]);

  return null;
}
