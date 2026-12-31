// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// A link of the brand scheme that a user clicks inside a server view has to be
// handled like a link of the retained scheme (FR-011): the app opens it itself
// and does not ask whether another program may open it.

import {isCustomProtocol, isMattermostProtocol} from 'app/views/webContentEventsCommon';

import brand from '../common/brand';

jest.mock('app/mainWindow/modals/messageModal', () => ({
    __esModule: true,
    default: {
        showErrorModal: jest.fn(),
    },
}));

jest.mock('common/log', () => ({
    getLevel: jest.fn(),
}));

jest.mock('main/i18nManager', () => ({
    localizeMessage: jest.fn(),
}));

describe('links clicked inside a server view', () => {
    const linkOf = (scheme: string) => new URL(`${scheme}://team.example.com/team/channels/town-square`);

    it.each(brand.protocol.schemes)('should open a %s link in the app itself', (scheme) => {
        expect(isMattermostProtocol(linkOf(scheme))).toBe(true);
    });

    it.each(brand.protocol.schemes)('should not ask whether another program may open a %s link', (scheme) => {
        expect(isCustomProtocol(linkOf(scheme))).toBe(false);
    });

    it('should cover the brand scheme and every retained scheme', () => {
        expect(brand.protocol.schemes).toEqual(expect.arrayContaining(['otalk', ...brand.retained.schemes]));
    });

    it.each(['zoommtg', 'mailto', 'mattermost-dev', 'otalks'])('should still treat a %s link as a link of another program', (scheme) => {
        const link = linkOf(scheme);

        expect(isMattermostProtocol(link)).toBe(false);
        expect(isCustomProtocol(link)).toBe(true);
    });

    it.each(['http', 'https'])('should leave a %s link to the web navigation rules', (scheme) => {
        const link = linkOf(scheme);

        expect(isMattermostProtocol(link)).toBe(false);
        expect(isCustomProtocol(link)).toBe(false);
    });
});
