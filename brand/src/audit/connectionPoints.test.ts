// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import fs from 'fs';
import path from 'path';

import connectionPoints from '../../connection-points.json';

import {auditConnectionPoints, CONNECTION_POINT_KINDS} from './connectionPoints';

const repoRoot = path.resolve(__dirname, '../../..');

function readRepoFile(file: string) {
    try {
        return fs.readFileSync(path.join(repoRoot, file), 'utf8');
    } catch {
        return undefined;
    }
}

describe('brand/connection-points.json', () => {
    it('should list only files that exist and still carry their marker', () => {
        expect(auditConnectionPoints(connectionPoints, readRepoFile)).toEqual([]);
    });

    it('should describe every entry', () => {
        expect(connectionPoints.length).toBeGreaterThan(0);
        for (const point of connectionPoints) {
            expect(point.summary.trim().length).toBeGreaterThan(0);
            expect(point.marker.trim().length).toBeGreaterThan(0);
            expect(CONNECTION_POINT_KINDS).toContain(point.kind);
        }
    });

    it('should not list files under brand/, which are not upstream files', () => {
        for (const point of connectionPoints) {
            expect(point.file.startsWith('brand/')).toBe(false);
            expect(point.file).not.toBe('src/common/brandValues.ts');
        }
    });
});

describe('auditConnectionPoints', () => {
    const files: Record<string, string> = {
        'a.ts': 'import brandValues from \'common/brandValues\';',
        'b.ts': 'nothing to see here',
    };
    const read = (file: string) => files[file];
    const point = (overrides: Record<string, string>) => ({
        file: 'a.ts',
        summary: 'Reads the app id from the brand values.',
        marker: 'common/brandValues',
        kind: 'code',
        ...overrides,
    });

    it('should accept a file that carries its marker', () => {
        expect(auditConnectionPoints([point({})], read)).toEqual([]);
    });

    it('should name a file whose marker is gone', () => {
        expect(auditConnectionPoints([point({}), point({file: 'b.ts'})], read)).toEqual([
            {file: 'b.ts', problem: 'missing-marker'},
        ]);
    });

    it('should name a file that no longer exists', () => {
        expect(auditConnectionPoints([point({file: 'gone.ts'})], read)).toEqual([
            {file: 'gone.ts', problem: 'missing-file'},
        ]);
    });

    it('should name an entry with a kind that is not allowed', () => {
        expect(auditConnectionPoints([point({kind: 'asset'})], read)).toEqual([
            {file: 'a.ts', problem: 'invalid-kind'},
        ]);
    });

    it('should name a file that is listed twice', () => {
        expect(auditConnectionPoints([point({}), point({})], read)).toEqual([
            {file: 'a.ts', problem: 'duplicate'},
        ]);
    });

    it('should name an entry with an empty summary or marker', () => {
        expect(auditConnectionPoints([point({summary: ' '})], read)).toEqual([
            {file: 'a.ts', problem: 'missing-field'},
        ]);
        expect(auditConnectionPoints([point({marker: ''})], read)).toEqual([
            {file: 'a.ts', problem: 'missing-field'},
        ]);
    });
});
