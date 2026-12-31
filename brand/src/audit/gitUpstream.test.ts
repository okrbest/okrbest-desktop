// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {execFileSync} from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

import {forkChangedUpstreamFiles, gitIn} from './gitUpstream';

// A small repository with an upstream branch and a fork that follows it by
// cherry-picking, the way .specify/upstream-policy.md prescribes. Cherry-picks do
// not move the merge base, so a file an upstream commit changed differs from the
// merge base without being a change of the fork.
describe('forkChangedUpstreamFiles', () => {
    let repo: string;

    const run = (...args: string[]) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], {cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}).trim();
    const write = (file: string, content: string) => {
        fs.mkdirSync(path.dirname(path.join(repo, file)), {recursive: true});
        fs.writeFileSync(path.join(repo, file), content);
    };
    const commit = (message: string) => {
        run('add', '-A');
        run('commit', '-q', '-m', message);
        return run('rev-parse', 'HEAD');
    };

    beforeAll(() => {
        repo = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'otalk-git-upstream-')));
        run('init', '-q', '-b', 'main');
        run('config', 'core.autocrlf', 'false');

        for (const file of ['changed-by-fork.txt', 'picked.txt', 'adapted.txt', 'deleted-upstream.txt', 'untouched.txt']) {
            write(file, `${file} at the start\n`);
        }
        commit('base');

        // Upstream moves on with two commits.
        run('branch', 'upstream-master');
        run('checkout', '-q', 'upstream-master');
        write('picked.txt', 'picked.txt after the first upstream commit\n');
        write('added-upstream.txt', 'added by upstream\n');
        write('added-upstream-then-edited.txt', 'added by upstream\n');
        const first = commit('upstream 1');
        write('picked.txt', 'picked.txt after the second upstream commit\n');
        write('adapted.txt', 'adapted.txt after the second upstream commit\n');
        fs.rmSync(path.join(repo, 'deleted-upstream.txt'));
        const second = commit('upstream 2');

        // The fork: its own change, a clean cherry-pick, an adapted cherry-pick, a file of its own.
        run('checkout', '-q', 'main');
        write('changed-by-fork.txt', 'changed by the fork\n');
        write('brand/own.txt', 'a file the fork added\n');
        commit('fork change');
        run('cherry-pick', first);
        run('checkout', second, '--', 'adapted.txt');
        write('adapted.txt', 'adapted.txt after the second upstream commit, adapted by the fork\n');
        commit('adapt upstream 2');

        // Not committed yet: the fork edits a file upstream added.
        write('added-upstream-then-edited.txt', 'added by upstream, edited by the fork\n');
    });

    afterAll(() => {
        fs.rmSync(repo, {recursive: true, force: true});
    });

    it('should list the upstream files whose content is not that of any upstream revision', () => {
        expect(forkChangedUpstreamFiles(gitIn(repo))).toEqual([
            'adapted.txt',
            'added-upstream-then-edited.txt',
            'changed-by-fork.txt',
        ]);
    });

    it('should not list a file that a cherry-pick brought to an upstream revision', () => {
        const changed = forkChangedUpstreamFiles(gitIn(repo));

        expect(changed).not.toContain('picked.txt');
        expect(changed).not.toContain('added-upstream.txt');
    });

    it('should not list a file the fork added or a file that only upstream changed later', () => {
        const changed = forkChangedUpstreamFiles(gitIn(repo));

        expect(changed).not.toContain('brand/own.txt');
        expect(changed).not.toContain('deleted-upstream.txt');
        expect(changed).not.toContain('untouched.txt');
    });

    it('should say that it cannot tell when the upstream branch is not there', () => {
        expect(forkChangedUpstreamFiles(gitIn(repo), 'no-such-branch')).toBeUndefined();
    });
});
