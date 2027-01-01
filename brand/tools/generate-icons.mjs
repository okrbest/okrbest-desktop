// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Generates the icon set under brand/assets from the Figma sources in
// brand/assets/source. The list of files is brand/assets/manifest.json.
//
//   npm --prefix brand/tools ci
//   node brand/tools/generate-icons.mjs           write the files
//   node brand/tools/generate-icons.mjs --check   exit 1 if a file on disk differs
//
// The same sources give the same bytes: every image is drawn from the mark's
// vector path at its final pixel size, and the .ico and .icns containers are
// written here, so the result depends only on the pinned version of sharp.
// The committed files were written on Linux x64, and that is where --check has
// been run. sharp ships a separate build of its image library for each platform,
// so on another platform --check may report PNG files whose pixels are the same.
// The generated files are committed. The app build does not run this script.

import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

import sharp from 'sharp';

const assetsDir = resolve(dirname(fileURLToPath(import.meta.url)), '../assets');
const manifest = JSON.parse(readFileSync(resolve(assetsDir, 'manifest.json'), 'utf8'));
const {source, colors} = manifest;

const markPath = (/<path[^>]*\sd="([^"]+)"/).exec(readFileSync(resolve(assetsDir, source.mark), 'utf8'))?.[1];
if (!markPath) {
    throw new Error(`${source.mark} has no <path d="…">`);
}

// --- Drawing rules -----------------------------------------------------------
// Lengths below are fractions of the side of the image being drawn.

// The mark inside the Figma symbol: 380 of 512, centered.
const MARK_IN_ICON = source.markSize / source.iconSize;

// The app icon is the mark on a blue plate with round corners on every platform.
// The corner radius is the one of Apple's 1024 grid (an 824 plate with a 185.4
// radius), as a fraction of the side of the plate.
const PLATE_CORNER = 185.4 / 824;

// macOS app icons leave a margin around the plate, as that grid does.
// Windows and Linux icons have no margin: the plate fills the image.
const MAC_PLATE = 824 / 1024;
const MAC_PLATE_RADIUS = 185.4 / 1024;

// appicon_with_spacing_32.png: the plate with a 3 pixel margin.
const SPACED_PLATE = 26 / 32;

// thumbnails/mattermost.svg, the thumbnail of the app's own update in the downloads list:
// the plate with the 4 of 32 corner radius of the other thumbnails.
const THUMBNAIL_RADIUS = 4 / 32;

// Tray, menu bar and top bar icons: the mark alone with a 1/16 margin.
const MONO_MARK = 14 / 16;

// The unread and mention badge: a filled circle in the bottom right corner.
// The mark is cut away around it so that the two do not touch.
const BADGE = {
    tray: {diameter: 7 / 16, gap: 1 / 16},
    'top-bar': {diameter: 6 / 16, gap: 1 / 16},
    'menu-template': {diameter: 6 / 16, gap: 1 / 16},
};

const round = (value) => Number(value.toFixed(4));

function svg(width, height, body) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;
}

function mark({x, y, size, fill, attributes = ''}) {
    const scale = round(size / source.markSize);
    return `<g transform="translate(${round(x)} ${round(y)}) scale(${scale})"><path d="${markPath}" fill="${fill}"${attributes}/></g>`;
}

function centeredMark(side, size, fill, attributes) {
    const offset = (side - size) / 2;
    return mark({x: offset, y: offset, size, fill, attributes});
}

// The Figma symbol as it was exported: a full square. It is only drawn to check
// the sources against each other. No generated file has this shape.
function sourceIcon(side) {
    return svg(side, side,
        `<rect width="${side}" height="${side}" fill="${source.background}"/>` +
        centeredMark(side, side * MARK_IN_ICON, source.foreground));
}

function appIconOnPlate(side, plateFraction, radiusFraction) {
    const plate = side * plateFraction;
    const offset = round((side - plate) / 2);
    return svg(side, side,
        `<rect x="${offset}" y="${offset}" width="${round(plate)}" height="${round(plate)}" rx="${round(side * radiusFraction)}" fill="${source.background}"/>` +
        centeredMark(side, plate * MARK_IN_ICON, source.foreground));
}

function monoIcon(side, fill, badge) {
    const size = side * MONO_MARK;
    if (!badge) {
        return svg(side, side, centeredMark(side, size, fill));
    }

    const radius = (side * badge.diameter) / 2;
    const center = round(side - radius);
    const cutout = round(radius + (side * badge.gap));
    return svg(side, side,
        '<defs><mask id="cutout" maskUnits="userSpaceOnUse">' +
        `<rect width="${side}" height="${side}" fill="white"/>` +
        `<circle cx="${center}" cy="${center}" r="${cutout}" fill="black"/>` +
        '</mask></defs>' +
        `<g mask="url(#cutout)">${centeredMark(side, size, fill)}</g>` +
        `<circle cx="${center}" cy="${center}" r="${round(radius)}" fill="${badge.fill}"/>`);
}

// The background of the macOS disk image window. electron-builder puts the app
// at (135, 165) and the Applications link at (407, 165) with their names below,
// so the two white plates keep those names readable on the blue background.
function dmgBackground(width, height) {
    const plate = (centerX, plateWidth) => `<rect x="${centerX - (plateWidth / 2)}" y="231" width="${plateWidth}" height="26" rx="6" fill="#FFFFFF"/>`;
    return svg(width, height,
        `<rect width="${width}" height="${height}" fill="${source.background}"/>` +
        mark({x: width - 300, y: height - 250, size: 460, fill: source.foreground, attributes: ' fill-opacity="0.08"'}) +
        '<path d="M245 157h26v-14l26 22-26 22v-14h-26z" fill="#FFFFFF" fill-opacity="0.7"/>' +
        plate(135, 94) +
        plate(407, 98));
}

function draw(file, side) {
    switch (file.rule) {
    case 'app-icon':
        return appIconOnPlate(side, 1, PLATE_CORNER);
    case 'app-icon-macos':
        return appIconOnPlate(side, MAC_PLATE, MAC_PLATE_RADIUS);
    case 'app-icon-with-spacing':
        return appIconOnPlate(side, SPACED_PLATE, SPACED_PLATE * PLATE_CORNER);
    case 'tray':
    case 'top-bar':
    case 'menu-template': {
        const fill = file.rule === 'menu-template' ? colors.template : colors[file.color];
        const badgeFill = file.rule === 'menu-template' ? colors.template : colors[file.badge];
        const badge = file.badge === 'none' ? null : {...BADGE[file.rule], fill: badgeFill};
        return monoIcon(side, fill, badge);
    }
    default:
        throw new Error(`${file.path}: unknown rule ${file.rule}`);
    }
}

// --- Encoding ----------------------------------------------------------------

const PNG_OPTIONS = {compressionLevel: 9, adaptiveFiltering: false, palette: false};

function rasterize(image, width, height) {
    return sharp(Buffer.from(image)).resize(width, height, {fit: 'fill'});
}

const toPng = (image, width, height) => rasterize(image, width, height).png(PNG_OPTIONS).toBuffer();
const toRgba = (image, width, height) => rasterize(image, width, height).ensureAlpha().raw().toBuffer();

// One 32-bit image of an .ico file, in the bitmap form Windows reads at any size.
function icoBitmap(rgba, side) {
    const maskRow = Math.ceil(side / 32) * 4;
    const header = Buffer.alloc(40);
    header.writeUInt32LE(40, 0);
    header.writeInt32LE(side, 4);
    header.writeInt32LE(side * 2, 8); // The height counts the colour rows and the mask rows.
    header.writeUInt16LE(1, 12);
    header.writeUInt16LE(32, 14);
    header.writeUInt32LE((side * side * 4) + (maskRow * side), 20);

    const pixels = Buffer.alloc(side * side * 4);
    const mask = Buffer.alloc(maskRow * side);
    for (let y = 0; y < side; y++) {
        const row = side - 1 - y; // Rows are stored bottom up.
        for (let x = 0; x < side; x++) {
            const from = ((y * side) + x) * 4;
            const to = ((row * side) + x) * 4;
            pixels[to] = rgba[from + 2];
            pixels[to + 1] = rgba[from + 1];
            pixels[to + 2] = rgba[from];
            pixels[to + 3] = rgba[from + 3];
            if (rgba[from + 3] === 0) {
                mask[(row * maskRow) + (x >> 3)] |= 0x80 >> (x & 7);
            }
        }
    }
    return Buffer.concat([header, pixels, mask]);
}

async function toIco(file) {
    const images = [];
    for (const side of file.sizes) {
        const image = draw(file, side);

        // 256 pixel images are stored as PNG, the smaller ones as bitmaps, like the upstream icons.
        const data = side >= 256 ? await toPng(image, side, side) : icoBitmap(await toRgba(image, side, side), side);
        images.push({side, data});
    }

    const directory = Buffer.alloc(6 + (16 * images.length));
    directory.writeUInt16LE(1, 2);
    directory.writeUInt16LE(images.length, 4);
    let offset = directory.length;
    images.forEach(({side, data}, index) => {
        const entry = 6 + (16 * index);
        directory[entry] = side >= 256 ? 0 : side;
        directory[entry + 1] = side >= 256 ? 0 : side;
        directory.writeUInt16LE(1, entry + 4);
        directory.writeUInt16LE(32, entry + 6);
        directory.writeUInt32LE(data.length, entry + 8);
        directory.writeUInt32LE(offset, entry + 12);
        offset += data.length;
    });
    return Buffer.concat([directory, ...images.map(({data}) => data)]);
}

// The PNG-based types of an .icns file, by pixel size. A size can serve a 1x and a 2x type.
const ICNS_TYPES = {
    32: ['ic11'],
    64: ['ic12'],
    128: ['ic07'],
    256: ['ic08', 'ic13'],
    512: ['ic09', 'ic14'],
    1024: ['ic10'],
};

async function toIcns(file) {
    const chunks = [];
    for (const side of file.sizes) {
        const types = ICNS_TYPES[side];
        if (!types) {
            throw new Error(`${file.path}: no icns type for ${side} pixels`);
        }
        const png = await toPng(draw(file, side), side, side);
        for (const type of types) {
            const header = Buffer.alloc(8);
            header.write(type, 0, 'latin1');
            header.writeUInt32BE(png.length + 8, 4);
            chunks.push(header, png);
        }
    }
    const body = Buffer.concat(chunks);
    const header = Buffer.alloc(8);
    header.write('icns', 0, 'latin1');
    header.writeUInt32BE(body.length + 8, 4);
    return Buffer.concat([header, body]);
}

function render(file) {
    if (file.format === 'ico') {
        return toIco(file);
    }
    if (file.format === 'icns') {
        return toIcns(file);
    }
    if (file.rule === 'thumbnail') {
        return Buffer.from(`${appIconOnPlate(file.width, 1, THUMBNAIL_RADIUS)}\n`);
    }
    if (file.rule === 'dmg-background') {
        return toPng(dmgBackground(file.width, file.height), file.width, file.height);
    }
    return toPng(draw(file, file.width), file.width, file.height);
}

// --- Source check ------------------------------------------------------------

// The icon drawn from the mark and the background colour has to be the picture
// Figma exported. A difference means the two sources no longer belong together.
async function checkSources() {
    const side = source.iconSize;
    const reference = await sharp(resolve(assetsDir, source.appIcon)).ensureAlpha().raw().toBuffer({resolveWithObject: true});
    if (reference.info.width !== side || reference.info.height !== side) {
        throw new Error(`${source.appIcon} is ${reference.info.width}x${reference.info.height}, expected ${side}x${side}`);
    }
    const drawn = await toRgba(sourceIcon(side), side, side);

    let total = 0;
    let far = 0;
    for (let index = 0; index < drawn.length; index++) {
        const difference = Math.abs(drawn[index] - reference.data[index]);
        total += difference;
        if (difference > 48) {
            far++;
        }
    }
    const mean = total / drawn.length;
    if (mean > 1 || far / drawn.length > 0.002) {
        throw new Error(`The icon drawn from ${source.mark} differs from ${source.appIcon} (mean difference ${mean.toFixed(3)}, ${far} values far off).`);
    }
}

// --- Main --------------------------------------------------------------------

const checkOnly = process.argv.includes('--check');

// A text file can come out of a checkout with CRLF line ends (Git on Windows).
// That is not a difference from what the sources produce.
function sameContent(file, current, content) {
    if (file.format === 'svg') {
        return current.toString('utf8').replace(/\r\n/g, '\n') === content.toString('utf8');
    }
    return current.equals(content);
}

await checkSources();

const stale = [];
let count = 0;
for (const file of manifest.files) {
    if (file.rule === 'static') {
        // Written by hand, listed so that the asset audit knows the file has a brand counterpart.
        continue;
    }
    const target = resolve(assetsDir, file.path);
    const content = await render(file);
    count++;
    if (checkOnly) {
        let current = null;
        try {
            current = readFileSync(target);
        } catch {
            // A missing file is reported like a stale one.
        }
        if (!current || !sameContent(file, current, content)) {
            stale.push(file.path);
        }
    } else {
        mkdirSync(dirname(target), {recursive: true});
        writeFileSync(target, content);
    }
}

if (checkOnly && stale.length > 0) {
    console.error(`These files differ from what the sources produce:\n  ${stale.join('\n  ')}\nRun: node brand/tools/generate-icons.mjs`);
    process.exitCode = 1;
} else {
    console.log(`${checkOnly ? 'Checked' : 'Wrote'} ${count} files under brand/assets.`);
}
