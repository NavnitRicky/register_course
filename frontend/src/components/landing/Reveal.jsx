import { motion, useReducedMotion } from 'framer-motion';

// Scroll-reveal wrapper: fades + rises once when the element enters
// the viewport. Respects reduced-motion by rendering plainly.
export default function Reveal({ children, delay = 0, y = 24, className }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}
