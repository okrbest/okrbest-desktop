// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// A link of the brand scheme has to end up exactly where a link of the retained
// scheme ends up (FR-011). The two places where a link enters the app are the
// command line parser and getDeeplinkingURL, which also receives the links macOS
// delivers through the open-url event.

import parse from 'main/ParseArgs';

jest.mock('electron', () => ({
    app: {
        name: 'O\'talk',
        getVersion: () => '6.5.0',
        getPath: () => '/path/to/data',
        getAppPath: () => '/path/to/app',
        relaunch: jest.fn(),
        exit: jest.fn(),
    },
    nativeImage: {
        createFromPath: jest.fn(),
    },
    dialog: {
        showOpenDialogSync: jest.fn(),
        showMessageBoxSync: jest.fn(),
    },
    screen: {
        getAllDisplays: jest.fn(),
    },
    session: {
        defaultSession: {},
    },
}));

jest.mock('electron-is-dev', () => false);

jest.mock('common/config', () => ({
    setServers: jest.fn(),
}));
jest.mock('common/JsonFileManager');
jest.mock('main/updateNotifier', () => ({}));
jest.mock('main/constants', () => ({
    updatePaths: jest.fn(),
    secureStoragePath: '/path/to/secure',
}));
jest.mock('main/i18nManager', () => ({
    localizeMessage: jest.fn(),
}));
jest.mock('app/menus', () => ({
    refreshMenu: jest.fn(),
}));
jest.mock('app/views/webContentsManager', () => ({
    on: jest.fn(),
}));
jest.mock('app/mainWindow/mainWindow', () => ({
    get: jest.fn(),
    getSize: jest.fn(),
    on: jest.fn(),
}));
jest.mock('app/mainWindow/modals/messageModal', () => ({
    __esModule: true,
    default: {
        showMessageModal: jest.fn(),
        showErrorModal: jest.fn(),
    },
}));
jest.mock('app/tabs/tabManager', () => ({
    focusCurrentTab: jest.fn(),
}));
jest.mock('app/navigationManager', () => ({
    openLinkInPrimaryTab: jest.fn(),
}));
jest.mock('main/app/initialize', () => ({
    mainProtocol: 'mattermost',
}));
jest.mock('common/servers/MattermostServer', () => ({
    MattermostServer: jest.fn(),
}));
jest.mock('common/servers/serverManager', () => ({
    updateRemoteInfo: jest.fn(),
    reloadServer: jest.fn(),
}));
jest.mock('main/server/serverInfo', () => ({
    ServerInfo: jest.fn(),
}));
jest.mock('main/security/preAuthManager', () => ({
    __esModule: true,
    default: {
        clearClientCertForServer: jest.fn(),
        clearAllClientCerts: jest.fn(),
    },
}));

// eslint-disable-next-line import/first
import {getDeeplinkingURL} from 'main/app/utils';

describe('deep link entry points', () => {
    describe('getDeeplinkingURL', () => {
        it('should hand on a link of the brand scheme as the retained scheme', () => {
            expect(getDeeplinkingURL(['otalk', 'otalk://server-1.com/team/channels/town-square'])).toBe('mattermost://server-1.com/team/channels/town-square');
        });

        it('should give the same result for both schemes', () => {
            const viaBrand = getDeeplinkingURL(['app', 'otalk://server-1.com']);

            expect(viaBrand).toBeDefined();
            expect(viaBrand).toBe(getDeeplinkingURL(['app', 'mattermost://server-1.com']));
        });

        it('should take the single link macOS delivers', () => {
            expect(getDeeplinkingURL(['otalk://server-1.com'])).toBe('mattermost://server-1.com');
        });

        it('should still refuse a link that is not the last argument or is malformed', () => {
            expect(getDeeplinkingURL(['app', 'otalk://server-1.com', '--oops'])).toBeUndefined();
            expect(getDeeplinkingURL(['app', 'otalk://,a<lolbad'])).toBeUndefined();
        });

        it('should refuse a scheme the app does not register', () => {
            expect(getDeeplinkingURL(['app', 'otalkish://server-1.com'])).toBeUndefined();
            expect(getDeeplinkingURL(['app', 'https://server-1.com'])).toBeUndefined();
        });
    });

    describe('ParseArgs', () => {
        it('should give the same result for both schemes', () => {
            const viaBrand = parse(['app', '--disableDevMode', 'otalk://server-1.com']);

            expect(viaBrand).toEqual(parse(['app', '--disableDevMode', 'mattermost://server-1.com']));
            expect(viaBrand.disableDevMode).toBe(true);
        });

        it('should discard the arguments after a link of the brand scheme', () => {
            const args = parse(['app', 'otalk://server-1.com', '--fullscreen']);

            expect(args.fullscreen).toBeFalsy();
        });
    });
});
