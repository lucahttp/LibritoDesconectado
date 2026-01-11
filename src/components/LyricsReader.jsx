import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs) {
    return twMerge(clsx(inputs));
}

export default function LyricsReader({ sentences, currentIndex, isPlaying, onSentenceClick }) {
    const containerRef = useRef(null);
    const activeRef = useRef(null);

    useEffect(() => {
        if (activeRef.current) {
            activeRef.current.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });
        }
    }, [currentIndex]);

    return (
        <div
            ref={containerRef}
            className="flex-1 overflow-y-auto overflow-x-hidden scroll-smooth relative px-6 md:px-12 py-[40vh]"
        >
            <div className="max-w-3xl mx-auto space-y-6">
                {sentences.map((sentence, idx) => {
                    const isActive = idx === currentIndex;
                    const isPast = idx < currentIndex;
                    const isFuture = idx > currentIndex;

                    // Only show a range around the current sentence for performance and focus
                    if (idx < currentIndex - 20 || idx > currentIndex + 20) return null;

                    return (
                        <motion.div
                            key={idx}
                            ref={isActive ? activeRef : null}
                            initial={false}
                            animate={{
                                opacity: isActive ? 1 : isPast ? 0.3 : 0.2,
                                scale: isActive ? 1.05 : 1,
                                filter: isActive ? 'blur(0px)' : 'blur(1px)',
                                x: isActive ? 0 : isPast ? -10 : 10
                            }}
                            transition={{ duration: 0.4, ease: "easeOut" }}
                            onClick={() => onSentenceClick(idx)}
                            className={cn(
                                "cursor-pointer p-2 rounded-xl transition-colors duration-300",
                                isActive ? "text-text-primary font-bold text-2xl md:text-4xl" : "text-text-secondary text-xl md:text-2xl hover:text-text-primary"
                            )}
                        >
                            <span className={cn(
                                "inline-block",
                                isActive && "text-accent transition-colors duration-500 shadow-accent-glow"
                            )}>
                                {sentence}
                            </span>
                        </motion.div>
                    );
                })}
            </div>
        </div>
    );
}
