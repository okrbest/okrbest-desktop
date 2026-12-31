// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

const path = require('path');

const CopyPlugin = require('copy-webpack-plugin');

const repoRoot = path.resolve(__dirname, '../../..');

describe('webpack.config.main.js', () => {
    const config = require('../../../webpack.config.main.js');

    const resolveEntry = (entry) => path.resolve(repoRoot, entry);
    const copyPatterns = () => config.plugins.
        filter((plugin) => plugin instanceof CopyPlugin).
        flatMap((plugin) => plugin.patterns);
    const brandPattern = () => copyPatterns().find((pattern) => {
        return path.resolve(repoRoot, pattern.context || '') === path.join(repoRoot, 'brand/assets');
    });

    describe('entry', () => {
        it('should run the brand bootstrap before the upstream entry point', () => {
            expect(Array.isArray(config.entry.index)).toBe(true);
            expect(config.entry.index.map(resolveEntry)).toEqual([
                path.join(repoRoot, 'brand/src/main/bootstrap.ts'),
                path.join(repoRoot, 'src/main/app/index.ts'),
            ]);
        });
    });

    describe('assets', () => {
        it('should still copy the upstream assets', () => {
            expect(copyPatterns()).toContainEqual(expect.objectContaining({from: 'assets/**/*', context: 'src'}));
        });

        it('should copy the brand assets over the upstream ones', () => {
            const pattern = brandPattern();
            const upstream = copyPatterns().find((candidate) => candidate.context === 'src');

            expect(pattern).toBeDefined();
            expect(pattern.to.replace(/\/$/, '')).toBe('assets');
            expect(pattern.force).toBe(true);
            expect(pattern.priority).toBeGreaterThan(upstream.priority || 0);
        });

        it('should fail the build when no brand asset is copied', () => {
            // Without this the app would ship the upstream icons and nobody would notice.
            expect(brandPattern().noErrorOnMissing).toBeFalsy();
        });

        describe('which files are copied', () => {
            const {brandAssetsFilter} = require('./webpackMain');

            const assets = path.join(repoRoot, 'brand/assets');
            const copies = (...parts) => brandPattern().filter(path.join(assets, ...parts));

            it('should copy the icons', () => {
                expect(copies('icon.ico')).toBe(true);
                expect(copies('linux', 'app_icon.png')).toBe(true);
                expect(copies('osx', 'menuIcons', 'MenuIcon16Template.png')).toBe(true);
                expect(copies('thumbnails', 'mattermost.svg')).toBe(true);
            });

            it('should leave the icon sources and the manifest out of the app', () => {
                expect(copies('source', 'mark.svg')).toBe(false);
                expect(copies('source', 'SOURCE.md')).toBe(false);
                expect(copies('manifest.json')).toBe(false);
            });

            it('should leave hidden files out of the app', () => {
                expect(copies('.DS_Store')).toBe(false);
                expect(copies('osx', '.DS_Store')).toBe(false);
            });

            it('should decide by the path inside brand/assets, not by the folders above the checkout', () => {
                // C:/Users/<name>/source/repos is where Visual Studio clones by default. A glob
                // such as `**/source/**` is matched against the absolute path and would skip every icon there.
                const elsewhere = path.join(path.sep, 'home', 'user', 'source', 'repos', 'app', 'brand', 'assets');
                const filter = brandAssetsFilter(elsewhere);

                expect(filter(path.join(elsewhere, 'icon.ico'))).toBe(true);
                expect(filter(path.join(elsewhere, 'windows', 'tray_dark.ico'))).toBe(true);
                expect(filter(path.join(elsewhere, 'source', 'mark.svg'))).toBe(false);
            });

            it('should not rely on a glob that is matched against the absolute path', () => {
                expect(brandPattern().globOptions?.ignore).toBeUndefined();
            });
        });
    });
});
