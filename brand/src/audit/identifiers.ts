// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type {Brand} from '../common/brand';

/**
 * A brand value that identifies the product to the operating system or to the
 * people who install it. Such a value may only be written in the brand
 * definition: a second copy somewhere else goes stale when the value changes.
 */
export type BrandIdentifier = {
    name: string;
    pattern: RegExp;
};

export type IdentifierException = {
    file: string;
    reason: string;
};

export type IdentifierFinding = {
    file: string;
    line: number;
    identifier: string;
};

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// The value as a whole word, so that `Otalk` does not match inside `Otalkish`.
const wholeWord = (value: string, flags = '') => new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(value)}(?![A-Za-z0-9])`, flags);

export function brandIdentifiers(brand: Brand): BrandIdentifier[] {
    // In source code the backslashes of the registry path are doubled.
    const registryPath = brand.windows.policyRegistryPath.split('\\').map(escapeRegExp).join('\\\\{1,2}');

    // The upgrade code is written with or without its braces, in either case.
    const upgradeCode = brand.windows.msiUpgradeCode.replace(/[{}]/g, '');

    return [

        // Whatever its case: an app id that differs only in case is a leftover of an earlier value.
        {name: 'appId', pattern: wholeWord(brand.appId, 'i')},
        {name: 'fileName', pattern: wholeWord(brand.fileName)},
        {name: 'packageName', pattern: wholeWord(brand.packageName)},
        {name: 'company.email', pattern: wholeWord(brand.company.email)},
        {name: 'windows.policyRegistryPath', pattern: new RegExp(`(?<![A-Za-z0-9])${registryPath}(?![A-Za-z0-9])`, 'i')},
        {name: 'windows.msiUpgradeCode', pattern: new RegExp(escapeRegExp(upgradeCode), 'i')},
    ];
}

// Where the values are defined or legitimately written out:
// the brand directory, its generated mirror, and the documents that describe the brand.
const DEFINITION_PATHS = ['brand/', 'specs/', 'spec-docs/'];
const DEFINITION_FILES = ['src/common/brandValues.ts'];

export function isOutsideBrandDefinition(file: string): boolean {
    return !DEFINITION_FILES.includes(file) && !DEFINITION_PATHS.some((prefix) => file.startsWith(prefix));
}

/**
 * Finds brand identifiers that are written out in the given files.
 * A file listed in `exceptions` is skipped.
 */
export function auditIdentifierLiterals(
    files: Array<{path: string; content: string}>,
    identifiers: BrandIdentifier[],
    exceptions: IdentifierException[],
): IdentifierFinding[] {
    const skipped = new Set(exceptions.map((exception) => exception.file));
    const findings: IdentifierFinding[] = [];

    for (const file of files) {
        if (skipped.has(file.path)) {
            continue;
        }
        file.content.split('\n').forEach((text, index) => {
            for (const identifier of identifiers) {
                if (identifier.pattern.test(text)) {
                    findings.push({file: file.path, line: index + 1, identifier: identifier.name});
                }
            }
        });
    }

    return findings;
}
