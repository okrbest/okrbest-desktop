// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The administrator policies of the Mattermost desktop app must not apply to this
// app, and the other way round (FR-009). On Windows that is the registry key the
// app reads. On macOS the policies come from the preference domain of the running
// app, which is its bundle id (see osIdentity.test.ts): cf-prefs takes no domain.

import {enumerateValues} from 'registry-js';

import policyConfigLoader from 'common/config/policyConfigLoader';

import brand from '../common/brand';

jest.mock('registry-js', () => ({
    HKEY: {
        HKEY_LOCAL_MACHINE: 'HKEY_LOCAL_MACHINE',
        HKEY_CURRENT_USER: 'HKEY_CURRENT_USER',
    },
    enumerateValues: jest.fn(),
}));

jest.mock('cf-prefs', () => ({
    getPreferenceValue: jest.fn(),
}));

const UPSTREAM_PATH = 'SOFTWARE\\Policies\\Mattermost';
const BRAND_PATH = brand.windows.policyRegistryPath;

type Values = Array<{name: string; data: string | number}>;

// A registry in which an administrator set policies for both products.
const registry: Record<string, Values> = {
    [`HKEY_LOCAL_MACHINE|${UPSTREAM_PATH}`]: [
        {name: 'EnableServerManagement', data: 0},
        {name: 'EnableAutoUpdater', data: 1},
    ],
    [`HKEY_LOCAL_MACHINE|${UPSTREAM_PATH}\\DefaultServerList`]: [
        {name: 'mattermost-server', data: 'https://mattermost.example.com'},
    ],
    [`HKEY_LOCAL_MACHINE|${UPSTREAM_PATH}\\TrustedEmbeddedMediaOrigins`]: [
        {name: 'meet', data: JSON.stringify({serverOrigin: 'https://mattermost.example.com', embeddedOrigin: 'https://meet.example.com'})},
    ],
    [`HKEY_LOCAL_MACHINE|${BRAND_PATH}`]: [
        {name: 'EnableServerManagement', data: 1},
        {name: 'EnableAutoUpdater', data: 0},
    ],
    [`HKEY_CURRENT_USER|${BRAND_PATH}\\DefaultServerList`]: [
        {name: 'otalk-server', data: 'https://otalk.example.com'},
    ],
};

describe('policy namespace on Windows', () => {
    const originalPlatform = process.platform;

    beforeEach(() => {
        Object.defineProperty(process, 'platform', {value: 'win32'});
        jest.mocked(enumerateValues).mockReset();
    });

    afterEach(() => {
        Object.defineProperty(process, 'platform', {value: originalPlatform});
    });

    const useRegistry = (content: Record<string, Values>) => {
        jest.mocked(enumerateValues).mockImplementation(((hive: string, key: string) => content[`${hive}|${key}`] ?? []) as unknown as typeof enumerateValues);
    };

    it('should have a policy key of its own', () => {
        expect(BRAND_PATH.toLowerCase()).not.toBe(UPSTREAM_PATH.toLowerCase());
        expect(BRAND_PATH).not.toMatch(/mattermost/i);
    });

    it('should apply the policies set for this app', () => {
        useRegistry(registry);

        expect(policyConfigLoader.getPolicyConfig()).toEqual({
            servers: [{name: 'otalk-server', url: 'https://otalk.example.com'}],
            enableServerManagement: true,
            enableUpdateNotifications: false,
            trustedEmbeddedMediaOrigins: [],
        });
    });

    it('should not apply the policies set for the Mattermost desktop app', () => {
        const onlyUpstream = Object.fromEntries(Object.entries(registry).filter(([key]) => key.includes(UPSTREAM_PATH)));
        useRegistry(onlyUpstream);

        expect(policyConfigLoader.getPolicyConfig()).toEqual({
            servers: [],
            enableServerManagement: undefined,
            enableUpdateNotifications: undefined,
            trustedEmbeddedMediaOrigins: [],
        });
    });

    it('should read no key outside its own policy key', () => {
        useRegistry(registry);
        policyConfigLoader.getPolicyConfig();

        const keys = jest.mocked(enumerateValues).mock.calls.map(([, key]) => key);
        expect(keys.length).toBeGreaterThan(0);
        expect(keys.filter((key) => key !== BRAND_PATH && !key.startsWith(`${BRAND_PATH}\\`))).toEqual([]);
    });
});
