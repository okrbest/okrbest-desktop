// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The entitlements of the Mac App Store build (specs/003-otalk-distribution/research.md R6).
// resources/mac/entitlements.mas.plist is an upstream file and carries the team and the
// app identifier of Mattermost. The store build is signed with a copy made from it at
// build time, so the upstream file is not changed and its other entitlements are inherited.

const fs = require('fs');
const os = require('os');
const path = require('path');

const {convertMasEntitlements, writeMasEntitlements} = require('./masEntitlements');

const UPSTREAM_FILE = path.resolve(__dirname, '../../../resources/mac/entitlements.mas.plist');
const UPSTREAM_TEAM_ID = 'UQ8HT4Q2XM';
const TEAM_ID = 'ABCDE12345';
const APP_ID = 'com.okrbest.otalk.Desktop';

const upstream = () => fs.readFileSync(UPSTREAM_FILE, 'utf8');
const convert = (text = upstream(), values = {teamId: TEAM_ID, appId: APP_ID}) => convertMasEntitlements(text, values);

// The value that follows a key, with the markup between them removed.
const valueOf = (plist, key) => {
    const match = new RegExp(`<key>${key.replace(/\./g, '\\.')}</key>\\s*(?:<array>\\s*)?<string>([^<]*)</string>`).exec(plist);
    return match && match[1];
};

describe('brand/src/packaging/masEntitlements', () => {
    describe('convertMasEntitlements', () => {
        it('should start from an upstream file that carries the upstream team', () => {
            // If upstream drops these values the conversion has nothing left to do, and this file goes with it.
            expect(upstream()).toContain(UPSTREAM_TEAM_ID);
        });

        it('should put the team and the app identifier of the brand into the three entitlements that name them', () => {
            const converted = convert();

            expect(valueOf(converted, 'com.apple.security.application-groups')).toBe(`${TEAM_ID}.${APP_ID}`);
            expect(valueOf(converted, 'com.apple.application-identifier')).toBe(`${TEAM_ID}.${APP_ID}`);
            expect(valueOf(converted, 'com.apple.developer.team-identifier')).toBe(TEAM_ID);
        });

        it('should leave no trace of the upstream team or product', () => {
            const converted = convert();

            expect(converted).not.toContain(UPSTREAM_TEAM_ID);
            expect(converted.toLowerCase()).not.toContain('mattermost');
        });

        it('should change nothing else, so that the other entitlements stay the upstream ones', () => {
            const before = upstream().split('\n');
            const after = convert().split('\n');

            expect(after).toHaveLength(before.length);
            const changed = before.map((line, index) => (line === after[index] ? null : line.trim())).filter(Boolean);
            expect(changed).toEqual([
                `<string>${UPSTREAM_TEAM_ID}.Mattermost.Desktop</string>`,
                `<string>${UPSTREAM_TEAM_ID}.Mattermost.Desktop</string>`,
                `<string>${UPSTREAM_TEAM_ID}</string>`,
            ]);
        });

        it('should stop when the upstream team is still there after the conversion', () => {
            const text = upstream().replace('</dict>', `\t<key>com.example.added-by-upstream</key>\n\t<string>${UPSTREAM_TEAM_ID}.Another.App</string>\n</dict>`);

            expect(() => convert(text)).toThrow(UPSTREAM_TEAM_ID);
        });

        it('should stop when the upstream product is still named after the conversion', () => {
            const text = upstream().replace('</dict>', '\t<key>com.example.added-by-upstream</key>\n\t<string>group.Mattermost.shared</string>\n</dict>');

            expect(() => convert(text)).toThrow(/Mattermost/);
        });

        it.each([
            ['empty', ''],
            ['not ten capital letters and digits', 'abc'],
            ['the upstream team', UPSTREAM_TEAM_ID],
        ])('should stop when the team identifier is %s', (_, teamId) => {
            expect(() => convert(upstream(), {teamId, appId: APP_ID})).toThrow(/distribution\.apple\.teamId/);
        });

        it('should stop when the file does not name a team, which means it is not the file it expects', () => {
            expect(() => convert('<plist><dict></dict></plist>')).toThrow(/team-identifier/);
        });
    });

    describe('writeMasEntitlements', () => {
        let directory;

        beforeEach(() => {
            directory = fs.mkdtempSync(path.join(os.tmpdir(), 'mas-entitlements-'));
        });

        afterEach(() => {
            fs.rmSync(directory, {recursive: true, force: true});
        });

        it('should write the converted copy, creating its folder, and leave the upstream file as it is', () => {
            const before = upstream();
            const destination = path.join(directory, 'brand', 'entitlements.mas.plist');

            writeMasEntitlements({source: UPSTREAM_FILE, destination, teamId: TEAM_ID, appId: APP_ID});

            expect(fs.readFileSync(destination, 'utf8')).toBe(convert());
            expect(upstream()).toBe(before);
        });
    });
});
