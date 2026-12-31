// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import brand from './brand';
import {isDefaultSiteName} from './serverName';

describe('brand/src/common/serverName', () => {
    describe('isDefaultSiteName', () => {
        it('should treat the default site name of an upstream server as a default', () => {
            expect(isDefaultSiteName('Mattermost')).toBe(true);
        });

        it('should treat the default site name of an OKR Best server as a default', () => {
            expect(isDefaultSiteName('O\'talk')).toBe(true);
        });

        it('should cover every default name of the brand definition', () => {
            for (const name of brand.server.defaultSiteNames) {
                expect(isDefaultSiteName(name)).toBe(true);
            }
        });

        it.each([
            'Acme Chat',
            'mattermost',
            'O\'talk Team',
            'Otalk',
            '',
        ])('should treat the site name %p as chosen by the administrator', (name) => {
            expect(isDefaultSiteName(name)).toBe(false);
        });

        it('should treat a missing site name as not a default', () => {
            expect(isDefaultSiteName(undefined)).toBe(false);
        });
    });
});
