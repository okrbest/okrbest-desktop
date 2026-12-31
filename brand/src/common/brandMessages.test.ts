// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import fs from 'fs';
import path from 'path';

import {IntlMessageFormat} from 'intl-messageformat';

import {languages} from '../../../i18n/i18n';

import brand from './brand';
import {applyBrandToMessages} from './brandMessages';

const NAME = brand.displayName;
const TOKEN = brand.messages.productToken;

describe('brand/src/common/brandMessages', () => {
    describe('applyBrandToMessages', () => {
        const definition = {displayName: 'Acme', productToken: 'Upstream', keys: ['a.listed', 'b.listed', 'c.listed']};
        const english = {
            'a.listed': 'Welcome to Upstream',
            'b.listed': 'A Upstream developer told you. Version: {version}',
            'c.listed': 'Upstream again, {appName}',
            'd.other': 'Open Upstream links',
        };

        it('should replace the product name in the listed messages', () => {
            const branded = applyBrandToMessages({'a.listed': 'Bienvenue sur Upstream'}, english, {}, definition);

            expect(branded['a.listed']).toBe('Bienvenue sur Acme');
        });

        it('should replace every occurrence', () => {
            const branded = applyBrandToMessages({'a.listed': 'Upstream, Upstream!'}, english, {}, definition);

            expect(branded['a.listed']).toBe('Acme, Acme!');
        });

        it('should leave a message that is not listed alone, even when it names the product', () => {
            const branded = applyBrandToMessages({'d.other': 'Ouvrir les liens Upstream'}, english, {}, definition);

            expect(branded['d.other']).toBe('Ouvrir les liens Upstream');
        });

        it('should keep the placeholders', () => {
            const branded = applyBrandToMessages({'c.listed': 'Encore Upstream, {appName}'}, english, {}, definition);

            expect(branded['c.listed']).toBe('Encore Acme, {appName}');
        });

        it('should use the whole message of the locale when the brand gives one', () => {
            const branded = applyBrandToMessages(
                {'b.listed': 'Un développeur Upstream vous l\'a dit. Version : {version}'},
                english,
                {'b.listed': 'Une personne d\'Acme vous l\'a dit. Version : {version}'},
                definition,
            );

            expect(branded['b.listed']).toBe('Une personne d\'Acme vous l\'a dit. Version : {version}');
        });

        it('should fill a listed message the locale does not have with the branded English one', () => {
            const branded = applyBrandToMessages({}, english, {}, definition, {'b.listed': 'An Acme developer told you. Version: {version}'});

            expect(branded['a.listed']).toBe('Welcome to Acme');
            expect(branded['b.listed']).toBe('An Acme developer told you. Version: {version}');
        });

        it('should not add messages that are not listed', () => {
            const branded = applyBrandToMessages({}, english, {}, definition);

            expect(Object.keys(branded).sort()).toEqual(definition.keys);
        });

        it('should not change the catalog it was given', () => {
            const messages = {'a.listed': 'Bienvenue sur Upstream'};

            applyBrandToMessages(messages, english, {}, definition);

            expect(messages).toEqual({'a.listed': 'Bienvenue sur Upstream'});
        });
    });

    describe('brand/messages', () => {
        const messagesDir = path.resolve(__dirname, '../../messages');
        const files = fs.readdirSync(messagesDir).filter((file) => file.endsWith('.json'));

        it('should give the English message whose article does not fit the name', () => {
            expect(files).toContain('en.json');
        });

        it.each(files)('should only hold listed messages without the upstream name in %s', (file) => {
            const overrides = JSON.parse(fs.readFileSync(path.join(messagesDir, file), 'utf8'));

            expect(Object.keys(overrides).length).toBeGreaterThan(0);
            for (const [key, text] of Object.entries(overrides)) {
                expect(brand.messages.keys).toContain(key);
                expect(text).not.toContain(TOKEN);
                expect(text).toContain(NAME);
            }
        });

        it.each(files)('should belong to a language the app ships: %s', (file) => {
            expect(Object.keys(languages)).toContain(path.basename(file, '.json'));
        });
    });

    // What the app really shows: the catalogs as i18n/i18n.ts hands them to the main
    // process and the views.
    describe('the catalogs the app loads', () => {
        const locales = Object.keys(languages);

        it('should load every language', () => {
            expect(locales.length).toBeGreaterThan(20);
        });

        it.each(locales)('should not show the upstream name in the listed messages of %s', (locale) => {
            for (const key of brand.messages.keys) {
                expect(languages[locale].url[key]).toEqual(expect.any(String));
                expect(languages[locale].url[key]).not.toContain(TOKEN);
            }
        });

        it('should show the display name in every listed English message', () => {
            for (const key of brand.messages.keys) {
                expect(languages.en.url[key]).toContain(NAME);
            }
        });

        it('should use the article that fits the name in English', () => {
            expect(languages.en.url['renderer.components.developerModeIndicator.tooltip']).toContain(`an ${NAME} developer`);
        });

        it('should use the particle that fits the name in Korean', () => {
            expect(languages.ko.url['renderer.components.welcomeScreen.slides.welcome.subtitle']).toMatch(new RegExp(`^${NAME}은 `));
        });

        it('should keep the placeholders of the listed messages', () => {
            for (const locale of locales) {
                expect(languages[locale].url['renderer.components.newServerModal.warning.urlUpdated']).toContain('{serverVersion}');
            }
        });

        it.each(locales)('should still format the listed messages of %s, apostrophe included', (locale) => {
            // The views format messages as ICU, where an apostrophe can start quoted text.
            for (const key of brand.messages.keys) {
                const message = languages[locale].url[key];
                const formatted = new IntlMessageFormat(message, locale).format({serverVersion: '10.5.0', appName: NAME}) as string;

                expect(formatted).toBe(message.replace('{serverVersion}', '10.5.0').replace('{appName}', NAME));
            }
        });

        it('should leave the other messages as the catalogs have them', () => {
            // eslint-disable-next-line @typescript-eslint/no-var-requires
            const de = require('../../../i18n/de.json');
            const untouched = Object.keys(de).filter((key) => !brand.messages.keys.includes(key));

            expect(untouched.length).toBeGreaterThan(100);
            for (const key of untouched) {
                expect(languages.de.url[key]).toBe(de[key]);
            }
        });
    });
});
