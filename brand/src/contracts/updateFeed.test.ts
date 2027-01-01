// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The release address as the installed app uses it
// (specs/003-otalk-distribution/contracts/distribution-layout.md, "앱이 보내는 요청과
// 여는 주소"). The release automation uploads to the same layout and the release
// notes link it, so the addresses are built here with the real update notifier.

import os from 'os';

import {app as notMockedApp, ipcMain as notMockedIpcMain, net as notMockedNet} from 'electron';

import {DOWNLOAD_UPDATE_MANUALLY, OPEN_LINUX_GITHUB_RELEASE, OPEN_MAC_APP_STORE, OPEN_UPDATE_GUIDE} from 'common/communication';
import buildConfig from 'common/config/buildConfig';
import {UpdateNotifier} from 'main/updateNotifier';
import {openExternalSafely as notMockedOpenExternalSafely} from 'main/utils';

import brand from '../common/brand';

jest.mock('electron', () => ({
    app: {
        getVersion: jest.fn(() => '6.5.0'),
        name: 'Otalk',
    },
    ipcMain: {
        on: jest.fn(),
        emit: jest.fn(),
        handle: jest.fn(),
    },
    net: {
        fetch: jest.fn(),
    },
}));

jest.mock('common/config', () => ({
    canUpgrade: true,
}));

jest.mock('main/utils', () => ({
    openExternalSafely: jest.fn(),
}));

jest.mock('main/notifications', () => ({
    displayUpgrade: jest.fn(),
}));

jest.mock('main/i18nManager', () => ({
    localizeMessage: jest.fn(({defaultMessage}: {defaultMessage: string}) => defaultMessage),
}));

jest.mock('common/log', () => ({
    Logger: jest.fn().mockImplementation(() => ({
        info: jest.fn(),
        warn: jest.fn(),
        error: jest.fn(),
    })),
}));

jest.mock('electron-is-dev', () => ({
    __esModule: true,
    default: false,
}));

jest.mock('main/downloadsManager', () => ({
    removeUpdateBeforeRestart: jest.fn(),
}));

jest.mock('app/mainWindow/modals/messageModal', () => ({
    __esModule: true,
    default: {
        showMessageModal: jest.fn(),
    },
}));

const app = jest.mocked(notMockedApp);
const ipcMain = jest.mocked(notMockedIpcMain);
const net = jest.mocked(notMockedNet);
const openExternalSafely = jest.mocked(notMockedOpenExternalSafely);

type Handler = () => void;

const BASE = 'https://releases.okrbest.com/desktop';
const NEW_VERSION = '6.5.1';

describe('the release address as the app uses it', () => {
    const originalPlatform = process.platform;

    // Creates the notifier and returns a way to send it what the renderer sends.
    function notifier() {
        const handlers = new Map<string, Handler>();
        ipcMain.on.mockImplementation((channel, handler) => {
            handlers.set(channel, handler as Handler);
            return ipcMain;
        });

        const instance = new UpdateNotifier();
        instance.versionAvailable = NEW_VERSION;
        return {instance, send: (channel: string) => handlers.get(channel)!()};
    }

    function on(platform: NodeJS.Platform, arch: string) {
        Object.defineProperty(process, 'platform', {value: platform});
        jest.spyOn(os, 'arch').mockReturnValue(arch);
    }

    beforeEach(() => {
        net.fetch.mockResolvedValue({ok: true, status: 200, text: async () => '0.0.1'} as Response);
    });

    afterEach(() => {
        Object.defineProperty(process, 'platform', {value: originalPlatform});
        jest.restoreAllMocks();
        jest.clearAllMocks();
    });

    describe('the base address', () => {
        it('should be the OKR Best release address of the brand definition', () => {
            expect(buildConfig.updateNotificationURL).toBe(BASE);
            expect(buildConfig.updateNotificationURL).toBe(brand.urls.updateFeed);
        });

        it('should be an https address of an OKR Best host without a trailing slash', () => {
            const url = new URL(buildConfig.updateNotificationURL);

            expect(url.protocol).toBe('https:');
            expect(url.host).toMatch(/(^|\.)okrbest\.com$/);
            expect(buildConfig.updateNotificationURL.endsWith('/')).toBe(false);
        });
    });

    describe('the update check', () => {
        it.each([
            ['6.5.0', 'latest.txt'],
            ['6.5.0-rc.1', 'rc.txt'],
            ['6.5.0-nightly.20270101', 'nightly.txt'],
        ])('should read the file of its own channel when the installed version is %s', async (installed, file) => {
            app.getVersion.mockReturnValue(installed);

            await notifier().instance.performUpdateCheck(false);

            expect(net.fetch.mock.calls).toEqual([[`${BASE}/${file}`]]);
        });
    });

    describe('the download of a new version', () => {
        it.each<[NodeJS.Platform, string, string]>([
            ['win32', 'x64', `${BASE}/${NEW_VERSION}/otalk-desktop-${NEW_VERSION}-win-x64.msi`],
            ['win32', 'arm64', `${BASE}/${NEW_VERSION}/otalk-desktop-${NEW_VERSION}-win-arm64.msi`],
            ['darwin', 'x64', `${BASE}/${NEW_VERSION}/otalk-desktop-${NEW_VERSION}-mac-x64.dmg`],
            ['darwin', 'arm64', `${BASE}/${NEW_VERSION}/otalk-desktop-${NEW_VERSION}-mac-arm64.dmg`],
        ])('should open the installer of this computer on %s %s', (platform, arch, expected) => {
            on(platform, arch);

            notifier().send(DOWNLOAD_UPDATE_MANUALLY);

            expect(openExternalSafely.mock.calls).toEqual([[expected]]);
        });

        it('should send a Linux user to the install guide and to the release page of this repository', () => {
            on('linux', 'x64');
            const {send} = notifier();

            send(OPEN_UPDATE_GUIDE);
            send(OPEN_LINUX_GITHUB_RELEASE);

            expect(openExternalSafely.mock.calls).toEqual([
                [brand.urls.linuxUpdate],
                [`https://github.com/okrbest/okrbest-desktop/releases/tag/v${NEW_VERSION}`],
            ]);
        });

        it('should send a Mac App Store user to the store page of the brand definition, and nowhere while it is not set', () => {
            on('darwin', 'arm64');

            notifier().send(OPEN_MAC_APP_STORE);

            expect(openExternalSafely.mock.calls).toEqual(brand.urls.macAppStoreUpdate ? [[brand.urls.macAppStoreUpdate]] : []);
        });
    });

    describe('Mattermost addresses', () => {
        it('should not be requested or opened on any operating system', async () => {
            for (const [platform, arch] of [['win32', 'x64'], ['darwin', 'arm64'], ['linux', 'x64']] as Array<[NodeJS.Platform, string]>) {
                on(platform, arch);
                const {instance, send} = notifier();

                // eslint-disable-next-line no-await-in-loop
                await instance.performUpdateCheck(true);
                [DOWNLOAD_UPDATE_MANUALLY, OPEN_UPDATE_GUIDE, OPEN_LINUX_GITHUB_RELEASE, OPEN_MAC_APP_STORE].forEach(send);
            }

            const addresses = [...net.fetch.mock.calls, ...openExternalSafely.mock.calls].map(([address]) => String(address));

            expect(addresses.length).toBeGreaterThan(5);
            expect(addresses.filter((address) => address.toLowerCase().includes('mattermost'))).toEqual([]);
        });
    });
});
