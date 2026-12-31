// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The auto-launch entry (the autostart desktop file on Linux, the Run registry
// value on Windows, the login item on macOS) is named by the auto-launch library
// after the executable, not after the name the app passes to it. The app passes
// its name, which is the display name and has an apostrophe, so the entry is
// free of the apostrophe and distinct from the Mattermost entry only as long as
// the packaged executable is (FR-003, FR-006).
// This test runs the upstream AutoLauncher with the real library.

import path from 'path';

import brand from '../common/brand';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const config = require('../../../electron-builder.ts');

jest.mock('electron', () => ({
    app: {

        // At run time the app name is the display name: the brand bootstrap has already called setName.
        name: 'O\'talk',
    },
}));

jest.mock('electron-is-dev', () => false);

jest.mock('common/log', () => ({
    Logger: jest.fn().mockImplementation(() => ({
        debug: jest.fn(),
        info: jest.fn(),
        warn: jest.fn(),
        error: jest.fn(),
    })),
}));

type Launcher = {appLauncher: {opts: {appName: string; appPath: string}}};

// Where the packaged executable is on each platform, built from the packaging configuration.
const executables: Array<[NodeJS.Platform, string]> = [
    ['linux', path.posix.join('/opt', config.productName, config.linux.executableName)],
    ['win32', path.win32.join('C:\\Program Files', config.productName, `${config.productName}.exe`)],
    ['darwin', path.posix.join('/Applications', `${config.productName}.app`, 'Contents/MacOS', config.productName)],
];

const UPSTREAM_ENTRY_NAMES = ['Mattermost', 'mattermost-desktop', 'com.Mattermost.Desktop'];

describe('auto-launch entry name', () => {
    const original = {
        platform: process.platform,
        execPath: process.execPath,
        versions: process.versions,
    };

    afterEach(() => {
        Object.defineProperty(process, 'platform', {value: original.platform});
        Object.defineProperty(process, 'execPath', {value: original.execPath});
        Object.defineProperty(process, 'versions', {value: original.versions});
    });

    // The library and the modules it loads read the platform when they are loaded.
    function entryNameOn(platform: NodeJS.Platform, execPath: string): string {
        Object.defineProperty(process, 'platform', {value: platform});
        Object.defineProperty(process, 'execPath', {value: execPath});
        Object.defineProperty(process, 'versions', {value: {...original.versions, electron: '45.8.0'}});

        let name = '';
        jest.isolateModules(() => {
            // eslint-disable-next-line @typescript-eslint/no-var-requires
            const {AutoLauncher} = require('main/AutoLauncher');
            const launcher = new AutoLauncher() as Launcher;
            name = launcher.appLauncher.opts.appName;
        });
        return name;
    }

    const expected: Record<string, string> = {
        linux: brand.appId,
        win32: brand.fileName,
        darwin: brand.fileName,
    };

    it.each(executables)('should be the name of the executable on %s', (platform, execPath) => {
        expect(entryNameOn(platform, execPath)).toBe(expected[platform]);
    });

    it.each(executables)('should have no apostrophe on %s', (platform, execPath) => {
        expect(entryNameOn(platform, execPath)).not.toContain('\'');
    });

    it.each(executables)('should not be the name of the Mattermost entry on %s', (platform, execPath) => {
        expect(UPSTREAM_ENTRY_NAMES).not.toContain(entryNameOn(platform, execPath));
    });
});
