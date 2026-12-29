import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  MOTION_TOKENS,
  computeBoundedTiltDeg,
  computeHeroScrollProgress,
} from '../utils/motion';

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export function useCanHover(): boolean {
  const [canHover, setCanHover] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const onChange = () => setCanHover(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return canHover;
}

/**
 * Updates CSS custom property `--hero-progress` (0..1) directly on target element
 * via one rAF-batched passive scroll listener, active only while target is visible.
 * Completely idle on touch devices or reduced motion.
 */
export function useScrollProgressVar(
  targetRef: RefObject<HTMLElement | null>,
  enabled = true
): void {
  const reducedMotion = useReducedMotion();
  const canHover = useCanHover();
  const active = enabled && !reducedMotion && canHover;

  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;

    if (!active) {
      el.style.setProperty('--hero-progress', '0');
      return;
    }

    let isVisible = true;
    let rafId: number | null = null;

    const measure = () => {
      rafId = null;
      if (!targetRef.current || !isVisible) return;
      const rect = targetRef.current.getBoundingClientRect();
      const progress = computeHeroScrollProgress(rect.top, rect.height, window.innerHeight);
      targetRef.current.style.setProperty('--hero-progress', String(progress));
    };

    const schedule = () => {
      if (!isVisible || rafId !== null) return;
      rafId = window.requestAnimationFrame(measure);
    };

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        entries => {
          const entry = entries[0];
          isVisible = Boolean(entry?.isIntersecting);
          if (isVisible) schedule();
        },
        { threshold: 0 }
      );
      io.observe(el);
    }

    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      if (io) io.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [targetRef, active]);
}

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * Progressive single-shot reveal on viewport entry (16px / 250ms).
 * Essential content stays accessible; reduced-motion & fallback render immediately.
 */
export function ScrollReveal({ children, className = '', delayMs = 0 }: ScrollRevealProps) {
  const reducedMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const [revealed, setRevealed] = useState<boolean>(() => {
    if (typeof IntersectionObserver === 'undefined') return true;
    return false;
  });

  useEffect(() => {
    if (reducedMotion || revealed || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }
    const el = ref.current;
    if (!el) return;

    const io = new IntersectionObserver(
      entries => {
        if (entries[0]?.isIntersecting) {
          setRevealed(true);
          io.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion, revealed]);

  const isStatic = reducedMotion || revealed;
  return (
    <div
      ref={ref}
      style={
        !reducedMotion && delayMs > 0
          ? { transitionDelay: `${Math.min(delayMs, 180)}ms` }
          : undefined
      }
      className={`an-reveal ${isStatic ? '' : 'an-reveal-pending'} ${className}`}
    >
      {children}
    </div>
  );
}

interface DepthStageProps {
  children: ReactNode;
  className?: string;
  enableTilt?: boolean;
  maxTiltDeg?: number;
}

/**
 * Decorative 1200px perspective container with optional <= 4deg desktop hover tilt.
 * Automatically disabled on touch devices and reduced motion.
 */
export function DepthStage({
  children,
  className = '',
  enableTilt = false,
  maxTiltDeg = MOTION_TOKENS.maxTiltDeg,
}: DepthStageProps) {
  const reducedMotion = useReducedMotion();
  const canHover = useCanHover();
  const activeTilt = enableTilt && !reducedMotion && canHover;
  const stageRef = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!activeTilt || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const { rotateX, rotateY } = computeBoundedTiltDeg(nx, ny, maxTiltDeg, false);
    stageRef.current.style.transform = `perspective(${MOTION_TOKENS.perspectivePx}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  };

  const handleMouseLeave = () => {
    if (!stageRef.current) return;
    stageRef.current.style.transform = `perspective(${MOTION_TOKENS.perspectivePx}px) rotateX(0deg) rotateY(0deg)`;
  };

  return (
    <div
      ref={stageRef}
      onMouseMove={activeTilt ? handleMouseMove : undefined}
      onMouseLeave={activeTilt ? handleMouseLeave : undefined}
      style={{
        perspective: `${MOTION_TOKENS.perspectivePx}px`,
        transition: `transform ${MOTION_TOKENS.tabDurationMs}ms ${MOTION_TOKENS.easing}`,
      }}
      className={className}
    >
      {children}
    </div>
  );
}

interface ParallaxLayerProps {
  children: ReactNode;
  offsetPx: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * Decorative scroll-linked parallax plane driven by ancestor `--hero-progress` CSS variable.
 */
export function ParallaxLayer({
  children,
  offsetPx,
  className = '',
  style,
}: ParallaxLayerProps) {
  const reducedMotion = useReducedMotion();
  const canHover = useCanHover();
  const active = !reducedMotion && canHover;

  return (
    <div
      className={className}
      style={{
        ...style,
        transform: active
          ? `translate3d(0, calc(var(--hero-progress, 0) * ${offsetPx}px), 0)`
          : 'none',
        willChange: active ? 'transform' : 'auto',
      }}
    >
      {children}
    </div>
  );
}
