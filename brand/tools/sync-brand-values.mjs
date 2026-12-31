// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Writes src/common/brandValues.ts from brand/brand.json.
//
//   node brand/tools/sync-brand-values.mjs           write the mirror
//   node brand/tools/sync-brand-values.mjs --check   exit 1 if the mirror is out of date
//   --target <file>   read or write this file instead of src/common/brandValues.ts (used by the tests)
//
// Files under src/ read brand values through the mirror because
// `npm run check-build-config` compiles src/common/config/buildConfig.ts on its
// own: that build cannot import JSON or any file outside src/.
// This script uses Node only, so it runs without installing anything.

import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const sourcePath = resolve(repoRoot, 'brand/brand.json');
const targetOption = process.argv.indexOf('--target');
const targetPath = targetOption === -1 ? resolve(repoRoot, 'src/common/brandValues.ts') : resolve(process.argv[targetOption + 1]);

const INDENT = '    ';
const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

function quote(text) {
    const escaped = text.
        replace(/\\/g, '\\\\').
        replace(/'/g, '\\\'').
        replace(/\n/g, '\\n').
        replace(/\r/g, '\\r');
    return `'${escaped}'`;
}

function serialize(value, depth) {
    const pad = INDENT.repeat(depth);
    const inner = INDENT.repeat(depth + 1);

    if (Array.isArray(value)) {
        if (value.length === 0) {
            return '[]';
        }
        const items = value.map((item) => `${inner}${serialize(item, depth + 1)},`);
        return `[\n${items.join('\n')}\n${pad}]`;
    }
    if (value !== null && typeof value === 'object') {
        const entries = Object.entries(value);
        if (entries.length === 0) {
            return '{}';
        }
        const lines = entries.map(([key, item]) => {
            const name = IDENTIFIER.test(key) ? key : quote(key);
            return `${inner}${name}: ${serialize(item, depth + 1)},`;
        });
        return `{\n${lines.join('\n')}\n${pad}}`;
    }
    if (typeof value === 'string') {
        return quote(value);
    }
    if (typeof value === 'number' || typeof value === 'boolean' || value === null) {
        return String(value);
    }
    throw new Error(`brand.json holds a value this script cannot write: ${typeof value}`);
}

function render(brand) {
    return [
        '// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.',
        '// See LICENSE.txt for license information.',
        '',
        '// GENERATED FILE. Do not edit by hand.',
        '// Source: brand/brand.json. Regenerate with `node brand/tools/sync-brand-values.mjs`.',
        '// This module must not import anything. `npm run check-build-config` compiles',
        '// src/common/config/buildConfig.ts on its own, and this file is part of that build.',
        '',
        `const brandValues = ${serialize(brand, 0)};`,
        '',
        'export default brandValues;',
        '',
    ].join('\n');
}

const expected = render(JSON.parse(readFileSync(sourcePath, 'utf8')));

if (process.argv.includes('--check')) {
    let current = '';
    try {
        current = readFileSync(targetPath, 'utf8');
    } catch {
        // A missing mirror is reported the same way as a stale one.
    }

    // A Windows checkout may have turned the line endings into CRLF. That is not a difference.
    if (current.replace(/\r\n/g, '\n') !== expected) {
        console.error('src/common/brandValues.ts does not match brand/brand.json. Run: node brand/tools/sync-brand-values.mjs');
        process.exitCode = 1;
    }
} else {
    writeFileSync(targetPath, expected);
}
