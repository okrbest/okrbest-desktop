// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Writes the notes of the draft release: a link and a checksum for every
// installer of the version. It replaces scripts/generate_release_markdown.sh,
// which writes the Mattermost release address and file names and downloads
// every file again to hash it. Here the address and the package name come
// from the brand definition, and the checksums are taken from the files that
// are about to be uploaded.
//
//     node brand/src/ci/releaseNotes.js <version> <directory of the release files>
//
// The file names follow specs/003-otalk-distribution/contracts/distribution-layout.md.

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// The sections of the notes, in the order of the upstream notes. A file belongs
// to the first section whose pattern matches the part of its name that follows
// `<package name><separator><version>`.
const SECTIONS = [
    {title: 'Windows - installer files', separator: '-', rest: /^-win-[a-z0-9_]+\.msi$/},
    {title: 'Windows - zip files', separator: '-', rest: /^-win-[a-z0-9_]+\.zip$/},
    {title: 'Mac', separator: '-', rest: /^-mac-[a-z0-9_]+\.dmg$/},
    {title: 'Mac - zip files', separator: '-', rest: /^-mac-[a-z0-9_]+\.zip$/},
    {title: 'Linux', separator: '-', rest: /^-linux-[a-z0-9_]+\.tar\.gz$/},
    {title: 'Linux (Unofficial) - deb files', separator: '_', rest: /^-1_[a-z0-9_]+\.deb$/},
    {title: 'Linux (Unofficial) - rpm files (beta)', separator: '-', rest: /^-linux-[a-z0-9_]+\.rpm$/},
    {title: 'Linux (Unofficial) - AppImage files', separator: '-', rest: /^-linux-[a-z0-9_]+\.AppImage$/},
    {title: 'Linux (Unofficial) - flatpak files (beta)', separator: '-', rest: /^-linux-[a-z0-9_]+\.flatpak$/},
];

function sectionOf(name, packageName, version) {
    return SECTIONS.find(({separator, rest}) => {
        const prefix = `${packageName}${separator}${version}`;
        return name.startsWith(prefix) && rest.test(name.slice(prefix.length));
    });
}

/**
 * @param {object} input
 * @param {string} input.version the version of the release, such as 6.5.0-rc.1
 * @param {Array<{name: string, sha256: string}>} input.files the files of the release
 * @param {object} input.brand the contents of brand/brand.json
 * @returns {string} the notes as Markdown
 */
function releaseNotes({version, files, brand}) {
    const baseUrl = brand.urls.updateFeed;
    if (!baseUrl) {
        throw new Error('The value urls.updateFeed of brand/brand.json is empty, so the download links cannot be written.');
    }

    const lines = [
        `### ${brand.description} v${version} has been cut!`,
        '',
        `Release notes can be found here: ${brand.urls.changelog}`,
        '',
        'The download links can be found below.',
    ];

    for (const section of SECTIONS) {
        const inSection = files.
            filter((file) => sectionOf(file.name, brand.packageName, version) === section).
            sort((a, b) => a.name.localeCompare(b.name));
        if (inSection.length === 0) {
            continue;
        }

        lines.push('', `#### ${section.title}`);
        for (const file of inSection) {
            lines.push(`- ${baseUrl}/${version}/${file.name}`, `  - SHA-256 Checksum: \`${file.sha256}\``);
        }
    }

    return lines.join('\n') + '\n';
}

function sha256Of(file) {
    const hash = crypto.createHash('sha256');
    const descriptor = fs.openSync(file, 'r');
    try {
        // Installers are large. They are hashed in pieces instead of being read into memory.
        const buffer = Buffer.alloc(1024 * 1024);
        let read;
        while ((read = fs.readSync(descriptor, buffer, 0, buffer.length, null)) > 0) {
            hash.update(buffer.subarray(0, read));
        }
    } finally {
        fs.closeSync(descriptor);
    }
    return hash.digest('hex');
}

/**
 * @param {string} directory the directory that holds the files of the release
 * @returns {Array<{name: string, sha256: string}>} its files with their checksums, by name
 */
function collectFiles(directory) {
    return fs.readdirSync(directory, {withFileTypes: true}).
        filter((entry) => entry.isFile()).
        map((entry) => ({name: entry.name, sha256: sha256Of(path.join(directory, entry.name))})).
        sort((a, b) => a.name.localeCompare(b.name));
}

function main() {
    const [version, directory] = process.argv.slice(2);
    if (!version || !directory) {
        console.error('Usage: node brand/src/ci/releaseNotes.js <version> <directory of the release files>');
        process.exitCode = 1;
        return;
    }

    // eslint-disable-next-line global-require
    const brand = require('../../brand.json');
    process.stdout.write(releaseNotes({version, files: collectFiles(directory), brand}));
}

if (require.main === module) {
    main();
}

module.exports = {collectFiles, releaseNotes, SECTIONS};
