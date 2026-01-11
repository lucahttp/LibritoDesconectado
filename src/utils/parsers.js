import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.js?url';
import ePub from 'epubjs';
import { marked } from 'marked';
import Tesseract from 'tesseract.js';

// Set PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export const parseTXT = async (text) => text;

export const parseMD = async (text) => {
    const html = marked.parse(text);
    const temp = document.createElement('div');
    temp.innerHTML = html;
    return temp.textContent || temp.innerText;
};

export const parsePDF = async (arrayBuffer) => {
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let text = '';

    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent({
            disableCombineTextItems: false,
            includeMarkedContent: false
        });

        const pageText = content.items
            .map(item => item.str)
            .join(' ');

        // Improved gibberish detection
        const alphanumeric = pageText.replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s]/g, '').length;
        const total = pageText.trim().length;

        // Ratio of non-standard characters
        const gibberishRatio = total > 0 ? (total - alphanumeric) / total : 0;

        // Word length density (gibberish often has very few real words)
        const words = pageText.split(/\s+/).filter(w => w.length > 0);
        const longWords = words.filter(w => w.length > 2).length;
        const wordRatio = words.length > 0 ? longWords / words.length : 0;

        // Trigger OCR if it looks like garbage or is very short (possible scanned page)
        const isLikelyGibberish = total > 30 && (gibberishRatio > 0.3 || wordRatio < 0.2);

        if ((total < 50 || isLikelyGibberish) && i <= 10) {
            const viewport = page.getViewport({ scale: 2 });
            const canvas = document.createElement('canvas');
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            const ctx = canvas.getContext('2d');
            await page.render({ canvasContext: ctx, viewport }).promise;

            const { data: { text: ocrText } } = await Tesseract.recognize(canvas, 'spa+eng');
            text += ocrText + '\n\n';
        } else {
            text += pageText + '\n\n';
        }
    }
    return text.trim();
};

export const parseEPUB = async (arrayBuffer) => {
    const book = ePub(arrayBuffer);
    await book.ready;
    let text = '';

    for (const section of book.spine.items) {
        try {
            const doc = await section.load(book.load.bind(book));

            if (doc && (typeof doc === 'object')) {
                // More robust extraction that handles Documents, DOMElements, and Window objects
                let extracted = '';
                if (doc.body) extracted = doc.body.textContent;
                else if (doc.documentElement) extracted = doc.documentElement.textContent;
                else if (doc.textContent) extracted = doc.textContent;
                else if (typeof doc.toString === 'function' && doc.toString() !== '[object Object]') {
                    // Fallback to string representation if it's not a generic object
                    extracted = doc.toString();
                }

                // If we still get [object XMLDocument], it might be inside the 'doc' property if it's a wrapper
                if (extracted.includes('[object XMLDocument]') || !extracted.trim()) {
                    if (doc?.innerHTML) {
                        const temp = document.createElement('div');
                        temp.innerHTML = doc.innerHTML;
                        extracted = temp.textContent || temp.innerText;
                    }
                }

                text += extracted;
            } else if (typeof doc === 'string') {
                const temp = document.createElement('div');
                temp.innerHTML = doc;
                text += temp.textContent || temp.innerText;
            }
            text += '\n\n';
            section.unload();
        } catch (e) {
            console.warn('Error loading ePub section:', e);
        }
    }
    return text.trim();
};

export const splitIntoSentences = (text) => {
    const abbrev = /(?:Mr|Mrs|Ms|Dr|Prof|Sr|Sra|Srta|vs|etc|approx|Inc|Ltd|Jr|Sr)\./gi;
    const temp = text.replace(abbrev, (m) => m.replace('.', '###'));
    const sentences = temp.match(/[^.!?¿¡]+[.!?¿¡]+/g) || [temp];
    return sentences.map(s => s.replace(/###/g, '.').trim()).filter(s => s.length > 0);
};

export const paginateContent = (sentences, wordsPerPage = 100) => {
    const pages = [];
    let currentPage = [];
    let wordCount = 0;

    sentences.forEach((sentence, idx) => {
        const words = sentence.split(/\s+/).length;
        if (wordCount + words > wordsPerPage && currentPage.length > 0) {
            pages.push([...currentPage]);
            currentPage = [];
            wordCount = 0;
        }
        currentPage.push({ text: sentence, index: idx });
        wordCount += words;
    });
    if (currentPage.length > 0) pages.push(currentPage);
    return pages;
};
