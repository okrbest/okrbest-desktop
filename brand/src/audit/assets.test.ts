// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

import manifest from '../../assets/manifest.json';
import allowlist from '../../audit-allowlist.json';

import {auditAssetCoverage, auditGeneratedAssets} from './assets';

const brandAssets = path.resolve(__dirname, '../../assets');

function readBrandAsset(file: string) {
    try {
        return fs.readFileSync(path.join(brandAssets, file));
    } catch {
        return undefined;
    }
}

// The smallest thing the audit reads from a PNG: the signature and the IHDR chunk.
function pngHeader(width: number, height: number) {
    const header = Buffer.alloc(24);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(header, 0);
    header.writeUInt32BE(13, 8);
    header.write('IHDR', 12, 'latin1');
    header.writeUInt32BE(width, 16);
    header.writeUInt32BE(height, 20);
    return header;
}

function icoHeader(sizes: number[]) {
    const header = Buffer.alloc(6 + (16 * sizes.length));
    header.writeUInt16LE(1, 2);
    header.writeUInt16LE(sizes.length, 4);
    sizes.forEach((size, index) => {
        header[6 + (16 * index)] = size === 256 ? 0 : size;
        header[7 + (16 * index)] = size === 256 ? 0 : size;
    });
    return header;
}

describe('brand/assets', () => {
    it('should hold every file of the manifest in the listed format and size', () => {
        expect(auditGeneratedAssets(manifest.files, readBrandAsset)).toEqual([]);
    });

    it('should list each file once', () => {
        const paths = manifest.files.map((file) => file.path);

        expect(new Set(paths).size).toBe(paths.length);
    });

    it('should keep the sources next to the manifest', () => {
        expect(readBrandAsset(manifest.source.mark)).toBeDefined();
        expect(readBrandAsset(manifest.source.appIcon)).toBeDefined();
        expect(readBrandAsset('source/SOURCE.md')?.toString()).toContain(manifest.source.background);
    });
});

describe('auditGeneratedAssets', () => {
    const png = {path: 'a.png', format: 'png', rule: 'app-icon', width: 48, height: 48};
    const ico = {path: 'a.ico', format: 'ico', rule: 'tray', sizes: [16, 32]};
    const icns = {path: 'a.icns', format: 'icns', rule: 'app-icon-macos', sizes: [32]};

    it('should accept a PNG of the listed size', () => {
        expect(auditGeneratedAssets([png], () => pngHeader(48, 48))).toEqual([]);
    });

    it('should report a file that is missing', () => {
        expect(auditGeneratedAssets([png], () => undefined)).toEqual([
            {path: 'a.png', problem: 'missing'},
        ]);
    });

    it('should report a PNG of another size', () => {
        expect(auditGeneratedAssets([png], () => pngHeader(64, 48))).toEqual([
            {path: 'a.png', problem: 'wrong-size', detail: '64x48, expected 48x48'},
        ]);
    });

    it('should report a file that is not in the listed format', () => {
        expect(auditGeneratedAssets([png, ico, icns], () => Buffer.from('not an image at all, just text'))).toEqual([
            {path: 'a.png', problem: 'wrong-format'},
            {path: 'a.ico', problem: 'wrong-format'},
            {path: 'a.icns', problem: 'wrong-format'},
        ]);
    });

    it('should report an SVG file that does not hold an SVG document', () => {
        const svg = {path: 'a.svg', format: 'svg', rule: 'thumbnail', width: 32, height: 32};

        expect(auditGeneratedAssets([svg], () => Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))).toEqual([]);
        expect(auditGeneratedAssets([svg], () => Buffer.from('not an image at all, just text'))).toEqual([
            {path: 'a.svg', problem: 'wrong-format'},
        ]);
    });

    it('should accept an ICO that holds exactly the listed sizes', () => {
        expect(auditGeneratedAssets([ico], () => icoHeader([32, 16]))).toEqual([]);
    });

    it('should report an ICO that holds other sizes', () => {
        expect(auditGeneratedAssets([ico], () => icoHeader([16, 256]))).toEqual([
            {path: 'a.ico', problem: 'wrong-size', detail: '16,256, expected 16,32'},
        ]);
    });
});

// Every file under src/assets either has a brand file with the same path or is
// listed as a file that carries no brand. A file upstream adds later is in neither
// list, so this audit reports it and someone has to decide which one it is.
describe('auditAssetCoverage', () => {
    const exclusions = [
        {path: 'fonts/', reason: 'typefaces'},
        {path: 'linux/ICONS.md', reason: 'a note for upstream designers'},
    ];

    it('should accept a file that has a brand counterpart', () => {
        expect(auditAssetCoverage(['icon.ico'], ['icon.ico'], exclusions)).toEqual([]);
    });

    it('should accept a file under an excluded folder and an excluded file', () => {
        expect(auditAssetCoverage(['fonts/a.woff', 'fonts/deep/b.woff', 'linux/ICONS.md'], [], exclusions)).toEqual([]);
    });

    it('should report a file that is in neither list', () => {
        expect(auditAssetCoverage(['icon.ico', 'windows/tray_new_state.ico', 'fontsize.png'], ['icon.ico'], exclusions)).toEqual([
            'windows/tray_new_state.ico',
            'fontsize.png',
        ]);
    });
});

describe('src/assets', () => {
    const upstreamAssets = path.resolve(__dirname, '../../../src/assets');

    // Tracked files and new files that are not ignored: a file the operating system
    // leaves behind (.DS_Store, Thumbs.db) is not an asset.
    const listFiles = () => execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {cwd: upstreamAssets, encoding: 'utf8'}).
        split('\0').
        filter((file) => file && fs.existsSync(path.join(upstreamAssets, file)));

    it('should be covered file by file by the brand assets or the exclusion list', () => {
        const files = listFiles();

        expect(files.length).toBeGreaterThan(50);
        expect(auditAssetCoverage(files, manifest.files.map((file) => file.path), allowlist.assetExclusions)).toEqual([]);
    });

    it('should give a reason for every exclusion', () => {
        expect(allowlist.assetExclusions.length).toBeGreaterThan(0);
        for (const exclusion of allowlist.assetExclusions as Array<{path: string; reason: string}>) {
            expect(exclusion.path.trim().length).toBeGreaterThan(0);
            expect(exclusion.reason.trim().length).toBeGreaterThan(0);
        }
    });

    it('should not exclude a path that no longer exists', () => {
        const files = listFiles();

        for (const exclusion of allowlist.assetExclusions as Array<{path: string}>) {
            const stillThere = exclusion.path.endsWith('/') ? files.some((file) => file.startsWith(exclusion.path)) : files.includes(exclusion.path);
            expect({path: exclusion.path, stillThere}).toEqual({path: exclusion.path, stillThere: true});
        }
    });
});
