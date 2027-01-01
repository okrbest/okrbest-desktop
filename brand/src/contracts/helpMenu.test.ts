// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The Help menu as it comes out with the addresses of the brand definition
// (FR-017, FR-018): no Academy item, and the remaining links go to the brand
// addresses unless the server gives its own. Update checks are on since the
// app reads them from the OKR Best release address (003, FR-013).

import {shell} from 'electron';

import createHelpMenu from 'app/menus/appMenu/help';
import buildConfig from 'common/config/buildConfig';
import ServerManager from 'common/servers/serverManager';

import brand from '../common/brand';

jest.mock('electron', () => ({
    app: {
        getVersion: () => '6.5.0',
    },
    shell: {
        openExternal: jest.fn(),
        showItemInFolder: jest.fn(),
    },
    clipboard: {
        writeText: jest.fn(() => Promise.resolve()),
    },
}));

jest.mock('electron-log', () => ({
    transports: {
        file: {
            getFile: () => ({path: '/path/to/logs.log'}),
        },
    },
}));

// Messages are shown by their English text, so that the items can be found by label.
jest.mock('main/i18nManager', () => ({
    localizeMessage: jest.fn(({defaultMessage}: {defaultMessage: string}) => defaultMessage),
}));

// The values Config takes from the build configuration in a packaged app.
jest.mock('common/config', () => {
    const actualBuildConfig = jest.requireActual('common/config/buildConfig').default;
    return {
        __esModule: true,
        default: {
            canUpgrade: actualBuildConfig.enableUpdateNotifications,
            helpLink: actualBuildConfig.helpLink,
            academyLink: actualBuildConfig.academyLink,
        },
    };
});

jest.mock('common/servers/serverManager', () => ({
    getCurrentServerId: jest.fn(),
    getServer: jest.fn(),
    getOrderedServers: jest.fn(),
    getRemoteInfo: jest.fn(),
}));

jest.mock('main/updateNotifier', () => ({
    versionDownloaded: false,
    versionAvailable: false,
    checkForUpdates: jest.fn(),
}));

jest.mock('main/diagnostics', () => ({
    run: jest.fn(),
}));

type Item = {label?: string; click?: () => void};

describe('help menu with the brand addresses', () => {
    const server = {id: 'server-1', name: 'example', url: 'https://team.example.com'};
    const mockedServerManager = jest.mocked(ServerManager);

    const items = () => createHelpMenu().submenu as Item[];
    const labels = () => items().map((item) => item.label).filter(Boolean);
    const click = (label: string) => items().find((item) => item.label === label)!.click!();

    beforeEach(() => {
        mockedServerManager.getCurrentServerId.mockReturnValue(server.id);
        mockedServerManager.getServer.mockReturnValue(server as never);
        mockedServerManager.getOrderedServers.mockReturnValue([server] as never);
        mockedServerManager.getRemoteInfo.mockReturnValue({serverVersion: '10.5.0'} as never);
    });

    it('should take the defaults from the brand definition', () => {
        expect(buildConfig.helpLink).toBe(brand.urls.help);
    });

    it('should not offer the Academy', () => {
        expect(labels().filter((label) => label!.includes('Academy'))).toEqual([]);
    });

    it('should offer to check for updates', () => {
        expect(labels()).toContain('Check for Updates');
    });

    it('should open the brand address for the user guide', () => {
        click('User Guide');

        expect(shell.openExternal).toHaveBeenCalledWith(brand.urls.help);
    });

    it('should open the brand address for a problem report, whatever the licence of the server', () => {
        for (const licenseSku of ['team', 'professional', 'enterprise']) {
            jest.mocked(shell.openExternal).mockClear();
            mockedServerManager.getRemoteInfo.mockReturnValue({serverVersion: '10.5.0', licenseSku} as never);

            click('Report a Problem');

            expect(shell.openExternal).toHaveBeenCalledWith(brand.urls.reportProblem);
        }
    });

    it('should prefer the help address the server gives', () => {
        mockedServerManager.getRemoteInfo.mockReturnValue({serverVersion: '10.5.0', helpLink: 'https://help.example.com/guide'} as never);

        click('User Guide');

        expect(shell.openExternal).toHaveBeenCalledWith('https://help.example.com/guide');
        expect(shell.openExternal).not.toHaveBeenCalledWith(brand.urls.help);
    });

    it('should prefer the problem report address the server gives', () => {
        mockedServerManager.getRemoteInfo.mockReturnValue({serverVersion: '10.5.0', reportProblemLink: 'https://help.example.com/report'} as never);

        click('Report a Problem');

        expect(shell.openExternal).toHaveBeenCalledWith('https://help.example.com/report');
    });

    it('should not open any address owned by Mattermost from the menu', () => {
        for (const item of items()) {
            if (item.label && ['User Guide', 'Report a Problem'].includes(item.label)) {
                item.click!();
            }
        }

        const opened = jest.mocked(shell.openExternal).mock.calls.map(([url]) => new URL(url).host);
        expect(opened.length).toBeGreaterThan(0);
        expect(opened.filter((host) => host.includes('mattermost'))).toEqual([]);
    });
});
