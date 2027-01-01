// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The automation audit (specs/003-otalk-distribution/contracts/automation-inventory.md,
// "점검의 규칙"). The functions are checked against made-up workflow text first, and
// against the files of this repository at the end.

import fs from 'fs';
import path from 'path';

import type {AutomationAuditInput, AutomationList, ScriptEntry, WorkflowEntry} from './automation';
import {auditAutomation, E2E_WORKFLOWS, jobsOf} from './automation';

import connectionPoints from '../../connection-points.json';
import brandDefinition from '../common/brand';

const WORKFLOWS = '.github/workflows/';
const SHA = 'a'.repeat(40);
const ICON = 'https://raw.githubusercontent.com/okrbest/okrbest-desktop/master/brand/assets/linux/app_icon.png';
const REPORTS = 'https://reports.example.okrbest.com';
const TRIAGE_ACTION = '.github/actions/e2e-triage/action.yml';
const REPORT_STATUS_SCRIPT = 'e2e/utils/tsio-report-status.js';
const NOTIFY_SCRIPT = 'e2e/utils/cmt-channel-notify.js';

const FORBIDDEN = [
    {pattern: 'mattermost\\.com', description: 'A Mattermost server.'},
    {pattern: 'uses:\\s*mattermost/mattermost-test-system-io', description: 'Uploads results to the Mattermost report server.'},
    {pattern: 'mattermost-desktop-daily-builds', description: 'The Mattermost daily builds bucket.'},
    {pattern: 'MattermostRelease', description: 'The Mattermost notification name.'},
    {pattern: 'mattermost/(desktop|docs)(?![\\w-])', description: 'A Mattermost repository used as a target.'},
    {pattern: 'mattermost\\.atlassian\\.net', description: 'The Mattermost issue tracker.'},
];

function workflow(overrides: Partial<WorkflowEntry> = {}): WorkflowEntry {
    return {
        file: 'release.yaml',
        name: 'release',
        owner: 'upstream',
        state: 'active',
        purpose: 'Builds, signs and uploads a release.',
        dependedOn: [],
        replacement: '',
        prerequisites: [],
        enabledOnGitHub: true,
        requiresSigning: false,
        ...overrides,
    };
}

function waiting(overrides: Partial<WorkflowEntry> = {}): WorkflowEntry {
    return workflow({state: 'waiting', stateWhenReady: 'adapted', prerequisites: ['something to prepare'], enabledOnGitHub: false, ...overrides});
}

function list(overrides: Partial<AutomationList> = {}): AutomationList {
    return {
        workflows: [workflow()],
        scripts: [],
        secrets: [
            {name: 'MM_DESKTOP_RELEASE_BUCKET', scope: 'repository', purpose: 'Where release files go.', source: 'AWS S3', format: 'One line.', rotation: 'Never.', requiredBy: ['release']},
            {name: 'MM_DESKTOP_BUILD_SENTRYDSN', scope: 'repository', purpose: 'Not registered: error reporting is out of scope.', source: '', format: '', rotation: '', requiredBy: ['unregistered']},
        ],
        variables: [{name: 'OTALK_DAILY_BUILDS_BUCKET', purpose: 'The daily builds bucket.', example: 'A bucket name.', requiredBy: ['nightly']}],
        protections: [{name: 'Tag ruleset v*', expected: 'Only repository admins create, update or delete.', level: 'required'}],
        labels: [{name: 'E2E/Run', purpose: 'Starts the end-to-end tests.', requiredBy: ['e2e']}],
        externalServices: [{name: 'Report service', purpose: 'Collects test results.', source: 'mattermost/mattermost-test-system-io', forkRequired: 'Yes: the upload action has a fixed address.', connectedBy: ['distribution.e2e.reportsUrl']}],
        allowedActions: [{path: 'mattermost/action-mattermost-notify', note: 'Posts to the webhook it is given.'}],
        forbiddenPatterns: FORBIDDEN,
        ...overrides,
    };
}

function brand(overrides: {reportsUrl?: string; docsRepository?: string} = {}): AutomationAuditInput['brand'] {
    return {
        repository: 'https://github.com/okrbest/okrbest-desktop',
        distribution: {
            notifications: {username: 'OtalkRelease', iconUrl: ICON},
            e2e: {reportsUrl: overrides.reportsUrl ?? ''},
            docs: {repository: overrides.docsRepository ?? ''},
        },
    };
}

function input(files: Record<string, string>, overrides: Partial<AutomationAuditInput> = {}): AutomationAuditInput {
    return {
        list: list(),
        workflowFiles: Object.keys(files).filter((file) => file.startsWith(WORKFLOWS)).map((file) => file.slice(WORKFLOWS.length)),
        actionFiles: Object.keys(files).filter((file) => file.startsWith('.github/actions/')),
        readFile: (file) => files[file],
        brand: brand(),
        connectionPoints: [],
        ...overrides,
    };
}

function text(...lines: string[]): string {
    return lines.join('\n') + '\n';
}

const RELEASE = text(
    'name: release',
    'on:',
    '  push:',
    '    tags:',
    '      - "v*"',
    'jobs:',
    '  notify:',
    '    steps:',
    `      - uses: mattermost/action-mattermost-notify@${SHA}`,
    '        with:',
    '          MATTERMOST_USERNAME: OtalkRelease',
    `          MATTERMOST_ICON_URL: ${ICON}`,
    // eslint-disable-next-line no-template-curly-in-string
    '      - run: aws s3 cp ./dist s3://${{ secrets.MM_DESKTOP_RELEASE_BUCKET }} --token ${{ secrets.GITHUB_TOKEN }}',
);

const rulesOf = (problems: ReturnType<typeof auditAutomation>) => problems.map((problem) => problem.rule);

describe('brand/src/audit/automation', () => {
    describe('a list that matches its files', () => {
        it('should report nothing', () => {
            expect(auditAutomation(input({[`${WORKFLOWS}release.yaml`]: RELEASE}))).toEqual([]);
        });
    });

    describe('rule 1: every workflow file is listed and every listed file exists', () => {
        it('should name a workflow file that is not in the list', () => {
            const problems = auditAutomation(input({
                [`${WORKFLOWS}release.yaml`]: RELEASE,
                [`${WORKFLOWS}new-from-upstream.yml`]: text('name: new', 'on:', '  push:'),
            }));

            expect(problems).toEqual([expect.objectContaining({file: `${WORKFLOWS}new-from-upstream.yml`, rule: 'unlisted-workflow'})]);
        });

        it('should name a listed workflow whose file is gone', () => {
            expect(auditAutomation(input({}))).toEqual([expect.objectContaining({file: `${WORKFLOWS}release.yaml`, rule: 'missing-file'})]);
        });

        it('should name a listed script whose file is gone', () => {
            const scripts: ScriptEntry[] = [{file: 'scripts/release.sh', state: 'active'}];
            const problems = auditAutomation(input({[`${WORKFLOWS}release.yaml`]: RELEASE}, {list: list({scripts})}));

            expect(problems).toEqual([expect.objectContaining({file: 'scripts/release.sh', rule: 'missing-file'})]);
        });
    });

    describe('rule 2: the listed name is the name in the file', () => {
        it('should report a different name', () => {
            const problems = auditAutomation(input({[`${WORKFLOWS}release.yaml`]: RELEASE.replace('name: release', 'name: Release builds')}));

            expect(problems).toEqual([expect.objectContaining({file: `${WORKFLOWS}release.yaml`, line: 1, rule: 'name-mismatch'})]);
        });

        it('should read a quoted name without its quotes', () => {
            const files = {[`${WORKFLOWS}codeql-analysis.yml`]: text('name: "CodeQL"', 'on:', '  push:')};
            const workflows = [workflow({file: 'codeql-analysis.yml', name: 'CodeQL'})];

            expect(auditAutomation(input(files, {list: list({workflows})}))).toEqual([]);
        });
    });

    describe('rule 3: a running file carries no forbidden value', () => {
        const withLine = (line: string) => ({[`${WORKFLOWS}release.yaml`]: RELEASE + line + '\n'});

        it.each([
            ['the Mattermost release address', '      - run: echo https://releases.mattermost.com/desktop/1.0.0/file'],
            ['the Mattermost daily builds bucket', '      - run: aws s3 cp ./build/ s3://mattermost-desktop-daily-builds/'],
            ['the Mattermost notification name', '          MATTERMOST_USERNAME_COPY: MattermostRelease'],
            ['a Mattermost mail address', '          git config user.email "nightly-build@mattermost.com"'],
            ['the Mattermost repository as a target', '          repository_full_name: mattermost/desktop'],
            ['the Mattermost issue tracker', '      - run: echo https://mattermost.atlassian.net/browse/MM-1'],
        ])('should point at the line with %s', (_, line) => {
            const problems = auditAutomation(input(withLine(line)));

            expect(problems).toEqual([expect.objectContaining({file: `${WORKFLOWS}release.yaml`, line: 14, rule: 'forbidden-value'})]);
        });

        it('should not take the upstream desktop API package for the upstream repository', () => {
            const problems = auditAutomation(input(withLine('      - run: npm view @mattermost/desktop-api version')));

            expect(rulesOf(problems)).not.toContain('forbidden-value');
        });

        it('should leave a waiting file alone', () => {
            const workflows = [waiting()];
            const files = withLine('      - run: echo https://releases.mattermost.com/desktop');

            expect(auditAutomation(input(files, {list: list({workflows})}))).toEqual([]);
        });

        it('should accept a literal the entry allows with a reason', () => {
            const workflows = [workflow({allowedLiterals: [{literal: '# see https://docs.mattermost.com', reason: 'A comment kept from upstream.'}]})];
            const files = withLine('      # see https://docs.mattermost.com/deploy');

            expect(auditAutomation(input(files, {list: list({workflows})}))).toEqual([]);
        });

        it('should check a running script the same way', () => {
            const scripts: ScriptEntry[] = [{file: 'scripts/generate_latest_version.sh', state: 'active'}];
            const files = {
                [`${WORKFLOWS}release.yaml`]: RELEASE,
                'scripts/generate_latest_version.sh': text('#!/bin/bash', 'echo https://releases.mattermost.com/desktop'),
            };

            const problems = auditAutomation(input(files, {list: list({scripts})}));

            expect(problems).toEqual([expect.objectContaining({file: 'scripts/generate_latest_version.sh', line: 2, rule: 'forbidden-value'})]);
        });
    });

    describe('a running file does not name the upstream product in lowercase outside a comment', () => {
        const withLine = (line: string) => ({[`${WORKFLOWS}release.yaml`]: RELEASE + line + '\n'});

        it('should point at a file name pattern that still expects the upstream package name', () => {
            // nightly-rainforest.yml renamed the daily builds by this pattern, which no O'talk file matches.
            const problems = auditAutomation(input(withLine('      - run: rename \'s/mattermost(.+)nightly/mattermost$1daily/\' ./build/*')));

            expect(problems).toEqual([expect.objectContaining({file: `${WORKFLOWS}release.yaml`, line: 14, rule: 'upstream-literal'})]);
        });

        it('should point at a host that is not on the list of forbidden values', () => {
            const problems = auditAutomation(input(withLine('      - run: curl https://cdn.mattermost.example/file')));

            expect(problems).toEqual([expect.objectContaining({line: 14, rule: 'upstream-literal'})]);
        });

        it('should report a line once when it also carries a forbidden value', () => {
            const problems = auditAutomation(input(withLine('      - run: echo https://releases.mattermost.com/desktop')));

            expect(rulesOf(problems)).toEqual(['forbidden-value']);
        });

        it('should leave comments, the names of inputs and secrets, and the owner of an action alone', () => {
            const files = withLine(text(
                '      # the mattermost notify action posts to the webhook',
                `      - uses: mattermost/action-mattermost-notify@${SHA}`,
                '        with:',
                // eslint-disable-next-line no-template-curly-in-string
                '          MATTERMOST_WEBHOOK_URL: ${{ secrets.MM_DESKTOP_RELEASE_BUCKET }}',
            ).trimEnd());

            expect(auditAutomation(input(files))).toEqual([]);
        });

        it('should accept a literal the entry allows with a reason, in a script as well', () => {
            const scripts: ScriptEntry[] = [{file: 'scripts/release.sh', state: 'active', allowedLiterals: [{literal: 'Can\'t find a mattermost remote', reason: 'A message of the script.'}]}];
            const files = {
                [`${WORKFLOWS}release.yaml`]: RELEASE,
                'scripts/release.sh': text('#!/bin/bash', '# mattermost repo might not be the origin one', 'print_warning "Can\'t find a mattermost remote, defaulting to origin"'),
            };

            expect(auditAutomation(input(files, {list: list({scripts})}))).toEqual([]);
            expect(rulesOf(auditAutomation(input(files, {list: list({scripts: [{file: 'scripts/release.sh', state: 'active'}]})})))).toEqual(['upstream-literal']);
        });
    });

    describe('everything a running workflow runs is read', () => {
        const ACTION = '.github/actions/test/action.yaml';

        it('should check a local action although the list does not name it', () => {
            const files = {
                [`${WORKFLOWS}release.yaml`]: RELEASE + text('      - uses: ./.github/actions/test'),
                [ACTION]: text('name: test', 'runs:', '  steps:', '    - run: curl https://releases.mattermost.com/desktop/latest.txt'),
            };

            expect(auditAutomation(input(files))).toEqual([expect.objectContaining({file: ACTION, line: 4, rule: 'forbidden-value'})]);
        });

        it('should leave a local action alone while the list keeps it waiting', () => {
            const scripts: ScriptEntry[] = [{file: TRIAGE_ACTION, state: 'waiting', stateWhenReady: 'adapted'}];
            const files = {
                [`${WORKFLOWS}release.yaml`]: RELEASE,
                [TRIAGE_ACTION]: text('runs:', '  steps:', '    - run: curl https://test-io.test.mattermost.com'),
            };

            expect(auditAutomation(input(files, {list: list({scripts})}))).toEqual([]);
        });

        it.each([
            ['a shell script', '      - run: bash -x ./scripts/cp_artifacts.sh release ./build', 'scripts/cp_artifacts.sh'],
            ['a Node script of the fork', '      - run: node brand/src/ci/releaseNotes.js "1.0.0" ./dist > notes.md', 'brand/src/ci/releaseNotes.js'],
            ['a helper of the end-to-end tests', '          script: require(\'./e2e/utils/github-actions.js\')', 'e2e/utils/github-actions.js'],
            ['fastlane', '      - run: fastlane publish_test path:"./app.pkg"', 'fastlane/Fastfile'],
        ])('should report %s that a running workflow runs and the list does not have', (_, line, script) => {
            const problems = auditAutomation(input({[`${WORKFLOWS}release.yaml`]: RELEASE + line + '\n'}));

            expect(problems).toEqual([expect.objectContaining({line: 14, rule: 'unlisted-script', detail: expect.stringContaining(script)})]);
        });

        it('should read a script the list has, and so find what it carries', () => {
            const scripts: ScriptEntry[] = [{file: 'scripts/cp_artifacts.sh', state: 'active'}];
            const files = {
                [`${WORKFLOWS}release.yaml`]: RELEASE + text('      - run: bash -x ./scripts/cp_artifacts.sh release ./build'),
                'scripts/cp_artifacts.sh': text('#!/bin/bash', 'aws s3 cp . s3://mattermost-desktop-daily-builds/'),
            };

            expect(auditAutomation(input(files, {list: list({scripts})}))).toEqual([expect.objectContaining({file: 'scripts/cp_artifacts.sh', line: 2, rule: 'forbidden-value'})]);
        });

        it('should not take a mention in a comment for a call', () => {
            const files = {[`${WORKFLOWS}release.yaml`]: RELEASE + text('      # brand/src/ci/preflight.test.js compares the two')};

            expect(auditAutomation(input(files))).toEqual([]);
        });
    });

    describe('a running workflow is not started with secrets by code from outside', () => {
        it('should report a workflow that runs on pull_request_target', () => {
            const files = {[`${WORKFLOWS}release.yaml`]: RELEASE.replace('  push:\n    tags:\n      - "v*"', '  pull_request_target:')};

            expect(auditAutomation(input(files))).toEqual([expect.objectContaining({file: `${WORKFLOWS}release.yaml`, rule: 'untrusted-trigger'})]);
        });

        it('should leave a waiting workflow with that trigger to the day it is classified again', () => {
            const workflows = [waiting()];
            const files = {[`${WORKFLOWS}release.yaml`]: RELEASE.replace('  push:\n    tags:\n      - "v*"', '  pull_request_target:')};

            expect(auditAutomation(input(files, {list: list({workflows})}))).toEqual([]);
        });
    });

    describe('the release waits for the preflight', () => {
        const PREFLIGHT = 'otalk-release-preflight.yml';
        const workflows = [workflow({state: 'adapted'}), workflow({file: PREFLIGHT, name: 'otalk-release-preflight', owner: 'fork'})];
        const preflight = text('name: otalk-release-preflight', 'on:', '  workflow_call:');
        const release = (...jobs: string[]) => text('name: release', 'on:', '  push:', 'jobs:', ...jobs);
        const GATE = ['  otalk-preflight:', `    uses: ./${WORKFLOWS}${PREFLIGHT}`];
        const audit = (content: string) => auditAutomation(input({[`${WORKFLOWS}release.yaml`]: content, [WORKFLOWS + PREFLIGHT]: preflight}, {
            list: list({workflows}),
            connectionPoints: [`${WORKFLOWS}release.yaml`],
        }));

        it('should accept jobs that reach the preflight directly or through another job', () => {
            const content = release(
                ...GATE,
                '  begin-notification:',
                '    needs:',
                '      - otalk-preflight',
                '  build-linux:',
                '    needs: [begin-notification]',
                '  upload:',
                '    needs: build-linux',
            );

            expect(audit(content)).toEqual([]);
        });

        it('should point at a job that no longer waits for it', () => {
            // One conflict resolution in an upstream sync is enough to lose the `needs` line.
            const content = release(...GATE, '  begin-notification:', '    runs-on: ubuntu-22.04', '  build-linux:', '    needs:', '      - begin-notification');

            expect(audit(content)).toEqual([
                expect.objectContaining({line: 7, rule: 'preflight-not-gating', detail: expect.stringContaining('begin-notification')}),
                expect.objectContaining({line: 9, rule: 'preflight-not-gating', detail: expect.stringContaining('build-linux')}),
            ]);
        });

        it('should report the workflow when it does not call the preflight at all', () => {
            expect(audit(release('  build-linux:', '    runs-on: ubuntu-22.04'))).toEqual([expect.objectContaining({rule: 'preflight-not-gating'})]);
        });

        it('should read the jobs of a workflow with their needs', () => {
            expect(jobsOf(release(...GATE, '  a:', '    needs: [otalk-preflight, b]', '  b:', '    needs:', '      - otalk-preflight', '    steps:', '      - run: echo').split('\n'))).toEqual([
                {name: 'otalk-preflight', line: 5, needs: [], uses: `./${WORKFLOWS}${PREFLIGHT}`},
                {name: 'a', line: 7, needs: ['otalk-preflight', 'b']},
                {name: 'b', line: 9, needs: ['otalk-preflight']},
            ]);
        });
    });

    describe('rule 4: Mattermost and OKR Best actions are allowed ones, pinned to a commit', () => {
        const withStep = (step: string) => ({[`${WORKFLOWS}release.yaml`]: RELEASE + step + '\n'});

        it('should report the Mattermost upload action, which posts to the Mattermost report server', () => {
            const step = `      - uses: mattermost/mattermost-test-system-io/.github/actions/test-system-io-report-upload@${SHA}`;

            expect(rulesOf(auditAutomation(input(withStep(step)))).sort()).toEqual(['action-not-allowed', 'forbidden-value']);
        });

        it('should report an allowed action that is pinned to a tag', () => {
            const problems = auditAutomation(input(withStep('      - uses: mattermost/action-mattermost-notify@v2')));

            expect(problems).toEqual([expect.objectContaining({line: 14, rule: 'action-not-pinned'})]);
        });

        it('should report an action of the fork organization that is not in the list', () => {
            const problems = auditAutomation(input(withStep(`      - uses: okrbest/some-fork/.github/actions/upload@${SHA}`)));

            expect(problems).toEqual([expect.objectContaining({line: 14, rule: 'action-not-allowed'})]);
        });

        it('should not be fooled by the case of the owner', () => {
            const problems = auditAutomation(input(withStep('      - uses: Mattermost/Some-Action@main')));

            expect(problems).toEqual([expect.objectContaining({line: 14, rule: 'action-not-allowed'})]);
        });

        it('should accept a path below an allowed one', () => {
            const allowedActions = [{path: 'mattermost/action-mattermost-notify', note: ''}, {path: 'mattermost/toolkit/actions/triage', note: ''}];
            const files = withStep(`      - uses: mattermost/toolkit/actions/triage/consolidate@${SHA} # main`);

            expect(auditAutomation(input(files, {list: list({allowedActions})}))).toEqual([]);
        });

        it('should leave the actions of other owners and local actions to other checks', () => {
            const files = withStep(text('      - uses: actions/checkout@v7', '      - uses: ./.github/actions/test').trimEnd());

            expect(auditAutomation(input(files))).toEqual([]);
        });
    });

    describe('rule 5: every secret and variable a running file reads is listed', () => {
        it('should report a secret and a variable the list does not have', () => {
            const files = {
                // eslint-disable-next-line no-template-curly-in-string
                [`${WORKFLOWS}release.yaml`]: RELEASE + text('      - run: echo ${{ secrets.SOMETHING_NEW }} ${{ vars.ANOTHER_ONE }}'),
            };

            const problems = auditAutomation(input(files));

            expect(problems).toEqual([
                expect.objectContaining({line: 14, rule: 'unknown-secret', detail: expect.stringContaining('SOMETHING_NEW')}),
                expect.objectContaining({line: 14, rule: 'unknown-variable', detail: expect.stringContaining('ANOTHER_ONE')}),
            ]);
        });

        it('should read the bracket form as well', () => {
            const files = {
                // eslint-disable-next-line no-template-curly-in-string
                [`${WORKFLOWS}release.yaml`]: RELEASE + text('      - run: echo ${{ secrets[\'SOMETHING_NEW\'] }} ${{ vars["ANOTHER_ONE"] }}'),
            };

            expect(rulesOf(auditAutomation(input(files)))).toEqual(['unknown-secret', 'unknown-variable']);
        });

        it('should accept a name the list keeps as not registered', () => {
            const files = {
                // eslint-disable-next-line no-template-curly-in-string
                [`${WORKFLOWS}release.yaml`]: RELEASE + text('      - run: echo ${{ secrets.MM_DESKTOP_BUILD_SENTRYDSN }} ${{ vars.OTALK_DAILY_BUILDS_BUCKET }}'),
            };

            expect(auditAutomation(input(files))).toEqual([]);
        });

        it('should not read a JavaScript property called vars as a repository variable', () => {
            const scripts: ScriptEntry[] = [{file: 'e2e/utils/github-actions.js', state: 'active'}];
            const files = {
                [`${WORKFLOWS}release.yaml`]: RELEASE,
                'e2e/utils/github-actions.js': text('const value = vars.SOMETHING + secrets.OTHER;'),
            };

            expect(auditAutomation(input(files, {list: list({scripts})}))).toEqual([]);
        });
    });

    describe('rule 6: a running workflow calls nothing that is waiting or replaced', () => {
        const NIGHTLY = text('name: nightly-builds', 'on:', '  schedule:', 'jobs:', '  build:', '    uses: ./.github/workflows/nightly-main.yml');
        const NIGHTLY_MAIN = text('name: nightly-main', 'on:', '  workflow_call:');
        const files = {[`${WORKFLOWS}nightly-builds.yaml`]: NIGHTLY, [`${WORKFLOWS}nightly-main.yml`]: NIGHTLY_MAIN};

        it('should report a call to a waiting workflow', () => {
            const workflows = [workflow({file: 'nightly-builds.yaml', name: 'nightly-builds'}), waiting({file: 'nightly-main.yml', name: 'nightly-main'})];

            const problems = auditAutomation(input(files, {list: list({workflows})}));

            expect(problems).toEqual([expect.objectContaining({file: `${WORKFLOWS}nightly-builds.yaml`, line: 6, rule: 'calls-inactive'})]);
        });

        it('should accept the call while the caller is waiting as well', () => {
            const workflows = [waiting({file: 'nightly-builds.yaml', name: 'nightly-builds'}), waiting({file: 'nightly-main.yml', name: 'nightly-main'})];

            expect(auditAutomation(input(files, {list: list({workflows})}))).toEqual([]);
        });

        it('should report a call to a replaced script and to a waiting local action, but not a comment about them', () => {
            const scripts: ScriptEntry[] = [
                {file: 'scripts/generate_release_markdown.sh', state: 'replaced', replacement: 'brand/src/ci/releaseNotes.js'},
                {file: TRIAGE_ACTION, state: 'waiting', stateWhenReady: 'adapted'},
            ];
            const release = RELEASE + text(
                '      # ./scripts/generate_release_markdown.sh was replaced',
                '      - run: ./scripts/generate_release_markdown.sh 1.0.0 > release-notes.md',
                '      - uses: ./.github/actions/e2e-triage',
            );
            const scriptFiles = {
                [`${WORKFLOWS}release.yaml`]: release,
                'scripts/generate_release_markdown.sh': '#!/bin/bash\n',
                [TRIAGE_ACTION]: 'name: triage\n',
            };

            const problems = auditAutomation(input(scriptFiles, {list: list({scripts})}));

            expect(problems).toEqual([
                expect.objectContaining({line: 15, rule: 'calls-inactive'}),
                expect.objectContaining({line: 16, rule: 'calls-inactive'}),
            ]);
        });
    });

    describe('rule 7: the changed upstream files are recorded as connection points', () => {
        it('should report an adapted file that is not a connection point', () => {
            const workflows = [workflow({state: 'adapted'})];

            const problems = auditAutomation(input({[`${WORKFLOWS}release.yaml`]: RELEASE}, {list: list({workflows})}));

            expect(problems).toEqual([expect.objectContaining({file: `${WORKFLOWS}release.yaml`, rule: 'not-a-connection-point'})]);
        });

        it('should accept an adapted file that is a connection point', () => {
            const workflows = [workflow({state: 'adapted'})];
            const files = {[`${WORKFLOWS}release.yaml`]: RELEASE};

            expect(auditAutomation(input(files, {list: list({workflows}), connectionPoints: [`${WORKFLOWS}release.yaml`]}))).toEqual([]);
        });

        it('should report an upstream file that is a connection point but listed as unchanged', () => {
            const files = {[`${WORKFLOWS}release.yaml`]: RELEASE};

            const problems = auditAutomation(input(files, {connectionPoints: [`${WORKFLOWS}release.yaml`]}));

            expect(problems).toEqual([expect.objectContaining({file: `${WORKFLOWS}release.yaml`, rule: 'changed-but-active'})]);
        });
    });

    describe('rule 8: notifications carry the name and the icon of the brand definition', () => {
        it('should report the release workflow when the sender name differs', () => {
            const files = {[`${WORKFLOWS}release.yaml`]: RELEASE.replace('MATTERMOST_USERNAME: OtalkRelease', 'MATTERMOST_USERNAME: SomebodyElse')};

            expect(auditAutomation(input(files))).toEqual([expect.objectContaining({line: 11, rule: 'notification-mismatch'})]);
        });

        it('should report the release workflow when the icon differs', () => {
            const files = {[`${WORKFLOWS}release.yaml`]: RELEASE.replace(ICON, 'https://okr.best/other.png')};

            expect(auditAutomation(input(files))).toEqual([expect.objectContaining({line: 12, rule: 'notification-mismatch'})]);
        });

        const notifyScript = (icon: string) => text('const body = {', '    username,', `    icon_url: '${icon}',`, '};');

        it('should report the channel notification script when its icon differs', () => {
            const scripts: ScriptEntry[] = [{file: NOTIFY_SCRIPT, state: 'adapted'}];
            const files = {[`${WORKFLOWS}release.yaml`]: RELEASE, [NOTIFY_SCRIPT]: notifyScript('https://okr.best/other.png')};

            const problems = auditAutomation(input(files, {list: list({scripts}), connectionPoints: [NOTIFY_SCRIPT]}));

            expect(problems).toEqual([expect.objectContaining({file: NOTIFY_SCRIPT, line: 3, rule: 'notification-mismatch'})]);
        });

        it('should accept the channel notification script with the brand icon, and leave it alone while it waits', () => {
            const files = (icon: string) => ({[`${WORKFLOWS}release.yaml`]: RELEASE, [NOTIFY_SCRIPT]: notifyScript(icon)});
            const adapted: ScriptEntry[] = [{file: NOTIFY_SCRIPT, state: 'adapted'}];
            const stillWaiting: ScriptEntry[] = [{file: NOTIFY_SCRIPT, state: 'waiting', stateWhenReady: 'adapted'}];

            expect(auditAutomation(input(files(ICON), {list: list({scripts: adapted}), connectionPoints: [NOTIFY_SCRIPT]}))).toEqual([]);
            expect(auditAutomation(input(files('https://okr.best/other.png'), {list: list({scripts: stillWaiting})}))).toEqual([]);
        });
    });

    describe('end-to-end tests (rules 9 and 11)', () => {
        const e2eFile = (file: string) => (file === 'e2e-functional.yml' ? text(`name: ${file}`, 'on:', '  workflow_dispatch:', 'env:', `  TSIO_BASE_URL: ${REPORTS}`) : text(`name: ${file}`, 'on:', '  workflow_call:'));

        const e2eFiles = (changes: Record<string, string> = {}) => ({
            ...Object.fromEntries(E2E_WORKFLOWS.map((file) => [WORKFLOWS + file, e2eFile(file)])),
            [REPORT_STATUS_SCRIPT]: text(`const PRODUCTION_URL = '${REPORTS}';`, `const STAGING_URL = '${REPORTS}';`),
            [TRIAGE_ACTION]: text('runs:', '  steps:', '    - uses: ./x', '      with:', `        tsio-base-url: ${REPORTS}`),
            ...changes,
        });

        const e2eList = (state: 'active' | 'waiting', overrides: Partial<AutomationList> = {}) => list({
            workflows: E2E_WORKFLOWS.map((file) => (state === 'waiting' ? waiting({file, name: file, stateWhenReady: 'active'}) : workflow({file, name: file}))),
            scripts: state === 'waiting' ? [
                {file: REPORT_STATUS_SCRIPT, state: 'waiting', stateWhenReady: 'adapted'},
                {file: TRIAGE_ACTION, state: 'waiting', stateWhenReady: 'adapted'},
            ] : [
                {file: REPORT_STATUS_SCRIPT, state: 'adapted'},
                {file: TRIAGE_ACTION, state: 'adapted'},
            ],
            ...overrides,
        });

        const connected = [REPORT_STATUS_SCRIPT, TRIAGE_ACTION];

        it('should list the ten workflows of the upstream end-to-end procedure', () => {
            expect(E2E_WORKFLOWS).toHaveLength(10);
        });

        it('should accept the waiting state with no report address', () => {
            const files = e2eFiles({
                [`${WORKFLOWS}e2e-functional.yml`]: text('name: e2e-functional.yml', 'on:', '  workflow_dispatch:', 'env:', '  TSIO_BASE_URL: https://test-io.test.mattermost.com'),
            });

            expect(auditAutomation(input(files, {list: e2eList('waiting')}))).toEqual([]);
        });

        it('should accept the running state when the three places carry the report address of the brand definition', () => {
            expect(auditAutomation(input(e2eFiles(), {list: e2eList('active'), brand: brand({reportsUrl: REPORTS}), connectionPoints: connected}))).toEqual([]);
        });

        it('should report the running state while the report address is empty', () => {
            const problems = auditAutomation(input(e2eFiles(), {list: e2eList('active'), connectionPoints: connected}));

            expect(rulesOf(problems)).toContain('reports-url-mismatch');
            expect(problems).toContainEqual(expect.objectContaining({file: 'brand/brand.json', rule: 'reports-url-mismatch'}));
        });

        it.each([
            ['the workflow', `${WORKFLOWS}e2e-functional.yml`, text('name: e2e-functional.yml', 'on:', '  workflow_dispatch:', 'env:', '  TSIO_BASE_URL: https://other.example.com'), 5],
            ['the report status script', REPORT_STATUS_SCRIPT, text(`const PRODUCTION_URL = '${REPORTS}';`, 'const STAGING_URL = \'https://other.example.com\';'), 2],
            ['the triage action', TRIAGE_ACTION, text('runs:', '  steps:', '    - uses: ./x', '      with:', '        tsio-base-url: https://other.example.com'), 5],
        ])('should point at the line in %s that carries another address', (_, file, content, line) => {
            const problems = auditAutomation(input(e2eFiles({[file]: content}), {list: e2eList('active'), brand: brand({reportsUrl: REPORTS}), connectionPoints: connected}));

            expect(problems).toEqual([expect.objectContaining({file, line, rule: 'reports-url-mismatch'})]);
        });

        it('should report the triage action when it does not pass the report address on', () => {
            const files = e2eFiles({[TRIAGE_ACTION]: text('runs:', '  steps:', '    - uses: ./x')});

            const problems = auditAutomation(input(files, {list: e2eList('active'), brand: brand({reportsUrl: REPORTS}), connectionPoints: connected}));

            expect(problems).toEqual([expect.objectContaining({file: TRIAGE_ACTION, rule: 'reports-url-mismatch'})]);
        });

        it('should report the ten workflows when only some of them are waiting', () => {
            const workflows = E2E_WORKFLOWS.map((file, index) => (index === 0 ? waiting({file, name: file, stateWhenReady: 'active'}) : workflow({file, name: file})));

            const problems = auditAutomation(input(e2eFiles(), {list: e2eList('active', {workflows}), brand: brand({reportsUrl: REPORTS}), connectionPoints: connected}));

            expect(rulesOf(problems)).toContain('e2e-group-split');
        });
    });

    describe('rule 10: the documentation review reads the repository of the brand definition', () => {
        const DOCS = 'docs-impact-review.yml';
        const docsWorkflow = (repository: string) => text('name: Documentation Impact Review', 'on:', '  pull_request:', 'jobs:', '  review:', '    steps:', '      - uses: actions/checkout@v7', '        with:', `          repository: ${repository}`);
        const docsList = (state: 'adapted' | 'waiting') => list({
            workflows: [state === 'waiting' ? waiting({file: DOCS, name: 'Documentation Impact Review'}) : workflow({file: DOCS, name: 'Documentation Impact Review', state})],
        });

        it('should accept the waiting state with no repository set', () => {
            expect(auditAutomation(input({[WORKFLOWS + DOCS]: docsWorkflow('someone/docs')}, {list: docsList('waiting')}))).toEqual([]);
        });

        it('should report the running state while the repository is empty', () => {
            const problems = auditAutomation(input({[WORKFLOWS + DOCS]: docsWorkflow('okrbest/okrbest-docs')}, {list: docsList('adapted'), connectionPoints: [WORKFLOWS + DOCS]}));

            expect(problems).toContainEqual(expect.objectContaining({file: 'brand/brand.json', rule: 'docs-repository-mismatch'}));
        });

        it('should point at the line that checks out another repository', () => {
            const problems = auditAutomation(input({[WORKFLOWS + DOCS]: docsWorkflow('someone/docs')}, {
                list: docsList('adapted'),
                brand: brand({docsRepository: 'okrbest/okrbest-docs'}),
                connectionPoints: [WORKFLOWS + DOCS],
            }));

            expect(problems).toEqual([expect.objectContaining({file: WORKFLOWS + DOCS, line: 9, rule: 'docs-repository-mismatch'})]);
        });

        it('should accept the repository of the brand definition', () => {
            const problems = auditAutomation(input({[WORKFLOWS + DOCS]: docsWorkflow('okrbest/okrbest-docs')}, {
                list: docsList('adapted'),
                brand: brand({docsRepository: 'okrbest/okrbest-docs'}),
                connectionPoints: [WORKFLOWS + DOCS],
            }));

            expect(problems).toEqual([]);
        });
    });

    describe('a waiting workflow that starts by itself stays disabled', () => {
        it('should report one that the list expects to be enabled', () => {
            const workflows = [waiting({enabledOnGitHub: true})];

            const problems = auditAutomation(input({[`${WORKFLOWS}release.yaml`]: RELEASE}, {list: list({workflows})}));

            expect(problems).toEqual([expect.objectContaining({file: 'brand/automation.json', rule: 'waiting-but-enabled'})]);
        });

        it('should accept one that is only started by a call', () => {
            const workflows = [waiting({file: 'e2e-install.yml', name: 'install', enabledOnGitHub: true})];
            const files = {[`${WORKFLOWS}e2e-install.yml`]: text('name: install', 'on:', '  workflow_call:', '    inputs:', '      os:', '        type: string')};

            expect(auditAutomation(input(files, {list: list({workflows})}))).toEqual([]);
        });
    });

    describe('the entries of the list', () => {
        const files = {[`${WORKFLOWS}release.yaml`]: RELEASE};
        const entryProblems = (overrides: Partial<AutomationList>) => auditAutomation(input(files, {list: list(overrides)})).filter((problem) => problem.rule === 'invalid-entry' || problem.rule === 'duplicate-entry');

        it.each<[string, Partial<AutomationList>]>([
            ['a state outside the four states', {workflows: [workflow({state: 'paused' as WorkflowEntry['state']})]}],
            ['an owner that is neither upstream nor fork', {workflows: [workflow({owner: 'someone' as WorkflowEntry['owner']})]}],
            ['no purpose', {workflows: [workflow({purpose: ''})]}],
            ['a waiting workflow without the state it will have when ready', {workflows: [waiting({stateWhenReady: undefined})]}],
            ['a waiting workflow without prerequisites', {workflows: [waiting({prerequisites: []})]}],
            ['a running workflow that names a state for later', {workflows: [workflow({stateWhenReady: 'adapted'})]}],
            ['a replaced script without its replacement', {scripts: [{file: 'scripts/release.sh', state: 'replaced'}]}],
            ['a waiting script without the state it will have when ready', {scripts: [{file: 'scripts/release.sh', state: 'waiting'}]}],
            ['a secret that is not kept at repository level', {secrets: [{name: 'A', scope: 'environment' as 'repository', purpose: 'p', source: 's', format: 'f', rotation: 'r', requiredBy: ['release']}]}],
            ['a secret required by something unknown', {secrets: [{name: 'A', scope: 'repository', purpose: 'p', source: 's', format: 'f', rotation: 'r', requiredBy: ['somewhere']}]}],
            ['a secret without where it comes from', {secrets: [{name: 'A', scope: 'repository', purpose: 'p', source: '', format: 'f', rotation: 'r', requiredBy: ['release']}]}],
            ['a variable without a purpose', {variables: [{name: 'A', purpose: '', example: 'e', requiredBy: ['nightly']}]}],
            ['a protection whose level is neither required nor recommended', {protections: [{name: 'A', expected: 'e', level: 'optional' as 'required'}]}],
            ['a label without a name', {labels: [{name: '', purpose: 'p', requiredBy: ['e2e']}]}],
            ['an external service without how it is connected', {externalServices: [{name: 'A', purpose: 'p', source: 's', forkRequired: 'no', connectedBy: []}]}],
            ['an allowed action without a path', {allowedActions: [{path: '', note: ''}]}],
            ['a forbidden pattern that is not a regular expression', {forbiddenPatterns: [{pattern: '(', description: 'broken'}]}],
            ['an allowed literal without a reason', {workflows: [workflow({allowedLiterals: [{literal: 'x', reason: ''}]})]}],
        ])('should report %s', (_, overrides) => {
            expect(entryProblems(overrides).length).toBeGreaterThan(0);
        });

        it('should report the same workflow, script or secret listed twice', () => {
            const secret = {name: 'A', scope: 'repository' as const, purpose: 'p', source: 's', format: 'f', rotation: 'r', requiredBy: ['release']};

            expect(rulesOf(entryProblems({workflows: [workflow(), workflow()]}))).toContain('duplicate-entry');
            expect(rulesOf(entryProblems({scripts: [{file: 'scripts/a.sh', state: 'active'}, {file: 'scripts/a.sh', state: 'active'}]}))).toContain('duplicate-entry');
            expect(rulesOf(entryProblems({secrets: [secret, secret]}))).toContain('duplicate-entry');
        });

        it('should accept a secret that is kept as not registered without a source, a format or a rotation', () => {
            expect(entryProblems({})).toEqual([]);
        });
    });

    describe('this repository', () => {
        const root = path.resolve(__dirname, '../../..');

        const read = (file: string) => {
            const fullPath = path.join(root, file);
            return fs.existsSync(fullPath) && fs.statSync(fullPath).isFile() ? fs.readFileSync(fullPath, 'utf8') : undefined;
        };

        const automation = (): AutomationList => {
            const content = read('brand/automation.json');
            if (content === undefined) {
                throw new Error('brand/automation.json is missing');
            }
            return JSON.parse(content);
        };

        it('should list every workflow and break no rule', () => {
            const problems = auditAutomation({
                list: automation(),
                workflowFiles: fs.readdirSync(path.join(root, WORKFLOWS)),
                actionFiles: fs.readdirSync(path.join(root, '.github/actions')).
                    flatMap((name) => ['action.yml', 'action.yaml'].map((file) => `.github/actions/${name}/${file}`)).
                    filter((file) => read(file) !== undefined),
                readFile: read,
                brand: brandDefinition,
                connectionPoints: connectionPoints.map((point) => point.file),
            });

            expect(problems).toEqual([]);
        });

        // The connections that need no value from outside (quickstart.md, section 2).
        describe('repository names and the notification icon', () => {
            const thisRepository = (/github\.com\/(.+)$/).exec(brandDefinition.repository)?.[1];
            const changedAhead = ['pr-test-analysis.yml', 'pr-test-analysis-override.yml', 'compatibility-matrix-testing.yml'];
            const e2eScripts = ['e2e/utils/cmt-channel-notify.js', 'e2e/utils/cmt-triage-verdict.js'];

            it.each(changedAhead)('should not name the upstream repository as the target in %s', (file) => {
                expect(read(WORKFLOWS + file)).not.toMatch(/mattermost\/desktop(?![\w-])/);
            });

            it.each(changedAhead)('should record %s as a changed upstream file although it still waits', (file) => {
                expect(connectionPoints.map((point) => point.file)).toContain(WORKFLOWS + file);
            });

            it.each(e2eScripts)('should fall back to this repository, not the upstream one, in %s', (file) => {
                const fallbacks = [...(read(file) ?? '').matchAll(/repository \|\| '([^']+)'/g)].map(([, repository]) => repository);

                expect(fallbacks.length).toBeGreaterThan(0);
                expect(new Set(fallbacks)).toEqual(new Set([thisRepository]));
            });

            it('should post end-to-end notifications with the icon of the brand definition', () => {
                const icons = [...(read('e2e/utils/cmt-channel-notify.js') ?? '').matchAll(/\bicon_url:\s*['"]([^'"]*)['"]/g)].map(([, icon]) => icon);

                expect(icons).toEqual([brandDefinition.distribution.notifications.iconUrl]);
            });
        });

        // What the token of a run may do, read from the `permissions` blocks. A build job runs the code
        // of every dependency, so it gets no more than it needs (review of 2027-01-02).
        describe('permissions', () => {
            const linesOf = (file: string) => (read(WORKFLOWS + file) ?? '').split('\n');

            // The keys of a `permissions:` block that starts at `start` and is indented by `indent` spaces.
            const block = (lines: string[], start: number, indent: number) => {
                const permissions: Record<string, string> = {};
                for (const line of lines.slice(start + 1)) {
                    const entry = new RegExp(`^ {${indent}}([a-z-]+):\\s*(\\S+)`).exec(line);
                    if (!entry) {
                        break;
                    }
                    permissions[entry[1]] = entry[2];
                }
                return permissions;
            };

            const ofWorkflow = (file: string) => {
                const lines = linesOf(file);
                const start = lines.findIndex((line) => (/^permissions:\s*$/).test(line));
                return start === -1 ? undefined : block(lines, start, 2);
            };

            const ofJob = (file: string, name: string) => {
                const lines = linesOf(file);
                const job = jobsOf(lines).find((candidate) => candidate.name === name);
                const next = jobsOf(lines).find((candidate) => job && candidate.line > job.line);
                const body = job ? lines.slice(job.line, next ? next.line - 1 : undefined) : [];
                const start = body.findIndex((line) => (/^ {4}permissions:\s*$/).test(line));
                return start === -1 ? undefined : block(body, start, 6);
            };

            it('should let only the job that pushes the nightly tag write to the repository', () => {
                expect(ofWorkflow('nightly-builds.yaml')).toEqual({contents: 'read'});
                expect(ofJob('nightly-builds.yaml', 'tag-nightly-build')).toEqual({contents: 'write'});
            });

            it('should pass the right to take the storage role to the main nightly only, and there to the upload job only', () => {
                expect(ofJob('nightly-builds.yaml', 'nightly-main')).toEqual({contents: 'read', 'id-token': 'write'});
                expect(ofJob('nightly-builds.yaml', 'nightly-rainforest')).toBeUndefined();

                expect(ofWorkflow('nightly-main.yml')).toEqual({contents: 'read'});
                const withIdToken = jobsOf(linesOf('nightly-main.yml')).map((job) => job.name).filter((name) => ofJob('nightly-main.yml', name)?.['id-token']);
                expect(withIdToken).toEqual(['upload-to-s3']);
            });

            it('should create the draft release with the token of the run, which needs no registered token', () => {
                // With the token of upstream the release would fail after the files are uploaded
                // whenever that token is missing or expired (research R8).
                const release = read(`${WORKFLOWS}release.yaml`) ?? '';

                expect(ofJob('release.yaml', 'github-release')).toEqual({contents: 'write'});
                // eslint-disable-next-line no-template-curly-in-string
                expect(release).toContain('GITHUB_TOKEN: ${{ github.token }}');
                expect(release).not.toContain('MATTERMOST_BUILD_GH_TOKEN');
            });

            it('should give the preflight the right to take the storage role, and nothing to write', () => {
                for (const file of ['release.yaml', 'release-mas.yaml']) {
                    expect(ofJob(file, 'otalk-preflight')).toEqual({'id-token': 'write', contents: 'read'});
                }
            });
        });

        it('should look for the remote of the brand organization in the release script', () => {
            // scripts/release.sh prints the push command for the remote it finds with this pattern.
            const organization = (/github\.com\/([^/]+)\//).exec(brandDefinition.repository)?.[1];
            const pattern = (/^org="([^"]+)"$/m).exec(read('scripts/release.sh') ?? '')?.[1];

            expect(pattern).toBe(`github.com:${organization}|https://github.com/${organization}`);
        });

        it('should require signing in the five workflows that build what users install', () => {
            const names = automation().workflows.filter((entry) => entry.requiresSigning).map((entry) => entry.name).sort();

            expect(names).toEqual(['nightly-builds', 'nightly-main', 'nightly-rainforest', 'release', 'release-mas']);
        });
    });
});
