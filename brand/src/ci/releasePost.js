// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Writes the post that closes a release in the release channel. It replaces
// scripts/generate_release_post.sh, which fails when there is no earlier tag
// (the first O'talk release has none) and links the Mattermost repository and
// issue tracker.
//
//     node brand/src/ci/releasePost.js <version>
//
// The numbers in commit subjects, such as (#3456) and MM-12345, stay as text.
// Most of them are numbers of upstream pull requests and tickets: a link to
// this repository would open something else, and the release automation does
// not link to Mattermost.

const {execFileSync} = require('child_process');

// A post longer than the server accepts would fail the last job of a release that is
// otherwise done. The list is cut well below that.
const MAX_CHANGES = 40;

const VERSION_TAG = /^v(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.]+))?$/;

// Store review tags (-mas.<n>) mark the same code as the release they belong to.
const STORE_REVIEW_TAG = /-mas\.\d+$/;

function parseVersionTag(tag) {
    const match = VERSION_TAG.exec(tag);
    if (!match) {
        return undefined;
    }
    return {core: [Number(match[1]), Number(match[2]), Number(match[3])], pre: match[4] ? match[4].split('.') : []};
}

// The order of semantic versioning: 6.5.0-rc.2 < 6.5.0-rc.10 < 6.5.0 < 6.5.1-rc.1.
function compareVersions(a, b) {
    for (let index = 0; index < 3; index++) {
        if (a.core[index] !== b.core[index]) {
            return a.core[index] - b.core[index];
        }
    }

    // A version without a pre-release part comes after the ones that have it.
    if (a.pre.length === 0 || b.pre.length === 0) {
        return b.pre.length - a.pre.length;
    }
    for (let index = 0; index < Math.min(a.pre.length, b.pre.length); index++) {
        const [left, right] = [a.pre[index], b.pre[index]];
        if (left === right) {
            continue;
        }
        const [leftIsNumber, rightIsNumber] = [(/^\d+$/).test(left), (/^\d+$/).test(right)];
        if (leftIsNumber && rightIsNumber) {
            return Number(left) - Number(right);
        }
        if (leftIsNumber !== rightIsNumber) {
            return leftIsNumber ? -1 : 1;
        }
        return left < right ? -1 : 1;
    }
    return a.pre.length - b.pre.length;
}

/**
 * Finds the version this release follows: the highest version below it. The order the tags were
 * created in does not matter, and neither does the branch they are on. Release tags sit on release
 * branches, so the release before the first candidate of a new line is not an ancestor of it, and
 * a maintenance release is compared with its own line.
 *
 * @param {string} version the version that is being released
 * @param {string[]} tags the tags of the repository, in any order
 * @returns {string|undefined} the version released before it; undefined for the first release
 */
function previousVersion(version, tags) {
    const current = parseVersionTag(`v${version}`);
    if (!current) {
        return undefined;
    }

    const earlier = tags.
        filter((tag) => !STORE_REVIEW_TAG.test(tag)).
        map((tag) => ({tag, parsed: parseVersionTag(tag)})).
        filter(({parsed}) => parsed && compareVersions(parsed, current) < 0).
        sort((a, b) => compareVersions(a.parsed, b.parsed));

    return earlier.length === 0 ? undefined : earlier[earlier.length - 1].tag.slice(1);
}

/**
 * @param {object} input
 * @param {string} input.version the version that is being released
 * @param {string} [input.previous] the version released before it
 * @param {string[]} input.subjects the subjects of the commits since that version
 * @param {object} input.brand the contents of brand/brand.json
 * @returns {string} the post as Markdown
 */
function releasePost({version, previous, subjects, brand}) {
    const lines = [`### [v${version}](${brand.repository}/releases/tag/v${version}) :tada:`];

    if (previous && subjects.length > 0) {
        lines.push(`Changes since v${previous}:`);
        lines.push(...subjects.slice(0, MAX_CHANGES).map((subject) => `- ${subject}`));
        if (subjects.length > MAX_CHANGES) {
            lines.push(`- and ${subjects.length - MAX_CHANGES} more`);
        }
    }

    lines.push('', 'The release will be available on GitHub shortly.');
    return lines.join('\n') + '\n';
}

function git(...args) {
    return execFileSync('git', args, {encoding: 'utf8'}).split('\n').map((line) => line.trim()).filter(Boolean);
}

function main() {
    const [version] = process.argv.slice(2);
    if (!version) {
        console.error('Usage: node brand/src/ci/releasePost.js <version>');
        process.exitCode = 1;
        return;
    }

    // eslint-disable-next-line global-require
    const brand = require('../../brand.json');
    const previous = previousVersion(version, git('tag', '--list', 'v*'));
    const subjects = previous ? git('log', '--no-merges', '--format=%s', `v${previous}..v${version}`) : [];

    process.stdout.write(releasePost({version, previous, subjects, brand}));
}

if (require.main === module) {
    main();
}

module.exports = {previousVersion, releasePost, MAX_CHANGES};
