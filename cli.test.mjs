import assert from 'node:assert/strict';
import { detectStructurallyBlankPages } from './cli.mjs';

const pdf = Buffer.from(
  '%PDF-1.7\n' +
  '1 0 obj << /Type /Page /MediaBox [0 0 612 792] /Contents 5 0 R >> endobj\n' +
  '2 0 obj << /Type /Page /MediaBox [0 0 612 792] >> endobj\n' +
  '3 0 obj << /Type /Page /MediaBox [0 0 612 792] /Annots [6 0 R] >> endobj\n' +
  '%%EOF\n',
  'latin1'
);
const r = detectStructurallyBlankPages(pdf);
assert.equal(r.totalPages, 3);
assert.deepEqual(r.structurallyBlankPages, [2]);
assert.throws(() => detectStructurallyBlankPages(Buffer.from('not a valid pdf')), /Missing %PDF-/);
console.log('pdf-blank-page-detector-audit: 2/2 tests passed');
