import { motion, useMotionValue, useReducedMotion, useSpring, type HTMLMotionProps } from 'motion/react';
import { useRef, useState, type PointerEvent, type ReactNode } from 'react';

interface MagneticButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: ReactNode;
  strength?: number;
}

interface TapRipple {
  id: number;
  x: number;
  y: number;
}

/**
 * Interactive button that follows the cursor on desktop hover and provides
 * touch-point radial ripples, thumb-press spring feedback, and subtle haptics on phones.
 */
export function MagneticButton({
  children,
  strength = 0.25,
  className = '',
  onPointerMove,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onPointerLeave,
  disabled,
  ...rest
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [ripple, setRipple] = useState<TapRipple | null>(null);
  const rippleIdRef = useRef(0);

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springX = useSpring(x, { stiffness: 360, damping: 24, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 360, damping: 24, mass: 0.4 });

  const updateShiftFromPointer = (clientX: number, clientY: number, factor = strength) => {
    if (disabled || prefersReducedMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const offsetX = clientX - (rect.left + rect.width / 2);
    const offsetY = clientY - (rect.top + rect.height / 2);
    const maxShift = 8;
    x.set(Math.max(-maxShift, Math.min(maxShift, offsetX * factor)));
    y.set(Math.max(-maxShift, Math.min(maxShift, offsetY * factor)));
  };

  const resetShift = () => {
    x.set(0);
    y.set(0);
  };

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(e);
    if (e.pointerType === 'mouse' || e.buttons > 0) {
      updateShiftFromPointer(e.clientX, e.clientY);
    }
  };

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(e);
    if (disabled || prefersReducedMotion || !ref.current) return;

    const rect = ref.current.getBoundingClientRect();
    rippleIdRef.current += 1;
    setRipple({
      id: rippleIdRef.current,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });

    if (e.pointerType === 'touch') {
      updateShiftFromPointer(e.clientX, e.clientY, strength * 0.8);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(10);
        } catch {
          // ignore unsupported vibration errors
        }
      }
    }
  };

  const handlePointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerUp?.(e);
    if (e.pointerType === 'touch') {
      resetShift();
    }
  };

  const handlePointerCancel = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerCancel?.(e);
    resetShift();
  };

  const handlePointerLeave = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerLeave?.(e);
    resetShift();
  };

  return (
    <motion.button
      ref={ref}
      style={prefersReducedMotion ? undefined : { x: springX, y: springY }}
      whileTap={disabled || prefersReducedMotion ? undefined : { scale: 0.95 }}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={handlePointerLeave}
      disabled={disabled}
      className={`relative overflow-hidden ${className}`}
      {...rest}
    >
      {ripple && !prefersReducedMotion && (
        <motion.span
          key={ripple.id}
          aria-hidden="true"
          initial={{ scale: 0, opacity: 0.45 }}
          animate={{ scale: 2.6, opacity: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          onAnimationComplete={() =>
            setRipple((prev) => (prev?.id === ripple.id ? null : prev))
          }
          style={{ left: ripple.x, top: ripple.y }}
          className="pointer-events-none absolute h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current/20"
        />
      )}
      {children}
    </motion.button>
  );
}
