// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import brand from './brand';

// Electron puts `<app name>/<version>` into its default User-Agent. Upstream is
// called Mattermost, so its default already carries the token the server looks
// for. This app runs under its display name, which would put `O'talk/…`, with an
// apostrophe, in that place.
const OWN_NAMES = [brand.displayName, brand.fileName];

/**
 * Returns Electron's default User-Agent with the token that names this app
 * replaced by the token the server relies on (`Mattermost/<app version>`), which
 * is what the upstream app sends. A User-Agent that does not name this app is
 * returned unchanged.
 */
export function withRetainedProductToken(userAgent: string, version: string): string {
    return userAgent.
        split(' ').
        map((token) => (OWN_NAMES.some((name) => token.startsWith(`${name}/`)) ? `${brand.retained.userAgentToken}/${version}` : token)).
        join(' ');
}
