// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {execFileSync} from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

import brand from '../common/brand';

// brand/assets/linux holds the brand copies of the two files that ship next to the
// Linux executable (tar.gz users run the script to get a desktop entry). They are
// written by hand, so these tests keep them in step with brand/brand.json.
const linuxAssets = path.resolve(__dirname, '../../assets/linux');
const scriptPath = path.join(linuxAssets, 'create_desktop_file.sh');
const readmePath = path.join(linuxAssets, 'README.md');

const describeLinux = process.platform === 'linux' ? describe : describe.skip;

describe('brand/assets/linux/create_desktop_file.sh', () => {
    const script = () => fs.readFileSync(scriptPath, 'utf8');

    // Windows has no executable bit. The file is packaged from a Linux or macOS checkout.
    const itWithFileModes = process.platform === 'win32' ? it.skip : it;

    itWithFileModes('should be executable', () => {
        // eslint-disable-next-line no-bitwise
        expect(fs.statSync(scriptPath).mode & 0o111).not.toBe(0);
    });

    it('should not mention the upstream product', () => {
        expect(script()).not.toMatch(/mattermost(?!;|$)/im);
        expect(script()).not.toContain('Mattermost');
    });

    describeLinux('when it runs', () => {
        let workDir: string;
        let entry: Record<string, string>;

        beforeAll(() => {
            const baseDir = fs.mkdtempSync(path.join(os.tmpdir(), 'otalk-desktop-entry-'));
            workDir = fs.realpathSync(path.join(baseDir));
            const installDir = path.join(workDir, 'install dir');
            fs.mkdirSync(installDir);
            fs.copyFileSync(scriptPath, path.join(installDir, 'create_desktop_file.sh'));
            execFileSync('sh', [path.join(installDir, 'create_desktop_file.sh')], {cwd: workDir});

            const content = fs.readFileSync(path.join(workDir, `${brand.appId}.desktop`), 'utf8');
            entry = Object.fromEntries(content.split('\n').filter((line) => line.includes('=')).map((line) => {
                const at = line.indexOf('=');
                return [line.slice(0, at), line.slice(at + 1)];
            }));
        });

        afterAll(() => {
            fs.rmSync(workDir, {recursive: true, force: true});
        });

        it('should write a desktop entry named after the app id', () => {
            expect(fs.existsSync(path.join(workDir, `${brand.appId}.desktop`))).toBe(true);
        });

        it('should show the display name', () => {
            expect(entry.Name).toBe(brand.displayName);
            expect(entry.Comment).toContain(brand.displayName);
        });

        it('should start the executable named after the app id, quoting the path', () => {
            expect(entry.Exec).toBe(`"${workDir}/install dir/${brand.appId}" %U`);
        });

        it('should use the icon that ships next to the script', () => {
            expect(entry.Icon).toBe(`"${workDir}/install dir/app_icon.png"`);
        });

        it('should register every scheme of the brand', () => {
            const types = entry.MimeType.split(';').filter(Boolean);

            expect(types).toEqual(brand.protocol.schemes.map((scheme) => `x-scheme-handler/${scheme}`));
        });

        it('should use the window class of the brand', () => {
            expect(entry.StartupWMClass).toBe(brand.linux.startupWMClass);
        });
    });
});

describe('brand/assets/linux/README.md', () => {
    const readme = () => fs.readFileSync(readmePath, 'utf8');

    it('should describe the brand files', () => {
        expect(readme()).toContain(brand.displayName);
        expect(readme()).toContain(`${brand.appId}.desktop`);
        expect(readme()).toContain(brand.homepage);
    });

    it('should not send the reader to upstream addresses for help', () => {
        expect(readme()).not.toMatch(/docs\.mattermost\.com|mattermost\.com\/pl|support\.mattermost\.com/);
        expect(readme()).not.toContain('com.Mattermost.Desktop');
    });
});
