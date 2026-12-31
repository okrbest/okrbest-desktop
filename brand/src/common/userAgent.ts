// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import brand from './brand';

// Electron puts `<app name>/<version>` into its default User-Agent. Since the app
// runs under the display name, that token would be `O'talk/…`, with an apostrophe.
const OWN_NAMES = [brand.displayName, brand.fileName];

/**
 * Tells whether a User-Agent token names this product. The app removes such
 * tokens from Electron's default User-Agent and then appends the one token the
 * server relies on, so the result has the same shape as the upstream app's.
 */
export function isProductToken(token: string): boolean {
    return token.startsWith(brand.retained.userAgentToken) || OWN_NAMES.some((name) => token.startsWith(`${name}/`));
}
