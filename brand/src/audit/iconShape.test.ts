// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

import manifest from '../../assets/manifest.json';

import {APP_ICON_RULES, auditAppIconShape} from './iconShape';

const brandAssets = path.resolve(__dirname, '../../assets');

function readBrandAsset(file: string) {
    try {
        return fs.readFileSync(path.join(brandAssets, file));
    } catch {
        return undefined;
    }
}

// A square RGBA PNG whose alpha values come from `alpha(x, y)`. The reader does not check the checksums.
// `rows` can be set lower than the side to write an image that stops early.
function png(side: number, alpha: (x: number, y: number) => number, rows = side) {
    const chunk = (type: string, body: Buffer) => {
        const head = Buffer.alloc(8);
        head.writeUInt32BE(body.length, 0);
        head.write(type, 4, 'latin1');
        return Buffer.concat([head, body, Buffer.alloc(4)]);
    };
    const header = Buffer.alloc(13);
    header.writeUInt32BE(side, 0);
    header.writeUInt32BE(side, 4);
    header[8] = 8;
    header[9] = 6;

    const data = Buffer.alloc(rows * ((side * 4) + 1));
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < side; x++) {
            const at = (y * ((side * 4) + 1)) + 1 + (x * 4);
            data.fill(0x66, at, at + 3);
            data[at + 3] = alpha(x, y);
        }
    }
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk('IHDR', header),
        chunk('IDAT', zlib.deflateSync(data)),
        chunk('IEND', Buffer.alloc(0)),
    ]);
}

const isCorner = (side: number) => (x: number, y: number) => (x === 0 || x === side - 1) && (y === 0 || y === side - 1);

describe('auditAppIconShape', () => {
    const file = {path: 'icon.png', format: 'png', rule: 'app-icon', width: 8, height: 8};

    it('should accept a plate whose corners are cut away', () => {
        const rounded = png(8, (x, y) => (isCorner(8)(x, y) ? 0 : 255));

        expect(auditAppIconShape([file], () => rounded)).toEqual([]);
    });

    it('should report a plate that fills the whole square', () => {
        expect(auditAppIconShape([file], () => png(8, () => 255))).toEqual([
            {path: 'icon.png', size: 8, problem: 'square-corners'},
        ]);
    });

    it('should report a square plate that sits inside a margin', () => {
        const inset = png(8, (x, y) => (x >= 2 && x <= 5 && y >= 2 && y <= 5 ? 255 : 0));

        expect(auditAppIconShape([file], () => inset)).toEqual([
            {path: 'icon.png', size: 8, problem: 'square-corners'},
        ]);
    });

    it('should accept a round plate that sits inside a margin', () => {
        const inset = png(8, (x, y) => {
            const inside = x >= 2 && x <= 5 && y >= 2 && y <= 5;
            const corner = (x === 2 || x === 5) && (y === 2 || y === 5);
            return inside && !corner ? 255 : 0;
        });

        expect(auditAppIconShape([file], () => inset)).toEqual([]);
    });

    it('should report an image with nothing on it', () => {
        expect(auditAppIconShape([file], () => png(8, () => 0))).toEqual([
            {path: 'icon.png', size: 8, problem: 'empty'},
        ]);
    });

    it('should report a file it cannot read as an image', () => {
        expect(auditAppIconShape([file], () => Buffer.from('not an image at all, just text'))).toEqual([
            {path: 'icon.png', size: 0, problem: 'unreadable'},
        ]);
    });

    // The cut off file ends a few bytes into the compressed pixel data, after the 33 bytes of signature and header.
    it.each([
        ['a PNG that is cut off', () => png(8, () => 255).subarray(0, 46)],
        ['a PNG with too few rows', () => png(8, () => 255, 6)],
        ['an empty file', () => Buffer.alloc(0)],
    ])('should report %s as unreadable instead of failing', (name, build) => {
        expect(auditAppIconShape([file], build)).toEqual([
            {path: 'icon.png', size: 0, problem: 'unreadable'},
        ]);
    });

    describe('.ico files', () => {
        const ico = {path: 'icon.ico', format: 'ico', rule: 'app-icon', sizes: [8]};

        // One 32-bit bitmap image, stored bottom up as Windows expects.
        const bitmapIco = (side: number, alpha: (x: number, y: number) => number) => {
            const directory = Buffer.alloc(22);
            directory.writeUInt16LE(1, 2);
            directory.writeUInt16LE(1, 4);
            directory[6] = side;
            directory[7] = side;
            const header = Buffer.alloc(40);
            header.writeUInt32LE(40, 0);
            header.writeInt32LE(side, 4);
            header.writeInt32LE(side * 2, 8);
            header.writeUInt16LE(32, 14);
            const pixels = Buffer.alloc(side * side * 4);
            for (let y = 0; y < side; y++) {
                for (let x = 0; x < side; x++) {
                    pixels[((((side - 1 - y) * side) + x) * 4) + 3] = alpha(x, y);
                }
            }
            const body = Buffer.concat([header, pixels]);
            directory.writeUInt32LE(body.length, 14);
            directory.writeUInt32LE(22, 18);
            return Buffer.concat([directory, body]);
        };

        it('should read a bitmap image whose rows are stored bottom up', () => {
            // Only the top left corner is cut away: the other three make the plate square.
            const oneCorner = bitmapIco(8, (x, y) => (x === 0 && y === 0 ? 0 : 255));
            const allCorners = bitmapIco(8, (x, y) => (isCorner(8)(x, y) ? 0 : 255));

            expect(auditAppIconShape([ico], () => oneCorner)).toEqual([{path: 'icon.ico', size: 8, problem: 'square-corners'}]);
            expect(auditAppIconShape([ico], () => allCorners)).toEqual([]);
        });

        it('should read an image that is stored as a PNG', () => {
            const image = png(8, (x, y) => (isCorner(8)(x, y) ? 0 : 255));
            const directory = Buffer.alloc(22);
            directory.writeUInt16LE(1, 2);
            directory.writeUInt16LE(1, 4);
            directory[6] = 8;
            directory[7] = 8;
            directory.writeUInt32LE(image.length, 14);
            directory.writeUInt32LE(22, 18);

            expect(auditAppIconShape([ico], () => Buffer.concat([directory, image]))).toEqual([]);
        });

        it.each([
            ['an empty file', () => Buffer.alloc(0)],
            ['an image that lies outside the file', () => bitmapIco(8, () => 255).subarray(0, 40)],
            ['a bitmap of another size than its directory entry says', () => {
                const file8 = bitmapIco(8, () => 255);
                file8[6] = 4;
                return file8;
            }],
        ])('should report %s as unreadable instead of failing', (name, build) => {
            expect(auditAppIconShape([ico], build)).toEqual([
                {path: 'icon.ico', size: 0, problem: 'unreadable'},
            ]);
        });
    });

    describe('.icns files', () => {
        const icns = {path: 'icon.icns', format: 'icns', rule: 'app-icon-macos', sizes: [8]};

        const icnsOf = (...images: Buffer[]) => {
            const chunks = images.map((image) => {
                const head = Buffer.alloc(8);
                head.write('ic07', 0, 'latin1');
                head.writeUInt32BE(image.length + 8, 4);
                return Buffer.concat([head, image]);
            });
            const body = Buffer.concat(chunks);
            const head = Buffer.alloc(8);
            head.write('icns', 0, 'latin1');
            head.writeUInt32BE(body.length + 8, 4);
            return Buffer.concat([head, body]);
        };

        it('should check every image of the file', () => {
            const round = png(8, (x, y) => (isCorner(8)(x, y) ? 0 : 255));
            const square = png(16, () => 255);

            expect(auditAppIconShape([icns], () => icnsOf(round, round))).toEqual([]);
            expect(auditAppIconShape([icns], () => icnsOf(round, square))).toEqual([{path: 'icon.icns', size: 16, problem: 'square-corners'}]);
        });

        it('should report a file without images as unreadable', () => {
            expect(auditAppIconShape([icns], () => icnsOf())).toEqual([{path: 'icon.icns', size: 0, problem: 'unreadable'}]);
        });
    });

    it('should leave the other kinds of icon alone', () => {
        const tray = {path: 'tray.png', format: 'png', rule: 'tray', width: 8, height: 8};

        expect(auditAppIconShape([tray], () => png(8, () => 255))).toEqual([]);
    });
});

describe('the app icons under brand/assets', () => {
    const appIcons = manifest.files.filter((file) => APP_ICON_RULES.includes(file.rule));

    it('should cover the icons of the three platforms', () => {
        expect(appIcons.map((file) => file.path).sort()).toEqual([
            'appicon_48.png',
            'appicon_with_spacing_32.png',
            'icon.icns',
            'icon.ico',
            'linux/app_icon.png',
        ]);
    });

    it('should all show a plate with round corners, at every size', () => {
        expect(auditAppIconShape(manifest.files, readBrandAsset)).toEqual([]);
    });
});
