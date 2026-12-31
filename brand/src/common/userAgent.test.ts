// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import brand from './brand';
import {isProductToken} from './userAgent';

describe('brand/src/common/userAgent', () => {
    describe('isProductToken', () => {
        it('should recognise the token Electron adds for the app under its display name', () => {
            expect(isProductToken(`${brand.displayName}/6.5.0`)).toBe(true);
        });

        it('should recognise the token Electron adds for the app under its file name', () => {
            expect(isProductToken(`${brand.fileName}/6.5.0-develop.1`)).toBe(true);
        });

        it('should recognise the retained token, which the app adds again at the end', () => {
            expect(isProductToken(`${brand.retained.userAgentToken}/6.5.0`)).toBe(true);
            expect(isProductToken(brand.retained.userAgentToken)).toBe(true);
        });

        it.each([
            'Mozilla/5.0',
            '(X11;',
            'Linux',
            'x86_64)',
            'AppleWebKit/537.36',
            '(KHTML,',
            'like',
            'Gecko)',
            'Chrome/156.0.8078.149',
            'Electron/45.8.0',
            'Safari/537.36',
        ])('should leave the browser token %s alone', (token) => {
            expect(isProductToken(token)).toBe(false);
        });

        it('should not take a token that only begins like the app name', () => {
            expect(isProductToken(`${brand.fileName}ish/1.0`)).toBe(false);
            expect(isProductToken(`Not${brand.fileName}/1.0`)).toBe(false);
        });
    });
});
