// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The release preflight. A release starts when a version tag is pushed and no
// one approves it, so this check stops a tag that should not become a release:
// a tag that does not match the version, a commit of no release branch, a
// version that was already published, and a release for which a signing value
// or a secret is missing. It runs before anything is built, so a stopped
// release uploads nothing.
//
// It only runs for a tag on a commit that carries it. GitHub runs the workflow
// files of the tagged commit, so a tag on an older commit, or an upstream tag,
// runs the release workflow of that commit, which does not call this check.
// What keeps such tags out is the tag ruleset of the repository and not
// pushing upstream tags (spec-docs/otalk-release-runbook.md).
//
// .github/workflows/otalk-release-preflight.yml runs this file with `node`.
// It uses nothing but Node.js, and it prints names only: never the value of a
// secret.

const {execFileSync} = require('child_process');

const KINDS = ['release', 'mas'];

// What a release of each kind needs from brand/brand.json.
const BRAND_VALUES = {
    release: [
        'distribution.windows.signing.accountName',
        'distribution.windows.signing.certificateProfileName',
        'distribution.windows.signing.endpoint',
        'distribution.windows.signing.publisherName',
    ],
    mas: ['distribution.apple.teamId', 'urls.macAppStoreUpdate'],
};

// scripts/release.sh tags a build for the store review as v<version>-mas.<n>
// on a commit whose package.json says <version>.
const STORE_REVIEW_SUFFIX = /-mas\.\d+$/;

// A release branch, as the upstream workflows name it.
const RELEASE_BRANCH = /^origin\/release-\d+\.\d+$/;

// The secret that says where the release files go: `<bucket>/desktop/`.
const BUCKET_SECRET = 'MM_DESKTOP_RELEASE_BUCKET';

/**
 * @param {string} kind `release` for a direct release, `mas` for the Mac App Store
 * @param {object} automation the contents of brand/automation.json
 * @returns {string[]} the names of the repository secrets a release of that kind reads
 */
function secretsRequiredFor(kind, automation) {
    return automation.secrets.filter((secret) => secret.requiredBy.includes(kind)).map((secret) => secret.name);
}

function valueAt(object, name) {
    return name.split('.').reduce((node, key) => (node === undefined || node === null ? undefined : node[key]), object);
}

/**
 * Decides whether a release may start.
 *
 * @param {object} input
 * @param {string} input.kind `release` or `mas`
 * @param {string} input.tag the pushed tag, such as v6.5.0-rc.1
 * @param {string} input.packageVersion the version of package.json at the tagged commit
 * @param {Record<string, boolean>} input.registeredSecrets whether each secret has a value
 * @param {object} input.brand the contents of brand/brand.json
 * @param {object} input.automation the contents of brand/automation.json
 * @param {string[]} input.releaseBranches the release branches of origin that contain the tagged commit
 * @param {boolean} [input.versionFolderExists] whether the release storage already has this version;
 *     undefined when it could not be read. Only a direct release looks at it.
 * @param {boolean} [input.releaseBucketEndsWithSlash] whether the place of the release storage ends
 *     with a slash. Only a direct release looks at it.
 * @returns {string[]} what is wrong, by name; empty when the release may start
 */
function checkRelease({kind, tag, packageVersion, registeredSecrets, brand, automation, releaseBranches, versionFolderExists, releaseBucketEndsWithSlash}) {
    if (!KINDS.includes(kind)) {
        return [`The kind of release is ${kind}. It is one of: ${KINDS.join(', ')}.`];
    }

    const problems = [];

    const versionTag = kind === 'mas' ? tag.replace(STORE_REVIEW_SUFFIX, '') : tag;
    if (versionTag !== `v${packageVersion}`) {
        problems.push(`The tag ${tag} is not the version of package.json (${packageVersion}).`);
    }

    if (releaseBranches.length === 0) {
        problems.push('The tagged commit is on no release-* branch of origin.');
    }

    for (const name of secretsRequiredFor(kind, automation)) {
        if (!registeredSecrets[name]) {
            problems.push(`The repository secret ${name} is not registered.`);
        }
    }

    for (const name of BRAND_VALUES[kind]) {
        if (!valueAt(brand, name)) {
            problems.push(`The value ${name} of brand/brand.json is empty.`);
        }
    }

    // A store release writes nothing to the release storage, and on a release candidate tag it
    // starts together with the direct release, which is the one that creates the folder.
    if (kind === 'release') {
        // The workflows put a file name right after the value (`s3://${BUCKET}${FILENAME}`).
        if (registeredSecrets[BUCKET_SECRET] && releaseBucketEndsWithSlash === false) {
            problems.push(`The repository secret ${BUCKET_SECRET} has to end with a slash: <bucket>/desktop/`);
        }

        if (versionFolderExists === true) {
            problems.push(`The version ${packageVersion} is already in the release storage. Remove the folder to publish it again.`);
        } else if (versionFolderExists !== false) {
            problems.push('The release storage could not be read, so it is not known whether this version was already published.');
        }
    }

    return problems;
}

// The rest reads the environment of the workflow run.

function git(...args) {
    return execFileSync('git', args, {encoding: 'utf8'}).trim();
}

/**
 * @param {string[]} branches the lines of `git branch --remotes`
 * @returns {string[]} the release branches among them
 */
function onlyReleaseBranches(branches) {
    return branches.map((branch) => branch.trim()).filter((branch) => RELEASE_BRANCH.test(branch));
}

function releaseBranchesWithHead() {
    try {
        return onlyReleaseBranches(git('branch', '--remotes', '--contains', 'HEAD', '--list', 'origin/release-*').split('\n'));
    } catch {
        return [];
    }
}

function aws(args) {
    return execFileSync('aws', args, {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']});
}

/**
 * Asks the release storage whether it already holds a version. The place of the storage is
 * `<bucket>/desktop/` (contracts/distribution-layout.md); it is passed on and never printed.
 *
 * @param {string} bucket the place of the release storage
 * @param {string} version the version that is being released
 * @param {(args: string[]) => string} [run] runs the AWS CLI and returns what it prints
 * @returns {boolean|undefined} undefined when the storage could not be asked
 */
function versionFolderExists(bucket, version, run = aws) {
    if (!bucket) {
        return undefined;
    }
    try {
        return run(['s3', 'ls', `s3://${bucket}${version}/`]).trim() !== '';
    } catch (error) {
        // `aws s3 ls` ends with status 1 when nothing is under the prefix. Any other failure means it could not look.
        return error.status === 1 ? false : undefined;
    }
}

function main() {
    /* eslint-disable global-require */
    const automation = require('../../automation.json');
    const brand = require('../../brand.json');
    const {version} = require('../../../package.json');
    /* eslint-enable global-require */

    const kind = process.env.PREFLIGHT_KIND;
    const names = KINDS.includes(kind) ? secretsRequiredFor(kind, automation) : [];

    const problems = checkRelease({
        kind,
        tag: process.env.GITHUB_REF_NAME || '',
        packageVersion: version,

        // The workflow passes `HAS_<name>: ${{ secrets.<name> != '' }}` for each secret.
        registeredSecrets: Object.fromEntries(names.map((name) => [name, process.env[`HAS_${name}`] === 'true'])),
        brand,
        automation,
        releaseBranches: releaseBranchesWithHead(),
        versionFolderExists: kind === 'release' ? versionFolderExists(process.env.RELEASE_BUCKET, version) : undefined,
        releaseBucketEndsWithSlash: (process.env.RELEASE_BUCKET || '').endsWith('/'),
    });

    if (problems.length === 0) {
        console.log(`Preflight passed: ${kind} ${process.env.GITHUB_REF_NAME}`);
        return;
    }

    for (const problem of problems) {
        // The `::error::` prefix shows the line as an annotation on the workflow run.
        console.log(`::error::${problem}`);
    }
    console.log(`Preflight stopped the ${kind} of ${process.env.GITHUB_REF_NAME}. Nothing was built or uploaded.`);
    process.exitCode = 1;
}

if (require.main === module) {
    main();
}

module.exports = {checkRelease, onlyReleaseBranches, secretsRequiredFor, versionFolderExists, KINDS};
