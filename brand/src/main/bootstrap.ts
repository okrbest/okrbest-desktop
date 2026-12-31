// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The first module of the main bundle (see brand/src/packaging/webpackMain.js).
//
// The app is packaged under the file name (`Otalk`), so Electron starts with that
// name and derives its folders from it. This module keeps those folders where they
// are and then switches the app name to the display name (`O'talk`), which is what
// window titles, menus, the tray tooltip and `{appName}` in messages show.
//
// It has to run before any module that reads a path (src/main/constants.ts reads
// userData when it is loaded), so it imports nothing but Electron, electron-log
// and the brand definition.

import {app} from 'electron';
import log from 'electron-log';

import brand from '../common/brand';
import {withRetainedProductToken} from '../common/userAgent';

export function applyDisplayName() {
    const nameBefore = app.getName();

    // Electron derives userData from the app name until it is set explicitly.
    // sessionData, crashDumps and (except on macOS) logs follow userData, so they
    // are left alone: `--data-dir` still moves all of them.
    app.setPath('userData', app.getPath('userData'));

    // The macOS log folder is ~/Library/Logs/<app name>.
    if (process.platform === 'darwin') {
        app.setAppLogsPath(app.getPath('logs'));
    }

    // electron-log builds the same macOS folder from the app name by itself.
    log.transports.file.setAppName(nameBefore);

    app.setName(brand.displayName);

    // Electron's default User-Agent names the app. It is what the main process sends
    // for its own requests to a server (src/main/server/serverAPI.ts) and what pop-ups
    // use, so it has to carry the token the server relies on, as upstream's default does.
    app.userAgentFallback = withRetainedProductToken(app.userAgentFallback, app.getVersion());
}

applyDisplayName();
