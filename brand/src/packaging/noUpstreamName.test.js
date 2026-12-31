// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// When upstream adds a value that names its product to a build configuration,
// the wrappers under brand/src/packaging do not know about it. These tests find
// such a value in the final configurations (research R14).

const HtmlWebpackPlugin = require('html-webpack-plugin');

const brand = require('../../brand.json');

const UPSTREAM_NAME = /mattermost/i;

// Every string in a configuration, keys included, with the path that leads to it.
function strings(value, trail = []) {
    if (typeof value === 'string') {
        return [{at: trail.join('.'), text: value}];
    }
    if (Array.isArray(value)) {
        return value.flatMap((item, index) => strings(item, [...trail, String(index)]));
    }
    if (value && typeof value === 'object') {
        return Object.entries(value).flatMap(([key, item]) => [
            {at: [...trail, key].join('.'), text: key},
            ...strings(item, [...trail, key]),
        ]);
    }
    return [];
}

describe('upstream product name in the build configurations', () => {
    describe('electron-builder.ts', () => {
        const config = require('../../../electron-builder.ts');

        // Not branded in this phase: the Mac App Store build and the signing settings,
        // which do nothing without upstream credentials.
        const withoutAllowedBlocks = () => {
            const rest = {...config, win: {...config.win, azureSignOptions: undefined}};
            delete rest.mas;
            delete rest.masDev;
            return rest;
        };

        // The scheme the server builds its links with is kept on purpose (FR-011),
        // and paths into the upstream `resources/` folder are file locations, not names.
        const isAllowed = ({at, text}) => {
            return (at.startsWith('protocols.') && brand.retained.schemes.includes(text)) || text.startsWith('resources/') || text.startsWith('./resources/');
        };

        it('should not name the upstream product outside the allowed blocks', () => {
            const leftovers = strings(withoutAllowedBlocks()).filter((entry) => UPSTREAM_NAME.test(entry.text) && !isAllowed(entry));

            expect(leftovers).toEqual([]);
        });

        it('should still hold the blocks that are left as upstream has them', () => {
            expect(config.mas).toBeDefined();
            expect(config.masDev).toBeDefined();
        });

        it('should keep the retained scheme, the one value that names upstream on purpose', () => {
            const kept = strings(withoutAllowedBlocks()).filter((entry) => UPSTREAM_NAME.test(entry.text));

            expect(kept).toEqual([{at: 'protocols.0.schemes.1', text: 'mattermost'}]);
        });
    });

    describe('webpack.config.renderer.js', () => {
        const config = require('../../../webpack.config.renderer.js');

        it('should not name the upstream product in the title of any internal view', () => {
            const titles = config.plugins.
                filter((plugin) => plugin instanceof HtmlWebpackPlugin).
                map((plugin) => plugin.userOptions.title);

            expect(titles.length).toBeGreaterThan(10);
            expect(titles.filter((title) => UPSTREAM_NAME.test(title))).toEqual([]);
        });
    });
});
