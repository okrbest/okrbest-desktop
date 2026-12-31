// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {execFileSync} from 'child_process';

/** Runs git and returns its output, or undefined when the command fails. */
export type Git = (...args: string[]) => string | undefined;

export function gitIn(cwd: string): Git {
    return (...args) => {
        try {
            return execFileSync('git', args, {cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024}).trimEnd();
        } catch {
            return undefined;
        }
    };
}

const lines = (output: string | undefined) => (output ? output.split('\n').filter(Boolean) : []);

const ABSENT = 'absent';

/**
 * Lists the upstream files the fork changed: files that exist upstream and whose
 * content in the working tree is not the content of any upstream revision.
 *
 * The fork follows upstream by cherry-picking, which does not move the merge
 * base. A file that an upstream commit changed therefore differs from the merge
 * base without being a change of the fork, so a plain diff against the merge
 * base is not enough. The working tree is compared, not HEAD, so that a change
 * shows before it is committed.
 *
 * Returns undefined when there is no `upstreamRef` to compare with (a shallow CI
 * checkout, for example).
 */
export function forkChangedUpstreamFiles(git: Git, upstreamRef = 'upstream-master'): string[] | undefined {
    const base = git('merge-base', upstreamRef, 'HEAD');
    if (!base) {
        return undefined;
    }

    const differsFromBase = lines(git('diff', '--name-only', '--no-renames', base));
    const differsFromTip = new Set(lines(git('diff', '--name-only', '--no-renames', upstreamRef)));
    const upstreamPaths = new Set([
        ...lines(git('ls-tree', '-r', '--name-only', base)),
        ...lines(git('ls-tree', '-r', '--name-only', upstreamRef)),
    ]);

    // A file that equals the upstream tip is upstream's. A file upstream never had is the fork's own.
    const candidates = differsFromBase.filter((file) => differsFromTip.has(file) && upstreamPaths.has(file));

    return candidates.filter((file) => {
        const current = git('hash-object', '--', file) ?? ABSENT;
        const revisions = [base, ...lines(git('log', '--format=%H', `${base}..${upstreamRef}`, '--', file))];
        const upstreamStates = revisions.map((revision) => git('rev-parse', '--verify', '--quiet', `${revision}:${file}`) ?? ABSENT);

        return !upstreamStates.includes(current);
    }).sort();
}
