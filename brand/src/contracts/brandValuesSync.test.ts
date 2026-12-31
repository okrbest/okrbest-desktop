// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {spawnSync} from 'child_process';
import fs from 'fs';
import path from 'path';

import brandValues from 'common/brandValues';

import brandJson from '../../brand.json';

const repoRoot = path.resolve(__dirname, '../../..');
const mirrorPath = path.join(repoRoot, 'src/common/brandValues.ts');
const syncScript = path.join(repoRoot, 'brand/tools/sync-brand-values.mjs');

describe('src/common/brandValues.ts', () => {
    it('should carry exactly the values of brand/brand.json', () => {
        expect(brandValues).toEqual(brandJson);
    });

    it('should not import any other module', () => {
        // `npm run check-build-config` compiles buildConfig.ts on its own with no tsconfig.
        // Anything this file imports would be pulled into that build.
        const source = fs.readFileSync(mirrorPath, 'utf8');
        expect(source).not.toMatch(/^\s*import\s/m);
        expect(source).not.toMatch(/\bfrom\s+['"]/);
        expect(source).not.toMatch(/\brequire\s*\(/);
    });

    it('should be the unmodified output of the sync script', () => {
        const result = spawnSync(process.execPath, [syncScript, '--check'], {cwd: repoRoot, encoding: 'utf8'});
        expect(`${result.stdout}${result.stderr}`.trim()).toBe('');
        expect(result.status).toBe(0);
    });
});
