// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The values the server depends on. The rebrand must not change any of them
// (FR-010 to FR-013). The reference values are `retained` in brand/brand.json and
// the table in specs/002-otalk-rebrand/contracts/server-contracts.md.
// When one of these tests fails, the app has stopped keeping a promise to the server.

import fs from 'fs';
import path from 'path';

import {app} from 'electron';

import buildConfig from 'common/config/buildConfig';
import {COOKIE_NAME_AUTH_TOKEN, COOKIE_NAME_CSRF, COOKIE_NAME_USER_ID, MATTERMOST_PROTOCOL} from 'common/constants';
import {CALLS_PLUGIN_ID, CALLS_V2_PLUGIN_ID} from 'common/utils/constants';
import {composeUserAgent} from 'main/utils';

import brand from '../common/brand';

const APP_VERSION = '6.5.0';

// Electron's own default once the app runs under its display name.
const mockElectronDefault = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) O\'talk/6.5.0 Chrome/156.0.8078.149 Electron/45.8.0 Safari/537.36';

// The app as it is after brand/src/main/bootstrap.ts ran: the default User-Agent is the
// one the bootstrap sets from Electron's own.
jest.mock('electron', () => {
    const {withRetainedProductToken} = jest.requireActual('../common/userAgent');
    return {
        app: {
            name: 'O\'talk',
            getVersion: () => '6.5.0',
            get userAgentFallback() {
                return withRetainedProductToken(mockElectronDefault, '6.5.0');
            },
        },
        shell: {},
    };
});

// eslint-disable-next-line @typescript-eslint/no-var-requires
const builderConfig = require('../../../electron-builder.ts');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const apiPackage = require('../../../api-types/package.json');

const repoRoot = path.resolve(__dirname, '../../..');
const read = (file: string) => fs.readFileSync(path.join(repoRoot, file), 'utf8');
const {retained} = brand;

describe('server contracts', () => {
    describe('default User-Agent, sent with the requests the main process makes itself', () => {
        const tokens = () => app.userAgentFallback.split(' ');

        it('should carry the token the server looks for, with the app version', () => {
            expect(tokens()).toContain(`${retained.userAgentToken}/${APP_VERSION}`);
        });

        it('should carry the Electron token', () => {
            expect(tokens().some((token) => token.startsWith('Electron/'))).toBe(true);
        });

        it('should not carry a token named after the app itself, nor an apostrophe', () => {
            const own = tokens().filter((token) => token.startsWith(`${brand.displayName}/`) || token.startsWith(`${brand.fileName}/`));

            expect(own).toEqual([]);
            expect(app.userAgentFallback).not.toContain('\'');
        });

        it('should be the default the upstream app has', () => {
            expect(app.userAgentFallback).toBe(`Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) ${retained.userAgentToken}/${APP_VERSION} Chrome/156.0.8078.149 Electron/45.8.0 Safari/537.36`);
        });
    });

    describe('User-Agent of the server views', () => {
        const tokens = () => composeUserAgent().split(' ');

        it('should carry the token the server web app looks for, with the app version', () => {
            expect(tokens()).toContain(`${retained.userAgentToken}/${APP_VERSION}`);
            expect(tokens().filter((token) => token.startsWith(`${retained.userAgentToken}/`))).toHaveLength(1);
        });

        it('should carry the Electron token', () => {
            expect(tokens().some((token) => token.startsWith('Electron/'))).toBe(true);
        });

        it('should not carry a token named after the app itself', () => {
            const own = tokens().filter((token) => token.startsWith(`${brand.displayName}/`) || token.startsWith(`${brand.fileName}/`));

            expect(own).toEqual([]);
            expect(composeUserAgent()).not.toContain('\'');
        });

        it('should look like the User-Agent of the upstream app', () => {
            expect(composeUserAgent()).toBe(`Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.8078.149 Electron/45.8.0 Safari/537.36 ${retained.userAgentToken}/${APP_VERSION}`);
        });

        it('should carry neither product token in browser mode', () => {
            const browserTokens = composeUserAgent(true).split(' ');

            expect(browserTokens.some((token) => token.startsWith(`${retained.userAgentToken}/`))).toBe(false);
            expect(browserTokens.some((token) => token.startsWith(`${brand.displayName}/`))).toBe(false);
        });
    });

    describe('deep link schemes', () => {
        it('should keep handling the retained scheme inside the app', () => {
            expect(retained.schemes).toEqual([MATTERMOST_PROTOCOL]);
        });

        it('should register the retained scheme and the brand scheme with the operating system', () => {
            const schemes = builderConfig.protocols.flatMap((protocol: {schemes: string[]}) => protocol.schemes);

            expect(schemes).toEqual(expect.arrayContaining([...retained.schemes, 'otalk']));
            expect(schemes.sort()).toEqual([...brand.protocol.schemes].sort());
        });

        it('should show the display name as the name of the protocol', () => {
            expect(builderConfig.protocols.map((protocol: {name: string}) => protocol.name)).toEqual([brand.protocol.name]);
        });

        it('should register every scheme when the app starts', () => {
            expect(read('src/main/app/initialize.ts')).toContain('brandValues.protocol.schemes');
        });

        it('should keep the development scheme the end-to-end tests use', () => {
            expect(read('src/main/app/initialize.ts')).toContain(`'${retained.devScheme}'`);
            expect(read('src/main/app/utils.ts')).toContain(`'${retained.devScheme}'`);
        });

        it('should open links of both schemes without asking', () => {
            expect(buildConfig.allowedProtocols).toEqual(expect.arrayContaining([...retained.schemes, 'otalk']));
        });

        it('should keep the scheme of the internal views', () => {
            expect(read('src/main/app/initialize.ts')).toContain(`{scheme: '${retained.internalProtocol}'`);
        });
    });

    describe('cookies', () => {
        it('should keep the names the server sets', () => {
            expect([COOKIE_NAME_USER_ID, COOKIE_NAME_CSRF, COOKIE_NAME_AUTH_TOKEN]).toEqual(retained.cookies);
        });
    });

    describe('headers', () => {
        it('should keep the header the server reads the pre-auth secret from', () => {
            for (const header of retained.headers) {
                expect(read('src/main/security/preAuthManager.ts')).toContain(`'${header}': server.preAuthSecret`);
            }
        });
    });

    describe('plugin ids', () => {
        it('should keep the ids of the Calls plugins', () => {
            expect(retained.pluginIds).toEqual(expect.arrayContaining([CALLS_PLUGIN_ID, CALLS_V2_PLUGIN_ID]));
        });

        it('should keep the ids the app looks up on the server', () => {
            expect(read('src/main/server/serverInfo.ts')).toContain('\'com.mattermost.nps\'');
            expect(read('src/common/utils/url.ts')).toContain('plugins/com.mattermost.plugin-channel-export/');
            expect(retained.pluginIds).toEqual(expect.arrayContaining(['com.mattermost.nps', 'com.mattermost.plugin-channel-export']));
        });

        it('should list exactly the ids the code uses', () => {
            const used = new Set<string>();
            for (const file of ['src/common/utils/constants.ts', 'src/main/server/serverInfo.ts', 'src/common/utils/url.ts']) {
                for (const match of read(file).matchAll(/com\.mattermost\.[a-z0-9_-]+/g)) {
                    used.add(match[0]);
                }
            }

            expect([...used].sort()).toEqual([...retained.pluginIds].sort());
        });
    });

    describe('public API', () => {
        it('should keep the name of the types package the server web app imports', () => {
            expect(apiPackage.name).toBe(retained.apiPackage);
        });

        it('should keep exposing the API under the name the server web app calls', () => {
            expect(read('src/app/preload/externalAPI.ts')).toContain('contextBridge.exposeInMainWorld(\'desktopAPI\'');
        });
    });
});
