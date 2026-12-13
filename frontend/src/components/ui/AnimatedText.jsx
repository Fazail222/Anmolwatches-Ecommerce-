import { motion, useReducedMotion } from "framer-motion";

const wipe = {
  off: { clipPath: "inset(-20% 100% -30% 0)" },
  on: (delay) => ({
    clipPath: "inset(-20% -10% -30% 0)",
    transition: { duration: 1.3, delay, ease: "easeInOut" },
  }),
};

const draw = {
  off: { pathLength: 0, opacity: 0 },
  on: (delay) => ({
    pathLength: 1,
    opacity: 1,
    transition: { duration: 0.9, delay, ease: "easeInOut" },
  }),
};

// Cursive text that appears from left to right, like handwriting
export const ScriptText = ({ children, delay = 0.2, className = "" }) => {
  const reduce = useReducedMotion();
  return (
    <motion.span
      initial={reduce ? "on" : "off"}
      whileInView="on"
      viewport={{ once: true }}
      className="inline-block"
    >
      <motion.span
        variants={wipe}
        custom={delay}
        className={`inline-block pr-2 font-normal tracking-normal normal-case ${className}`}
        style={{ fontFamily: "'Dancing Script', cursive" }}
      >
        {children}
      </motion.span>
    </motion.span>
  );
};

// A hand-drawn line that draws itself under the text
export const Underline = ({ children, delay = 0.6 }) => {
  const reduce = useReducedMotion();
  return (
    <motion.span
      initial={reduce ? "on" : "off"}
      whileInView="on"
      viewport={{ once: true }}
      className="relative inline-block pb-2"
    >
      {children}
      <svg
        aria-hidden="true"
        viewBox="0 0 200 12"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 h-3 w-full overflow-visible text-emerald-400"
      >
        <motion.path
          d="M2 9 C 50 2, 130 2, 198 7"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          variants={draw}
          custom={delay}
        />
      </svg>
    </motion.span>
  );
};