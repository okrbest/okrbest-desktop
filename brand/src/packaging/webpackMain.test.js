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

        it('should not fail the build while the brand assets are not generated yet', () => {
            expect(brandPattern().noErrorOnMissing).toBe(true);
        });

        it('should leave the icon sources and the manifest out of the app', () => {
            const ignored = brandPattern().globOptions.ignore;

            expect(ignored).toEqual(expect.arrayContaining(['**/source/**', '**/manifest.json']));
        });
    });
});
