// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

const fs = require('fs');
const path = require('path');

const HtmlWebpackPlugin = require('html-webpack-plugin');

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
        const {BrandModulesPlugin} = require('./webpackRenderer');

        const swaps = [
            ['src/renderer/components/Images/Logo.tsx', 'brand/src/renderer/Logo.tsx'],
            ['src/renderer/components/LoadingAnimation/LoadingIcon.tsx', 'brand/src/renderer/LoadingIcon.tsx'],
            ['src/assets/thumbnails/mattermost.svg', 'brand/assets/thumbnails/mattermost.svg'],
        ];

        const inRepo = (file) => path.join(repoRoot, file);

        // What webpack hands to the plugin once it has resolved a module to `file`.
        const resolved = (file) => ({
            resource: file,
            context: path.dirname(file),
            request: `/loaders/babel-loader.js!${file}`,
            userRequest: file,
        });

        const configuredPlugin = () => config.plugins.find((plugin) => plugin instanceof BrandModulesPlugin);

        it('should be part of the configuration with the three swaps', () => {
            expect(configuredPlugin()).toBeDefined();
            expect(configuredPlugin().notApplied().sort()).toEqual(swaps.map(([upstream]) => upstream).sort());
        });

        it.each(swaps)('should bundle the brand file in place of %s', (upstream, replacement) => {
            expect(fs.existsSync(inRepo(upstream))).toBe(true);
            expect(fs.existsSync(inRepo(replacement))).toBe(true);

            const createData = resolved(inRepo(upstream));

            expect(new BrandModulesPlugin(swaps).replace(createData)).toBe(true);
            expect(createData.resource).toBe(inRepo(replacement));
        });

        it.each(swaps)('should resolve the imports of the file that replaces %s from its own folder', (upstream, replacement) => {
            // webpack resolves a module's relative imports from `context`. Left at the
            // upstream folder, `../common/brand` in the brand file is not found.
            const createData = resolved(inRepo(upstream));

            new BrandModulesPlugin(swaps).replace(createData);

            expect(createData.context).toBe(path.dirname(inRepo(replacement)));
            expect(createData.request).toBe(`/loaders/babel-loader.js!${inRepo(replacement)}`);
            expect(createData.userRequest).toBe(inRepo(replacement));
        });

        it('should leave the other modules alone', () => {
            const plugin = new BrandModulesPlugin(swaps);

            for (const other of ['src/renderer/components/Header/Header.tsx', 'src/assets/thumbnails/pdf.svg', 'src/renderer/components/Images/LogoMark.tsx']) {
                const createData = resolved(inRepo(other));

                expect(plugin.replace(createData)).toBe(false);
                expect(createData).toEqual(resolved(inRepo(other)));
            }
        });

        it('should match a Windows path whatever the case of the drive letter', () => {
            const originalPlatform = process.platform;
            Object.defineProperty(process, 'platform', {value: 'win32'});
            try {
                const [upstream, replacement] = swaps[0];
                const createData = resolved(inRepo(upstream).toUpperCase());

                expect(new BrandModulesPlugin(swaps).replace(createData)).toBe(true);
                expect(createData.resource).toBe(inRepo(replacement));
            } finally {
                Object.defineProperty(process, 'platform', {value: originalPlatform});
            }
        });

        describe('when it is applied to a compilation', () => {
            // The two hooks of webpack the plugin uses, reduced to what it calls on them.
            function compile(plugin, resolvedFiles) {
                const taps = {};
                const keep = (hook) => ({
                    tap: (name, fn) => {
                        taps[hook] = fn;
                    },
                });
                const compilation = {errors: [], hooks: {seal: keep('seal')}};
                const factory = {hooks: {afterResolve: keep('afterResolve')}};
                plugin.apply({
                    webpack: {WebpackError: Error},
                    hooks: {
                        normalModuleFactory: {tap: (name, fn) => fn(factory)},
                        thisCompilation: {tap: (name, fn) => fn(compilation)},
                    },
                });
                for (const file of resolvedFiles) {
                    taps.afterResolve({createData: resolved(file)});
                }
                taps.seal();
                return compilation.errors.map((error) => error.message);
            }

            it('should let the build pass when every module was replaced', () => {
                expect(compile(new BrandModulesPlugin(swaps), swaps.map(([upstream]) => inRepo(upstream)))).toEqual([]);
            });

            it('should fail the build and name the module that was not replaced', () => {
                // Otherwise the app would ship the upstream logo and nobody would notice.
                const errors = compile(new BrandModulesPlugin(swaps), [inRepo(swaps[0][0]), inRepo(swaps[2][0])]);

                expect(errors).toHaveLength(1);
                expect(errors[0]).toContain(swaps[1][0]);
            });

            it('should remember a replacement across the rebuilds of watch mode', () => {
                const plugin = new BrandModulesPlugin(swaps);
                compile(plugin, swaps.map(([upstream]) => inRepo(upstream)));

                // A rebuild resolves only the modules that changed.
                expect(compile(plugin, [])).toEqual([]);
            });
        });
    });
});
