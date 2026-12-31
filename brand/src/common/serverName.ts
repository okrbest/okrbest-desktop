// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import brand from './brand';

/**
 * Tells whether a server still has the site name it was installed with. The app
 * then names the server after its host instead, so that several servers with
 * the default site name do not all get the same name. An OKR Best server
 * defaults to the display name of this product, an upstream server to `Mattermost`.
 */
export function isDefaultSiteName(siteName?: string): boolean {
    return typeof siteName === 'string' && brand.server.defaultSiteNames.includes(siteName);
}
