// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Bundled in place of src/renderer/components/LoadingAnimation/LoadingIcon.tsx
// (see brand/src/packaging/webpackRenderer.js).
//
// The upstream icon is the Mattermost compass: a base ring and a needle that the
// styles in LoadingAnimation.scss turn, wipe away and shrink into a spinner.
// Here the base is the ring of the mark and the needle is its centre dot. The
// class names are the upstream ones, because the styles and the animation-end
// listeners in LoadingAnimation.tsx find the parts by class.

import React from 'react';

// The mark on the 104 unit canvas: its ring runs from radius 34.3 to 52,
// and its dot has a radius of 18.05 and sits a little above the centre.
const RING_INNER_RADIUS = '34.3';
const DOT_RADIUS = '18.05';
const DOT_CENTER_Y = '51.64';

function LoadingIcon() {
    return (
        <svg
            width='104'
            height='104'
            viewBox='0 0 104 104'
            xmlns='http://www.w3.org/2000/svg'
        >
            <defs>
                <linearGradient
                    id='LoadingAnimation__spinner-gradient'
                    x1='0%'
                    y1='72px'
                    x2='0%'
                    y2='32px'
                    gradientUnits='userSpaceOnUse'
                >
                    <stop
                        offset='0'
                        className='LoadingAnimation__spinner-gradient-color'
                        stopOpacity='1'
                    />
                    <stop
                        offset='1'
                        className='LoadingAnimation__spinner-gradient-color'
                        stopOpacity='0'
                    />
                </linearGradient>
                <mask id='LoadingAnimation__base-wipe-mask'>
                    <rect
                        x='0'
                        y='0'
                        width='104'
                        height='104'
                        fill='white'
                    />
                    <g className='LoadingAnimation__compass-base-mask-container'>
                        <circle
                            className='LoadingAnimation__compass-base-mask'
                            r='27'
                            cx='52'
                            cy='52'
                            fill='white'
                            stroke='black'
                            strokeWidth='54'
                        />
                    </g>
                </mask>
                <mask id='LoadingAnimation__base-mask'>
                    <rect
                        x='0'
                        y='0'
                        width='104'
                        height='104'
                        fill='white'
                    />
                    <circle
                        r={RING_INNER_RADIUS}
                        cx='52'
                        cy='52'
                        fill='black'
                    />
                </mask>
                <mask id='LoadingAnimation__spinner-left-half-mask'>
                    <rect
                        x='0'
                        y='0'
                        width='52'
                        height='104'
                        fill='white'
                    />
                    <circle
                        className='LoadingAnimation__spinner-mask'
                        r='20'
                        cx='52'
                        cy='52'
                        fill='black'
                    />
                </mask>
                <mask id='LoadingAnimation__spinner-right-half-mask'>
                    <rect
                        x='52'
                        y='0'
                        width='52'
                        height='104'
                        fill='white'
                    />
                    <circle
                        className='LoadingAnimation__spinner-mask'
                        r='20'
                        cx='52'
                        cy='52'
                        fill='black'
                    />
                </mask>
            </defs>
            <g
                className='LoadingAnimation__spinner-container'
            >
                <g className='LoadingAnimation__spinner'>
                    <circle
                        r='25'
                        cx='52'
                        cy='52'
                        fill='currentColor'
                        mask='url(#LoadingAnimation__spinner-left-half-mask)'
                    />
                    <circle
                        r='25'
                        cx='52'
                        cy='52'
                        fill='url(#LoadingAnimation__spinner-gradient)'
                        mask='url(#LoadingAnimation__spinner-right-half-mask)'
                    />
                </g>
            </g>
            <g className='LoadingAnimation__compass'>
                <g
                    className='LoadingAnimation__compass-base-container'
                    mask='url(#LoadingAnimation__base-wipe-mask)'
                >
                    <circle
                        className='LoadingAnimation__compass-base'
                        r='52'
                        cx='52'
                        cy='52'
                        fill='currentColor'
                        mask='url(#LoadingAnimation__base-mask)'
                    />
                </g>
                <g className='LoadingAnimation__compass-needle-container'>
                    {/* The styles turn the needle around the compass pivot. A dot turned around its own centre stays in place. */}
                    <g
                        className='LoadingAnimation__compass-needle'
                        style={{transformOrigin: `52px ${DOT_CENTER_Y}px`}}
                    >
                        <circle
                            r={DOT_RADIUS}
                            cx='52'
                            cy={DOT_CENTER_Y}
                            fill='currentColor'
                        />
                    </g>
                </g>
            </g>
        </svg>
    );
}

export default LoadingIcon;
