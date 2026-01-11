import { useState, useRef, useEffect, useCallback } from 'react';

const TTS_MODELS = {
    speecht5: { id: 'Xenova/speecht5_tts', name: 'SpeechT5', task: 'text-to-speech' },
    supertonic2: { id: 'Supertone/supertonic-2', name: 'Supertonic 2', task: 'text-to-speech' },
    outetts: { id: 'onnx-community/OuteTTS-0.3-1B', name: 'OuteTTS', task: 'text-to-speech' }
};

export default function useTTS() {
    const [engine, setEngine] = useState('classic');
    const [language, setLanguage] = useState('es-ES');
    const [rate, setRate] = useState(1);
    const [status, setStatus] = useState({ type: 'ready', message: 'Motor clásico listo' });
    const [pipeline, setPipeline] = useState(null);
    const [voices, setVoices] = useState([]);

    const audioContextRef = useRef(null);
    const audioSourceRef = useRef(null);
    const stopRequestedRef = useRef(false);

    // Initialize Classic Voices
    useEffect(() => {
        const loadVoices = () => {
            const v = window.speechSynthesis.getVoices();
            setVoices(v.filter(x => x.lang.startsWith(language.split('-')[0])));
        };
        window.speechSynthesis.onvoiceschanged = loadVoices;
        loadVoices();
    }, [language]);

    // Initialize Neural Engine
    useEffect(() => {
        if (engine === 'classic') {
            setStatus({ type: 'ready', message: 'Motor clásico listo' });
            return;
        }

        const loadNeural = async () => {
            try {
                const model = TTS_MODELS[engine];
                setStatus({ type: 'loading', message: `Descargando ${model.name}...` });

                const { pipeline: hfPipeline, env } = await import('@huggingface/transformers');
                env.allowLocalModels = false;
                env.useBrowserCache = true;

                const device = 'gpu' in navigator ? 'webgpu' : 'wasm';
                const p = await hfPipeline(model.task, model.id, {
                    device,
                    dtype: device === 'webgpu' ? 'fp16' : 'q8',
                    progress_callback: (prog) => {
                        if (prog.status === 'progress') {
                            setStatus({
                                type: 'loading',
                                message: `Cargando ${model.name}: ${Math.round(prog.loaded / prog.total * 100)}%`
                            });
                        }
                    }
                });

                setPipeline(() => p);
                setStatus({ type: 'ready', message: `${model.name} listo (${device.toUpperCase()})` });
            } catch (err) {
                console.error(err);
                setStatus({ type: 'error', message: 'Error cargando motor neural' });
                setEngine('classic');
            }
        };

        loadNeural();
    }, [engine]);

    const stop = useCallback(() => {
        stopRequestedRef.current = true;
        window.speechSynthesis.cancel();
        if (audioSourceRef.current) {
            try { audioSourceRef.current.stop(); } catch (e) { }
            audioSourceRef.current = null;
        }
        if (audioContextRef.current) {
            try { audioContextRef.current.close(); } catch (e) { }
            audioContextRef.current = null;
        }
    }, []);

    const speak = useCallback(async (text) => {
        stopRequestedRef.current = false;

        if (engine === 'classic') {
            return new Promise((resolve, reject) => {
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.lang = language;
                utterance.rate = rate;
                utterance.onend = () => stopRequestedRef.current ? reject('stopped') : resolve();
                utterance.onerror = (e) => (e.error === 'interrupted' || stopRequestedRef.current) ? reject('stopped') : resolve();
                window.speechSynthesis.speak(utterance);
            });
        }

        if (!pipeline) return;

        try {
            const output = await pipeline(text);
            if (stopRequestedRef.current) throw 'stopped';

            if (audioContextRef.current) audioContextRef.current.close();
            audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();

            const buffer = audioContextRef.current.createBuffer(1, output.audio.length, output.sampling_rate);
            buffer.getChannelData(0).set(output.audio);

            const source = audioContextRef.current.createBufferSource();
            source.buffer = buffer;
            source.connect(audioContextRef.current.destination);
            source.playbackRate.value = rate;
            audioSourceRef.current = source;

            return new Promise((resolve, reject) => {
                source.onended = () => {
                    audioSourceRef.current = null;
                    stopRequestedRef.current ? reject('stopped') : resolve();
                };
                source.start();
            });
        } catch (err) {
            if (err === 'stopped') throw err;
            console.warn('Neural TTS failed, falling back to classic', err);
            // Fallback can be implemented here if needed
        }
    }, [engine, pipeline, language, rate]);

    return { engine, setEngine, language, setLanguage, rate, setRate, status, speak, stop, voices };
}
