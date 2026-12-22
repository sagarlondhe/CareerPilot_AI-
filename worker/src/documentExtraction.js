import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';

export function createResumeTextExtractor(storage) {
  return async (resume) => {
    const buffer = await storage.getObject(resume.storageKey);
    if (resume.extension === 'pdf') {
      const parser = new PDFParse({ data: buffer });
      let text;
      try {
        const parsed = await parser.getText();
        text = normalizeText(parsed.text);
      } catch {
        const error = new Error('The PDF document is malformed or cannot be read');
        error.code = 'MALFORMED_DOCUMENT';
        error.retryable = false;
        throw error;
      } finally {
        await parser.destroy();
      }
      if (text.length < 40) {
        const error = new Error('The PDF contains no meaningful extractable text');
        error.code = 'OCR_REQUIRED';
        error.retryable = false;
        throw error;
      }
      return text;
    }
    if (resume.extension === 'docx') {
      let parsed;
      try {
        parsed = await mammoth.extractRawText({ buffer });
      } catch {
        const error = new Error('The DOCX document is malformed or cannot be read');
        error.code = 'MALFORMED_DOCUMENT';
        error.retryable = false;
        throw error;
      }
      const text = normalizeText(parsed.value);
      if (!text) {
        const error = new Error('The DOCX contains no meaningful text');
        error.code = 'EMPTY_DOCUMENT';
        error.retryable = false;
        throw error;
      }
      return text;
    }
    const error = new Error('Unsupported resume format');
    error.code = 'UNSUPPORTED_FORMAT';
    error.retryable = false;
    throw error;
  };
}

export function normalizeText(text) {
  return String(text || '')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 500000);
}
