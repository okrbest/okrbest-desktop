// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The post that closes a release in the release channel (research R9). It replaces
// scripts/generate_release_post.sh, which fails without an earlier tag and links
// the Mattermost repository and issue tracker.

const brand = require('../../brand.json');

const {previousVersion, releasePost, MAX_CHANGES} = require('./releasePost');

const RELEASE_URL = 'https://github.com/okrbest/okrbest-desktop/releases/tag';

describe('brand/src/ci/releasePost', () => {
    // The version a release follows is the highest version below it, whatever order the tags were
    // created in and whichever branch they are on. Release tags sit on release branches, so the tag
    // before the first candidate of a new line is not an ancestor of it.
    describe('previousVersion', () => {
        it('should take the candidate before a candidate', () => {
            expect(previousVersion('6.5.0-rc.2', ['v6.5.0-rc.1', 'v6.5.0-rc.2'])).toBe('6.5.0-rc.1');
        });

        it('should take the last candidate before a final release, counting candidates as numbers', () => {
            expect(previousVersion('6.5.0', ['v6.5.0-rc.9', 'v6.5.0-rc.10', 'v6.5.0-rc.2', 'v6.5.0'])).toBe('6.5.0-rc.10');
        });

        it('should take the last release of the line before for the first candidate of a new line', () => {
            expect(previousVersion('6.6.0-rc.1', ['v6.5.0-rc.1', 'v6.5.0', 'v6.5.1', 'v6.6.0-rc.1'])).toBe('6.5.1');
        });

        it('should compare a maintenance release with its own line, not with a newer release cut before it', () => {
            expect(previousVersion('6.5.1-rc.1', ['v6.5.0', 'v6.6.0', 'v6.6.1'])).toBe('6.5.0');
            expect(previousVersion('6.5.1', ['v6.6.0', 'v6.5.1-rc.1', 'v6.5.0'])).toBe('6.5.1-rc.1');
        });

        it('should not depend on the order the tags come in', () => {
            const tags = ['v6.4.0', 'v6.5.0-rc.1', 'v5.9.2', 'v6.5.0-rc.3', 'v6.5.0-rc.2'];

            expect(previousVersion('6.5.0', tags)).toBe('6.5.0-rc.3');
            expect(previousVersion('6.5.0', [...tags].reverse())).toBe('6.5.0-rc.3');
        });

        it('should skip store review tags, nightly tags and tags that are not versions', () => {
            expect(previousVersion('6.5.0', ['v6.5.0-rc.1', 'v6.5.0-mas.1', '6.5.0-nightly.20270101', 'backup/before', 'v6.5.0'])).toBe('6.5.0-rc.1');
        });

        it('should find none for the first release', () => {
            expect(previousVersion('6.5.0-rc.1', ['v6.5.0-rc.1'])).toBeUndefined();
            expect(previousVersion('6.5.0-rc.1', [])).toBeUndefined();
            expect(previousVersion('6.5.0-rc.1', ['v6.6.0'])).toBeUndefined();
        });
    });

    describe('releasePost', () => {
        const post = (overrides = {}) => releasePost({version: '6.5.0-rc.2', previous: '6.5.0-rc.1', subjects: ['feat(brand): round the app icon'], brand, ...overrides});

        it('should link the release page of this repository', () => {
            expect(post().split('\n')[0]).toBe(`### [v6.5.0-rc.2](${RELEASE_URL}/v6.5.0-rc.2) :tada:`);
        });

        it('should list the changes since the earlier version', () => {
            const text = post({subjects: ['feat(brand): round the app icon', 'fix: keep the window size']});

            expect(text).toContain('Changes since v6.5.0-rc.1:\n- feat(brand): round the app icon\n- fix: keep the window size\n');
        });

        it('should not fail for the first release, which has no earlier tag', () => {
            const text = post({previous: undefined, subjects: []});

            expect(text).toContain(`${RELEASE_URL}/v6.5.0-rc.2`);
            expect(text).not.toContain('Changes since');
        });

        it('should leave pull request and ticket numbers as text', () => {
            // The numbers in commit subjects are mostly those of upstream pull requests. A link to
            // this repository would open another pull request, and one to upstream is not allowed.
            const text = post({subjects: ['[MM-12345] Fix the download list (#3456)', 'MM-777 Another fix (#12)']});

            expect(text).toContain('- [MM-12345] Fix the download list (#3456)\n');
            expect(text).toContain('- MM-777 Another fix (#12)\n');
            expect(text).not.toContain('atlassian');
            expect(text).not.toContain('/pull/');
            expect(text).not.toContain('github.com/mattermost');
        });

        it('should cut a long list so that the post stays within what the server accepts', () => {
            const subjects = Array.from({length: MAX_CHANGES + 7}, (_, index) => `change ${index + 1}`);

            const text = post({subjects});

            expect(text).toContain(`- change ${MAX_CHANGES}\n`);
            expect(text).not.toContain(`- change ${MAX_CHANGES + 1}\n`);
            expect(text).toContain('- and 7 more\n');
        });

        it('should say where the release will appear', () => {
            expect(post()).toContain('The release will be available on GitHub shortly.');
        });
    });
});
