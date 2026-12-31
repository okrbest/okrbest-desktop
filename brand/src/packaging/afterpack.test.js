// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

const {flipFuses} = require('@electron/fuses');

const afterPack = require('../../../scripts/afterpack.js').default;

jest.mock('@electron/fuses', () => ({
    flipFuses: jest.fn(),
    FuseVersion: {V1: 'v1'},
    FuseV1Options: {
        RunAsNode: 'RunAsNode',
        EnableNodeCliInspectArguments: 'EnableNodeCliInspectArguments',
        GrantFileProtocolExtraPrivileges: 'GrantFileProtocolExtraPrivileges',
        EnableCookieEncryption: 'EnableCookieEncryption',
        EnableNodeOptionsEnvironmentVariable: 'EnableNodeOptionsEnvironmentVariable',
        EnableEmbeddedAsarIntegrityValidation: 'EnableEmbeddedAsarIntegrityValidation',
        OnlyLoadAppFromAsar: 'OnlyLoadAppFromAsar',
    },
}));

// What electron-builder passes for a product whose file name is `productFilename`.
function context(electronPlatformName, productFilename, executableName) {
    return {
        electronPlatformName,
        appOutDir: '/out',
        targets: [],
        packager: {
            appInfo: {productFilename},
            executableName,
        },
    };
}

describe('scripts/afterpack.js', () => {
    beforeEach(() => {
        flipFuses.mockResolvedValue(undefined);
    });

    it('should flip the fuses of the Windows executable named after the product file name', async () => {
        await afterPack(context('win32', 'Otalk', 'Otalk'));

        expect(flipFuses).toHaveBeenCalledWith('/out/Otalk.exe', expect.any(Object));
    });

    it.each(['darwin', 'mas'])('should flip the fuses of the %s app bundle named after the product file name', async (platform) => {
        await afterPack(context(platform, 'Otalk', 'Otalk'));

        expect(flipFuses).toHaveBeenCalledWith('/out/Otalk.app', expect.any(Object));
    });

    it('should flip the fuses of the Linux executable named by the packager', async () => {
        await afterPack(context('linux', 'Otalk', 'com.example.app'));

        expect(flipFuses).toHaveBeenCalledWith('/out/com.example.app', expect.any(Object));
    });

    it('should follow whatever file name the product has', async () => {
        await afterPack(context('win32', 'Another Name', 'Another Name'));

        expect(flipFuses).toHaveBeenCalledWith('/out/Another Name.exe', expect.any(Object));
    });

    it('should keep the fuse settings', async () => {
        await afterPack(context('darwin', 'Otalk', 'Otalk'));

        expect(flipFuses.mock.calls[0][1]).toEqual({
            version: 'v1',
            RunAsNode: false,
            EnableNodeCliInspectArguments: false,
            GrantFileProtocolExtraPrivileges: false,
            EnableCookieEncryption: true,
            EnableNodeOptionsEnvironmentVariable: false,
            EnableEmbeddedAsarIntegrityValidation: true,
            OnlyLoadAppFromAsar: true,
        });
    });
});
