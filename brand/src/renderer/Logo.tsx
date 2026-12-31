// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Bundled in place of src/renderer/components/Images/Logo.tsx
// (see brand/src/packaging/webpackRenderer.js). It keeps the props and the
// 170x28 canvas of the upstream logo, so the header that shows it is unchanged.

import React from 'react';

import brand from '../common/brand';

type Props = {
    width?: number;
    height?: number;
}

// The mark of brand/assets/source/mark.svg (380 units wide) and the colours of the Figma symbol.
const MARK_PATH = 'M190 254.659C225.625 254.659 255.966 225.625 255.966 188.694C255.966 153.069 226.931 122.728 190 122.728C154.375 122.728 124.034 151.763 124.034 188.694C124.034 224.319 154.375 254.659 190 254.659ZM190 315.353C259.932 315.353 315.341 258.608 315.341 190.012C315.341 121.416 258.602 64.6594 190 64.6594C121.398 64.6594 64.6594 121.38 64.6594 190C64.6594 258.62 121.38 315.341 190 315.341V315.353ZM0 190C0 84.4431 85.7553 0 190 0C294.245 0 380 85.7553 380 190C380 294.245 294.245 380 190 380C85.7553 380 0 295.557 0 190Z';
const MARK_BACKGROUND = '#0866FF';
const MARK_FOREGROUND = '#FFFFFF';

export default ({
    width = 170,
    height = 28,
}: Props) => (
    <svg
        width={width}
        height={height}
        viewBox='0 0 170 28'
        fill='none'
        xmlns='http://www.w3.org/2000/svg'
    >
        <rect
            width='28'
            height='28'
            rx='6'
            fill={MARK_BACKGROUND}
        />
        <g transform='translate(3.609375 3.609375) scale(0.0546875)'>
            <path
                d={MARK_PATH}
                fill={MARK_FOREGROUND}
            />
        </g>
        <text
            x='38'
            y='21.5'
            fontFamily='Metropolis, "Open Sans", sans-serif'
            fontSize='22'
            fontWeight='600'
            fill='var(--center-channel-color)'
        >
            {brand.displayName}
        </text>
    </svg>
);
