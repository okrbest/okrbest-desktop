// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The notes of the draft release (specs/003-otalk-distribution/contracts/distribution-layout.md,
// "릴리스 안내문"). They replace scripts/generate_release_markdown.sh, which writes
// Mattermost addresses and downloads every file again to hash it.

const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const brand = require('../../brand.json');

const {collectFiles, releaseNotes} = require('./releaseNotes');

const VERSION = '6.5.0-rc.1';
const BASE = `https://releases.okrbest.com/desktop/${VERSION}`;
const BRAND = {...brand, urls: {...brand.urls, updateFeed: 'https://releases.okrbest.com/desktop'}};

// The files one release produces (contracts/distribution-layout.md, "설치 파일의 이름").
const RELEASE_FILES = [
    `otalk-desktop-${VERSION}-win-x64.msi`,
    `otalk-desktop-${VERSION}-win-arm64.msi`,
    `otalk-desktop-${VERSION}-win-x64.zip`,
    `otalk-desktop-${VERSION}-win-arm64.zip`,
    `otalk-desktop-${VERSION}-mac-universal.dmg`,
    `otalk-desktop-${VERSION}-mac-x64.dmg`,
    `otalk-desktop-${VERSION}-mac-arm64.dmg`,
    `otalk-desktop-${VERSION}-mac-universal.zip`,
    `otalk-desktop-${VERSION}-mac-x64.zip`,
    `otalk-desktop-${VERSION}-mac-arm64.zip`,
    `otalk-desktop-${VERSION}-linux-x64.tar.gz`,
    `otalk-desktop-${VERSION}-linux-arm64.tar.gz`,
    `otalk-desktop_${VERSION}-1_amd64.deb`,
    `otalk-desktop_${VERSION}-1_arm64.deb`,
    `otalk-desktop-${VERSION}-linux-x86_64.rpm`,
    `otalk-desktop-${VERSION}-linux-aarch64.rpm`,
    `otalk-desktop-${VERSION}-linux-x86_64.AppImage`,
    `otalk-desktop-${VERSION}-linux-arm64.AppImage`,
    `otalk-desktop-${VERSION}-linux-x86_64.flatpak`,
    `otalk-desktop-${VERSION}-linux-aarch64.flatpak`,
];

const files = (names) => names.map((name, index) => ({name, sha256: String(index).padStart(64, '0')}));
const notes = (names = RELEASE_FILES) => releaseNotes({version: VERSION, files: files(names), brand: BRAND});

describe('brand/src/ci/releaseNotes', () => {
    describe('releaseNotes', () => {
        it('should link every file of the release under the version folder of the release address', () => {
            const text = notes();

            for (const name of RELEASE_FILES) {
                expect(text).toContain(`- ${BASE}/${name}\n`);
            }
        });

        it('should give the SHA-256 checksum it was handed for each file', () => {
            const text = notes();

            files(RELEASE_FILES).forEach(({name, sha256}) => {
                expect(text).toContain(`- ${BASE}/${name}\n  - SHA-256 Checksum: \`${sha256}\``);
            });
        });

        it('should name the product and the version in the title', () => {
            expect(notes().split('\n')[0]).toBe(`### O'talk Desktop v${VERSION} has been cut!`);
        });

        it('should send readers to the changelog address of the brand definition', () => {
            expect(notes()).toContain(`Release notes can be found here: ${brand.urls.changelog}`);
        });

        it('should keep the installers apart from the archives and the unofficial Linux packages', () => {
            const headings = notes().split('\n').filter((line) => line.startsWith('#### '));

            expect(headings).toEqual([
                '#### Windows - installer files',
                '#### Windows - zip files',
                '#### Mac',
                '#### Mac - zip files',
                '#### Linux',
                '#### Linux (Unofficial) - deb files',
                '#### Linux (Unofficial) - rpm files (beta)',
                '#### Linux (Unofficial) - AppImage files',
                '#### Linux (Unofficial) - flatpak files (beta)',
            ]);
        });

        it('should only link files that were built, and leave out a section that has none', () => {
            const text = notes([`otalk-desktop-${VERSION}-linux-x64.tar.gz`]);

            expect(text).toContain('#### Linux\n');
            expect(text).not.toContain('Windows');
            expect(text).not.toContain('.msi');
        });

        it('should not link files that are not installers of this version', () => {
            const text = notes([...RELEASE_FILES, 'latest.yml', 'latest-mac.yml', 'otalk-desktop-6.4.0-win-x64.msi', 'mattermost-desktop-6.5.0-rc.1-win-x64.msi']);

            expect(text).not.toContain('latest');
            expect(text).not.toContain('6.4.0');
            expect(text).not.toContain('mattermost-desktop');
        });

        it('should carry no Mattermost address', () => {
            expect(notes().toLowerCase()).not.toContain('mattermost');
        });

        it('should stop when the release address of the brand definition is empty', () => {
            expect(() => releaseNotes({version: VERSION, files: files(RELEASE_FILES), brand: {...BRAND, urls: {...BRAND.urls, updateFeed: ''}}})).toThrow(/urls\.updateFeed/);
        });
    });

    describe('collectFiles', () => {
        let directory;

        beforeEach(() => {
            directory = fs.mkdtempSync(path.join(os.tmpdir(), 'release-notes-'));
        });

        afterEach(() => {
            fs.rmSync(directory, {recursive: true, force: true});
        });

        it('should hash the files that will be uploaded instead of downloading them', () => {
            fs.writeFileSync(path.join(directory, 'b.msi'), 'second');
            fs.writeFileSync(path.join(directory, 'a.dmg'), 'first');
            fs.mkdirSync(path.join(directory, 'nested'));

            expect(collectFiles(directory)).toEqual([
                {name: 'a.dmg', sha256: crypto.createHash('sha256').update('first').digest('hex')},
                {name: 'b.msi', sha256: crypto.createHash('sha256').update('second').digest('hex')},
            ]);
        });
    });
});
