import React from 'react';
import { X, Settings as SettingsIcon, Speaker, Globe, Zap, Image } from 'lucide-react';

export default function Settings({
    isOpen,
    onClose,
    ttsEngine,
    onEngineChange,
    language,
    onLanguageChange,
    rate,
    onRateChange,
    theme,
    onThemeChange,
    unsplashKey,
    onUnsplashChange,
    engineStatus
}) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
            <div className="bg-bg-secondary w-full max-w-lg rounded-3xl border border-tertiary shadow-2xl overflow-hidden">
                <div className="p-6 border-b border-tertiary flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <SettingsIcon className="text-accent" size={20} />
                        <h2 className="text-xl font-bold">Configuración</h2>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-tertiary rounded-full transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-6 space-y-8 max-h-[70vh] overflow-y-auto">
                    {/* TTS Engine */}
                    <section className="space-y-4">
                        <div className="flex items-center gap-2 text-text-secondary">
                            <Zap size={18} />
                            <h3 className="text-sm font-semibold uppercase tracking-wider">Motor de Voz</h3>
                        </div>
                        <select
                            value={ttsEngine}
                            onChange={(e) => onEngineChange(e.target.value)}
                            className="w-full bg-bg-primary border border-tertiary rounded-xl p-3 text-white focus:border-accent outline-none"
                        >
                            <option value="classic">Clásico (Nativo del Sistema)</option>
                            <option value="speecht5">SpeechT5 (Microsoft - Alta Calidad)</option>
                            <option value="supertonic2">Supertonic 2 (HuggingFace)</option>
                            <option value="outetts">OuteTTS (Expressive)</option>
                        </select>
                        {engineStatus && (
                            <div className="flex items-center gap-2 text-xs text-text-secondary px-2">
                                <div className={`w-2 h-2 rounded-full ${engineStatus.type === 'ready' ? 'bg-green-500' : 'bg-yellow-500 animate-pulse'}`} />
                                {engineStatus.message}
                            </div>
                        )}
                    </section>

                    {/* Voice Settings */}
                    <section className="space-y-4">
                        <div className="flex items-center gap-2 text-text-secondary">
                            <Speaker size={18} />
                            <h3 className="text-sm font-semibold uppercase tracking-wider">Ajustes de Lectura</h3>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-xs text-text-secondary px-1">Idioma</label>
                                <select
                                    value={language}
                                    onChange={(e) => onLanguageChange(e.target.value)}
                                    className="w-full bg-bg-primary border border-tertiary rounded-xl p-3 text-white focus:border-accent outline-none"
                                >
                                    <option value="es-ES">Español</option>
                                    <option value="en-US">English</option>
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs text-text-secondary px-1">Velocidad: {rate}x</label>
                                <input
                                    type="range"
                                    min="0.5" max="2" step="0.1"
                                    value={rate}
                                    onChange={(e) => onRateChange(parseFloat(e.target.value))}
                                    className="w-full accent-accent"
                                />
                            </div>
                        </div>
                    </section>

                    {/* Backgrounds */}
                    <section className="space-y-4">
                        <div className="flex items-center gap-2 text-text-secondary">
                            <Image size={18} />
                            <h3 className="text-sm font-semibold uppercase tracking-wider">Fondo Dinámico</h3>
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs text-text-secondary px-1">Unsplash API Key (para fondos por palabra clave)</label>
                            <input
                                type="password"
                                value={unsplashKey}
                                onChange={(e) => onUnsplashChange(e.target.value)}
                                placeholder="Pega tu Access Key aquí"
                                className="w-full bg-bg-primary border border-tertiary rounded-xl p-3 text-white focus:border-accent outline-none"
                            />
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}
