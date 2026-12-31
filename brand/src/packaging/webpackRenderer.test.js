// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

const fs = require('fs');
const path = require('path');

const HtmlWebpackPlugin = require('html-webpack-plugin');
const webpack = require('webpack');

const brand = require('../../brand.json');

const repoRoot = path.resolve(__dirname, '../../..');

describe('webpack.config.renderer.js', () => {
    const config = require('../../../webpack.config.renderer.js');

    const htmlPlugins = () => config.plugins.filter((plugin) => plugin instanceof HtmlWebpackPlugin);

    describe('page titles', () => {
        it('should still build one page per internal view', () => {
            expect(htmlPlugins()).toHaveLength(Object.keys(config.entry).length);
        });

        it('should show the display name in every page title', () => {
            for (const plugin of htmlPlugins()) {
                expect(plugin.userOptions.title).toContain(brand.displayName);
            }
        });

        it('should not leave the upstream product name in any page title', () => {
            for (const plugin of htmlPlugins()) {
                expect(plugin.userOptions.title).not.toContain('Mattermost');
            }
        });
    });

    // The logo components and the thumbnail of the update download are swapped when the
    // views are bundled. Jest does not use this configuration, so the upstream tests
    // still import the upstream components.
    describe('logo modules', () => {
        // What webpack hands to the plugin once it has resolved a module to `upstream`.
        const resolved = (upstream) => {
            const resource = path.join(repoRoot, upstream);
            return {
                resource,
                context: path.dirname(resource),
                request: `/loaders/babel-loader.js!${resource}`,
                userRequest: resource,
            };
        };

        // Runs the replacement plugins the way webpack does after resolving a module.
        const moduleAfterReplacement = (upstream) => {
            const createData = resolved(upstream);
            const plugins = config.plugins.filter((candidate) => candidate instanceof webpack.NormalModuleReplacementPlugin);
            for (const plugin of plugins) {
                if (plugin.resourceRegExp.test(createData.resource)) {
                    expect(typeof plugin.newResource).toBe('function');
                    plugin.newResource({createData});
                }
            }
            return createData;
        };
        const relative = (file) => path.relative(repoRoot, file);

        const swaps = [
            ['src/renderer/components/Images/Logo.tsx', 'brand/src/renderer/Logo.tsx'],
            ['src/renderer/components/LoadingAnimation/LoadingIcon.tsx', 'brand/src/renderer/LoadingIcon.tsx'],
            ['src/assets/thumbnails/mattermost.svg', 'brand/assets/thumbnails/mattermost.svg'],
        ];

        it.each(swaps)('should bundle the brand file in place of %s', (upstream, replacement) => {
            expect(fs.existsSync(path.join(repoRoot, upstream))).toBe(true);
            expect(relative(moduleAfterReplacement(upstream).resource)).toBe(replacement);
            expect(fs.existsSync(path.join(repoRoot, replacement))).toBe(true);
        });

        it.each(swaps)('should resolve the imports of the file that replaces %s from its own folder', (upstream, replacement) => {
            // webpack resolves a module's relative imports from `context`. Left at the
            // upstream folder, `../common/brand` in the brand file is not found.
            const createData = moduleAfterReplacement(upstream);

            expect(relative(createData.context)).toBe(path.dirname(replacement));
            expect(createData.request).toBe(`/loaders/babel-loader.js!${path.join(repoRoot, replacement)}`);
            expect(relative(createData.userRequest)).toBe(replacement);
        });

        it('should leave the other modules alone', () => {
            for (const other of ['src/renderer/components/Header/Header.tsx', 'src/assets/thumbnails/pdf.svg', 'src/renderer/components/Images/LogoMark.tsx']) {
                expect(moduleAfterReplacement(other)).toEqual(resolved(other));
            }
        });

        it('should not react to a request that has not been resolved yet', () => {
            const plugins = config.plugins.filter((candidate) => candidate instanceof webpack.NormalModuleReplacementPlugin);

            for (const plugin of plugins) {
                expect(plugin.resourceRegExp.test('renderer/components/Images/Logo')).toBe(false);
                expect(plugin.resourceRegExp.test('assets/thumbnails/mattermost.svg')).toBe(false);
            }
        });
    });
});
