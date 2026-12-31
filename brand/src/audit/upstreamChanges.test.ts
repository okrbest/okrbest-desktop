// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The record of the upstream files the fork changed (FR-023, FR-024).
// Four places have to agree: the list (brand/connection-points.json), the notice
// that ships with the app (brand/UPSTREAM-CHANGES.md), the table in the operating
// guide (spec-docs/workflow.md) and the protected paths of the upstream sync
// (.specify/workflow.env). Where git history is available, the list is also
// compared with the files that really differ from upstream.

import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

import connectionPoints from '../../connection-points.json';

import {auditUpstreamChanges, filesInNotice, filesInWorkflowTable, protectedPathsPattern} from './upstreamChanges';

const repoRoot = path.resolve(__dirname, '../../..');
const read = (file: string) => fs.readFileSync(path.join(repoRoot, file), 'utf8');

function git(...args: string[]) {
    try {
        return execFileSync('git', args, {cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim();
    } catch {
        return undefined;
    }
}

describe('record of changed upstream files', () => {
    describe('parsers', () => {
        it('should read the files of the notice table', () => {
            const notice = '# Changes\n\n## Changed files\n\n| File | Change |\n|---|---|\n| `a.ts` | Reads x. |\n| `dir/b.js` | Reads `y` from z. |\n';

            expect(filesInNotice(notice)).toEqual(['a.ts', 'dir/b.js']);
        });

        it('should read the files of the table in the operating guide and nothing after it', () => {
            const guide = '## Other\n\n| 파일 | 내용 |\n|---|---|\n| `not-this.md` | x |\n\n### 수정한 원본 소유 파일\n\n설명\n\n| 파일 | 수정 내용 | 이유 |\n|---|---|---|\n| `AGENTS.md` | a | b |\n| `src/x.ts` | c | d |\n\n다음 문단의 `other.md`.\n\n## 다음 절\n\n| `later.md` | e | f |\n';

            expect(filesInWorkflowTable(guide)).toEqual(['AGENTS.md', 'src/x.ts']);
        });

        it('should read the protected paths pattern', () => {
            const env = '# comment\nOTHER="x"\nUPSTREAM_PROTECTED_PATHS=\'^(AGENTS\\.md|src/main/)\'\n';
            const pattern = protectedPathsPattern(env);

            expect(pattern.test('AGENTS.md')).toBe(true);
            expect(pattern.test('src/main/utils.ts')).toBe(true);
            expect(pattern.test('src/common/x.ts')).toBe(false);
        });
    });

    describe('auditUpstreamChanges', () => {
        const all = ['a.ts', 'b.ts'];
        const record = (overrides: Record<string, unknown>) => ({
            connectionPoints: all,
            notice: all,
            workflowTable: all,
            protectedPaths: /^(a|b)\.ts$/,
            ...overrides,
        });

        it('should accept records that agree', () => {
            expect(auditUpstreamChanges(record({}))).toEqual([]);
        });

        it('should name a file that is missing from the notice', () => {
            expect(auditUpstreamChanges(record({notice: ['a.ts']}))).toEqual([{file: 'b.ts', missingFrom: 'notice'}]);
        });

        it('should name a file that is missing from the operating guide', () => {
            expect(auditUpstreamChanges(record({workflowTable: ['b.ts']}))).toEqual([{file: 'a.ts', missingFrom: 'workflowTable'}]);
        });

        it('should name a file that is in a document but not in the list', () => {
            expect(auditUpstreamChanges(record({connectionPoints: ['a.ts']}))).toEqual([{file: 'b.ts', missingFrom: 'connectionPoints'}]);
        });

        it('should name a file the upstream sync does not protect', () => {
            expect(auditUpstreamChanges(record({protectedPaths: /^a\.ts$/}))).toEqual([{file: 'b.ts', missingFrom: 'protectedPaths'}]);
        });

        it('should name a changed file that is not recorded and a recorded file that is not changed', () => {
            expect(auditUpstreamChanges(record({changedInGit: ['a.ts', 'c.ts']}))).toEqual([
                {file: 'c.ts', missingFrom: 'connectionPoints'},
                {file: 'b.ts', missingFrom: 'changedInGit'},
            ]);
        });
    });

    describe('this repository', () => {
        const recorded = () => ({
            connectionPoints: connectionPoints.map((point) => point.file),
            notice: filesInNotice(read('brand/UPSTREAM-CHANGES.md')),
            workflowTable: filesInWorkflowTable(read('spec-docs/workflow.md')),
            protectedPaths: protectedPathsPattern(read('.specify/workflow.env')),
        });

        it('should record the same files in the list, the notice and the operating guide, all protected', () => {
            expect(recorded().connectionPoints.length).toBeGreaterThan(20);
            expect(auditUpstreamChanges(recorded())).toEqual([]);
        });

        it('should record exactly the upstream files that differ from upstream', () => {
            // `upstream-master` mirrors the upstream repository. A shallow CI checkout does not have it.
            const base = git('merge-base', 'upstream-master', 'HEAD');
            if (!base) {
                // eslint-disable-next-line no-console
                console.log('upstreamChanges: no upstream-master branch here, the comparison with git is skipped');
                return;
            }

            // Compared with the working tree, so that a change shows before it is committed.
            // Files the fork added are not upstream files.
            const changedInGit = git('diff', '--name-status', '--no-renames', base)!.
                split('\n').
                filter((line) => line && !line.startsWith('A')).
                map((line) => line.split('\t')[1]);

            expect(auditUpstreamChanges({...recorded(), changedInGit})).toEqual([]);
        });
    });
});
