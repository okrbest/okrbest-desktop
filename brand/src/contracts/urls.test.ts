// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Where the app sends the user and what it requests on its own (FR-017 to FR-019).
// The app must not make requests to addresses owned by Mattermost, so every
// default address comes from the brand definition.

import fs from 'fs';
import path from 'path';

import buildConfig from 'common/config/buildConfig';
import * as constants from 'common/constants';

import brand from '../common/brand';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const builderConfig = require('../../../electron-builder.ts');

const repoRoot = path.resolve(__dirname, '../../..');
const read = (file: string) => fs.readFileSync(path.join(repoRoot, file), 'utf8');
const {urls} = brand;

describe('addresses', () => {
    describe('src/common/constants.ts', () => {
        it('should check connectivity against the OKR Best server', () => {
            expect(constants.IS_ONLINE_ENDPOINT).toBe(urls.onlineCheck);
        });

        it('should send the help links to the brand addresses', () => {
            expect(constants.DEFAULT_HELP_LINK).toBe(urls.help);
            expect(constants.DEFAULT_UPGRADE_LINK).toBe(urls.upgrade);
            expect(constants.DEFAULT_CHANGELOG_LINK).toBe(urls.changelog);
        });

        it('should send both kinds of problem reports to the brand address', () => {
            expect(constants.DEFAULT_TE_REPORT_PROBLEM_LINK).toBe(urls.reportProblem);
            expect(constants.DEFAULT_EE_REPORT_PROBLEM_LINK).toBe(urls.reportProblem);
        });

        it('should have no Academy link', () => {
            expect(constants.DEFAULT_ACADEMY_LINK).toBe(urls.academy);
            expect(constants.DEFAULT_ACADEMY_LINK).toBe('');
        });
    });

    describe('src/common/config/buildConfig.ts', () => {
        it('should use the brand addresses for the help menu', () => {
            expect(buildConfig.helpLink).toBe(urls.help);
            expect(buildConfig.academyLink).toBe(urls.academy);
            expect(buildConfig.upgradeLink).toBe(urls.upgrade);
        });

        it('should keep update notifications as the brand definition says', () => {
            expect(buildConfig.enableUpdateNotifications).toBe(brand.features.updateNotifications);
            expect(buildConfig.enableUpdateNotifications).toBe(true);
        });

        it('should read update information from the release address of the brand definition', () => {
            expect(buildConfig.updateNotificationURL).toBe(urls.updateFeed);
            expect(buildConfig.updateNotificationURL).toBe('https://releases.okrbest.com/desktop');
        });

        it('should take the Mac App Store page from the brand definition and have no Windows store page', () => {
            expect(buildConfig.macAppStoreUpdateURL).toBe(urls.macAppStoreUpdate);
            expect(buildConfig.windowsStoreUpdateURL).toBe(urls.windowsStoreUpdate);
            expect(buildConfig.windowsStoreUpdateURL).toBe('');
        });

        it('should use the brand addresses for the Linux update pages', () => {
            expect(buildConfig.linuxUpdateURL).toBe(urls.linuxUpdate);
            expect(buildConfig.linuxGitHubReleaseURL).toBe(urls.linuxRelease);
        });
    });

    describe('hosts', () => {
        // Every string the two modules export that parses as an address with a host.
        const hostsOf = (values: unknown[]) => values.
            filter((value): value is string => typeof value === 'string' && (/^[a-z][a-z0-9+.-]*:\/\//i).test(value)).
            map((value) => new URL(value).host);

        it('should not point any default address at a host owned by Mattermost', () => {
            const hosts = hostsOf([...Object.values(constants), ...Object.values(buildConfig)]);

            expect(hosts.length).toBeGreaterThan(5);
            expect(hosts.filter((host) => host.includes('mattermost'))).toEqual([]);
        });

        it('should not keep an address of a Mattermost store page or release server in the two modules', () => {
            for (const file of ['src/common/constants.ts', 'src/common/config/buildConfig.ts']) {
                const withoutComments = read(file).split('\n').filter((line) => !line.trim().startsWith('//') && !line.trim().startsWith('*')).join('\n');

                expect(withoutComments).not.toMatch(/https?:\/\/[^'"\s]*mattermost/i);
                expect(withoutComments).not.toMatch(/macappstore:|ms-windows-store:/);
            }
        });
    });

    describe('update file name', () => {
        it('should build the name of the installer from the package name', () => {
            const source = read('src/main/updateNotifier.ts');

            // eslint-disable-next-line no-template-curly-in-string
            expect(source).toContain('`${brandValues.packageName}-${version}-${platformName}-${archName}.${fileExt}`');

            // eslint-disable-next-line no-template-curly-in-string
            expect(source).not.toContain('mattermost-desktop-${version}');
        });
    });

    describe('macOS usage descriptions', () => {
        it('should explain each permission in the words of the brand definition', () => {
            for (const [key, text] of Object.entries(brand.mac.usageDescriptions)) {
                expect(builderConfig.mac.extendInfo[key]).toBe(text);
            }
        });

        it('should not name the upstream product in any usage description', () => {
            const descriptions = Object.entries(builderConfig.mac.extendInfo).
                filter(([key]) => key.endsWith('UsageDescription')).
                map(([, text]) => text as string);

            expect(descriptions.length).toBeGreaterThanOrEqual(3);
            expect(descriptions.filter((text) => text.includes('Mattermost'))).toEqual([]);
        });
    });
});
