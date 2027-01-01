// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

import allowlist from '../../audit-allowlist.json';
import brand from '../common/brand';

import {auditIdentifierLiterals, brandIdentifiers, isOutsideBrandDefinition} from './identifiers';

const repoRoot = path.resolve(__dirname, '../../..');

describe('brand identifiers written outside the brand definition', () => {
    describe('auditIdentifierLiterals', () => {
        const identifiers = brandIdentifiers(brand);
        const audit = (content: string, exceptions: Array<{file: string; reason: string}> = []) => {
            return auditIdentifierLiterals([{path: 'src/main/example.ts', content}], identifiers, exceptions);
        };

        it('should accept a file that reads the values from the brand definition', () => {
            expect(audit('import brandValues from \'common/brandValues\';\napp.setAppUserModelId(brandValues.appId);\n')).toEqual([]);
        });

        it('should report the app id with its file and line', () => {
            expect(audit(`const a = 1;\napp.setAppUserModelId('${brand.appId}');\n`)).toEqual([
                {file: 'src/main/example.ts', line: 2, identifier: 'appId'},
            ]);
        });

        it.each([
            ['fileName', `const exe = '${brand.fileName}.exe';`],
            ['packageName', `const file = '${brand.packageName}-1.0.0.deb';`],
            ['company.email', `const maintainer = 'Someone <${brand.company.email}>';`],
            ['windows.policyRegistryPath', `const key = '${brand.windows.policyRegistryPath.replace(/\\/g, '\\\\')}';`],
            ['windows.policyRegistryPath', `HKLM:\\${brand.windows.policyRegistryPath}\\DefaultServerList`],
            ['windows.msiUpgradeCode', `upgradeCode: '${brand.windows.msiUpgradeCode}',`],
            ['windows.msiUpgradeCode', `<Product UpgradeCode="${brand.windows.msiUpgradeCode.slice(1, -1).toLowerCase()}">`],
        ])('should report the written %s', (identifier, line) => {
            // The registry path ends in the file name, so such a line is reported for both.
            expect(audit(line)).toContainEqual({file: 'src/main/example.ts', line: 1, identifier});
        });

        it('should report the app id written in another case', () => {
            // An id that differs only in case is a leftover of an earlier value, not another app.
            expect(audit(`app.setAppUserModelId('${brand.appId.toLowerCase()}');`)).toEqual([
                {file: 'src/main/example.ts', line: 1, identifier: 'appId'},
            ]);
        });

        it('should not take a longer word that only contains a value', () => {
            expect(audit(`const a = 'Not${brand.fileName}'; const b = '${brand.fileName}ish'; const c = 'n${brand.packageName}s';`)).toEqual([]);
        });

        it('should report a value that is part of a file name', () => {
            expect(audit(`const file = 'release/${brand.packageName}-6.5.0-linux-x64.tar.gz';`)).toEqual([
                {file: 'src/main/example.ts', line: 1, identifier: 'packageName'},
            ]);
        });

        it('should skip a file that is listed as an exception', () => {
            expect(audit(`'${brand.appId}'`, [{file: 'src/main/example.ts', reason: 'a template that cannot read the definition'}])).toEqual([]);
        });
    });

    describe('isOutsideBrandDefinition', () => {
        it.each([
            'brand/brand.json',
            'brand/policy/otalk.admx',
            'specs/002-otalk-rebrand/spec.md',
            'spec-docs/otalk-rebrand-strategy.md',
            'src/common/brandValues.ts',
        ])('should leave %s out of the audit', (file) => {
            expect(isOutsideBrandDefinition(file)).toBe(false);
        });

        it.each([
            'src/main/utils.ts',
            'electron-builder.ts',
            'src/common/brandValuesOther.ts',
            'e2e/specs/policy/policy.test.ts',
        ])('should audit %s', (file) => {
            expect(isOutsideBrandDefinition(file)).toBe(true);
        });
    });

    describe('audit-allowlist.json', () => {
        it('should give a reason for every exception', () => {
            for (const exception of allowlist.identifierLiteralExceptions as Array<{file: string; reason: string}>) {
                expect(exception.file.trim().length).toBeGreaterThan(0);
                expect(exception.reason.trim().length).toBeGreaterThan(0);
            }
        });
    });

    describe('the repository', () => {
        // Tracked files and new files that are not ignored.
        const listFiles = () => execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {cwd: repoRoot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024}).
            split('\0').
            filter(Boolean);

        const readText = (file: string) => {
            let content: Buffer;
            try {
                content = fs.readFileSync(path.join(repoRoot, file));
            } catch {
                return undefined; // deleted but still listed
            }
            return content.subarray(0, 8000).includes(0) ? undefined : content.toString('utf8');
        };

        it('should write the brand identifiers nowhere but in the brand definition', () => {
            const files = listFiles().
                filter(isOutsideBrandDefinition).
                map((file) => ({path: file, content: readText(file)})).
                filter((file): file is {path: string; content: string} => file.content !== undefined);

            expect(files.length).toBeGreaterThan(500);
            expect(auditIdentifierLiterals(files, brandIdentifiers(brand), allowlist.identifierLiteralExceptions)).toEqual([]);
        });
    });
});
