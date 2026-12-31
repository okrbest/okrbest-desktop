// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The administrator policy templates that ship with the app (FR-009).
// The policies are the upstream ones: same names, same value formats. Only the
// namespace differs, so that policies set for the Mattermost desktop app do not
// apply to this app and the other way round.

import fs from 'fs';
import path from 'path';

import {XMLParser, XMLValidator} from 'fast-xml-parser';

import brand from '../common/brand';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const builderConfig = require('../../../electron-builder.ts');

const repoRoot = path.resolve(__dirname, '../../..');
const read = (file: string) => fs.readFileSync(path.join(repoRoot, file), 'utf8');

const parser = new XMLParser({ignoreAttributes: false, attributeNamePrefix: '', isArray: (name) => ['policy', 'string', 'presentation', 'definition', 'list'].includes(name)});

type Policy = {
    name: string;
    class: string;
    key: string;
    valueName?: string;
    enabledValue?: unknown;
    disabledValue?: unknown;
    elements?: {list: Array<{id: string; key: string; additive: string; explicitValue: string}>};
};

const policiesOf = (file: string): Policy[] => parser.parse(read(file)).policyDefinitions.policies.policy;

// What stays the same between the upstream template and this one: everything but the registry key.
const shapeOf = (policy: Policy) => ({
    name: policy.name,
    class: policy.class,
    valueName: policy.valueName,
    enabledValue: policy.enabledValue,
    disabledValue: policy.disabledValue,
    lists: (policy.elements?.list ?? []).map((list) => ({id: list.id, additive: list.additive, explicitValue: list.explicitValue})),
});

const POLICY_PATH = brand.windows.policyRegistryPath.toLowerCase();

describe('policy templates', () => {
    describe('brand/policy/otalk.admx', () => {
        const ADMX = 'brand/policy/otalk.admx';

        it('should be well-formed XML', () => {
            expect(XMLValidator.validate(read(ADMX))).toBe(true);
        });

        it('should define the policies of the upstream template in the same form', () => {
            const upstream = policiesOf('resources/windows/gpo/mattermost.admx').map(shapeOf);

            expect(upstream.length).toBeGreaterThanOrEqual(4);
            expect(policiesOf(ADMX).map(shapeOf)).toEqual(upstream);
        });

        it('should keep every policy under the registry path the app reads', () => {
            for (const policy of policiesOf(ADMX)) {
                expect(policy.key.toLowerCase()).toBe(POLICY_PATH);
                for (const list of policy.elements?.list ?? []) {
                    expect(list.key.toLowerCase()).toBe(`${POLICY_PATH}\\${list.id.toLowerCase()}`);
                }
            }
        });

        it('should use its own policy namespace', () => {
            const target = parser.parse(read(ADMX)).policyDefinitions.policyNamespaces.target;

            expect(target.namespace).not.toMatch(/mattermost/i);
            expect(target.prefix).not.toMatch(/mattermost/i);
        });

        it('should not mention the upstream product', () => {
            expect(read(ADMX)).not.toMatch(/mattermost/i);
        });
    });

    describe('brand/policy/en-US/otalk.adml', () => {
        const ADML = 'brand/policy/en-US/otalk.adml';
        const resources = () => parser.parse(read(ADML)).policyDefinitionResources.resources;

        it('should be well-formed XML', () => {
            expect(XMLValidator.validate(read(ADML))).toBe(true);
        });

        it('should give a text for every string and presentation the template refers to', () => {
            const admx = read('brand/policy/otalk.admx');
            const strings = resources().stringTable.string.map((entry: {id: string}) => entry.id);
            const presentations = resources().presentationTable.presentation.map((entry: {id: string}) => entry.id);

            const referencedStrings = Array.from(admx.matchAll(/\$\(string\.([A-Za-z0-9_]+)\)/g), (match) => match[1]);
            const referencedPresentations = Array.from(admx.matchAll(/\$\(presentation\.([A-Za-z0-9_]+)\)/g), (match) => match[1]);

            expect(referencedStrings.length).toBeGreaterThan(0);
            for (const id of referencedStrings) {
                expect(strings).toContain(id);
            }
            for (const id of referencedPresentations) {
                expect(presentations).toContain(id);
            }
        });

        it('should name the product by its display name and not mention the upstream product', () => {
            expect(read(ADML)).toContain(brand.displayName);
            expect(read(ADML)).not.toMatch(/mattermost/i);
        });
    });

    describe('brand/policy/mdm', () => {
        const PLIST = 'brand/policy/mdm/example-managed-preferences.plist';

        // The top-level keys of a property list, in order.
        const keysOf = (file: string) => Array.from(read(file).matchAll(/^\t<key>([^<]+)<\/key>/gm), (match) => match[1]);

        it('should be well-formed XML', () => {
            expect(XMLValidator.validate(read(PLIST))).toBe(true);
        });

        it('should show the same preferences as the upstream example', () => {
            expect(keysOf(PLIST)).toEqual(keysOf('resources/mac/mdm/example-managed-preferences.plist'));
        });

        it('should not use a host owned by Mattermost as an example', () => {
            const hosts = Array.from(read(PLIST).matchAll(/<string>(https?:\/\/[^<]+)<\/string>/g), (match) => new URL(match[1]).host);

            expect(hosts.length).toBeGreaterThan(0);
            expect(hosts.filter((host) => host.includes('mattermost'))).toEqual([]);
        });

        it('should tell the administrator to name the file after the app id', () => {
            const readme = read('brand/policy/mdm/README.md');

            expect(readme).toContain(`/Library/Managed Preferences/${brand.appId}.plist`);
            expect(readme).not.toMatch(/Mattermost\.Desktop/);
        });
    });

    describe('brand/policy/README.md', () => {
        it('should name the registry path and the template files', () => {
            const readme = read('brand/policy/README.md');

            expect(readme).toContain(brand.windows.policyRegistryPath);
            expect(readme).toContain('otalk.admx');
            expect(readme).toContain('otalk.adml');
            expect(readme).not.toMatch(/community\.mattermost\.com/);
        });
    });

    describe('packaging', () => {
        const from = (entries: Array<{from?: string}>) => entries.map((entry) => entry.from).filter(Boolean);

        it('should ship the Windows templates of the brand in the gpo folder, not the upstream ones', () => {
            expect(from(builderConfig.win.extraFiles)).not.toContain('resources/windows/gpo');
            expect(builderConfig.win.extraFiles).toContainEqual({
                from: 'brand/policy',
                to: 'gpo',
                filter: ['otalk.admx', 'en-US/otalk.adml', 'README.md'],
            });
        });

        it('should ship the macOS example with the app', () => {
            expect(builderConfig.mac.extraResources).toContainEqual({from: 'brand/policy/mdm', to: 'mdm'});
        });

        it('should leave the upstream templates in the repository untouched', () => {
            expect(read('resources/windows/gpo/mattermost.admx')).toContain('Software\\Policies\\Mattermost');
        });
    });
});
