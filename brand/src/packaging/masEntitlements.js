// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The entitlements the Mac App Store build is signed with.
//
// resources/mac/entitlements.mas.plist is an upstream file. Three of its
// entitlements name the team and the app identifier of Mattermost, and a build
// signed by another team cannot claim those. The store build is signed with a
// copy of the file in which they are replaced by the values of the brand
// definition. The copy is made when the build starts, so the upstream file is
// not changed and every other entitlement it has, or gets later, is inherited.

const fs = require('fs');
const path = require('path');

const TEAM_KEY = 'com.apple.developer.team-identifier';
const APPLICATION_KEY = 'com.apple.application-identifier';
const TEAM_ID = /^[A-Z0-9]{10}$/;

// The product name that may not be left in the copy.
const UPSTREAM_PRODUCT = /mattermost/i;

function stringAfter(plist, key) {
    const match = new RegExp(`<key>${key.replace(/\./g, '\\.')}</key>\\s*<string>([^<]*)</string>`).exec(plist);
    return match ? match[1] : undefined;
}

/**
 * Replaces the upstream team and app identifier in the store entitlements.
 *
 * @param {string} plist the text of the upstream entitlements file
 * @param {object} values
 * @param {string} values.teamId the Apple team of the brand (distribution.apple.teamId)
 * @param {string} values.appId the app identifier of the brand
 * @returns {string} the text of the copy
 */
function convertMasEntitlements(plist, {teamId, appId}) {
    const upstreamTeam = stringAfter(plist, TEAM_KEY);
    const upstreamApplication = stringAfter(plist, APPLICATION_KEY);
    if (!upstreamTeam || !upstreamApplication) {
        throw new Error(`The store entitlements do not carry ${TEAM_KEY} and ${APPLICATION_KEY}. The upstream file changed: look at brand/src/packaging/masEntitlements.js again.`);
    }

    if (!TEAM_ID.test(teamId || '') || teamId === upstreamTeam) {
        throw new Error('The value distribution.apple.teamId of brand/brand.json has to be the Apple team of OKR Best: ten capital letters and digits. It is empty, malformed or the upstream team.');
    }

    // `<team>.<app identifier>` is the application identifier and the application group.
    const converted = plist.
        split(upstreamApplication).join(`${teamId}.${appId}`).
        split(`<string>${upstreamTeam}</string>`).join(`<string>${teamId}</string>`);

    if (converted.includes(upstreamTeam)) {
        throw new Error(`The store entitlements still carry the upstream team ${upstreamTeam} in a place this conversion does not know.`);
    }
    const upstreamName = UPSTREAM_PRODUCT.exec(converted);
    if (upstreamName) {
        throw new Error(`The store entitlements still name ${upstreamName[0]} in a place this conversion does not know.`);
    }

    return converted;
}

/**
 * Writes the copy of the store entitlements that carries the brand values.
 *
 * @param {object} input
 * @param {string} input.source the upstream entitlements file
 * @param {string} input.destination where the copy goes; its folder is created
 * @param {string} input.teamId the Apple team of the brand
 * @param {string} input.appId the app identifier of the brand
 */
function writeMasEntitlements({source, destination, teamId, appId}) {
    const converted = convertMasEntitlements(fs.readFileSync(source, 'utf8'), {teamId, appId});

    fs.mkdirSync(path.dirname(destination), {recursive: true});
    fs.writeFileSync(destination, converted);
}

module.exports = {convertMasEntitlements, writeMasEntitlements};
