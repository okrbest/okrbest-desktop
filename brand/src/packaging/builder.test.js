// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

const pkg = require('../../../package.json');

const BUILDER_CONFIG = '../../../electron-builder.ts';

function sampleConfig() {
    return {
        appId: 'Upstream.App',
        directories: {buildResources: 'src/assets', output: 'release'},
        extraMetadata: {main: 'index.js'},
        files: ['!node_modules/**/*', {from: 'dist', to: '.', filter: '**/*'}],
        asarUnpack: ['./node_modules/registry-js/build/Release/**/*.node'],
        protocols: [{name: 'Upstream', schemes: ['upstream']}],
        deb: {synopsis: 'Upstream App', depends: ['libnotify4']},
        linux: {
            appId: 'com.Upstream.App',
            executableName: 'com.Upstream.App',
            target: ['deb'],
            desktop: {entry: {StartupWMClass: 'com.Upstream.App'}},
            extraFiles: [{filter: ['LICENSE.txt', 'NOTICE.txt']}],
        },
        mac: {
            target: ['zip', 'dmg'],
            extraResources: [{filter: ['LICENSE.txt', 'NOTICE.txt']}],
            extendInfo: {LSFileQuarantineEnabled: true},
        },
        mas: {
            entitlements: './resources/mac/entitlements.mas.plist',
            extendInfo: {ITSAppUsesNonExemptEncryption: false},
        },
        masDev: {provisioningProfile: './dev.provisionprofile'},
        dmg: {background: 'src/assets/osx/DMG_BG.png'},
        win: {
            target: ['zip', 'msi'],
            extraFiles: [{filter: ['LICENSE.txt', 'NOTICE.txt']}, {from: 'resources/windows/gpo', to: 'gpo'}],
        },
        msi: {upgradeCode: '{00000000-0000-0000-0000-000000000000}', perMachine: true},
    };
}

describe('brand/src/packaging/builder', () => {
    describe('applyBrand', () => {
        const {applyBrand} = require('./builder');

        it('should leave the blocks that have nothing to do with the brand as they are', () => {
            const branded = applyBrand(sampleConfig(), pkg);

            expect(branded.files).toEqual(sampleConfig().files);
            expect(branded.asarUnpack).toEqual(sampleConfig().asarUnpack);
            expect(branded.mas.extendInfo).toEqual(sampleConfig().mas.extendInfo);
            expect(branded.masDev).toEqual(sampleConfig().masDev);
            expect(branded.directories).toEqual(sampleConfig().directories);
        });

        it('should not change the configuration object it was given', () => {
            const config = sampleConfig();

            applyBrand(config, pkg);

            expect(config).toEqual(sampleConfig());
        });
    });

    describe('electron-builder.ts', () => {
        const originalEnv = process.env;

        afterEach(() => {
            process.env = originalEnv;
            jest.dontMock('./builder');
        });

        function loadWithSpy() {
            let exported;
            const applyBrand = jest.fn(() => ({branded: true}));
            jest.isolateModules(() => {
                jest.doMock('./builder', () => ({applyBrand}));
                exported = require(BUILDER_CONFIG);
            });
            return {exported, applyBrand};
        }

        it('should export what applyBrand returns for the upstream configuration and package.json', () => {
            const {exported, applyBrand} = loadWithSpy();

            expect(applyBrand).toHaveBeenCalledTimes(1);
            expect(exported).toBe(applyBrand.mock.results[0].value);

            const [config, packageJson] = applyBrand.mock.calls[0];
            expect(config.directories.output).toBe('release');
            expect(config.afterPack).toBe('scripts/afterpack.js');
            expect(packageJson.version).toBe(pkg.version);
        });

        it('should apply the brand after the upstream environment switches', () => {
            process.env = {...originalEnv, CI_MAC_ZIP_ONLY: 'true'};

            const {applyBrand} = loadWithSpy();

            const [config] = applyBrand.mock.calls[0];
            expect(config.mac.target).toEqual(['zip']);
        });
    });

    // Signing values come from the brand definition and nowhere else (FR-001, FR-025).
    // electron-builder.ts still carries the upstream account, and it only adds the
    // signing options when AZURE_CLIENT_ID is set, which is why these load it again.
    describe('signing', () => {
        const originalEnv = process.env;
        const actualBrand = jest.requireActual('../../brand.json');
        const UPSTREAM_SIGNING_VALUES = ['mattermost-desktop-app', 'DesktopAppCodeSigning', 'Mattermost, Inc.'];
        const SIGNING = {
            accountName: 'OtalkSigningAccount',
            certificateProfileName: 'otalk-desktop',
            endpoint: 'https://krc.codesigning.azure.net',
            publisherName: 'CN="OKR Best Inc", O="OKR Best Inc", C=KR',
        };

        afterEach(() => {
            process.env = originalEnv;
            jest.dontMock('../../brand.json');
            jest.dontMock('./signingGuard');
            jest.dontMock('./masEntitlements');
            jest.dontMock('../../../scripts/beforepack.js');

            // The hook loads the upstream script when it runs, which is after the isolated load
            // is over. Without this the next test would get the mock the previous one created.
            jest.resetModules();
        });

        function load({azure, signing}) {
            const env = {...originalEnv};
            delete env.AZURE_CLIENT_ID;
            if (azure) {
                env.AZURE_CLIENT_ID = 'client-id';
            }
            process.env = env;

            let config;
            jest.isolateModules(() => {
                jest.doMock('../../brand.json', () => ({
                    ...actualBrand,
                    distribution: {...actualBrand.distribution, windows: {signing}},
                }));
                config = require(BUILDER_CONFIG);
            });
            return config;
        }

        const empty = {accountName: '', certificateProfileName: '', endpoint: '', publisherName: ''};

        it('should not sign when the signing environment is not there', () => {
            expect(load({azure: false, signing: SIGNING}).win.azureSignOptions).toBeFalsy();
            expect(load({azure: false, signing: empty}).win.azureSignOptions).toBeFalsy();
        });

        it('should sign with the values of the brand definition when the signing environment is there', () => {
            expect(load({azure: true, signing: SIGNING}).win.azureSignOptions).toEqual({
                codeSigningAccountName: SIGNING.accountName,
                certificateProfileName: SIGNING.certificateProfileName,
                endpoint: SIGNING.endpoint,
                publisherName: SIGNING.publisherName,
            });
        });

        it('should stop and name the empty values when the signing environment is there but the brand values are not', () => {
            expect(() => load({azure: true, signing: empty})).toThrow(/distribution\.windows\.signing\.accountName.*certificateProfileName.*endpoint.*publisherName/s);
            expect(() => load({azure: true, signing: {...SIGNING, endpoint: ''}})).toThrow(/distribution\.windows\.signing\.endpoint/);
        });

        it('should never carry the upstream signing values', () => {
            for (const config of [load({azure: true, signing: SIGNING}), load({azure: false, signing: SIGNING}), load({azure: false, signing: empty})]) {
                const text = JSON.stringify(config.win);
                for (const value of UPSTREAM_SIGNING_VALUES) {
                    expect(text).not.toContain(value);
                }
            }
        });

        describe('the Mac App Store entitlements', () => {
            it('should sign the store build with the copy made for the brand, not with the upstream file', () => {
                const {applyBrand} = require('./builder');

                const branded = applyBrand(sampleConfig(), pkg);

                // Outside dist/, which is packed into the app as a whole.
                expect(branded.mas.entitlements).toBe('release/brand/entitlements.mas.plist');
                expect(branded.mas).toEqual({...sampleConfig().mas, entitlements: 'release/brand/entitlements.mas.plist'});
            });
        });

        describe('beforePack', () => {
            function loadHook() {
                const calls = [];
                const guard = {assertSigningValues: jest.fn(() => calls.push('guard'))};
                const entitlements = {writeMasEntitlements: jest.fn(() => calls.push('entitlements'))};
                const upstream = jest.fn(async () => calls.push('upstream'));
                let beforePack;
                jest.isolateModules(() => {
                    jest.doMock('./signingGuard', () => guard);
                    jest.doMock('./masEntitlements', () => entitlements);
                    jest.doMock('../../../scripts/beforepack.js', () => ({default: upstream}));
                    ({beforePack} = require('./builder').applyBrand({...sampleConfig(), beforePack: 'scripts/beforepack.js'}, pkg));
                });
                return {beforePack, guard, entitlements, upstream, calls};
            }

            const context = {electronPlatformName: 'linux', outDir: 'release', packager: {projectDir: '.', appInfo: {version: '1.0.0'}}};

            it('should check the signing values before it runs the upstream hook', async () => {
                const {beforePack, guard, upstream, calls} = loadHook();

                await beforePack(context);

                expect(guard.assertSigningValues).toHaveBeenCalledWith(context);
                expect(upstream).toHaveBeenCalledWith(context);
                expect(calls).toEqual(['guard', 'upstream']);
            });

            it('should make the store entitlements for a store build, from the upstream file and the brand values', async () => {
                const brand = require('../../brand.json');
                const {beforePack, entitlements, calls} = loadHook();

                await beforePack({...context, electronPlatformName: 'mas'});

                expect(entitlements.writeMasEntitlements).toHaveBeenCalledTimes(1);
                const [{source, destination, teamId, appId}] = entitlements.writeMasEntitlements.mock.calls[0];
                expect(source.replace(/\\/g, '/')).toMatch(/\/resources\/mac\/entitlements\.mas\.plist$/);
                expect(destination.replace(/\\/g, '/')).toMatch(/\/release\/brand\/entitlements\.mas\.plist$/);
                expect(teamId).toBe(brand.distribution.apple.teamId);
                expect(appId).toBe(brand.appId);
                expect(calls).toEqual(['guard', 'entitlements', 'upstream']);
            });

            it.each(['darwin', 'win32', 'linux'])('should not make store entitlements for a %s build', async (electronPlatformName) => {
                const {beforePack, entitlements} = loadHook();

                await beforePack({...context, electronPlatformName});

                expect(entitlements.writeMasEntitlements).not.toHaveBeenCalled();
            });

            it('should not run the upstream hook when a signing value is missing', async () => {
                const {beforePack, guard, upstream} = loadHook();
                guard.assertSigningValues.mockImplementation(() => {
                    throw new Error('AZURE_CLIENT_SECRET is missing');
                });

                await expect(beforePack(context)).rejects.toThrow('AZURE_CLIENT_SECRET is missing');
                expect(upstream).not.toHaveBeenCalled();
            });
        });
    });

    // The assertions below read the configuration electron-builder really gets.
    // The expected values are the ones in specs/002-otalk-rebrand/contracts/os-identity.md.
    describe('the branded configuration', () => {
        const brand = require('../../brand.json');
        const config = require(BUILDER_CONFIG);

        const listsLicenseFiles = (entries) => entries.some((entry) => {
            return Array.isArray(entry.filter) && entry.filter.includes('LICENSE.txt') && entry.filter.includes('NOTICE.txt');
        });

        describe('names', () => {
            it('should package under the file name, in the config and in the packaged package.json', () => {
                expect(config.productName).toBe(brand.fileName);
                expect(config.extraMetadata.productName).toBe(brand.fileName);
            });

            it('should name the package and its artifacts after the package name', () => {
                expect(config.extraMetadata.name).toBe(brand.packageName);
            });

            it('should keep the entry point the upstream configuration set', () => {
                expect(config.extraMetadata.main).toBe('index.js');
            });

            it('should give the author as an object so that the vendor and the maintainer are filled in', () => {
                expect(config.extraMetadata.author).toEqual({name: brand.company.name, email: brand.company.email});
            });

            it('should describe the package with the brand values', () => {
                expect(config.extraMetadata.homepage).toBe(brand.homepage);
                expect(config.extraMetadata.description).toBe(brand.description);
                expect(config.extraMetadata.repository).toEqual({type: 'git', url: brand.repository});
            });

            it('should show the display name where the operating system has a display-only field', () => {
                expect(config.mac.extendInfo.CFBundleDisplayName).toBe(brand.displayName);
                expect(config.linux.desktop.entry.Name).toBe(brand.displayName);
                expect(config.msi.shortcutName).toBe(brand.displayName);
            });

            it('should keep the macOS bundle name equal to the file name', () => {
                expect(config.mac.extendInfo.CFBundleName).toBe(brand.fileName);
            });

            it('should not show the upstream product name in the synopsis or the copyright', () => {
                expect(config.deb.synopsis).toContain(brand.displayName);
                expect(config.deb.synopsis).not.toContain('Mattermost');
                expect(config.copyright).toContain(brand.company.name);
                expect(config.copyright).not.toContain('Mattermost');
            });

            it('should keep the upstream settings of the blocks it adds names to', () => {
                expect(config.mac.extendInfo.LSFileQuarantineEnabled).toBe(true);
                expect(config.msi.perMachine).toBe(true);
                expect(config.deb.depends).toEqual(['libnotify4', 'libxtst6', 'libnss3']);
                expect(config.linux.category).toBe('Network;InstantMessaging');
            });
        });

        describe('paths', () => {
            it('should keep the apostrophe out of every value that becomes a file name', () => {
                expect(config.productName).not.toContain('\'');
                expect(config.extraMetadata.name).not.toContain('\'');
                expect(config.linux.executableName).not.toContain('\'');
                expect(config.artifactName).not.toContain('\'');
                expect(config.deb.artifactName).not.toContain('\'');
            });
        });

        describe('assets', () => {
            const fs = require('fs');
            const path = require('path');

            const repoRoot = path.resolve(__dirname, '../../..');
            const exists = (file) => fs.existsSync(path.join(repoRoot, file));

            it('should take the app icons and the disk image background from brand/assets', () => {
                expect(config.mac.icon).toBe('brand/assets/icon.icns');
                expect(config.win.icon).toBe('brand/assets/icon.ico');
                expect(config.linux.icon).toBe('brand/assets/linux/app_icon.png');
                expect(config.dmg.background).toBe('brand/assets/osx/DMG_BG.png');
            });

            it('should point at files that exist', () => {
                for (const file of [config.mac.icon, config.win.icon, config.linux.icon, config.dmg.background]) {
                    expect(exists(file)).toBe(true);
                }
            });

            it('should keep the upstream build resources directory', () => {
                expect(config.directories.buildResources).toBe('src/assets');
            });

            it('should ship the Linux helper files of the brand, not the upstream ones', () => {
                const sources = config.linux.extraFiles.map((entry) => entry.from).filter(Boolean);

                expect(sources).toContain('brand/assets/linux');
                expect(sources).not.toContain('src/assets/linux');
                expect(config.linux.extraFiles).toContainEqual({
                    from: 'brand/assets/linux',
                    filter: ['create_desktop_file.sh', 'app_icon.png', 'README.md'],
                });
                for (const file of ['create_desktop_file.sh', 'app_icon.png', 'README.md']) {
                    expect(exists(`brand/assets/linux/${file}`)).toBe(true);
                }
            });
        });

        describe('license notices', () => {
            it('should still ship LICENSE.txt and NOTICE.txt on the three operating systems', () => {
                expect(listsLicenseFiles(config.linux.extraFiles)).toBe(true);
                expect(listsLicenseFiles(config.mac.extraResources)).toBe(true);
                expect(listsLicenseFiles(config.win.extraFiles)).toBe(true);
            });

            it('should ship the notice of the changed upstream files next to them', () => {
                // Apache-2.0 section 4(b): the changed files carry a notice. It is kept in one file.
                const shipsChangeNotice = (entries) => entries.some((entry) => {
                    return entry.from === 'brand' && !entry.to && Array.isArray(entry.filter) && entry.filter.length === 1 && entry.filter[0] === 'UPSTREAM-CHANGES.md';
                });

                expect(shipsChangeNotice(config.linux.extraFiles)).toBe(true);
                expect(shipsChangeNotice(config.mac.extraResources)).toBe(true);
                expect(shipsChangeNotice(config.win.extraFiles)).toBe(true);
            });
        });
    });
});
