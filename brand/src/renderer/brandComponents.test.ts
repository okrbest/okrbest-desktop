// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import fs from 'fs';
import path from 'path';

import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

import brand from '../common/brand';

import LoadingIcon from './LoadingIcon';
import Logo from './Logo';

const repoRoot = path.resolve(__dirname, '../../..');
const read = (file: string) => fs.readFileSync(path.join(repoRoot, file), 'utf8');

const markPath = (/<path[^>]*\sd="([^"]+)"/).exec(read('brand/assets/source/mark.svg'))![1];
const classNames = (source: string) => new Set(Array.from(source.matchAll(/class(?:Name)?=['"]([^'"]+)['"]/g), (match) => match[1]));

describe('brand/src/renderer/Logo', () => {
    it('should draw the mark from the Figma source', () => {
        expect(renderToStaticMarkup(React.createElement(Logo))).toContain(`d="${markPath}"`);
    });

    it('should spell the display name next to the mark', () => {
        expect(renderToStaticMarkup(React.createElement(Logo))).toContain(`>${brand.displayName.replace('\'', '&#x27;')}</text>`);
    });

    it('should keep the size and the text colour of the upstream logo', () => {
        const markup = renderToStaticMarkup(React.createElement(Logo));

        expect(markup).toContain('width="170"');
        expect(markup).toContain('height="28"');
        expect(markup).toContain('viewBox="0 0 170 28"');
        expect(markup).toContain('var(--center-channel-color)');
    });

    it('should take the size it is given', () => {
        const markup = renderToStaticMarkup(React.createElement(Logo, {width: 85, height: 14}));

        expect(markup).toContain('width="85"');
        expect(markup).toContain('height="14"');
    });
});

describe('brand/src/renderer/LoadingIcon', () => {
    const markup = () => renderToStaticMarkup(React.createElement(LoadingIcon));
    const upstream = read('src/renderer/components/LoadingAnimation/LoadingIcon.tsx');

    // The upstream icon turns a compass needle. The mark has no needle, so the
    // two masks that only shape the needle's shadow have nothing to cut.
    const notNeeded = ['LoadingAnimation__compass-needle-behind-mask', 'LoadingAnimation__compass-needle-front-mask'];

    it('should keep every class the loading animation and its styles look for', () => {
        const brandClasses = classNames(markup());

        for (const name of classNames(upstream)) {
            if (!notNeeded.includes(name)) {
                expect(brandClasses).toContain(name);
            }
        }
    });

    it('should keep the canvas of the upstream icon', () => {
        expect(markup()).toContain('viewBox="0 0 104 104"');
        expect(markup()).toContain('width="104"');
    });

    it('should not draw the upstream needle', () => {
        const needle = (/compass-needle'>[\s\S]*?d='([^']{40})/).exec(upstream)![1];

        expect(markup()).not.toContain(needle);
    });

    it('should take its colour from the surrounding text', () => {
        expect(markup()).toContain('fill="currentColor"');
    });
});
