// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Wraps the webpack configuration of the internal views (webpack.config.renderer.js).

const path = require('path');

const HtmlWebpackPlugin = require('html-webpack-plugin');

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

// Windows names the same file with either case of the drive letter.
const fileKey = (file) => (process.platform === 'win32' ? path.normalize(file).toLowerCase() : path.normalize(file));

/**
 * Bundles a brand file in place of an upstream module.
 *
 * The module is recognised by the file webpack resolved the import to, so it does
 * not matter whether it was imported through an alias or a relative path. If a
 * listed module is never met, the build fails: the app would otherwise ship the
 * upstream logo without anyone noticing.
 */
class BrandModulesPlugin {
    constructor(replacements = REPLACED_MODULES, root = repoRoot) {
        this.replacements = replacements.map(([upstream, replacement]) => ({
            upstream,
            brandFile: path.join(root, replacement),
            key: fileKey(path.join(root, upstream)),
        }));
        this.applied = new Set();
    }

    /**
     * @param {object} createData what webpack resolved for a module
     * @returns {boolean} whether the module was replaced
     */
    replace(createData) {
        const upstreamFile = createData.resource;
        const entry = upstreamFile && this.replacements.find(({key}) => key === fileKey(upstreamFile));
        if (!entry) {
            return false;
        }

        // `context` is where the relative imports of the module are resolved from. It has to
        // move with the file, or `../common/brand` in the brand file is looked up next to the
        // upstream one. The request strings name the file as well.
        createData.resource = entry.brandFile;
        createData.context = path.dirname(entry.brandFile);
        for (const field of ['request', 'userRequest']) {
            if (typeof createData[field] === 'string') {
                createData[field] = createData[field].split(upstreamFile).join(entry.brandFile);
            }
        }

        // Kept for the life of the plugin: a rebuild in watch mode resolves only what changed.
        this.applied.add(entry.upstream);
        return true;
    }

    notApplied() {
        return this.replacements.map(({upstream}) => upstream).filter((upstream) => !this.applied.has(upstream));
    }

    apply(compiler) {
        const name = 'BrandModulesPlugin';

        compiler.hooks.normalModuleFactory.tap(name, (factory) => {
            factory.hooks.afterResolve.tap(name, (resolveData) => {
                this.replace(resolveData.createData);
            });
        });

        compiler.hooks.thisCompilation.tap(name, (compilation) => {
            compilation.hooks.seal.tap(name, () => {
                for (const upstream of this.notApplied()) {
                    compilation.errors.push(new compiler.webpack.WebpackError(
                        `brand: ${upstream} was not bundled, so its brand replacement was not applied. ` +
                        'If upstream moved or renamed the file, update REPLACED_MODULES in brand/src/packaging/webpackRenderer.js.',
                    ));
                }
            });
        });
    }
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
            new BrandModulesPlugin(),
        ],
    };
}

module.exports = {applyBrand, BrandModulesPlugin};
