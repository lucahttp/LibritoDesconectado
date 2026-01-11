import React, { useRef } from 'react';
import { Book, Plus, Loader2, FileText, Trash2, Library } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs) {
    return twMerge(clsx(inputs));
}

export default function Sidebar({ books, currentBookId, onSelect, onImport, onDelete, isLoading }) {
    const fileInputRef = useRef(null);

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length > 0) {
            onImport(files);
            e.target.value = '';
        }
    };

    return (
        <div className="w-80 h-full bg-secondary border-r border-tertiary flex flex-col md:relative fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 -translate-x-full md:translate-x-0 overflow-hidden">
            <div className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Library className="text-accent w-6 h-6" />
                    <h1 className="text-xl font-bold tracking-tight">VoxLibris</h1>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 space-y-1">
                <div className="text-xs font-semibold text-text-secondary uppercase tracking-wider px-2 py-3">
                    Tu Biblioteca
                </div>

                {books.length === 0 && !isLoading && (
                    <div className="px-4 py-8 text-center text-text-secondary text-sm italic">
                        No hay libros todavía. ¡Importa uno para empezar!
                    </div>
                )}

                {books.map((book) => (
                    <div
                        key={book.id}
                        onClick={() => onSelect(book.id)}
                        className={cn(
                            "group p-3 rounded-lg flex items-center gap-3 cursor-pointer transition-all duration-200 border border-transparent",
                            currentBookId === book.id
                                ? "bg-tertiary border-accent/20"
                                : "hover:bg-tertiary/50"
                        )}
                    >
                        <div className={cn(
                            "p-2 rounded-md",
                            currentBookId === book.id ? "bg-accent/10 text-accent" : "bg-bg-primary text-text-secondary"
                        )}>
                            {book.format === 'pdf' ? <FileText size={18} /> : <Book size={18} />}
                        </div>

                        <div className="flex-1 min-w-0">
                            <div className={cn(
                                "truncate text-sm font-medium",
                                currentBookId === book.id ? "text-text-primary" : "text-text-secondary group-hover:text-text-primary"
                            )}>
                                {book.title}
                            </div>
                            <div className="text-[10px] text-text-secondary uppercase opacity-70">
                                {book.format} • {new Date(book.addedAt).toLocaleDateString()}
                            </div>
                        </div>

                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete(book.id);
                            }}
                            className="p-1.5 rounded-md text-text-secondary hover:text-red-500 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            <Trash2 size={14} />
                        </button>
                    </div>
                ))}
            </div>

            <div className="p-4 glass">
                <button
                    onClick={handleImportClick}
                    disabled={isLoading}
                    className="w-full py-3 px-4 bg-accent hover:bg-accent/90 disabled:opacity-50 text-black font-semibold rounded-xl flex items-center justify-center gap-2 transition-all transform active:scale-95 shadow-lg shadow-accent/20"
                >
                    {isLoading ? <Loader2 className="animate-spin" size={18} /> : <Plus size={18} />}
                    Importar Libro
                </button>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.epub,.txt,.md"
                    multiple
                    className="hidden"
                    onChange={handleFileChange}
                />
            </div>
        </div>
    );
}
