import { flushSync } from 'react-dom';

type ViewTransitionDocument = Document & {
  startViewTransition?: (updateCallback: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
    updateCallbackDone: Promise<void>;
  };
};

let activeWaveCleanup: (() => void) | null = null;

function getOriginFromEvent(event?: React.MouseEvent<HTMLElement>): { x: number; y: number } {
  const vw = window.visualViewport?.width ?? window.innerWidth;
  const vh = window.visualViewport?.height ?? window.innerHeight;

  if (event) {
    // Prefer exact pointer coordinates on mouse/touch click
    if (event.clientX > 0 || event.clientY > 0) {
      return { x: event.clientX, y: event.clientY };
    }
    // Keyboard activation (Enter/Space) -> use center of button
    const target = event.currentTarget;
    if (target && typeof target.getBoundingClientRect === 'function') {
      const rect = target.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    }
  }

  return { x: vw - 60, y: 32 };
}

function spawnWaveCrest(
  x: number,
  y: number,
  endRadius: number,
  nextTheme: 'dark' | 'light',
  duration: number,
) {
  if (activeWaveCleanup) {
    activeWaveCleanup();
    activeWaveCleanup = null;
  }

  const diameter = endRadius * 2;
  const wave = document.createElement('div');
  wave.className = `locus-theme-wave ${nextTheme === 'dark' ? 'is-to-dark' : 'is-to-light'}`;
  wave.setAttribute('aria-hidden', 'true');
  wave.style.left = `${x - endRadius}px`;
  wave.style.top = `${y - endRadius}px`;
  wave.style.width = `${diameter}px`;
  wave.style.height = `${diameter}px`;
  wave.style.setProperty('--wave-duration', `${duration}ms`);

  document.body.appendChild(wave);

  const timer = window.setTimeout(() => {
    wave.remove();
    if (activeWaveCleanup === cleanup) {
      activeWaveCleanup = null;
    }
  }, duration + 60);

  const cleanup = () => {
    window.clearTimeout(timer);
    wave.remove();
  };

  activeWaveCleanup = cleanup;
}

/**
 * Triggers a smooth, GPU-composited circular wave transition when toggling
 * between light mode and dark mode.
 *
 * - Uses the View Transitions API on Chrome, Edge, Safari 18+, and modern mobile browsers.
 * - Falls back gracefully to a hardware-accelerated expanding crest overlay + smooth
 *   color transition on browsers without View Transitions support (e.g., older Firefox).
 * - Respects prefers-reduced-motion.
 */
export function runThemeWaveTransition(
  nextTheme: 'dark' | 'light',
  applyTheme: () => void,
  event?: React.MouseEvent<HTMLElement>,
) {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReduced) {
    applyTheme();
    return;
  }

  const { x, y } = getOriginFromEvent(event);
  const vw = window.visualViewport?.width ?? window.innerWidth;
  const vh = window.visualViewport?.height ?? window.innerHeight;
  const endRadius = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y));
  const isMobile = vw < 640;
  const duration = isMobile ? 520 : 620;
  const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';

  const doc = document as ViewTransitionDocument;

  if (typeof doc.startViewTransition === 'function') {
    document.documentElement.classList.add('theme-wave-active');
    spawnWaveCrest(x, y, endRadius, nextTheme, duration);

    try {
      const transition = doc.startViewTransition(() => {
        flushSync(() => {
          applyTheme();
        });
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration,
              easing,
              pseudoElement: '::view-transition-new(root)',
            },
          );
        })
        .catch(() => {
          // Safe ignore if browser aborted transition (e.g., rapid double-tap)
        });

      transition.finished.finally(() => {
        document.documentElement.classList.remove('theme-wave-active');
      });
    } catch {
      document.documentElement.classList.remove('theme-wave-active');
      applyTheme();
    }
    return;
  }

  // Fallback for browsers without View Transitions API
  const root = document.documentElement;
  root.classList.add('theme-wave-fallback');
  spawnWaveCrest(x, y, endRadius, nextTheme, duration);

  window.requestAnimationFrame(() => {
    applyTheme();
  });

  window.setTimeout(() => {
    root.classList.remove('theme-wave-fallback');
  }, duration);
}
