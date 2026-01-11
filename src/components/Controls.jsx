import React from 'react';
import { Play, Pause, SkipBack, SkipForward, Mic, Settings as SettingsIcon, Menu } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs) {
    return twMerge(clsx(inputs));
}

export default function Controls({
    isPlaying,
    onPlayPause,
    onNext,
    onPrev,
    isListening,
    onVoiceToggle,
    onOpenSettings,
    onMenuToggle,
    hasBook
}) {
    return (
        <div className="fixed bottom-0 inset-x-0 p-6 z-40 bg-gradient-to-t from-black via-black/80 to-transparent pointer-events-none">
            <div className="max-w-4xl mx-auto flex items-center justify-between pointer-events-auto">
                <div className="flex items-center gap-2">
                    <button
                        onClick={onMenuToggle}
                        className="md:hidden p-3 rounded-full bg-tertiary text-text-primary hover:bg-white hover:text-black transition-all"
                    >
                        <Menu size={20} />
                    </button>
                    <button
                        onClick={onOpenSettings}
                        className="p-3 rounded-full bg-tertiary text-text-primary hover:bg-white hover:text-black transition-all"
                    >
                        <SettingsIcon size={20} />
                    </button>
                </div>

                <div className="flex items-center gap-4 md:gap-8">
                    <button
                        disabled={!hasBook}
                        onClick={onPrev}
                        className="p-3 rounded-full text-text-secondary hover:text-text-primary transition-all disabled:opacity-30 active:scale-95"
                    >
                        <SkipBack size={24} fill="currentColor" />
                    </button>

                    <button
                        disabled={!hasBook}
                        onClick={onPlayPause}
                        className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-xl shadow-white/10 disabled:opacity-50"
                    >
                        {isPlaying ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
                    </button>

                    <button
                        disabled={!hasBook}
                        onClick={onNext}
                        className="p-3 rounded-full text-text-secondary hover:text-text-primary transition-all disabled:opacity-30 active:scale-95"
                    >
                        <SkipForward size={24} fill="currentColor" />
                    </button>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={onVoiceToggle}
                        className={cn(
                            "p-3 rounded-full transition-all active:scale-95 flex items-center gap-2 px-4 shadow-lg",
                            isListening ? "bg-accent text-black scale-105" : "bg-tertiary text-text-primary hover:bg-white hover:text-black"
                        )}
                    >
                        <Mic size={20} className={isListening ? "animate-pulse" : ""} />
                        <span className="hidden md:inline font-bold">Escuchar</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
