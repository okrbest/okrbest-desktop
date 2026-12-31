// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {languages} from '../../../i18n/i18n';
import allowlist from '../../audit-allowlist.json';
import brand from '../common/brand';

import {auditProductName} from './productName';

const TOKEN = brand.messages.productToken;

describe('upstream product name left in the messages', () => {
    describe('auditProductName', () => {
        it('should accept messages that do not name the upstream product', () => {
            expect(auditProductName({a: 'Welcome', b: 'Open in the app'}, TOKEN, [])).toEqual([]);
        });

        it('should name the message that still carries the upstream product name', () => {
            expect(auditProductName({a: 'Welcome', 'new.key': `Sign in to ${TOKEN}`}, TOKEN, [])).toEqual(['new.key']);
        });

        it('should accept a message that is retained on purpose', () => {
            expect(auditProductName({'kept.key': `Compatible with ${TOKEN} servers`}, TOKEN, [{key: 'kept.key', reason: 'names the server software'}])).toEqual([]);
        });

        it('should still name the other messages when one is retained', () => {
            const messages = {'kept.key': `Compatible with ${TOKEN} servers`, 'new.key': `About ${TOKEN}`};

            expect(auditProductName(messages, TOKEN, [{key: 'kept.key', reason: 'names the server software'}])).toEqual(['new.key']);
        });
    });

    describe('audit-allowlist.json', () => {
        it('should give a reason for every retained message', () => {
            for (const retained of allowlist.retainedProductNameInMessages as Array<{key: string; reason: string}>) {
                expect(retained.key.trim().length).toBeGreaterThan(0);
                expect(retained.reason.trim().length).toBeGreaterThan(0);
            }
        });
    });

    // The messages as the app shows them, after i18n/i18n.ts has applied the brand.
    describe.each(['en', 'ko'])('the %s messages the app shows', (locale) => {
        it('should not name the upstream product', () => {
            const messages = languages[locale].url;

            expect(Object.keys(messages).length).toBeGreaterThan(100);
            expect(auditProductName(messages, TOKEN, allowlist.retainedProductNameInMessages)).toEqual([]);
        });
    });
});
