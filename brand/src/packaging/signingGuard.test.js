// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The signing guard (specs/003-otalk-distribution/research.md R5). The upstream
// configuration packages without signing when a signing value is missing. In the
// workflows that publish what users install, that has to stop the build.

const {missingSigningValues, signingWorkflowNames, assertSigningValues} = require('./signingGuard');

const SIGNING_WORKFLOWS = ['release', 'release-mas', 'nightly-builds', 'nightly-main', 'nightly-rainforest'];

const BRAND = {
    distribution: {
        windows: {signing: {accountName: 'Account', certificateProfileName: 'profile', endpoint: 'https://krc.codesigning.azure.net', publisherName: 'CN="OKR Best Inc"'}},
        apple: {teamId: 'ABCDE12345'},
    },
    urls: {macAppStoreUpdate: 'macappstore://apps.apple.com/app/id1234567890'},
};

const ENV = {
    AZURE_CLIENT_ID: 'id',
    AZURE_CLIENT_SECRET: 'secret',
    AZURE_TENANT_ID: 'tenant',
    CSC_LINK: 'certificate',
    CSC_KEY_PASSWORD: 'password',
    APPLE_API_KEY_ID: 'key-id',
    APPLE_API_ISSUER: 'issuer',
    APPLE_API_KEY: './key.p8',
};

const FILES = ['./key.p8', 'mac.provisionprofile', 'mas.provisionprofile'];

function input(overrides = {}) {
    return {
        target: 'win32',
        workflowName: 'release',
        env: ENV,
        hasContent: (file) => FILES.includes(file),
        brand: BRAND,
        signingWorkflows: SIGNING_WORKFLOWS,
        ...overrides,
    };
}

const without = (object, ...keys) => Object.fromEntries(Object.entries(object).filter(([key]) => !keys.includes(key)));

describe('brand/src/packaging/signingGuard', () => {
    describe('missingSigningValues', () => {
        it.each(['win32', 'darwin', 'mas', 'linux'])('should find nothing missing for %s when everything is there', (target) => {
            expect(missingSigningValues(input({target}))).toEqual([]);
        });

        it.each([
            ['a local build', undefined],
            ['the pull request checks', 'ci'],
            ['the signed test build of a pull request', 'build-for-pr'],
        ])('should let %s through with nothing set', (_, workflowName) => {
            for (const target of ['win32', 'darwin', 'mas', 'linux']) {
                expect(missingSigningValues(input({target, workflowName, env: {}, hasContent: () => false, brand: {distribution: {windows: {signing: {}}, apple: {}}, urls: {}}}))).toEqual([]);
            }
        });

        it.each(SIGNING_WORKFLOWS)('should check the %s workflow', (workflowName) => {
            expect(missingSigningValues(input({workflowName, env: {}}))).not.toEqual([]);
        });

        it('should name the Azure value that is missing on Windows', () => {
            expect(missingSigningValues(input({env: without(ENV, 'AZURE_CLIENT_SECRET')}))).toEqual(['AZURE_CLIENT_SECRET']);
        });

        it('should treat a value that is set but empty as missing', () => {
            // An unregistered secret reaches the build as an empty string.
            expect(missingSigningValues(input({env: {...ENV, AZURE_TENANT_ID: ''}}))).toEqual(['AZURE_TENANT_ID']);
        });

        it('should name the brand values that are empty on Windows', () => {
            const brand = {...BRAND, distribution: {...BRAND.distribution, windows: {signing: {...BRAND.distribution.windows.signing, accountName: '', publisherName: ''}}}};

            expect(missingSigningValues(input({brand}))).toEqual([
                'distribution.windows.signing.accountName',
                'distribution.windows.signing.publisherName',
            ]);
        });

        it('should name what is missing on macOS, including a key file or profile that is empty', () => {
            const result = missingSigningValues(input({
                target: 'darwin',
                env: without(ENV, 'CSC_KEY_PASSWORD', 'APPLE_API_ISSUER'),
                hasContent: (file) => file === 'mas.provisionprofile',
            }));

            expect(result).toEqual(['CSC_KEY_PASSWORD', 'APPLE_API_ISSUER', 'APPLE_API_KEY (key file)', 'mac.provisionprofile']);
        });

        it('should not ask for Windows or store values on macOS', () => {
            expect(missingSigningValues(input({target: 'darwin', env: without(ENV, 'AZURE_CLIENT_ID', 'AZURE_CLIENT_SECRET', 'AZURE_TENANT_ID'), brand: {distribution: {windows: {signing: {}}, apple: {teamId: ''}}, urls: {macAppStoreUpdate: ''}}}))).toEqual([]);
        });

        it('should name what is missing for the Mac App Store', () => {
            const result = missingSigningValues(input({
                target: 'mas',
                env: without(ENV, 'CSC_LINK'),
                hasContent: () => false,
                brand: {...BRAND, distribution: {...BRAND.distribution, apple: {teamId: ''}}, urls: {macAppStoreUpdate: ''}},
            }));

            expect(result).toEqual(['CSC_LINK', 'mas.provisionprofile', 'distribution.apple.teamId', 'urls.macAppStoreUpdate']);
        });

        it('should ask for nothing on Linux', () => {
            expect(missingSigningValues(input({target: 'linux', env: {}, hasContent: () => false}))).toEqual([]);
        });

        it('should return names only, never a value', () => {
            const env = {...ENV, AZURE_CLIENT_ID: 'the-client-id', AZURE_CLIENT_SECRET: '', CSC_LINK: 'the-certificate'};

            const result = missingSigningValues(input({env}));

            expect(result).toEqual(['AZURE_CLIENT_SECRET']);
            expect(result.join(' ')).not.toContain('the-client-id');
        });
    });

    describe('signingWorkflowNames', () => {
        it('should read the names from the automation list', () => {
            const names = signingWorkflowNames({workflows: [{name: 'release', requiresSigning: true}, {name: 'ci', requiresSigning: false}]});

            expect(names).toEqual(['release']);
        });

        it('should name the five workflows of this repository', () => {
            expect(signingWorkflowNames().sort()).toEqual([...SIGNING_WORKFLOWS].sort());
        });
    });

    describe('assertSigningValues', () => {
        const originalEnv = process.env;

        afterEach(() => {
            process.env = originalEnv;
        });

        it('should pass outside a signing workflow', () => {
            process.env = without(originalEnv, 'GITHUB_WORKFLOW');

            expect(() => assertSigningValues({electronPlatformName: 'win32', packager: {projectDir: '.'}})).not.toThrow();
        });

        it('should stop a signing workflow and name what is missing', () => {
            process.env = {...without(originalEnv, 'AZURE_CLIENT_ID', 'AZURE_CLIENT_SECRET', 'AZURE_TENANT_ID'), GITHUB_WORKFLOW: 'release'};

            expect(() => assertSigningValues({electronPlatformName: 'win32', packager: {projectDir: '.'}})).toThrow(/release.*AZURE_CLIENT_ID.*AZURE_CLIENT_SECRET.*AZURE_TENANT_ID/s);
        });
    });
});
