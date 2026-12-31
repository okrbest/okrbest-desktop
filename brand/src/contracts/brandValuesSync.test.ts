// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {spawnSync} from 'child_process';
import fs from 'fs';
import os from 'os';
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

describe('brand/tools/sync-brand-values.mjs --check', () => {
    let workDir: string;

    beforeAll(() => {
        workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'otalk-brand-values-'));
    });

    afterAll(() => {
        fs.rmSync(workDir, {recursive: true, force: true});
    });

    const check = (name: string, content: string) => {
        const target = path.join(workDir, name);
        fs.writeFileSync(target, content);
        return spawnSync(process.execPath, [syncScript, '--check', '--target', target], {cwd: repoRoot, encoding: 'utf8'}).status;
    };
    const mirror = () => fs.readFileSync(mirrorPath, 'utf8').replace(/\r\n/g, '\n');

    it('should report a mirror whose content differs from the definition', () => {
        expect(check('changed.ts', mirror().replace('displayName:', 'displayNameChanged:'))).toBe(1);
    });

    it('should accept a mirror that git checked out with Windows line endings', () => {
        // A Windows checkout with core.autocrlf turns the line endings of text files into CRLF.
        expect(check('crlf.ts', mirror().replace(/\n/g, '\r\n'))).toBe(0);
    });
});
