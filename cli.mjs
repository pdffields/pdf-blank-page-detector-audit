#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const MAX_BYTES = 50 * 1024 * 1024;

export function detectStructurallyBlankPages(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 8) throw new Error('Input must be a non-empty PDF buffer');
  if (buf.length > MAX_BYTES) throw new Error(`PDF exceeds ${MAX_BYTES} byte safety cap`);
  const raw = buf.toString('latin1');
  if (!raw.slice(0, 1024).includes('%PDF-')) throw new Error('Missing %PDF- header');

  const pageMatches = [...raw.matchAll(/(\d+)\s+\d+\s+obj\s*<<([\s\S]*?)>>\s*endobj/g)]
    .filter((m) => /\/Type\s*\/Page\b(?!s)/.test(m[2]));

  const pages = [];
  for (let i = 0; i < pageMatches.length; i++) {
    const dict = pageMatches[i][2];
    const hasContents = /\/Contents\b/.test(dict);
    const hasXObject = /\/XObject\b/.test(dict);
    const hasAnnots = /\/Annots\b/.test(dict);
    const structurallyBlank = !hasContents && !hasXObject && !hasAnnots;
    pages.push({
      pageNumber: i + 1,
      objectId: Number(pageMatches[i][1]),
      hasContents,
      hasXObject,
      hasAnnots,
      structurallyBlank,
    });
  }

  return {
    bytes: buf.length,
    totalPages: pages.length,
    structurallyBlankPages: pages.filter((p) => p.structurallyBlank).map((p) => p.pageNumber),
    pages,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  if (!args.length || args.includes('--help') || args.includes('-h')) {
    console.log('Usage: node cli.mjs <file.pdf> [--json]\nDetect structurally blank PDF pages locally.');
    process.exit(0);
  }
  const file = args.find((a) => !a.startsWith('-'));
  const asJson = args.includes('--json');
  const res = detectStructurallyBlankPages(fs.readFileSync(file));
  if (asJson) console.log(JSON.stringify({ file: path.basename(file), ...res }, null, 2));
  else console.log(`${path.basename(file)}: ${res.totalPages} pages | Structurally blank: [${res.structurallyBlankPages.join(', ') || 'none'}]`);
}
