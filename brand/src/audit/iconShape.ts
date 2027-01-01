// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import zlib from 'zlib';

import type {ManifestFile} from './assets';

/**
 * The app icon is the mark on a blue plate with round corners, on every
 * platform. A plate with square corners looks out of place next to other app
 * icons in a task bar or a dock, so the generated files are checked for it.
 */
export type IconShapeProblem = {
    path: string;

    /** The side of the image inside the file, in pixels. */
    size: number;
    problem: 'square-corners' | 'empty' | 'unreadable';
};

/** The rules of `brand/assets/manifest.json` that draw the app icon on its plate. */
export const APP_ICON_RULES = ['app-icon', 'app-icon-with-spacing', 'app-icon-macos'];

type AlphaImage = {
    side: number;
    alphaAt: (x: number, y: number) => number;
};

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const isPng = (content: Buffer) => content.length > 24 && content.subarray(0, 8).equals(PNG_SIGNATURE);

// The Paeth predictor of the PNG specification.
function paeth(left: number, up: number, upLeft: number) {
    const estimate = (left + up) - upLeft;
    const fromLeft = Math.abs(estimate - left);
    const fromUp = Math.abs(estimate - up);
    const fromUpLeft = Math.abs(estimate - upLeft);
    if (fromLeft <= fromUp && fromLeft <= fromUpLeft) {
        return left;
    }
    return fromUp <= fromUpLeft ? up : upLeft;
}

/**
 * Reads the alpha channel of a PNG. Only what the icon generator writes is
 * supported: 8 bits per channel, RGB or RGBA, not interlaced.
 */
function pngAlpha(content: Buffer): AlphaImage | undefined {
    if (!isPng(content)) {
        return undefined;
    }

    let width = 0;
    let height = 0;
    let channels = 0;
    const data: Buffer[] = [];
    for (let offset = 8; offset + 8 <= content.length;) {
        const length = content.readUInt32BE(offset);
        const type = content.toString('latin1', offset + 4, offset + 8);
        const body = content.subarray(offset + 8, offset + 8 + length);
        if (type === 'IHDR') {
            width = body.readUInt32BE(0);
            height = body.readUInt32BE(4);
            const colourType = body[9];
            if (body[8] !== 8 || body[12] !== 0 || (colourType !== 2 && colourType !== 6)) {
                return undefined;
            }
            channels = colourType === 6 ? 4 : 3;
        } else if (type === 'IDAT') {
            data.push(body);
        }
        offset += 12 + length;
    }
    if (width === 0 || width !== height || channels === 0) {
        return undefined;
    }

    const raw = zlib.inflateSync(Buffer.concat(data));
    const stride = width * channels;
    if (raw.length !== height * (stride + 1)) {
        return undefined;
    }
    const pixels = Buffer.alloc(stride * height);
    for (let y = 0; y < height; y++) {
        const filter = raw[y * (stride + 1)];
        if (filter > 4) {
            return undefined;
        }
        for (let x = 0; x < stride; x++) {
            const value = raw[(y * (stride + 1)) + 1 + x];
            const left = x >= channels ? pixels[((y * stride) + x) - channels] : 0;
            const up = y > 0 ? pixels[((y - 1) * stride) + x] : 0;
            const upLeft = y > 0 && x >= channels ? pixels[(((y - 1) * stride) + x) - channels] : 0;
            const predictions = [0, left, up, (left + up) >> 1, paeth(left, up, upLeft)];
            pixels[(y * stride) + x] = (value + predictions[filter]) & 0xff;
        }
    }

    return {
        side: width,
        alphaAt: (x, y) => (channels === 4 ? pixels[(((y * width) + x) * 4) + 3] : 255),
    };
}

// The images of an .ico file: 32-bit bitmaps stored bottom up, or whole PNG files.
function icoImages(content: Buffer): Array<AlphaImage | undefined> {
    const count = content.length >= 6 ? content.readUInt16LE(4) : 0;
    if (count === 0 || content.length < 6 + (16 * count)) {
        return [undefined];
    }

    const images: Array<AlphaImage | undefined> = [];
    for (let index = 0; index < count; index++) {
        const entry = 6 + (16 * index);
        const side = content[entry] || 256;
        const size = content.readUInt32LE(entry + 8);
        const offset = content.readUInt32LE(entry + 12);
        if (offset + size > content.length) {
            images.push(undefined);
            continue;
        }

        const body = content.subarray(offset, offset + size);
        const isBitmap = body.length >= 40 + (side * side * 4) &&
            body.readUInt32LE(0) === 40 && body.readInt32LE(4) === side && body.readUInt16LE(14) === 32;
        if (isPng(body)) {
            images.push(pngAlpha(body));
        } else if (isBitmap) {
            // The transparency mask that follows the pixels repeats what the alpha values say.
            images.push({side, alphaAt: (x, y) => body[40 + ((((side - 1 - y) * side) + x) * 4) + 3]});
        } else {
            images.push(undefined);
        }
    }
    return images;
}

// The images of an .icns file that are stored as PNG files.
function icnsImages(content: Buffer): Array<AlphaImage | undefined> {
    const images: Array<AlphaImage | undefined> = [];
    for (let offset = 8; offset + 8 <= content.length;) {
        const length = content.readUInt32BE(offset + 4);
        if (length < 8) {
            break;
        }
        images.push(pngAlpha(content.subarray(offset + 8, offset + length)));
        offset += length;
    }
    return images.length > 0 ? images : [undefined];
}

// The plate is everything that is not fully transparent. Its corners are round
// when the four corner pixels of its bounding box are fully transparent.
// A corner pixel lies wholly outside a corner arc of radius r when r is at least
// about 3.5 pixels. With the radius the generator uses (22.5% of the plate) that
// holds for plates of 16 pixels and more, which is the smallest size in the
// manifest. A smaller image of a correct icon would be reported.
function shapeOf(image: AlphaImage): 'round' | 'square-corners' | 'empty' {
    let left = image.side;
    let top = image.side;
    let right = -1;
    let bottom = -1;
    for (let y = 0; y < image.side; y++) {
        for (let x = 0; x < image.side; x++) {
            if (image.alphaAt(x, y) > 0) {
                left = Math.min(left, x);
                right = Math.max(right, x);
                top = Math.min(top, y);
                bottom = Math.max(bottom, y);
            }
        }
    }
    if (right < 0) {
        return 'empty';
    }
    const corners = [[left, top], [right, top], [left, bottom], [right, bottom]];
    return corners.every(([x, y]) => image.alphaAt(x, y) === 0) ? 'round' : 'square-corners';
}

/**
 * Checks that every image of every app icon file shows a plate with round
 * corners. `readFile` returns the content of a path relative to `brand/assets`.
 * A missing file is left to `auditGeneratedAssets`.
 */
export function auditAppIconShape(
    files: ManifestFile[],
    readFile: (file: string) => Buffer | undefined,
): IconShapeProblem[] {
    const problems: IconShapeProblem[] = [];

    for (const file of files.filter((candidate) => APP_ICON_RULES.includes(candidate.rule))) {
        const content = readFile(file.path);
        if (content === undefined) {
            continue;
        }

        let images: Array<AlphaImage | undefined>;
        try {
            if (file.format === 'ico') {
                images = icoImages(content);
            } else if (file.format === 'icns') {
                images = icnsImages(content);
            } else {
                images = [pngAlpha(content)];
            }
        } catch {
            // A file that is cut off or damaged: the readers run into its end.
            images = [undefined];
        }

        for (const image of images) {
            if (!image) {
                problems.push({path: file.path, size: 0, problem: 'unreadable'});
                continue;
            }
            const shape = shapeOf(image);
            if (shape !== 'round') {
                problems.push({path: file.path, size: image.side, problem: shape});
            }
        }
    }

    return problems;
}
