// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import brand from '../common/brand';

// A stand-in for Electron's `app` that resolves paths the way Electron 45 does
// (measured on Linux, see specs/002-otalk-rebrand/research.md R1):
// - userData comes from the app name until it is set explicitly
// - sessionData and crashDumps follow userData
// - logs follows userData, except on macOS where it comes from the app name
const mockState = {
    name: '',
    platform: 'linux',
    calls: [] as string[],
    pinned: {} as Record<string, string>,
    logName: undefined as string | undefined,
};

const mockResolvePath = (key: string): string => {
    if (mockState.pinned[key]) {
        return mockState.pinned[key];
    }
    switch (key) {
    case 'userData':
        return mockState.platform === 'darwin' ? `/Users/user/Library/Application Support/${mockState.name}` : `/home/user/.config/${mockState.name}`;
    case 'sessionData':
        return mockResolvePath('userData');
    case 'crashDumps':
        return `${mockResolvePath('userData')}/Crashpad`;
    case 'logs':
        return mockState.platform === 'darwin' ? `/Users/user/Library/Logs/${mockState.name}` : `${mockResolvePath('userData')}/logs`;
    default:
        throw new Error(`unexpected path key: ${key}`);
    }
};

jest.mock('electron', () => ({
    app: {
        getName: jest.fn(() => mockState.name),
        setName: jest.fn((name: string) => {
            mockState.calls.push('setName');
            mockState.name = name;
        }),
        getPath: jest.fn((key: string) => {
            mockState.calls.push(`getPath:${key}`);
            return mockResolvePath(key);
        }),
        setPath: jest.fn((key: string, value: string) => {
            mockState.calls.push(`setPath:${key}`);
            mockState.pinned[key] = value;
        }),
        setAppLogsPath: jest.fn((value: string) => {
            mockState.calls.push('setAppLogsPath');
            mockState.pinned.logs = value;
        }),
    },
}));

jest.mock('electron-log', () => ({
    __esModule: true,
    default: {
        transports: {
            file: {
                setAppName: jest.fn((name: string) => {
                    mockState.calls.push('log.setAppName');
                    mockState.logName = name;
                }),
            },
        },
    },
}));

const PATH_KEYS = ['userData', 'sessionData', 'logs', 'crashDumps'];

describe('brand/src/main/bootstrap', () => {
    const originalPlatform = process.platform;

    function runBootstrap(nameBefore: string, platform = 'linux') {
        Object.defineProperty(process, 'platform', {value: platform});
        mockState.name = nameBefore;
        mockState.platform = platform;
        mockState.calls = [];
        mockState.pinned = {};
        mockState.logName = undefined;
        jest.isolateModules(() => {
            require('./bootstrap');
        });
        return mockState;
    }

    afterEach(() => {
        Object.defineProperty(process, 'platform', {value: originalPlatform});
    });

    describe.each(['linux', 'win32', 'darwin'])('on %s', (platform) => {
        it('should pin userData to the value it had before the rename', () => {
            const {calls, pinned} = runBootstrap(brand.fileName, platform);

            expect(calls.indexOf('getPath:userData')).toBeGreaterThan(-1);
            expect(calls.indexOf('getPath:userData')).toBeLessThan(calls.indexOf('setName'));
            expect(pinned.userData).toContain(brand.fileName);
            expect(pinned.userData).not.toContain(brand.displayName);
        });

        it('should set the display name last', () => {
            const state = runBootstrap(brand.fileName, platform);

            expect(state.calls[state.calls.length - 1]).toBe('setName');
            expect(state.name).toBe(brand.displayName);
        });

        it('should keep the apostrophe of the display name out of every path', () => {
            runBootstrap(brand.fileName, platform);

            // Read after the rename, the way the rest of the app reads them.
            for (const key of PATH_KEYS) {
                expect(mockResolvePath(key)).not.toContain('\'');
                expect(mockResolvePath(key)).toContain(brand.fileName);
            }
        });

        it('should keep the log file under the name the app had before the rename', () => {
            // electron-log builds the macOS log folder from the app name when it first
            // resolves the file, so it is told the earlier name explicitly.
            const state = runBootstrap(brand.fileName, platform);

            expect(state.logName).toBe(brand.fileName);
            expect(state.calls.indexOf('log.setAppName')).toBeLessThan(state.calls.indexOf('setName'));
        });

        it('should let a later change of userData move the paths that follow it', () => {
            // `--data-dir` makes the app call app.setPath('userData', dir) after this module ran.
            runBootstrap(brand.fileName, platform);

            mockState.pinned.userData = '/custom';

            expect(mockResolvePath('sessionData')).toBe('/custom');
            expect(mockResolvePath('crashDumps')).toBe('/custom/Crashpad');
        });
    });

    it('should pin the macOS log folder, which comes from the app name', () => {
        const {calls, pinned} = runBootstrap(brand.fileName, 'darwin');

        expect(calls.indexOf('getPath:logs')).toBeLessThan(calls.indexOf('setName'));
        expect(pinned.logs).toBe(`/Users/user/Library/Logs/${brand.fileName}`);
    });

    it.each(['linux', 'win32'])('should leave the %s log folder following userData', (platform) => {
        const {pinned} = runBootstrap(brand.fileName, platform);

        expect(pinned.logs).toBeUndefined();

        mockState.pinned.userData = '/custom';
        expect(mockResolvePath('logs')).toBe('/custom/logs');
    });

    it('should keep every path away from the folders of the upstream app', () => {
        // The packaged app starts under the file name of the brand, so it never reads
        // or writes the data of an installed Mattermost desktop app (FR-008).
        runBootstrap(brand.fileName);

        for (const key of PATH_KEYS) {
            expect(mockResolvePath(key)).not.toMatch(/mattermost/i);
        }
    });

    it('should pin the paths of a development run to the name Electron gave it', () => {
        const {pinned, name, logName} = runBootstrap('Electron');

        expect(pinned.userData).toBe('/home/user/.config/Electron');
        expect(logName).toBe('Electron');
        expect(name).toBe(brand.displayName);
    });
});
