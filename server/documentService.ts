import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';

export interface ExtractedDocument {
  title: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  text: string;
  sourceItems: string[];
  wordCount: number;
  characterCount: number;
}

const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB

export async function extractTextFromFile(
  file: Express.Multer.File
): Promise<ExtractedDocument> {
  if (!file) {
    throw new Error('No file was uploaded. Please select a valid document.');
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error(
      `File size (${(file.size / (1024 * 1024)).toFixed(1)}MB) exceeds the maximum allowed limit of 15MB.`
    );
  }

  const originalName = file.originalname || 'document.txt';
  const extension = originalName.split('.').pop()?.toLowerCase() || '';
  const mimeType = file.mimetype || '';

  let rawText = '';

  if (extension === 'txt' || mimeType.includes('text/plain')) {
    rawText = file.buffer.toString('utf-8');
  } else if (
    extension === 'docx' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    try {
      const result = await mammoth.extractRawText({ buffer: file.buffer });
      rawText = result.value || '';
    } catch (err: any) {
      throw new Error(`Failed to parse DOCX document: ${err?.message || 'Corrupted or password-protected file.'}`);
    }
  } else if (
    extension === 'pdf' ||
    mimeType === 'application/pdf'
  ) {
    try {
      const parser = new (PDFParse as any)({ data: file.buffer });
      const pdfData = await parser.getText();
      rawText = pdfData?.text || '';
    } catch (err: any) {
      throw new Error(
        `Failed to parse PDF document: ${err?.message || 'The PDF may be corrupted or encrypted.'}`
      );
    }
  } else {
    throw new Error(
      `Unsupported file type ".${extension}". QuizCraft AI supports PDF (.pdf), Word (.docx), and Plain Text (.txt) files.`
    );
  }

  // Clean and normalize text
  const cleanText = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();

  if (!cleanText || cleanText.length < 20) {
    if (extension === 'pdf') {
      throw new Error(
        'No readable text was found in this PDF. It appears to be an image-only or scanned document. OCR text recognition is not currently supported; please provide a PDF with selectable text or copy-paste the text directly.'
      );
    }
    throw new Error(
      'The uploaded document contains insufficient or empty text. Please provide study material with at least a few sentences.'
    );
  }

  // Split into sensible source items (paragraphs/sections)
  const paragraphs = cleanText
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 15);

  const words = cleanText.split(/\s+/).filter(Boolean);

  const title = originalName.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');

  return {
    title: title.charAt(0).toUpperCase() + title.slice(1),
    fileName: originalName,
    fileType: extension.toUpperCase(),
    fileSize: file.size,
    text: cleanText,
    sourceItems: paragraphs.length > 0 ? paragraphs : [cleanText],
    wordCount: words.length,
    characterCount: cleanText.length,
  };
}
