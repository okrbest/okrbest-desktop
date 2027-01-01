// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The maintainer runbook (specs/003-otalk-distribution/research.md R15, FR-024, FR-027,
// FR-031). It is written by hand and read by people, and it names the secrets, the
// variables, the labels and the workflows of brand/automation.json. The names are
// compared here, so that the document cannot fall behind the list.

import fs from 'fs';
import path from 'path';

import automation from '../../automation.json';

const RUNBOOK = 'spec-docs/otalk-release-runbook.md';

const runbook = () => fs.readFileSync(path.resolve(__dirname, '../../..', RUNBOOK), 'utf8');

// The text from a second-level heading to the next one.
function section(heading: string): string {
    const lines = runbook().split('\n');
    const start = lines.findIndex((line) => line.trim() === `## ${heading}`);
    if (start === -1) {
        return '';
    }
    const length = lines.slice(start + 1).findIndex((line) => line.startsWith('## '));
    return lines.slice(start + 1, length === -1 ? undefined : start + 1 + length).join('\n');
}

// The names in the first column of the tables of a section.
function firstColumn(text: string): string[] {
    return text.split('\n').
        map((line) => (/^\|\s*`([^`]+)`(?:,\s*`([^`]+)`)*\s*\|/).exec(line)).
        filter((match): match is RegExpExecArray => match !== null).
        flatMap((match) => [...match[0].matchAll(/`([^`]+)`/g)].map(([, name]) => name));
}

describe(RUNBOOK, () => {
    describe.each([
        ['비밀 값', automation.secrets.map((entry) => entry.name)],
        ['저장소 변수', automation.variables.map((entry) => entry.name)],
        ['라벨', automation.labels.map((entry) => entry.name)],
    ])('the section "%s"', (heading, names) => {
        it('should describe every name of the automation list', () => {
            const described = firstColumn(section(heading));

            expect(names.filter((name) => !described.includes(name))).toEqual([]);
        });

        it('should describe no name the automation list does not have', () => {
            const described = firstColumn(section(heading));

            expect(described.length).toBeGreaterThan(0);
            expect(described.filter((name) => !names.includes(name))).toEqual([]);
        });
    });

    describe('the section "자동화의 상태와 켜는 방법"', () => {
        const text = () => section('자동화의 상태와 켜는 방법');

        it('should name every workflow of the automation list', () => {
            expect(automation.workflows.map((entry) => entry.file).filter((file) => !text().includes(`\`${file}\``))).toEqual([]);
        });

        it('should say how to enable every workflow that is kept disabled', () => {
            const disabled = automation.workflows.filter((entry) => !entry.enabledOnGitHub).map((entry) => entry.file);

            expect(disabled.length).toBeGreaterThan(0);
            expect(disabled.filter((file) => !text().includes(`gh workflow enable ${file}`))).toEqual([]);
        });
    });

    it('should describe the release procedure, the protection settings and the check of the settings', () => {
        for (const heading of ['릴리스 절차', '보호 설정과 쓰기 권한의 범위', '갱신 달력']) {
            expect(section(heading).trim().length).toBeGreaterThan(0);
        }
        expect(runbook()).toContain('node brand/src/ci/checkRepoSettings.js');
        expect(runbook()).toContain('update-latest-version.yml');
    });
});
