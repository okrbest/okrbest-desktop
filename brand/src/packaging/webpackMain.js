// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Wraps the webpack configuration of the main process (webpack.config.main.js).

const CopyPlugin = require('copy-webpack-plugin');

const BOOTSTRAP_ENTRY = './brand/src/main/bootstrap.ts';

// The app reads its tray, menu bar, notification and window icons at run time
// from `assets/` next to the bundle. brand/assets mirrors the layout of
// src/assets, so copying it afterwards with `force` replaces the upstream icons
// without touching the code that loads them. A higher priority is copied later.
const BRAND_ASSETS_PATTERN = {
    from: '**/*',
    context: 'brand/assets',
    to: 'assets/',
    force: true,
    priority: 10,
    noErrorOnMissing: true,
    globOptions: {

        // The icon sources and the manifest are inputs of brand/tools, not part of the app.
        ignore: ['**/source/**', '**/manifest.json'],
    },
};

function withBootstrap(entry) {
    return {
        ...entry,

        // Entry modules run in order. The bootstrap pins the user data folder and
        // sets the display name before any upstream module reads a path.
        index: [BOOTSTRAP_ENTRY, ...[].concat(entry.index)],
    };
}

function withBrandAssets(plugins) {
    const copyPlugin = plugins.find((plugin) => plugin instanceof CopyPlugin);
    if (!copyPlugin) {
        return [...plugins, new CopyPlugin({patterns: [BRAND_ASSETS_PATTERN]})];
    }

    // One plugin instance orders its patterns by priority, so the brand pattern joins the upstream one.
    const combined = new CopyPlugin({
        patterns: [...copyPlugin.patterns, BRAND_ASSETS_PATTERN],
        options: copyPlugin.options,
    });
    return plugins.map((plugin) => (plugin === copyPlugin ? combined : plugin));
}

/**
 * @param {object} config the configuration built by webpack.config.main.js
 * @returns {object} a new configuration with the brand applied
 */
function applyBrand(config) {
    return {
        ...config,
        entry: withBootstrap(config.entry),
        plugins: withBrandAssets(config.plugins || []),
    };
}

module.exports = {applyBrand};
