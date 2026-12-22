import AdmZip from 'adm-zip';
import { describe, expect, test } from 'vitest';
import { createResumeTextExtractor, normalizeText } from './documentExtraction.js';

function createPdf(text) {
  const escapePdfString = (value) => value.replace(/[\\()]/g, '\\$&');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(`BT /F1 14 Tf 50 700 Td (${escapePdfString(text)}) Tj ET`)} >>\nstream\nBT /F1 14 Tf 50 700 Td (${escapePdfString(text)}) Tj ET\nendstream`
  ];
  let output = '%PDF-1.4\n';
  const offsets = [0];
  for (const [index, object] of objects.entries()) {
    offsets.push(Buffer.byteLength(output, 'binary'));
    output += `${index + 1} 0 obj\n${object}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(output, 'binary');
  output += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) output += `${String(offset).padStart(10, '0')} 00000 n \n`;
  output += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(output);
}

function createDocx(text) {
  const archive = new AdmZip();
  archive.addFile('[Content_Types].xml', Buffer.from(
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'
  ));
  archive.addFile('_rels/.rels', Buffer.from(
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'
  ));
  archive.addFile('word/document.xml', Buffer.from(
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p><w:sectPr/></w:body></w:document>`
  ));
  return archive.toBuffer();
}

describe('resume text extraction', () => {
  test('extracts selectable PDF text', async () => {
    const text = 'Experienced software engineer with extensive backend and cloud platform experience.';
    const extractText = createResumeTextExtractor({ getObject: async () => createPdf(text) });

    await expect(extractText({ extension: 'pdf', storageKey: 'fixture.pdf' }))
      .resolves.toContain('Experienced software engineer');
  });

  test('extracts DOCX text without executing embedded content', async () => {
    const extractText = createResumeTextExtractor({
      getObject: async () => createDocx('Experienced engineer and project lead.')
    });

    await expect(extractText({ extension: 'docx', storageKey: 'fixture.docx' }))
      .resolves.toContain('Experienced engineer');
  });

  test('reports scanned PDFs as OCR-required and malformed PDFs as errors', async () => {
    const scanned = createResumeTextExtractor({ getObject: async () => createPdf('') });
    const malformed = createResumeTextExtractor({ getObject: async () => Buffer.from('%PDF-1.7 broken') });

    await expect(scanned({ extension: 'pdf', storageKey: 'scan.pdf' }))
      .rejects.toMatchObject({ code: 'OCR_REQUIRED' });
    await expect(malformed({ extension: 'pdf', storageKey: 'bad.pdf' }))
      .rejects.toMatchObject({ code: 'MALFORMED_DOCUMENT', retryable: false });
  });

  test('rejects empty DOCX text and unsupported extensions', async () => {
    const emptyDocx = createResumeTextExtractor({ getObject: async () => createDocx('') });
    const unsupported = createResumeTextExtractor({ getObject: async () => Buffer.alloc(0) });

    await expect(emptyDocx({ extension: 'docx', storageKey: 'empty.docx' }))
      .rejects.toMatchObject({ code: 'EMPTY_DOCUMENT' });
    const malformedDocx = createResumeTextExtractor({ getObject: async () => Buffer.from('not a DOCX archive') });
    await expect(malformedDocx({ extension: 'docx', storageKey: 'bad.docx' }))
      .rejects.toMatchObject({ code: 'MALFORMED_DOCUMENT', retryable: false });
    await expect(unsupported({ extension: 'txt', storageKey: 'file.txt' }))
      .rejects.toMatchObject({ code: 'UNSUPPORTED_FORMAT' });
  });

  test('normalizes excess whitespace but preserves paragraph separation', () => {
    expect(normalizeText('First  \r\n\r\n\r\nSecond')).toBe('First\n\nSecond');
  });
});
