// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

/**
 * One upstream-owned file that the fork changed. The list lives in
 * `brand/connection-points.json`.
 */
export type ConnectionPoint = {
    file: string;
    summary: string;
    marker: string;
    kind: string;
};

export type ConnectionPointProblem = {
    file: string;
    problem: 'missing-field' | 'invalid-kind' | 'duplicate' | 'missing-file' | 'missing-marker';
};

export const CONNECTION_POINT_KINDS = ['config', 'code', 'test', 'patch'];

/**
 * Checks that every listed file still exists and still carries its marker,
 * the string that shows the connection to the brand definition is in place.
 * `readFile` returns the file's text, or undefined when the file is missing.
 */
export function auditConnectionPoints(
    points: ConnectionPoint[],
    readFile: (file: string) => string | undefined,
): ConnectionPointProblem[] {
    const problems: ConnectionPointProblem[] = [];
    const seen = new Set<string>();

    for (const point of points) {
        const {file} = point;

        if (seen.has(file)) {
            problems.push({file, problem: 'duplicate'});
            continue;
        }
        seen.add(file);

        if (!point.summary?.trim() || !point.marker?.trim()) {
            problems.push({file, problem: 'missing-field'});
            continue;
        }
        if (!CONNECTION_POINT_KINDS.includes(point.kind)) {
            problems.push({file, problem: 'invalid-kind'});
            continue;
        }

        const content = readFile(file);
        if (content === undefined) {
            problems.push({file, problem: 'missing-file'});
            continue;
        }
        if (!content.includes(point.marker)) {
            problems.push({file, problem: 'missing-marker'});
        }
    }

    return problems;
}
