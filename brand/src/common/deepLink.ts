// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import brand from './brand';

// The scheme the app works with internally (src/common/constants.ts compares links
// against it), and the schemes that are registered in addition to it.
const [HANDLED_SCHEME] = brand.retained.schemes;
const ADDED_SCHEMES = brand.protocol.schemes.filter((scheme) => !brand.retained.schemes.includes(scheme));
const APP_PROTOCOLS = new Set(brand.protocol.schemes.map((scheme) => `${scheme}:`));

/**
 * Tells whether a URL protocol (`otalk:`, as `URL.protocol` reports it) belongs
 * to a scheme the app registers. A link of such a scheme that is clicked inside
 * a server view is opened by the app itself, whichever of the schemes it uses.
 */
export function isAppProtocol(protocol: string): boolean {
    return APP_PROTOCOLS.has(protocol);
}

/**
 * Rewrites a link of a scheme the brand adds (`otalk://`) to the scheme the app
 * handles (`mattermost://`). Doing it where a link enters the app means that
 * nothing after that point has to know about the added scheme.
 * Anything else is returned unchanged.
 */
export function normalizeDeepLink(arg: string): string {
    if (typeof arg !== 'string') {
        return arg;
    }
    for (const scheme of ADDED_SCHEMES) {
        const prefix = `${scheme}://`;
        if (arg.slice(0, prefix.length).toLowerCase() === prefix) {
            return `${HANDLED_SCHEME}://${arg.slice(prefix.length)}`;
        }
    }
    return arg;
}

/**
 * Finds the first command line argument that holds a link of a registered scheme.
 * It looks for `<scheme>:` anywhere in the argument, as the upstream parser does.
 */
export function findDeepLinkIndex(args: string[]): number {
    return args.findIndex((arg) => {
        const lowered = arg.toLowerCase();
        return brand.protocol.schemes.some((scheme) => lowered.includes(`${scheme}:`));
    });
}
