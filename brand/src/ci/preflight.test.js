// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The release preflight (specs/003-otalk-distribution/research.md R3). There is no
// approval step, so this check stops a tag that should not become a release, as long as
// the tagged commit carries it.

const fs = require('fs');
const path = require('path');

const automation = require('../../automation.json');

const {checkRelease, onlyReleaseBranches, secretsRequiredFor, versionFolderExists} = require('./preflight');

const PREFLIGHT_WORKFLOW = path.resolve(__dirname, '../../../.github/workflows/otalk-release-preflight.yml');

const SIGNING = {accountName: 'Account', certificateProfileName: 'profile', endpoint: 'https://krc.codesigning.azure.net', publisherName: 'CN="OKR Best Inc"'};

const BRAND = {
    distribution: {windows: {signing: SIGNING}, apple: {teamId: 'ABCDE12345'}},
    urls: {macAppStoreUpdate: 'macappstore://apps.apple.com/app/id1234567890'},
};

const LIST = {
    secrets: [
        {name: 'RELEASE_ONLY', requiredBy: ['release']},
        {name: 'STORE_ONLY', requiredBy: ['mas', 'nightly']},
        {name: 'BOTH', requiredBy: ['release', 'mas']},
        {name: 'NIGHTLY_ONLY', requiredBy: ['nightly']},
        {name: 'NOT_REGISTERED', requiredBy: ['unregistered']},
    ],
};

function input(overrides = {}) {
    return {
        kind: 'release',
        tag: 'v6.5.0-rc.1',
        packageVersion: '6.5.0-rc.1',
        registeredSecrets: {RELEASE_ONLY: true, STORE_ONLY: true, BOTH: true},
        brand: BRAND,
        automation: LIST,
        releaseBranches: ['origin/release-6.5'],
        versionFolderExists: false,
        releaseBucketEndsWithSlash: true,
        ...overrides,
    };
}

describe('brand/src/ci/preflight', () => {
    describe('secretsRequiredFor', () => {
        it('should pick the secrets a direct release reads', () => {
            expect(secretsRequiredFor('release', LIST)).toEqual(['RELEASE_ONLY', 'BOTH']);
        });

        it('should pick the secrets a store release reads', () => {
            expect(secretsRequiredFor('mas', LIST)).toEqual(['STORE_ONLY', 'BOTH']);
        });

        it('should ask a direct release of this repository for its signing, storage and notification secrets', () => {
            expect(secretsRequiredFor('release', automation).sort()).toEqual([
                'MM_DESKTOP_MAC_APP_STORE_MACOS_API_ISSUER_ID',
                'MM_DESKTOP_MAC_APP_STORE_MACOS_API_KEY',
                'MM_DESKTOP_MAC_APP_STORE_MACOS_API_KEY_ID',
                'MM_DESKTOP_MAC_INSTALLER_CSC_KEY_PASSWORD',
                'MM_DESKTOP_MAC_INSTALLER_CSC_LINK',
                'MM_DESKTOP_MAC_INSTALLER_DMG_PROFILE',
                'MM_DESKTOP_MSI_INSTALLER_AZURE_CLIENT_ID',
                'MM_DESKTOP_MSI_INSTALLER_AZURE_CLIENT_SECRET',
                'MM_DESKTOP_MSI_INSTALLER_AZURE_TENANT_ID',
                'MM_DESKTOP_RELEASE_AWS_ROLE_TO_ASSUME',
                'MM_DESKTOP_RELEASE_BUCKET',
                'MM_DESKTOP_RELEASE_WEBHOOK_URL',
            ]);
        });

        it('should ask a store release of this repository for the store certificate, its profile and the API key', () => {
            expect(secretsRequiredFor('mas', automation).sort()).toEqual([
                'MM_DESKTOP_MAC_APP_STORE_CSC_KEY_PASSWORD',
                'MM_DESKTOP_MAC_APP_STORE_CSC_LINK',
                'MM_DESKTOP_MAC_APP_STORE_MACOS_API_ISSUER_ID',
                'MM_DESKTOP_MAC_APP_STORE_MACOS_API_KEY',
                'MM_DESKTOP_MAC_APP_STORE_MACOS_API_KEY_ID',
                'MM_DESKTOP_MAC_APP_STORE_MAS_PROFILE',
            ]);
        });
    });

    describe('checkRelease', () => {
        it('should let a release through when everything is in place', () => {
            expect(checkRelease(input())).toEqual([]);
            expect(checkRelease(input({tag: 'v6.5.0', packageVersion: '6.5.0'}))).toEqual([]);
        });

        it('should stop a tag that is not the version of package.json', () => {
            const problems = checkRelease(input({tag: 'v6.4.3'}));

            expect(problems).toHaveLength(1);
            expect(problems[0]).toMatch(/v6\.4\.3.*6\.5\.0-rc\.1/);
        });

        it('should stop a store review tag on a direct release', () => {
            expect(checkRelease(input({tag: 'v6.5.0-mas.1', packageVersion: '6.5.0'}))).toHaveLength(1);
        });

        it('should stop a commit that is on no release branch', () => {
            // A tag put on a work branch or on master. (An upstream tag is not stopped here: GitHub runs the
            // workflow files of the tagged commit, and an upstream commit does not carry this check.)
            const problems = checkRelease(input({releaseBranches: []}));

            expect(problems).toHaveLength(1);
            expect(problems[0]).toMatch(/release-\*/);
        });

        it('should name every secret that is not registered', () => {
            const problems = checkRelease(input({registeredSecrets: {RELEASE_ONLY: false, STORE_ONLY: false}}));

            expect(problems).toEqual([expect.stringContaining('RELEASE_ONLY'), expect.stringContaining('BOTH')]);
        });

        it('should name the signing values of the brand definition that are empty', () => {
            const brand = {...BRAND, distribution: {...BRAND.distribution, windows: {signing: {...SIGNING, endpoint: ''}}}};

            expect(checkRelease(input({brand}))).toEqual([expect.stringContaining('distribution.windows.signing.endpoint')]);
        });

        it('should stop a version that is already in the release storage', () => {
            const problems = checkRelease(input({versionFolderExists: true}));

            expect(problems).toHaveLength(1);
            expect(problems[0]).toMatch(/6\.5\.0-rc\.1.*already/);
        });

        it('should stop when the release storage could not be read', () => {
            expect(checkRelease(input({versionFolderExists: undefined}))).toHaveLength(1);
        });

        it('should stop when the place of the release storage does not end with a slash', () => {
            // The workflows put the file name right after this value: without the slash the version file
            // lands under another name, and the check above would look for the version in the wrong place.
            const registeredSecrets = {...input().registeredSecrets, MM_DESKTOP_RELEASE_BUCKET: true};
            const problems = checkRelease(input({registeredSecrets, releaseBucketEndsWithSlash: false}));

            expect(problems).toEqual([expect.stringMatching(/MM_DESKTOP_RELEASE_BUCKET.*\//)]);
        });

        it('should not speak of the slash when the place of the release storage is not registered at all', () => {
            expect(checkRelease(input({releaseBucketEndsWithSlash: false}))).toEqual([]);
        });

        it('should report every problem at once', () => {
            const problems = checkRelease(input({tag: 'v1.0.0', releaseBranches: [], registeredSecrets: {}, versionFolderExists: true}));

            expect(problems.length).toBeGreaterThanOrEqual(5);
        });

        describe('for the Mac App Store', () => {
            const store = (overrides = {}) => input({kind: 'mas', versionFolderExists: undefined, ...overrides});

            it('should let a release candidate tag through', () => {
                expect(checkRelease(store())).toEqual([]);
            });

            it('should compare a store review tag without its -mas suffix', () => {
                // scripts/release.sh tags v<version>-mas.<n> on a commit whose package.json says <version>.
                expect(checkRelease(store({tag: 'v6.5.0-mas.2', packageVersion: '6.5.0'}))).toEqual([]);
                expect(checkRelease(store({tag: 'v6.5.1-mas.2', packageVersion: '6.5.0'}))).toHaveLength(1);
            });

            it('should not look at the release storage, which a store release does not write to', () => {
                expect(checkRelease(store({versionFolderExists: true}))).toEqual([]);
            });

            it('should ask for the store secrets, not the ones of a direct release', () => {
                const problems = checkRelease(store({registeredSecrets: {RELEASE_ONLY: false, STORE_ONLY: false, BOTH: true}}));

                expect(problems).toEqual([expect.stringContaining('STORE_ONLY')]);
            });

            it('should name the team id and the store address when they are empty', () => {
                const brand = {distribution: {windows: {signing: {accountName: '', certificateProfileName: '', endpoint: '', publisherName: ''}}, apple: {teamId: ''}}, urls: {macAppStoreUpdate: ''}};

                expect(checkRelease(store({brand}))).toEqual([
                    expect.stringContaining('distribution.apple.teamId'),
                    expect.stringContaining('urls.macAppStoreUpdate'),
                ]);
            });
        });

        it('should stop a kind it does not know', () => {
            expect(checkRelease(input({kind: 'nightly'}))).toEqual([expect.stringContaining('nightly')]);
        });

        it('should describe problems by name only', () => {
            const problems = checkRelease(input({registeredSecrets: {}, brand: {...BRAND, distribution: {...BRAND.distribution, windows: {signing: {...SIGNING, accountName: ''}}}}}));

            expect(problems.join('\n')).not.toContain(SIGNING.publisherName);
            expect(problems.join('\n')).not.toContain(SIGNING.endpoint);
        });
    });

    describe('onlyReleaseBranches', () => {
        it('should keep the branches that are named release-<major>.<minor> and nothing that only starts like one', () => {
            const branches = ['origin/release-6.5', '  origin/release-10.12', 'origin/release-notes', 'origin/release-6.5-hotfix', 'origin/HEAD -> origin/master', ''];

            expect(onlyReleaseBranches(branches)).toEqual(['origin/release-6.5', 'origin/release-10.12']);
        });
    });

    describe('versionFolderExists', () => {
        const failing = (status) => () => {
            throw Object.assign(new Error('aws failed'), {status});
        };

        it('should say the version is there when the storage lists something under it', () => {
            const run = jest.fn(() => '2027-01-02 10:00:00  100 otalk-desktop-6.5.0-win-x64.msi\n');

            expect(versionFolderExists('bucket/desktop/', '6.5.0', run)).toBe(true);
            expect(run).toHaveBeenCalledWith(['s3', 'ls', 's3://bucket/desktop/6.5.0/']);
        });

        it('should say the version is not there when the listing is empty or the storage finds nothing', () => {
            expect(versionFolderExists('bucket/desktop/', '6.5.0', () => '')).toBe(false);
            expect(versionFolderExists('bucket/desktop/', '6.5.0', failing(1))).toBe(false);
        });

        it('should not guess when the storage could not be asked', () => {
            expect(versionFolderExists('bucket/desktop/', '6.5.0', failing(254))).toBeUndefined();
            expect(versionFolderExists('bucket/desktop/', '6.5.0', failing(undefined))).toBeUndefined();
            expect(versionFolderExists('', '6.5.0', () => 'anything')).toBeUndefined();
        });
    });

    // The workflow that runs the check. It cannot hand the check a list of secret names, only
    // one line per secret, so the lines are compared with the automation list here.
    // A Windows checkout has CRLF line endings (the repository has no .gitattributes), and the
    // tests run on Windows as well. The checks are run on the file with either kind.
    describe.each([
        ['LF', (content) => content.replace(/\r\n/g, '\n')],
        ['CRLF', (content) => content.replace(/\r?\n/g, '\r\n')],
    ])('.github/workflows/otalk-release-preflight.yml with %s line endings', (_, lineEndings) => {
        const workflow = () => lineEndings(fs.readFileSync(PREFLIGHT_WORKFLOW, 'utf8'));

        it('should tell the check whether each secret of either kind of release is registered', () => {
            const flags = [...workflow().matchAll(/^\s*HAS_([A-Z0-9_]+): \$\{\{ secrets\.([A-Z0-9_]+) != '' \}\}\s*$/gm)];
            const expected = [...new Set([...secretsRequiredFor('release', automation), ...secretsRequiredFor('mas', automation)])].sort();

            for (const [, flag, secret] of flags) {
                expect(flag).toBe(secret);
            }
            expect(flags.map(([, , secret]) => secret).sort()).toEqual(expected);
        });

        it('should pass no secret value to the check other than where the release storage is', () => {
            const values = [...workflow().matchAll(/^\s*([A-Z0-9_]+): \$\{\{ secrets\.([A-Z0-9_]+) \}\}\s*$/gm)].map(([, name, secret]) => `${name}=${secret}`);

            expect(values).toEqual(['RELEASE_BUCKET=MM_DESKTOP_RELEASE_BUCKET']);
        });

        it('should run the check of this directory and be started by a call only', () => {
            expect(workflow()).toContain('node brand/src/ci/preflight.js');
            expect(workflow()).toMatch(/^on:\r?\n {2}workflow_call:\r?\n/m);
            expect(workflow()).not.toMatch(/^ {2}(push|pull_request|workflow_dispatch|schedule):/m);
        });
    });
});
