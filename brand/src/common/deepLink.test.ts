// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {findDeepLinkIndex, isAppProtocol, normalizeDeepLink} from './deepLink';

describe('brand/src/common/deepLink', () => {
    describe('normalizeDeepLink', () => {
        it('should turn a link of the brand scheme into the scheme the app handles', () => {
            expect(normalizeDeepLink('otalk://server-1.com/team/channels/town-square')).toBe('mattermost://server-1.com/team/channels/town-square');
        });

        it('should keep the query and the fragment', () => {
            expect(normalizeDeepLink('otalk://server-1.com/a?b=c#d')).toBe('mattermost://server-1.com/a?b=c#d');
        });

        it('should match the scheme whatever its case', () => {
            expect(normalizeDeepLink('OTALK://Server-1.com/Path')).toBe('mattermost://Server-1.com/Path');
        });

        it('should leave a link of the retained scheme as it is', () => {
            expect(normalizeDeepLink('mattermost://server-1.com/path')).toBe('mattermost://server-1.com/path');
        });

        it('should leave a link of the development scheme as it is', () => {
            expect(normalizeDeepLink('mattermost-dev://server-1.com/path')).toBe('mattermost-dev://server-1.com/path');
        });

        it.each([
            '--disableDevMode',
            '/opt/Otalk/otalk',
            'otalk',
            'otalkish://server-1.com',
            'https://server-1.com/otalk://x',
            '',
        ])('should leave the argument %p alone', (arg) => {
            expect(normalizeDeepLink(arg)).toBe(arg);
        });

        it('should pass through a value that is not a string', () => {
            expect(normalizeDeepLink(undefined as unknown as string)).toBeUndefined();
        });
    });

    describe('findDeepLinkIndex', () => {
        it('should find a link of the retained scheme', () => {
            expect(findDeepLinkIndex(['app', '--flag', 'mattermost://server-1.com', '--after'])).toBe(2);
        });

        it('should find a link of the brand scheme', () => {
            expect(findDeepLinkIndex(['app', 'otalk://server-1.com', '--after'])).toBe(1);
        });

        it('should find the first link when there are several', () => {
            expect(findDeepLinkIndex(['app', 'OTALK://a', 'mattermost://b'])).toBe(1);
        });

        it('should report that there is no link', () => {
            expect(findDeepLinkIndex(['app', '--flag', 'https://server-1.com'])).toBe(-1);
            expect(findDeepLinkIndex([])).toBe(-1);
        });
    });

    describe('isAppProtocol', () => {
        it('should recognise the protocol of every registered scheme', () => {
            expect(isAppProtocol('otalk:')).toBe(true);
            expect(isAppProtocol('mattermost:')).toBe(true);
        });

        it('should take the protocol as a URL reports it, with the colon', () => {
            expect(isAppProtocol(new URL('otalk://server-1.com/team').protocol)).toBe(true);
            expect(isAppProtocol('otalk')).toBe(false);
        });

        it('should not recognise the protocol of another program', () => {
            expect(isAppProtocol('https:')).toBe(false);
            expect(isAppProtocol('zoommtg:')).toBe(false);
            expect(isAppProtocol('otalks:')).toBe(false);
            expect(isAppProtocol('')).toBe(false);
        });
    });
});
