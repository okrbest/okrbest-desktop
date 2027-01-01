// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Wraps the upstream electron-builder configuration. `electron-builder.ts`
// passes its configuration through `applyBrand` and exports the result, so the
// upstream file keeps its own values and every brand value is set here.
// electron-builder loads the .ts configuration through jiti, which is why this
// module is CommonJS.

const path = require('path');

const {writeMasEntitlements} = require('./masEntitlements');
const {assertSigningValues} = require('./signingGuard');

const brand = require('../../brand.json');

const REPOSITORY_ROOT = path.resolve(__dirname, '../../..');

// The product is packaged under the file name: the executable, the install
// folder and the user data folder are all made from `productName`, and the
// deb/rpm install scripts break on an apostrophe in a path. The display name
// goes into the fields that are only shown to the user. At run time
// brand/src/main/bootstrap.ts switches `app.name` to the display name.
function names(config) {
    return {
        productName: brand.fileName,
        copyright: `Copyright © ${new Date().getFullYear()} ${brand.company.name}`,
        extraMetadata: {
            ...config.extraMetadata,

            // `app.name` of the packaged app comes from this productName.
            productName: brand.fileName,
            name: brand.packageName,
            description: brand.description,

            // An object, not a string: a string leaves the vendor empty and the deb/rpm build fails.
            author: {name: brand.company.name, email: brand.company.email},
            homepage: brand.homepage,
            repository: {type: 'git', url: brand.repository},
        },
        deb: {
            ...config.deb,
            synopsis: `${brand.displayName} Desktop App`,
        },
        linux: {
            ...config.linux,
            desktop: {
                ...config.linux?.desktop,
                entry: {
                    ...config.linux?.desktop?.entry,
                    Name: brand.displayName,
                },
            },
        },
        mac: {
            ...config.mac,
            extendInfo: {
                ...config.mac?.extendInfo,

                // Electron finds its helper apps by CFBundleName, so it stays the file name.
                CFBundleName: brand.fileName,
                CFBundleDisplayName: brand.displayName,
            },
        },
        msi: {
            ...config.msi,
            shortcutName: brand.displayName,
        },
    };
}

// Icons the packager reads. Only the files that carry the brand are redirected:
// `directories.buildResources` stays on src/assets, so every other resource the
// packager looks up is found where the upstream configuration expects it.
const BRAND_ASSETS = 'brand/assets';
const UPSTREAM_LINUX_ASSETS = 'src/assets/linux';

function assets(config) {
    return {
        mac: {
            ...config.mac,
            icon: `${BRAND_ASSETS}/icon.icns`,
        },
        win: {
            ...config.win,
            icon: `${BRAND_ASSETS}/icon.ico`,
        },
        linux: {
            ...config.linux,

            // The icon whose plate fills the image, not the macOS one with a margin.
            icon: `${BRAND_ASSETS}/linux/app_icon.png`,

            // The desktop entry script, the icon and the README that ship next to the executable.
            extraFiles: (config.linux?.extraFiles || []).map((entry) => {
                return entry.from === UPSTREAM_LINUX_ASSETS ? {...entry, from: `${BRAND_ASSETS}/linux`} : entry;
            }),
        },
        dmg: {
            ...config.dmg,
            background: `${BRAND_ASSETS}/osx/DMG_BG.png`,
        },
    };
}

// Identifiers the operating system keys the app by. None of them may be shared
// with the Mattermost desktop app, or the two would replace each other on install
// and share notifications, task bar groups and policies.
function identifiers(config) {
    return {

        // The macOS bundle id and the Windows AppUserModelID.
        appId: brand.appId,
        extraMetadata: {
            ...config.extraMetadata,

            // Electron expects the name of the desktop file here and drops the `.desktop`
            // extension to get the window class. The desktop file is named after the
            // executable, which is named after the app id.
            desktopName: `${brand.appId}.desktop`,

            // Read by the patched MSI template (patches/app-builder-lib+*.patch) as the product
            // name, which is what Windows lists under installed apps. `productName` cannot
            // carry the apostrophe because it also names the executable and the install folder.
            productDisplayName: brand.displayName,
        },
        linux: {
            ...config.linux,
            appId: brand.appId,
            executableName: brand.appId,
            desktop: {
                ...config.linux?.desktop,
                entry: {
                    ...config.linux?.desktop?.entry,
                    StartupWMClass: brand.linux.startupWMClass,
                },
            },
        },
        msi: {
            ...config.msi,
            upgradeCode: brand.windows.msiUpgradeCode,
        },
    };
}

// Administrator policy templates. The app reads its policies from its own
// namespace (src/common/config/policyConfigLoader.ts), so it ships its own
// templates in place of the upstream ones. The upstream files under resources/
// are not changed.
const UPSTREAM_GPO_TEMPLATES = 'resources/windows/gpo';
const BRAND_POLICY = 'brand/policy';

function policyTemplates(config) {
    return {
        win: {
            ...config.win,
            extraFiles: (config.win?.extraFiles || []).map((entry) => {
                if (entry.from !== UPSTREAM_GPO_TEMPLATES) {
                    return entry;
                }
                return {...entry, from: BRAND_POLICY, filter: ['otalk.admx', 'en-US/otalk.adml', 'README.md']};
            }),
        },
        mac: {
            ...config.mac,
            extraResources: [
                ...(config.mac?.extraResources || []),
                {from: `${BRAND_POLICY}/mdm`, to: 'mdm'},
            ],
        },
    };
}

// The notice of the upstream files this fork changed (Apache-2.0, section 4(b)).
// It ships where the upstream configuration puts LICENSE.txt and NOTICE.txt.
const CHANGE_NOTICE = {from: 'brand', filter: ['UPSTREAM-CHANGES.md']};

function changeNotice(config) {
    return {
        linux: {
            ...config.linux,
            extraFiles: [...(config.linux?.extraFiles || []), CHANGE_NOTICE],
        },
        mac: {
            ...config.mac,
            extraResources: [...(config.mac?.extraResources || []), CHANGE_NOTICE],
        },
        win: {
            ...config.win,
            extraFiles: [...(config.win?.extraFiles || []), CHANGE_NOTICE],
        },
    };
}

// The texts macOS shows when it asks the user for a permission.
function usageDescriptions(config) {
    return {
        mac: {
            ...config.mac,
            extendInfo: {
                ...config.mac?.extendInfo,
                ...brand.mac.usageDescriptions,
            },
        },
    };
}

// URL schemes registered with the operating system at install time. The retained
// scheme is the one the server builds its "open in app" links with.
function protocols() {
    return {
        protocols: [{name: brand.protocol.name, schemes: brand.protocol.schemes}],
    };
}

// Windows code signing with the Azure signing service. The account, the
// certificate profile, the service address and the publisher name are public
// values of the brand definition; the credentials reach the build through the
// environment. electron-builder.ts adds the signing options only when
// AZURE_CLIENT_ID is set, and it carries the upstream account: every value that
// names who signs is replaced here, whatever the upstream file says.
const AZURE_SIGNING_FIELDS = [
    ['codeSigningAccountName', 'accountName'],
    ['certificateProfileName', 'certificateProfileName'],
    ['endpoint', 'endpoint'],
    ['publisherName', 'publisherName'],
];

function azureSignOptions(upstreamOptions) {
    if (!process.env.AZURE_CLIENT_ID) {
        // No signing environment: a developer machine or the pull request checks. The package is not signed.
        return null;
    }

    const values = brand.distribution.windows.signing;
    const empty = AZURE_SIGNING_FIELDS.filter(([, name]) => !values[name]).map(([, name]) => `distribution.windows.signing.${name}`);
    if (empty.length > 0) {
        throw new Error(`AZURE_CLIENT_ID is set, but these values of brand/brand.json are empty: ${empty.join(', ')}`);
    }

    return {
        ...upstreamOptions,
        ...Object.fromEntries(AZURE_SIGNING_FIELDS.map(([option, name]) => [option, values[name]])),
    };
}

// The Mac App Store build is signed with a copy of the upstream entitlements in
// which the team and the app identifier are the ones of the brand. The copy is
// written by the beforePack hook below. It goes to the output directory: dist/
// is packed into the app as a whole.
const MAS_ENTITLEMENTS = 'release/brand/entitlements.mas.plist';

function signing(config) {
    return {
        win: {
            ...config.win,
            azureSignOptions: azureSignOptions(config.win?.azureSignOptions),
        },
        mas: {
            ...config.mas,
            entitlements: MAS_ENTITLEMENTS,
        },
    };
}

// The hook electron-builder runs before it packages a target. The signing guard
// runs first and the upstream hook after it, so a workflow that has to sign
// stops before anything is packaged when a signing value is missing.
function runHook(hook, context) {
    if (!hook) {
        return undefined;
    }
    if (typeof hook === 'function') {
        return hook(context);
    }

    // electron-builder takes the hook as a path from the project directory.
    // eslint-disable-next-line global-require
    const loaded = require(path.resolve(REPOSITORY_ROOT, hook));
    return (loaded.default || loaded)(context);
}

// `hooks` is applied before `signing`, so `config` still carries the upstream
// hook and the upstream entitlements file.
function hooks(config) {
    const upstreamBeforePack = config.beforePack;
    const upstreamMasEntitlements = config.mas?.entitlements;

    return {
        beforePack: async (context) => {
            assertSigningValues(context);

            if (context.electronPlatformName === 'mas' && upstreamMasEntitlements) {
                writeMasEntitlements({
                    source: path.resolve(REPOSITORY_ROOT, upstreamMasEntitlements),
                    destination: path.resolve(REPOSITORY_ROOT, MAS_ENTITLEMENTS),
                    teamId: brand.distribution.apple.teamId,
                    appId: brand.appId,
                });
            }

            await runHook(upstreamBeforePack, context);
        },
    };
}

/**
 * @param {object} config the configuration built by electron-builder.ts
 * @param {object} pkg the contents of package.json
 * @returns {object} a new configuration with the brand applied
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function applyBrand(config, pkg) {
    return [names, assets, identifiers, protocols, usageDescriptions, policyTemplates, changeNotice, hooks, signing].reduce((branded, section) => ({...branded, ...section(branded)}), {...config});
}

module.exports = {applyBrand};
