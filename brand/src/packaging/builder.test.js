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
            expect(branded.mas).toEqual(sampleConfig().mas);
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
