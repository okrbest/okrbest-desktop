// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import brand from './brand';
import {withRetainedProductToken} from './userAgent';

const TOKEN = brand.retained.userAgentToken;

// Electron's default User-Agent for an app called `name` at version `version`.
const electronDefault = (name: string, version: string) => {
    return `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) ${name}/${version} Chrome/156.0.8078.149 Electron/45.8.0 Safari/537.36`;
};

describe('brand/src/common/userAgent', () => {
    describe('withRetainedProductToken', () => {
        it('should put the token the server relies on where Electron put the display name', () => {
            expect(withRetainedProductToken(electronDefault(brand.displayName, '6.5.0'), '6.5.0')).toBe(electronDefault(TOKEN, '6.5.0'));
        });

        it('should do the same when Electron used the file name', () => {
            expect(withRetainedProductToken(electronDefault(brand.fileName, '6.5.0-develop.1'), '6.5.0-develop.1')).toBe(electronDefault(TOKEN, '6.5.0-develop.1'));
        });

        it('should leave no apostrophe in the header', () => {
            expect(withRetainedProductToken(electronDefault(brand.displayName, '6.5.0'), '6.5.0')).not.toContain('\'');
        });

        it('should carry the version of the app, whatever Electron wrote next to the name', () => {
            expect(withRetainedProductToken(electronDefault(brand.displayName, '0.0'), '6.5.0')).toContain(` ${TOKEN}/6.5.0 `);
        });

        it('should keep the browser tokens', () => {
            const tokens = withRetainedProductToken(electronDefault(brand.displayName, '6.5.0'), '6.5.0').split(' ');

            expect(tokens).toEqual(expect.arrayContaining(['Mozilla/5.0', 'AppleWebKit/537.36', 'Chrome/156.0.8078.149', 'Electron/45.8.0', 'Safari/537.36']));
        });

        it('should leave a User-Agent without the name of the app as it is', () => {
            const plain = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.8078.149 Electron/45.8.0 Safari/537.36';

            expect(withRetainedProductToken(plain, '6.5.0')).toBe(plain);
            expect(withRetainedProductToken(electronDefault(TOKEN, '6.5.0'), '6.5.0')).toBe(electronDefault(TOKEN, '6.5.0'));
        });

        it('should not take a token that only begins like the name of the app', () => {
            const other = electronDefault(`${brand.fileName}ish`, '1.0');

            expect(withRetainedProductToken(other, '6.5.0')).toBe(other);
        });
    });
});
