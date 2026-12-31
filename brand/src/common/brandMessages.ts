// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The translation catalogs under i18n/ come from upstream and name the upstream
// product in a few messages. They are not edited. `brandMessages` is applied to
// each catalog at the one place where the app loads them (i18n/i18n.ts), so the
// main process and every view get the branded text in every language.

import brand from './brand';

import enAUOverrides from '../../messages/en-AU.json';
import enOverrides from '../../messages/en.json';
import huOverrides from '../../messages/hu.json';
import koOverrides from '../../messages/ko.json';

export type Messages = Record<string, string>;

export type MessageDefinition = {

    /** The name the product is shown under. */
    displayName: string;

    /** The upstream product name as it is written in the catalogs. */
    productToken: string;

    /** The messages that name the product. No other message is touched. */
    keys: string[];
};

// Whole messages for the cases where replacing the name is not enough, by locale:
// English needs "an" and Hungarian needs "az" before a name that starts with a vowel,
// and the Korean particle depends on how the name ends.
const OVERRIDES: Record<string, Messages> = {
    en: enOverrides,
    'en-AU': enAUOverrides,
    hu: huOverrides,
    ko: koOverrides,
};

const DEFINITION: MessageDefinition = {
    displayName: brand.displayName,
    productToken: brand.messages.productToken,
    keys: brand.messages.keys,
};

/**
 * Returns a copy of `messages` in which every listed message shows the display name.
 *
 * For each listed key, in this order:
 * 1. the brand's own message for the locale (`overrides`), if there is one;
 * 2. the locale's message with the product name replaced;
 * 3. when the locale does not have the message, the branded English one, because
 *    the app would otherwise fall back to the English text written in the code,
 *    which names the upstream product.
 */
export function applyBrandToMessages(
    messages: Messages,
    english: Messages,
    overrides: Messages,
    definition: MessageDefinition,
    englishOverrides: Messages = {},
): Messages {
    const rename = (text: string) => text.split(definition.productToken).join(definition.displayName);
    const branded = {...messages};

    for (const key of definition.keys) {
        if (overrides[key] !== undefined) {
            branded[key] = overrides[key];
        } else if (messages[key] !== undefined) {
            branded[key] = rename(messages[key]);
        } else if (englishOverrides[key] !== undefined) {
            branded[key] = englishOverrides[key];
        } else if (english[key] !== undefined) {
            branded[key] = rename(english[key]);
        }
    }

    return branded;
}

/**
 * @param locale the language of `messages`, as i18n/languages.ts names it
 * @param messages the catalog of that language
 * @param english the English catalog
 */
export function brandMessages(locale: string, messages: Messages, english: Messages): Messages {
    return applyBrandToMessages(messages, english, OVERRIDES[locale] ?? {}, DEFINITION, OVERRIDES.en);
}
