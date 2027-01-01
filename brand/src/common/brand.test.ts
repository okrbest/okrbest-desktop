// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import fs from 'fs';
import path from 'path';

import en from '../../../i18n/en.json';

import brand from './brand';

const UPSTREAM_MSI_UPGRADE_CODE = '{8523DAF0-699D-4CC7-9A65-C5E696A9DE6D}';
const UPSTREAM_PRODUCT_NAME = 'Mattermost';

// The signing values the upstream packaging configuration carries (electron-builder.ts,
// resources/mac/entitlements.mas.plist).
const UPSTREAM_SIGNING_ACCOUNT = 'DesktopAppCodeSigning';
const UPSTREAM_CERTIFICATE_PROFILE = 'mattermost-desktop-app';
const UPSTREAM_TEAM_ID = 'UQ8HT4Q2XM';

const OWN_REPOSITORY_RAW_URL = 'https://raw.githubusercontent.com/okrbest/okrbest-desktop/';

const hostOf = (url: string) => new URL(url).host;

describe('brand/brand.json', () => {
    describe('names', () => {
        it('should use the approved display name', () => {
            expect(brand.displayName).toBe('O\'talk');
        });

        it('should use a file name that is safe for paths and for the MSI install folder', () => {
            expect(brand.fileName).toBe('Otalk');
            expect(brand.fileName).toMatch(/^[-_+0-9a-zA-Z .]+$/);
            expect(brand.fileName).not.toContain('\'');
        });

        it('should use a package name made of lowercase letters, digits and hyphens', () => {
            expect(brand.packageName).toBe('otalk-desktop');
            expect(brand.packageName).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
        });

        it('should use a reverse-domain app id that is not the upstream one', () => {
            expect(brand.appId).toBe('com.okrbest.otalk.Desktop');
            expect(brand.appId).toMatch(/^[A-Za-z][A-Za-z0-9]*(\.[A-Za-z][A-Za-z0-9]*){2,}$/);
            expect(brand.appId.toLowerCase()).not.toContain(UPSTREAM_PRODUCT_NAME.toLowerCase());
        });

        it('should not end the app id with a lowercase .desktop or another generic term', () => {
            // Flathub does not take an id that ends in .desktop, .app or .linux (its check
            // appid-ends-with-lowercase-desktop has no exceptions), and Electron takes a
            // trailing .desktop off the name it builds the window class from.
            expect(brand.appId).not.toMatch(/\.(desktop|app|linux)$/);
        });

        it('should not use the app id of the mobile app', () => {
            // iOS and macOS apps share one bundle id space.
            expect(brand.appId).not.toBe('com.okrbest.otalk');
        });

        it('should describe the package without the upstream product name', () => {
            expect(brand.description).toContain(brand.displayName);
            expect(brand.description).not.toContain(UPSTREAM_PRODUCT_NAME);
        });
    });

    describe('company and package information', () => {
        it('should name the company and give a contact address', () => {
            expect(brand.company.name).toBe('OKR Best Inc');
            expect(brand.company.email).toBe('team@okr.best');
            expect(brand.company.email).toMatch(/^[^@\s]+@[^@\s]+\.[^@\s]+$/);
        });

        it('should point the homepage and the repository at OKR Best', () => {
            expect(brand.homepage).toBe('https://okr.best');
            expect(brand.repository).toBe('https://github.com/okrbest/okrbest-desktop');
        });
    });

    describe('protocol', () => {
        it('should show the display name as the protocol name', () => {
            expect(brand.protocol.name).toBe(brand.displayName);
        });

        it('should register its own scheme', () => {
            expect(brand.protocol.schemes).toContain('otalk');
        });

        it('should keep every retained scheme registered', () => {
            expect(brand.retained.schemes.length).toBeGreaterThan(0);
            for (const scheme of brand.retained.schemes) {
                expect(brand.protocol.schemes).toContain(scheme);
            }
        });
    });

    describe('operating system identifiers', () => {
        it('should read policies from its own registry path', () => {
            expect(brand.windows.policyRegistryPath).toBe('SOFTWARE\\Policies\\Otalk');
            expect(brand.windows.policyRegistryPath).not.toContain(UPSTREAM_PRODUCT_NAME);
        });

        it('should use its own MSI upgrade code', () => {
            expect(brand.windows.msiUpgradeCode).toMatch(/^\{[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}\}$/);
            expect(brand.windows.msiUpgradeCode).not.toBe(UPSTREAM_MSI_UPGRADE_CODE);
        });

        it('should define the window class used by the Linux desktop entry', () => {
            expect(brand.linux.startupWMClass).toMatch(/^\S+$/);
            expect(brand.linux.startupWMClass.toLowerCase()).not.toContain(UPSTREAM_PRODUCT_NAME.toLowerCase());
        });

        it('should give the three macOS usage descriptions without the upstream product name', () => {
            expect(Object.keys(brand.mac.usageDescriptions).sort()).toEqual([
                'NSCameraUsageDescription',
                'NSFocusStatusUsageDescription',
                'NSMicrophoneUsageDescription',
            ]);
            for (const text of Object.values(brand.mac.usageDescriptions)) {
                expect(text.length).toBeGreaterThan(0);
                expect(text).not.toContain(UPSTREAM_PRODUCT_NAME);
            }
            expect(brand.mac.usageDescriptions.NSFocusStatusUsageDescription).toContain(brand.displayName);
        });
    });

    describe('urls', () => {
        it.each([
            'help',
            'reportProblem',
            'upgrade',
            'changelog',
            'linuxUpdate',
        ] as const)('should send the %s link to an OKR Best address over https', (name) => {
            const url = brand.urls[name];
            expect(url).toMatch(/^https:\/\//);
            expect(hostOf(url)).toBe('okr.best');
        });

        it('should check connectivity against the OKR Best server ping endpoint', () => {
            expect(brand.urls.onlineCheck).toBe('https://team.okrbest.com/api/v4/system/ping');
            expect(hostOf(brand.urls.onlineCheck)).not.toContain('mattermost');
        });

        it('should send the Linux release link to the release pages of this repository', () => {
            // The app appends /v<version> to it (src/main/updateNotifier.ts).
            expect(brand.urls.linuxRelease).toBe(`${brand.repository}/releases/tag`);
        });

        it('should read update information from the OKR Best release address', () => {
            expect(brand.urls.updateFeed).toBe('https://releases.okrbest.com/desktop');
            expect(brand.urls.updateFeed).toMatch(/^https:\/\/.*[^/]$/);
            expect(brand.urls.updateFeed.toLowerCase()).not.toContain(UPSTREAM_PRODUCT_NAME.toLowerCase());
        });

        it('should send Mac App Store updates to the store page once the app is registered there', () => {
            expect(brand.urls.macAppStoreUpdate).toMatch(/^$|^macappstore:\/\/apps\.apple\.com\/app\/id\d+$/);
        });

        it.each([
            'academy',
            'windowsStoreUpdate',
        ] as const)('should leave the %s address empty', (name) => {
            expect(brand.urls[name]).toBe('');
        });

        it('should turn update notifications on', () => {
            expect(brand.features.updateNotifications).toBe(true);
        });
    });

    describe('distribution', () => {
        const signing = () => brand.distribution.windows.signing;

        it('should fill the four Windows signing values together or leave all of them empty', () => {
            const values = [signing().accountName, signing().certificateProfileName, signing().endpoint, signing().publisherName];
            for (const value of values) {
                expect(typeof value).toBe('string');
            }
            expect([0, values.length]).toContain(values.filter((value) => value !== '').length);
        });

        it('should point the signing endpoint at the Azure code signing service once it is set', () => {
            expect(signing().endpoint).toMatch(/^$|^https:\/\/[a-z0-9-]+\.codesigning\.azure\.net$/);
        });

        it('should never sign as the upstream publisher or with the upstream account', () => {
            expect(signing().publisherName).not.toContain(UPSTREAM_PRODUCT_NAME);
            expect(signing().accountName).not.toBe(UPSTREAM_SIGNING_ACCOUNT);
            expect(signing().certificateProfileName).not.toBe(UPSTREAM_CERTIFICATE_PROFILE);
        });

        it('should use an Apple team id of its own once it is set', () => {
            expect(brand.distribution.apple.teamId).toMatch(/^$|^[A-Z0-9]{10}$/);
            expect(brand.distribution.apple.teamId).not.toBe(UPSTREAM_TEAM_ID);
        });

        it('should name the sender of release notifications without the upstream product name', () => {
            const {username} = brand.distribution.notifications;
            expect(username.length).toBeGreaterThan(0);
            expect(username.toLowerCase()).not.toContain(UPSTREAM_PRODUCT_NAME.toLowerCase());
        });

        it('should take the notification icon from an address OKR Best owns', () => {
            const {iconUrl} = brand.distribution.notifications;
            expect(iconUrl).toMatch(/^https:\/\//);

            // Either a public file of this repository or a host under an OKR Best domain.
            const ownRepositoryFile = iconUrl.startsWith(OWN_REPOSITORY_RAW_URL);
            const ownHost = (/(^|\.)(okr\.best|okrbest\.com)$/).test(hostOf(iconUrl));
            expect(ownRepositoryFile || ownHost).toBe(true);
        });

        it('should point the notification icon at a file that exists when it is a file of this repository', () => {
            const {iconUrl} = brand.distribution.notifications;
            const file = iconUrl.startsWith(OWN_REPOSITORY_RAW_URL) ? iconUrl.slice(OWN_REPOSITORY_RAW_URL.length).replace(/^[^/]+\//, '') : 'brand/brand.json';
            expect(fs.existsSync(path.resolve(__dirname, '../../..', file))).toBe(true);
        });

        it('should read end-to-end reports from an address that is not an upstream one once it is set', () => {
            const {reportsUrl} = brand.distribution.e2e;
            expect(reportsUrl).toMatch(/^$|^https:\/\/.*[^/]$/);
            expect(reportsUrl.toLowerCase()).not.toContain(UPSTREAM_PRODUCT_NAME.toLowerCase());
        });

        it('should review documentation in a repository that is not an upstream one once it is set', () => {
            const {repository} = brand.distribution.docs;
            expect(repository).toMatch(/^$|^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/);
            expect(repository.toLowerCase()).not.toMatch(/^mattermost\//);
        });
    });

    describe('server', () => {
        it('should treat the upstream and the OKR Best default site names as defaults', () => {
            expect(brand.server.defaultSiteNames).toEqual(expect.arrayContaining([UPSTREAM_PRODUCT_NAME, brand.displayName]));
        });
    });

    describe('messages', () => {
        const catalog = en as Record<string, {defaultMessage: string}>;

        it('should replace the upstream product name', () => {
            expect(brand.messages.productToken).toBe(UPSTREAM_PRODUCT_NAME);
        });

        it('should list the twelve messages that name the product', () => {
            expect(brand.messages.keys).toHaveLength(12);
            expect(new Set(brand.messages.keys).size).toBe(12);
        });

        it('should only list keys whose English message contains the product name', () => {
            for (const key of brand.messages.keys) {
                expect(catalog[key]).toBeDefined();
                expect(catalog[key].defaultMessage).toContain(brand.messages.productToken);
            }
        });
    });

    describe('retained server contracts', () => {
        it('should record the values the server depends on', () => {
            expect(brand.retained).toEqual({
                userAgentToken: 'Mattermost',
                schemes: ['mattermost'],
                devScheme: 'mattermost-dev',
                cookies: ['MMUSERID', 'MMCSRF', 'MMAUTHTOKEN'],
                headers: ['X-Mattermost-Preauth-Secret'],
                pluginIds: [
                    'com.mattermost.calls',
                    'com.mattermost.calls_v2',
                    'com.mattermost.nps',
                    'com.mattermost.plugin-channel-export',
                ],
                apiPackage: '@mattermost/desktop-api',
                internalProtocol: 'mattermost-desktop',
            });
        });
    });
});
