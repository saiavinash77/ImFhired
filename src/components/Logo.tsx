import React from 'react';
import { motion } from 'motion/react';

export default function Logo({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <div className={`relative ${className} group`}>
      {/* Background with interesting gradient and glow */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl shadow-lg shadow-blue-600/20 group-hover:rotate-12 transition-transform duration-500" />
      
      {/* Dots pattern overlay */}
      <div className="absolute inset-0 flex items-center justify-center p-2">
        <div className="grid grid-cols-3 gap-1.5">
          {[...Array(9)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ scale: 0.8, opacity: 0.5 }}
              animate={{ 
                scale: [0.8, 1.2, 0.8],
                opacity: [0.5, 1, 0.5],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                delay: i * 0.1,
                ease: "easeInOut"
              }}
              className={`w-1.5 h-1.5 rounded-full ${
                // Highlight some dots to create a recognizable shape (like a lightning bolt or 'i/f')
                [0, 1, 4, 7, 8].includes(i) ? 'bg-white' : 'bg-white/30'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Subtle outer glow */}
      <div className="absolute -inset-1 bg-blue-400/20 blur-lg rounded-xl opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );
}
