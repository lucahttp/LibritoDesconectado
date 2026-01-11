import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Sidebar from './components/Sidebar';
import LyricsReader from './components/LyricsReader';
import Controls from './components/Controls';
import Settings from './components/Settings';
import useTTS from './hooks/useTTS';
import { initDB, loadBooks, saveBook, deleteBook } from './utils/db';
import {
    parseTXT, parseMD, parsePDF, parseEPUB,
    splitIntoSentences
} from './utils/parsers';

export default function App() {
    const [db, setDb] = useState(null);
    const [books, setBooks] = useState([]);
    const [currentBook, setCurrentBook] = useState(null);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [unsplashKey, setUnsplashKey] = useState(localStorage.getItem('voxlibris_unsplash') || '');
    const [ambientBg, setAmbientBg] = useState('');

    const tts = useTTS();

    // Initialize DB and load books
    useEffect(() => {
        initDB().then(database => {
            setDb(database);
            loadBooks(database).then(loadedBooks => {
                setBooks(loadedBooks);
                if (loadedBooks.length > 0) {
                    const lastBookId = localStorage.getItem('voxlibris_last_book');
                    const initialBook = loadedBooks.find(b => b.id === lastBookId) || loadedBooks[0];
                    handleSelectBook(initialBook.id, loadedBooks);
                }
            });
        });
    }, []);

    const sentences = useMemo(() => {
        if (!currentBook) return [];
        return splitIntoSentences(currentBook.content);
    }, [currentBook]);

    const handleSelectBook = (id, bookList = books) => {
        const book = bookList.find(b => b.id === id);
        if (book) {
            setCurrentBook(book);
            setCurrentIndex(book.lastPosition?.sentence || 0);
            localStorage.setItem('voxlibris_last_book', id);
            if (window.innerWidth < 768) setIsSidebarOpen(false);
        }
    };

    const handleImport = async (files) => {
        setIsLoading(true);
        try {
            const newBooks = [];
            for (const file of files) {
                const ext = file.name.split('.').pop().toLowerCase();
                let content = '';

                if (ext === 'txt') content = await parseTXT(await file.text());
                else if (ext === 'md') content = await parseMD(await file.text());
                else if (ext === 'pdf') content = await parsePDF(await file.arrayBuffer());
                else if (ext === 'epub') content = await parseEPUB(await file.arrayBuffer());

                if (content) {
                    const book = {
                        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                        title: file.name.replace(/\.[^/.]+$/, ''),
                        content,
                        format: ext,
                        addedAt: new Date().toISOString(),
                        lastPosition: { sentence: 0 }
                    };
                    await saveBook(db, book);
                    newBooks.push(book);
                }
            }
            const updatedBooks = [...books, ...newBooks];
            setBooks(updatedBooks);
            if (newBooks.length > 0) handleSelectBook(newBooks[0].id, updatedBooks);
        } catch (err) {
            console.error(err);
            alert('Error al importar: ' + err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDeleteBook = async (id) => {
        if (confirm('¿Eliminar este libro?')) {
            await deleteBook(db, id);
            const updatedBooks = books.filter(b => b.id !== id);
            setBooks(updatedBooks);
            if (currentBook?.id === id) {
                setCurrentBook(updatedBooks[0] || null);
                setCurrentIndex(0);
            }
        }
    };

    const handlePlayPause = useCallback(async () => {
        if (isPlaying) {
            tts.stop();
            setIsPlaying(false);
        } else {
            setIsPlaying(true);
        }
    }, [isPlaying, tts]);

    // Playback loop
    useEffect(() => {
        let active = true;
        if (isPlaying && sentences.length > 0) {
            const run = async () => {
                for (let i = currentIndex; i < sentences.length; i++) {
                    if (!active || !isPlaying) break;
                    setCurrentIndex(i);
                    updateAmbientBg(sentences[i]);

                    try {
                        await tts.speak(sentences[i]);
                    } catch (err) {
                        if (err === 'stopped') break;
                        console.error(err);
                    }
                }
                if (active) setIsPlaying(false);
            };
            run();
        }
        return () => { active = false; };
    }, [isPlaying, sentences, tts.speak]);

    const updateAmbientBg = async (text) => {
        if (!unsplashKey) return;
        const keywords = ['bosque', 'noche', 'mar', 'fuego', 'ciudad', 'montaña', 'río', 'sol', 'luna', 'nieve', 'playa'];
        const word = text.toLowerCase().split(/\s+/).find(w => keywords.includes(w));
        if (word) {
            try {
                const res = await fetch(`https://api.unsplash.com/search/photos?query=${word}&per_page=1`, {
                    headers: { Authorization: `Client-ID ${unsplashKey}` }
                });
                const data = await res.json();
                if (data.results?.[0]) setAmbientBg(data.results[0].urls.regular);
            } catch (e) { }
        }
    };

    // Save position periodically
    useEffect(() => {
        if (currentBook && db) {
            saveBook(db, { ...currentBook, lastPosition: { sentence: currentIndex } });
        }
    }, [currentIndex, currentBook, db]);

    return (
        <div className="flex w-full h-full relative bg-primary text-text-primary">
            {/* Background Image Layer */}
            {ambientBg && (
                <div
                    className="fixed inset-0 pointer-events-none opacity-20 transition-all duration-1000 bg-cover bg-center z-0"
                    style={{ backgroundImage: `url(${ambientBg})` }}
                />
            )}

            <Sidebar
                books={books}
                currentBookId={currentBook?.id}
                onSelect={handleSelectBook}
                onImport={handleImport}
                onDelete={handleDeleteBook}
                isLoading={isLoading}
            />

            <main className="flex-1 flex flex-col relative z-10">
                <LyricsReader
                    sentences={sentences}
                    currentIndex={currentIndex}
                    isPlaying={isPlaying}
                    onSentenceClick={(idx) => {
                        setCurrentIndex(idx);
                        if (isPlaying) tts.stop(); // Restart logic will trigger from useEffect
                    }}
                />

                <Controls
                    isPlaying={isPlaying}
                    onPlayPause={handlePlayPause}
                    onNext={() => setCurrentIndex(prev => Math.min(sentences.length - 1, prev + 1))}
                    onPrev={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                    hasBook={!!currentBook}
                    onOpenSettings={() => setIsSettingsOpen(true)}
                    onMenuToggle={() => setIsSidebarOpen(!isSidebarOpen)}
                />
            </main>

            <Settings
                isOpen={isSettingsOpen}
                onClose={() => setIsSettingsOpen(false)}
                ttsEngine={tts.engine}
                onEngineChange={tts.setEngine}
                language={tts.language}
                onLanguageChange={tts.setLanguage}
                rate={tts.rate}
                onRateChange={tts.setRate}
                unsplashKey={unsplashKey}
                onUnsplashChange={(val) => {
                    setUnsplashKey(val);
                    localStorage.setItem('voxlibris_unsplash', val);
                }}
                engineStatus={tts.status}
            />
        </div>
    );
}
