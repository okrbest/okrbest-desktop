// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

/**
 * One entry of `brand/assets/manifest.json`: a file under `brand/assets` that
 * replaces the file with the same path under `src/assets`.
 */
export type ManifestFile = {
    path: string;
    format: string;
    rule: string;
    width?: number;
    height?: number;
    sizes?: number[];
};

export type AssetProblem = {
    path: string;
    problem: 'missing' | 'wrong-format' | 'wrong-size';
    detail?: string;
};

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function checkPng(file: ManifestFile, content: Buffer): AssetProblem | undefined {
    if (content.length < 24 || !content.subarray(0, 8).equals(PNG_SIGNATURE)) {
        return {path: file.path, problem: 'wrong-format'};
    }
    const width = content.readUInt32BE(16);
    const height = content.readUInt32BE(20);
    if (width !== file.width || height !== file.height) {
        return {path: file.path, problem: 'wrong-size', detail: `${width}x${height}, expected ${file.width}x${file.height}`};
    }
    return undefined;
}

function checkIco(file: ManifestFile, content: Buffer): AssetProblem | undefined {
    if (content.length < 6 || content.readUInt16LE(0) !== 0 || content.readUInt16LE(2) !== 1) {
        return {path: file.path, problem: 'wrong-format'};
    }
    const count = content.readUInt16LE(4);
    if (content.length < 6 + (16 * count)) {
        return {path: file.path, problem: 'wrong-format'};
    }
    const sizes: number[] = [];
    for (let index = 0; index < count; index++) {
        // A width of 0 in the directory means 256.
        sizes.push(content[6 + (16 * index)] || 256);
    }
    const found = [...sizes].sort((a, b) => a - b).join(',');
    const expected = [...(file.sizes ?? [])].sort((a, b) => a - b).join(',');
    if (found !== expected) {
        return {path: file.path, problem: 'wrong-size', detail: `${found}, expected ${expected}`};
    }
    return undefined;
}

function checkIcns(file: ManifestFile, content: Buffer): AssetProblem | undefined {
    if (content.length < 8 || content.toString('latin1', 0, 4) !== 'icns' || content.readUInt32BE(4) !== content.length) {
        return {path: file.path, problem: 'wrong-format'};
    }
    return undefined;
}

function checkSvg(file: ManifestFile, content: Buffer): AssetProblem | undefined {
    if (!content.toString('utf8', 0, 200).trimStart().startsWith('<svg')) {
        return {path: file.path, problem: 'wrong-format'};
    }
    return undefined;
}

/**
 * Checks that every file of the manifest exists under `brand/assets` in the
 * format and the size the manifest lists. `readFile` returns the content of a
 * path relative to `brand/assets`, or undefined when the file is missing.
 */
export function auditGeneratedAssets(
    files: ManifestFile[],
    readFile: (file: string) => Buffer | undefined,
): AssetProblem[] {
    const problems: AssetProblem[] = [];

    for (const file of files) {
        const content = readFile(file.path);
        if (content === undefined) {
            problems.push({path: file.path, problem: 'missing'});
            continue;
        }

        let problem: AssetProblem | undefined;
        if (file.format === 'png') {
            problem = checkPng(file, content);
        } else if (file.format === 'ico') {
            problem = checkIco(file, content);
        } else if (file.format === 'icns') {
            problem = checkIcns(file, content);
        } else if (file.format === 'svg') {
            problem = checkSvg(file, content);
        }
        if (problem) {
            problems.push(problem);
        }
    }

    return problems;
}

export type AssetExclusion = {

    /** A file under `src/assets`, or a folder when it ends with a slash. */
    path: string;
    reason: string;
};

/**
 * Finds the files under `src/assets` that have neither a brand file with the same
 * path nor an entry in the exclusion list. `upstreamFiles` and `brandFiles` are
 * paths relative to `src/assets` and `brand/assets`.
 */
export function auditAssetCoverage(
    upstreamFiles: string[],
    brandFiles: string[],
    exclusions: AssetExclusion[],
): string[] {
    const covered = new Set(brandFiles);
    const isExcluded = (file: string) => exclusions.some((exclusion) => {
        return exclusion.path.endsWith('/') ? file.startsWith(exclusion.path) : file === exclusion.path;
    });

    return upstreamFiles.filter((file) => !covered.has(file) && !isExcluded(file));
}
