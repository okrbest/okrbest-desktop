// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The identifiers the installed app shows to the operating system.
// The expected values are the "식별자" table of specs/002-otalk-rebrand/contracts/os-identity.md.
// None of them may collide with the Mattermost desktop app (FR-006, FR-007).

import fs from 'fs';
import path from 'path';

import {XMLValidator} from 'fast-xml-parser';

import brand from '../common/brand';

// ejs ships without type declarations. It is the template engine electron-builder renders the MSI template with.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const ejs = require('ejs') as {compile: (template: string) => (data: Record<string, unknown>) => string};

// eslint-disable-next-line @typescript-eslint/no-var-requires
const config = require('../../../electron-builder.ts');

const repoRoot = path.resolve(__dirname, '../../..');
const read = (file: string) => fs.readFileSync(path.join(repoRoot, file), 'utf8');

const UPSTREAM_APP_ID = 'Mattermost.Desktop';

// Every string in the configuration, with the path that leads to it.
function strings(value: unknown, trail: string[] = []): Array<{at: string; text: string}> {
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

describe('operating system identifiers', () => {
    describe('packaging configuration', () => {
        it('should use the app id of the brand on every platform', () => {
            expect(config.appId).toBe(brand.appId);
            expect(config.linux.appId).toBe(brand.appId);
        });

        it('should name the Linux executable after the app id', () => {
            expect(config.linux.executableName).toBe(brand.appId);
        });

        it('should give Electron a desktop file name made from the app id', () => {
            expect(config.extraMetadata.desktopName).toBe(`${brand.appId}.desktop`);
        });

        it('should match the window class of the running app in the desktop entry', () => {
            expect(config.linux.desktop.entry.StartupWMClass).toBe(brand.linux.startupWMClass);
        });

        it('should keep the recorded window class in step with the desktop file name', () => {
            // On the packaged app (Electron 45, X11) the window class was measured to be the desktop
            // file name without its extension. This test does not measure it: it only fails when the
            // app id changes and the recorded class is left behind. Measure again after such a change.
            expect(brand.linux.startupWMClass).toBe(config.extraMetadata.desktopName.replace(/\.desktop$/, ''));
        });

        it('should use the MSI upgrade code of the brand', () => {
            expect(config.msi.upgradeCode).toBe(brand.windows.msiUpgradeCode);
        });

        it('should not carry the upstream app id outside the Mac App Store and signing settings', () => {
            // Those blocks are out of scope for this phase and do nothing without upstream credentials.
            const {mas, masDev, ...rest} = config;
            const scanned = {...rest, win: {...rest.win, azureSignOptions: undefined}};

            const leftovers = strings(scanned).filter(({text}) => text.toLowerCase().includes(UPSTREAM_APP_ID.toLowerCase()));

            expect(leftovers).toEqual([]);
            expect(mas).toBeDefined();
            expect(masDev).toBeDefined();
        });
    });

    describe('main process', () => {
        it.each([
            'src/main/app/initialize.ts',
            'src/main/notifications/dnd-windows.ts',
            'src/main/utils.ts',
        ])('should not write the upstream app id in %s', (file) => {
            expect(read(file)).not.toContain(UPSTREAM_APP_ID);
        });
    });

    describe('Windows installer template', () => {
        // The lines the patch adds to the MSI template of electron-builder.
        const addedLines = () => read('patches/app-builder-lib+26.6.0.patch').
            split('\n').
            filter((line) => line.startsWith('+') && !line.startsWith('+++'));

        it.each([
            ['the upstream executable name', 'Mattermost.exe'],
            ['the upstream "still running" message', 'Mattermost is still running'],
            ['the search for an older Mattermost installation', 'Programs\\mattermost-desktop'],
        ])('should not add %s', (_, text) => {
            expect(addedLines().filter((line) => line.includes(text))).toEqual([]);
        });

        it('should still patch the template', () => {
            expect(addedLines().length).toBeGreaterThan(0);
        });

        it('should hand the display name to the template through the package metadata', () => {
            expect(config.extraMetadata.productDisplayName).toBe(brand.displayName);
        });

        // Renders the patched template the way electron-builder does (MsiTarget.js) with the
        // values it would pass for this product. WiX itself only runs on Windows.
        describe('rendered for this product', () => {
            const render = () => {
                const template = read('node_modules/app-builder-lib/templates/msi/template.xml').
                    replace(/{{/g, '<%').
                    replace(/}}/g, '%>').
                    replace(/\${([^}]+)}/g, '<%=$1%>');
                return ejs.compile(template)({
                    productName: config.productName,
                    productDisplayName: config.extraMetadata.productDisplayName,
                    mainExecutableName: `${config.productName}.exe`,
                    shortcutName: config.msi.shortcutName,
                    upgradeCode: config.msi.upgradeCode,
                    manufacturer: config.extraMetadata.author.name,
                    installationDirectoryWixName: config.productName,
                    version: '6.5.0.0',
                    compressionLevel: 'high',
                    iconPath: 'icon.ico',
                    iconId: 'icon.ico',
                    isRunAfterFinish: true,
                    isAssisted: false,
                    isPerMachine: true,
                    isCreateDesktopShortcut: false,
                    isCreateStartMenuShortcut: true,
                    menuCategory: null,
                    programFilesId: 'ProgramFiles64Folder',
                    dirs: [],
                    files: '',
                });
            };

            it('should be well-formed XML', () => {
                expect(XMLValidator.validate(render())).toBe(true);
            });

            it('should name the product after the display name', () => {
                expect(render()).toContain('<Product Id="*" Name="O&#39;talk" ');
            });

            it('should close the executable of the product before installing', () => {
                expect(render()).toContain(`Target="${brand.fileName}.exe"`);
                expect(render()).toContain('Description="O&#39;talk is still running.');
            });

            it('should install into a folder named after the file name', () => {
                expect(render()).toContain(`<Property Id="ApplicationFolderName" Value="${brand.fileName}"/>`);
            });

            it('should not mention the upstream product or look for its installations', () => {
                const xml = render();

                expect(xml).not.toMatch(/mattermost/i);
                expect(xml).not.toContain('<Upgrade Id=');
                expect(xml).not.toContain('EXEINSTALLEREXISTS');
            });
        });
    });
});
