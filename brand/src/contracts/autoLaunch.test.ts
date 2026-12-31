// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import AutoLaunch from 'auto-launch';

import {AutoLauncher} from 'main/AutoLauncher';

import brand from '../common/brand';

jest.mock('auto-launch', () => jest.fn());

// At run time the app name is the display name: the brand bootstrap has already called setName.
jest.mock('electron', () => ({
    app: {
        name: 'O\'talk',
    },
}));

jest.mock('electron-is-dev', () => false);

describe('auto-launch entry name', () => {
    const originalPlatform = process.platform;

    beforeEach(() => {
        jest.mocked(AutoLaunch).mockImplementation(() => ({
            isEnabled: jest.fn().mockResolvedValue(false),
            enable: jest.fn(),
            disable: jest.fn(),
        }) as unknown as AutoLaunch);
    });

    afterEach(() => {
        Object.defineProperty(process, 'platform', {value: originalPlatform});
    });

    const registeredNames = () => jest.mocked(AutoLaunch).mock.calls.map(([options]) => options.name);

    it('should register under the file name, which has no apostrophe', () => {
        // eslint-disable-next-line no-new
        new AutoLauncher();

        expect(registeredNames()).toEqual([brand.fileName]);
        expect(registeredNames()[0]).not.toContain('\'');
    });

    it('should look for the existing entry under the file name when upgrading', async () => {
        Object.defineProperty(process, 'platform', {value: 'linux'});
        const launcher = new AutoLauncher();
        jest.mocked(AutoLaunch).mockClear();

        await launcher.upgradeAutoLaunch();

        expect(registeredNames()).toEqual([brand.fileName]);
    });
});
