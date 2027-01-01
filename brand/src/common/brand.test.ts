// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import en from '../../../i18n/en.json';

import brand from './brand';

const UPSTREAM_MSI_UPGRADE_CODE = '{8523DAF0-699D-4CC7-9A65-C5E696A9DE6D}';
const UPSTREAM_PRODUCT_NAME = 'Mattermost';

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
            'linuxRelease',
        ] as const)('should send the %s link to an OKR Best address over https', (name) => {
            const url = brand.urls[name];
            expect(url).toMatch(/^https:\/\//);
            expect(hostOf(url)).toBe('okr.best');
        });

        it('should check connectivity against the OKR Best server ping endpoint', () => {
            expect(brand.urls.onlineCheck).toBe('https://team.okrbest.com/api/v4/system/ping');
            expect(hostOf(brand.urls.onlineCheck)).not.toContain('mattermost');
        });

        it.each([
            'academy',
            'updateFeed',
            'macAppStoreUpdate',
            'windowsStoreUpdate',
        ] as const)('should leave the %s address empty', (name) => {
            expect(brand.urls[name]).toBe('');
        });

        it('should keep update notifications off in this phase', () => {
            expect(brand.features.updateNotifications).toBe(false);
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
