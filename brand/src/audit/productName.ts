// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

export type RetainedMessage = {
    key: string;
    reason: string;
};

/**
 * Finds the messages that still name the upstream product.
 *
 * It is meant for the messages as the app shows them, after the brand has been
 * applied. A key it returns is a message that names the product but is not in
 * `messages.keys` of the brand definition, typically one upstream added. The key
 * then belongs either in that list or, if the name is meant to stay, in
 * `retainedProductNameInMessages` of the audit allowlist.
 */
export function auditProductName(
    messages: Record<string, string>,
    productToken: string,
    retained: RetainedMessage[],
): string[] {
    const kept = new Set(retained.map((entry) => entry.key));

    return Object.entries(messages).
        filter(([key, text]) => text.includes(productToken) && !kept.has(key)).
        map(([key]) => key);
}
