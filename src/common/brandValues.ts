// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// GENERATED FILE. Do not edit by hand.
// Source: brand/brand.json. Regenerate with `node brand/tools/sync-brand-values.mjs`.
// This module must not import anything. `npm run check-build-config` compiles
// src/common/config/buildConfig.ts on its own, and this file is part of that build.

const brandValues = {
    displayName: 'O\'talk',
    fileName: 'Otalk',
    packageName: 'otalk-desktop',
    appId: 'com.okrbest.otalk.Desktop',
    description: 'O\'talk Desktop',
    company: {
        name: 'OKR Best Inc',
        email: 'team@okr.best',
    },
    homepage: 'https://okr.best',
    repository: 'https://github.com/okrbest/okrbest-desktop',
    protocol: {
        name: 'O\'talk',
        schemes: [
            'otalk',
            'mattermost',
        ],
    },
    windows: {
        policyRegistryPath: 'SOFTWARE\\Policies\\Otalk',
        msiUpgradeCode: '{AE08F6FC-04F1-47CC-BF77-F53F2A338EB6}',
    },
    linux: {
        startupWMClass: 'com.okrbest.otalk.Desktop',
    },
    mac: {
        usageDescriptions: {
            NSMicrophoneUsageDescription: 'Microphone access is used to capture audio for voice communication and recordings.',
            NSCameraUsageDescription: 'Camera access is used to capture video for video conferencing and recordings.',
            NSFocusStatusUsageDescription: 'Focus status is used by O\'talk to determine whether to send notifications or not.',
        },
    },
    urls: {
        help: 'https://okr.best',
        reportProblem: 'https://okr.best',
        upgrade: 'https://okr.best',
        changelog: 'https://okr.best',
        linuxUpdate: 'https://okr.best',
        linuxRelease: 'https://github.com/okrbest/okrbest-desktop/releases/tag',
        onlineCheck: 'https://team.okrbest.com/api/v4/system/ping',
        academy: '',
        updateFeed: 'https://releases.okrbest.com/desktop',
        macAppStoreUpdate: '',
        windowsStoreUpdate: '',
    },
    features: {
        updateNotifications: true,
    },
    distribution: {
        windows: {
            signing: {
                accountName: '',
                certificateProfileName: '',
                endpoint: '',
                publisherName: '',
            },
        },
        apple: {
            teamId: '',
        },
        notifications: {
            username: 'OtalkRelease',
            iconUrl: 'https://raw.githubusercontent.com/okrbest/okrbest-desktop/master/brand/assets/linux/app_icon.png',
        },
        e2e: {
            reportsUrl: '',
        },
        docs: {
            repository: '',
        },
    },
    server: {
        defaultSiteNames: [
            'Mattermost',
            'O\'talk',
        ],
    },
    messages: {
        productToken: 'Mattermost',
        keys: [
            'main.app.app.handleAppCertificateError.certError.dialog.message',
            'main.menus.app.help.academy',
            'renderer.components.configureServer.url.info',
            'renderer.components.configureServer.url.notMattermost',
            'renderer.components.configureServer.url.urlNotMatched',
            'renderer.components.configureServer.url.urlUpdated',
            'renderer.components.developerModeIndicator.tooltip',
            'renderer.components.newServerModal.serverURL.description',
            'renderer.components.newServerModal.warning.notMattermost',
            'renderer.components.newServerModal.warning.urlNotMatched',
            'renderer.components.newServerModal.warning.urlUpdated',
            'renderer.components.welcomeScreen.slides.welcome.subtitle',
        ],
    },
    retained: {
        userAgentToken: 'Mattermost',
        schemes: [
            'mattermost',
        ],
        devScheme: 'mattermost-dev',
        cookies: [
            'MMUSERID',
            'MMCSRF',
            'MMAUTHTOKEN',
        ],
        headers: [
            'X-Mattermost-Preauth-Secret',
        ],
        pluginIds: [
            'com.mattermost.calls',
            'com.mattermost.calls_v2',
            'com.mattermost.nps',
            'com.mattermost.plugin-channel-export',
        ],
        apiPackage: '@mattermost/desktop-api',
        internalProtocol: 'mattermost-desktop',
    },
};

export default brandValues;
