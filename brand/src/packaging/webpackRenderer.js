// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Wraps the webpack configuration of the internal views (webpack.config.renderer.js).

const path = require('path');

const HtmlWebpackPlugin = require('html-webpack-plugin');
const webpack = require('webpack');

const brand = require('../../brand.json');

const repoRoot = path.resolve(__dirname, '../../..');

// Upstream modules that draw the Mattermost logo, and the brand files bundled in
// their place. The upstream files stay as they are: Jest does not use this
// configuration, so the upstream tests keep importing the upstream components.
const REPLACED_MODULES = [
    ['src/renderer/components/Images/Logo.tsx', 'brand/src/renderer/Logo.tsx'],
    ['src/renderer/components/LoadingAnimation/LoadingIcon.tsx', 'brand/src/renderer/LoadingIcon.tsx'],
    ['src/assets/thumbnails/mattermost.svg', 'brand/assets/thumbnails/mattermost.svg'],
];

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// The pattern is the absolute path of the upstream file. It never matches an
// import request, only the file a request was resolved to, so the swap happens
// whether the module was imported through an alias or a relative path.
function moduleReplacement([upstream, replacement]) {
    const upstreamFile = path.join(repoRoot, upstream);
    const brandFile = path.join(repoRoot, replacement);

    return new webpack.NormalModuleReplacementPlugin(
        new RegExp(`^${escapeRegExp(upstreamFile)}$`),
        ({createData}) => {
            // Given a path, the plugin replaces `resource` alone and leaves `context` at the
            // upstream folder, so the relative imports of the brand file would be resolved
            // from there. Every field that names the file is moved instead.
            createData.resource = brandFile;
            createData.context = path.dirname(brandFile);
            for (const field of ['request', 'userRequest']) {
                if (typeof createData[field] === 'string') {
                    createData[field] = createData[field].split(upstreamFile).join(brandFile);
                }
            }
        },
    );
}

// Every internal view has an HtmlWebpackPlugin whose title names the product.
// The plugin keeps the options it was created with in `userOptions` (html-webpack-plugin 5),
// so each one is rebuilt with the same options and a branded title.
function withBrandTitle(plugin) {
    if (!(plugin instanceof HtmlWebpackPlugin)) {
        return plugin;
    }
    const {title} = plugin.userOptions;
    if (typeof title !== 'string') {
        return plugin;
    }
    return new HtmlWebpackPlugin({
        ...plugin.userOptions,
        title: title.split(brand.messages.productToken).join(brand.displayName),
    });
}

/**
 * @param {object} config the configuration built by webpack.config.renderer.js
 * @returns {object} a new configuration with the brand applied
 */
function applyBrand(config) {
    return {
        ...config,
        plugins: [
            ...(config.plugins || []).map(withBrandTitle),
            ...REPLACED_MODULES.map(moduleReplacement),
        ],
    };
}

module.exports = {applyBrand};
