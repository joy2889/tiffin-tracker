import { useEffect, useRef, useState } from 'react';
import { animate } from 'framer-motion';

export default function AnimatedNumber({ value, prefix = '', suffix = '', format = (n) => Math.round(n).toLocaleString('en-IN') }) {
  const prevRef = useRef(value);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const controls = animate(prevRef.current, value, {
      type: 'spring',
      stiffness: 220,
      damping: 26,
      onUpdate: (latest) => setDisplay(latest),
    });
    prevRef.current = value;
    return () => controls.stop();
  }, [value]);

  return (
    <span className="tabular-nums">
      {prefix}
      {format(display)}
      {suffix}
    </span>
  );
}
