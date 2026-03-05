import React from 'react';
import { motion } from 'motion/react';

export const HelixIcon: React.FC<{ size?: number; className?: string }> = ({ size = 24, className = "" }) => {
  return (
    <motion.svg 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      initial="initial"
      animate="animate"
      whileHover="hover"
    >
      {/* Outer Orbital Ring */}
      <motion.ellipse 
        cx="12" 
        cy="12" 
        rx="10" 
        ry="4" 
        stroke="currentColor" 
        strokeWidth="1.5" 
        className="text-helix-accent opacity-30"
        variants={{
          animate: {
            rotate: 360,
            transition: { duration: 8, repeat: Infinity, ease: "linear" }
          }
        }}
      />
      
      {/* Inner Orbital Ring */}
      <motion.ellipse 
        cx="12" 
        cy="12" 
        rx="7" 
        ry="3" 
        stroke="currentColor" 
        strokeWidth="1.5" 
        className="text-helix-accent"
        variants={{
          animate: {
            rotate: -360,
            transition: { duration: 5, repeat: Infinity, ease: "linear" }
          }
        }}
      />

      {/* Stylized Star */}
      <motion.path
        d="M6 5L7 7L9 8L7 9L6 11L5 9L3 8L5 7L6 5Z"
        fill="currentColor"
        className="text-helix-accent"
        variants={{
          animate: {
            scale: [0.8, 1.2, 0.8],
            opacity: [0.5, 1, 0.5],
            transition: { duration: 2, repeat: Infinity, ease: "easeInOut" }
          }
        }}
      />
      <motion.path 
        d="M9 7V17" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round"
        variants={{
          animate: {
            pathLength: [0, 1],
            transition: { duration: 1.5, ease: "easeInOut" }
          }
        }}
      />
      <motion.path 
        d="M15 7V17" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round"
        variants={{
          animate: {
            pathLength: [0, 1],
            transition: { duration: 1.5, ease: "easeInOut", delay: 0.2 }
          }
        }}
      />
      <motion.path 
        d="M9 12H15" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round"
        variants={{
          animate: {
            pathLength: [0, 1],
            transition: { duration: 1, ease: "easeInOut", delay: 0.8 }
          }
        }}
      />

      {/* Center Glow */}
      <motion.circle 
        cx="12" 
        cy="12" 
        r="1.5" 
        fill="currentColor" 
        className="text-helix-accent"
        variants={{
          animate: {
            scale: [1, 1.5, 1],
            opacity: [0.5, 1, 0.5],
            transition: { duration: 2, repeat: Infinity, ease: "easeInOut" }
          }
        }}
      />

      {/* Orbital Particles */}
      {[0, 120, 240].map((angle, i) => (
        <motion.circle
          key={i}
          r="0.8"
          fill="currentColor"
          className="text-helix-accent"
          animate={{
            cx: [
              12 + 10 * Math.cos((angle * Math.PI) / 180),
              12 + 10 * Math.cos(((angle + 360) * Math.PI) / 180)
            ],
            cy: [
              12 + 4 * Math.sin((angle * Math.PI) / 180),
              12 + 4 * Math.sin(((angle + 360) * Math.PI) / 180)
            ],
            opacity: [0.2, 1, 0.2],
          }}
          transition={{ 
            duration: 8, 
            repeat: Infinity, 
            ease: "linear"
          }}
        />
      ))}
    </motion.svg>
  );
};
