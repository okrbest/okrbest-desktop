# Changes to upstream files

O'talk Desktop is built from the Mattermost Desktop App (https://github.com/mattermost/desktop),
which is licensed under the Apache License, Version 2.0. See `LICENSE.txt` and `NOTICE.txt`.

This file is the notice required by section 4(b) of that license. It lists every file of the
original work that OKR Best Inc changed, with a summary of each change. Files that OKR Best Inc
added (the `brand/` directory and `src/common/brandValues.ts`) are not listed: they carry their
own copyright header.

The upstream copyright headers in the changed files are kept as they are.

## Changed files

| File | Change |
|---|---|
| `.eslintrc.json` | Added lint overrides for the fork-owned files under brand/ and for src/common/brandValues.ts: the OKR Best Inc file header, the Jest environment for brand tests, and CommonJS in the packaging helpers. The default header rule is unchanged. |
| `electron-builder.ts` | The exported configuration is passed through applyBrand from brand/src/packaging/builder.js, which sets the product name, identifiers, protocols, icons, policy templates and notices of O'talk. The upstream values in this file are unchanged. |
| `webpack.config.main.js` | The exported configuration is passed through applyBrand from brand/src/packaging/webpackMain.js, which runs brand/src/main/bootstrap.ts before the upstream entry point and copies brand/assets over the copied upstream assets. |
| `webpack.config.renderer.js` | The exported configuration is passed through applyBrand from brand/src/packaging/webpackRenderer.js, which puts the display name into the titles of the internal views and swaps the logo modules for the ones under brand/src/renderer. |
| `scripts/afterpack.js` | The Windows and macOS file names of the app whose fuses are flipped are read from the packager instead of being written as Mattermost.exe and Mattermost.app. The fuse settings are unchanged. |
| `src/main/AutoLauncher.ts` | The auto-launch entry is registered under the file name from the brand values instead of app.name, which is now the display name and contains an apostrophe. |
| `e2e/specs/server_management/popout_windows.test.ts` | The window title assertions read the display name from brand/brand.json instead of expecting Mattermost. |
| `src/main/app/initialize.ts` | The Windows AppUserModelID and the URL schemes registered at start-up are read from the brand values instead of being written as Mattermost.Desktop and the single mattermost scheme. |
| `src/main/notifications/dnd-windows.ts` | The app id passed to the Windows focus assist check is read from the brand values instead of being written as Mattermost.Desktop. |
| `src/main/utils.ts` | The User-Agent filter removes the tokens that name this product through isProductToken from brand/src/common/userAgent.ts, and the app id in the macOS screen capture permission reset command is read from the brand values. The Mattermost/<version> token appended to the User-Agent is unchanged. |
| `patches/app-builder-lib+26.6.0.patch` | The patched MSI template takes the product name shown by Windows and the name of the executable to close from the packager instead of the written values Mattermost and Mattermost.exe, and no longer searches for or removes earlier Mattermost installations. |
| `src/main/ParseArgs.ts` | The command line parser finds deep links of every registered scheme and rewrites an otalk:// link to mattermost:// through brand/src/common/deepLink.ts. |
| `src/main/app/utils.ts` | getDeeplinkingURL rewrites an otalk:// link to mattermost:// through brand/src/common/deepLink.ts before the unchanged checks. |
| `src/common/config/buildConfig.ts` | The update settings and addresses (update notifications, update feed, store pages, Linux update pages) are read from the brand values instead of pointing at Mattermost addresses, and the protocols that are opened without asking include the URL schemes of the brand values. |
| `src/app/serverHub.ts` | The check for a server that still has its default site name goes through isDefaultSiteName from brand/src/common/serverName.ts, which also knows the default site name of an OKR Best server. |
| `i18n/i18n.ts` | Each translation catalog is passed through brandMessages from brand/src/common/brandMessages.ts when it is loaded, which shows the display name in the messages that name the product. The catalog files are unchanged. |
| `src/common/constants.ts` | The connectivity check address and the default help, Academy, report-a-problem, upgrade and changelog links are read from the brand values instead of pointing at Mattermost addresses. |
| `src/main/updateNotifier.ts` | The file name of the installer to download is built from the package name of the brand values instead of mattermost-desktop. |
| `src/app/menus/appMenu/help.test.js` | The expected report-a-problem links are read from common/constants instead of being written as Mattermost addresses. |
| `e2e/specs/menu_bar/help_menu.test.ts` | The expected host of the default help link is read from brand/brand.json instead of docs.mattermost.com. |
| `src/common/config/policyConfigLoader.test.js` | The expected policy registry path is read from the brand values instead of SOFTWARE\Policies\Mattermost, and a test checks that no other policy key is read. |
| `src/common/config/policyConfigLoader.ts` | The Windows registry path of the administrator policies is read from the brand values instead of SOFTWARE\Policies\Mattermost. |
| `e2e/specs/policy/policy.test.ts` | The registry paths the policy tests write to are read from brand/brand.json instead of SOFTWARE\Policies\Mattermost. |
| `AGENTS.md` | Added the section that describes the spec-kit and Superpowers workflow of this fork, and the block that names the current plan, below the first heading. |
| `.gitignore` | Added rules that ignore the local state and scratch paths of the workflow. |
