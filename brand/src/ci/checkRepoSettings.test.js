// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The check of the repository settings (specs/003-otalk-distribution/research.md R14,
// contracts/repository-settings.md). The settings live on GitHub, not in the repository,
// so they cannot be part of the quality gate: this compares what brand/automation.json
// expects with what GitHub says and prints a checklist. It reads names and rules only.

const automation = require('../../automation.json');

const {compareSettings, formatReport, STATUS} = require('./checkRepoSettings');

const secret = (name, requiredBy) => ({name, scope: 'repository', purpose: 'p', source: 's', format: 'f', rotation: 'r', requiredBy});
const workflow = (file, overrides = {}) => ({file, name: file, owner: 'upstream', state: 'active', enabledOnGitHub: true, ...overrides});

const EXPECTED = {
    workflows: [
        workflow('release.yaml', {state: 'adapted'}),
        workflow('nightly-builds.yaml', {state: 'adapted', enabledOnGitHub: false}),
        workflow('e2e-functional.yml', {state: 'waiting', stateWhenReady: 'adapted', enabledOnGitHub: false}),
        workflow('e2e-install.yml', {state: 'waiting', stateWhenReady: 'active', enabledOnGitHub: true}),
    ],
    secrets: [
        secret('RELEASE_SECRET', ['release', 'nightly']),
        secret('E2E_SECRET', ['e2e']),
        secret('NOT_REGISTERED', ['unregistered']),
    ],
    variables: [{name: 'NIGHTLY_VARIABLE', purpose: 'p', example: 'e', requiredBy: ['nightly']}],
    labels: [{name: 'E2E/Run', purpose: 'p', requiredBy: ['e2e']}],
    protections: automation.protections,
};

const TAG_RULESET = {target: 'tag', enforcement: 'active', include: ['refs/tags/v*'], rules: ['creation', 'update', 'deletion', 'non_fast_forward']};
const MASTER_RULESET = {target: 'branch', enforcement: 'active', include: ['~DEFAULT_BRANCH'], rules: ['deletion', 'non_fast_forward', 'required_linear_history']};
const RELEASE_BRANCH_RULESET = {target: 'branch', enforcement: 'active', include: ['refs/heads/release-*'], rules: ['deletion', 'non_fast_forward']};

// Everything as the contract expects it.
function actual(overrides = {}) {
    return {
        defaultBranch: 'master',
        secrets: ['RELEASE_SECRET', 'E2E_SECRET'],
        variables: ['NIGHTLY_VARIABLE'],
        labels: ['E2E/Run', 'bug'],
        workflows: {'release.yaml': 'active', 'nightly-builds.yaml': 'disabled_manually', 'e2e-functional.yml': 'disabled_manually', 'e2e-install.yml': 'active'},
        rulesets: [TAG_RULESET, MASTER_RULESET, RELEASE_BRANCH_RULESET],
        defaultWorkflowPermissions: 'read',
        canApprovePullRequestReviews: false,
        shaPinningRequired: true,
        forkPullRequestApproval: 'all_external_contributors',
        selfHostedRunners: 0,
        writers: 2,
        webhooks: [{active: true, events: ['pull_request', 'push', 'workflow_run', 'issue_comment']}],
        pushProtection: 'enabled',
        ...overrides,
    };
}

const row = (result, name) => result.rows.find((candidate) => candidate.name === name);
const statusOf = (result, name) => row(result, name).status;

describe('brand/src/ci/checkRepoSettings', () => {
    describe('compareSettings', () => {
        it('should find every automatic check met when the settings are as the contract expects', () => {
            const result = compareSettings(EXPECTED, actual());

            expect(result.rows.filter(({status}) => status !== STATUS.match && status !== STATUS.manual)).toEqual([]);
            expect(result.releaseReady).toBe(true);
        });

        describe('secrets, variables and labels', () => {
            it('should report a secret that is not registered', () => {
                const result = compareSettings(EXPECTED, actual({secrets: ['E2E_SECRET']}));

                expect(statusOf(result, 'RELEASE_SECRET')).toBe(STATUS.missing);
                expect(statusOf(result, 'E2E_SECRET')).toBe(STATUS.match);
            });

            it('should expect a name that is deliberately not registered to be absent', () => {
                expect(statusOf(compareSettings(EXPECTED, actual()), 'NOT_REGISTERED')).toBe(STATUS.match);
                expect(statusOf(compareSettings(EXPECTED, actual({secrets: ['RELEASE_SECRET', 'E2E_SECRET', 'NOT_REGISTERED']})), 'NOT_REGISTERED')).toBe(STATUS.different);
            });

            it('should report a variable and a label that are missing', () => {
                const result = compareSettings(EXPECTED, actual({variables: [], labels: []}));

                expect(statusOf(result, 'NIGHTLY_VARIABLE')).toBe(STATUS.missing);
                expect(statusOf(result, 'E2E/Run')).toBe(STATUS.missing);
            });

            it('should say it could not check what GitHub did not let it read', () => {
                const result = compareSettings(EXPECTED, actual({secrets: undefined, variables: undefined}));

                expect(statusOf(result, 'RELEASE_SECRET')).toBe(STATUS.unknown);
                expect(statusOf(result, 'NIGHTLY_VARIABLE')).toBe(STATUS.unknown);
                expect(result.releaseReady).toBe(false);
            });
        });

        describe('workflows', () => {
            it('should report a waiting workflow that is still enabled', () => {
                const result = compareSettings(EXPECTED, actual({workflows: {...actual().workflows, 'e2e-functional.yml': 'active'}}));

                expect(statusOf(result, 'e2e-functional.yml')).toBe(STATUS.different);
            });

            it('should report a running workflow that is disabled', () => {
                const result = compareSettings(EXPECTED, actual({workflows: {...actual().workflows, 'release.yaml': 'disabled_manually'}}));

                expect(statusOf(result, 'release.yaml')).toBe(STATUS.different);
                expect(result.releaseReady).toBe(false);
            });

            it('should accept either state for a waiting workflow that only starts by a call', () => {
                const result = compareSettings(EXPECTED, actual({workflows: {...actual().workflows, 'e2e-install.yml': 'disabled_manually'}}));

                expect(statusOf(result, 'e2e-install.yml')).toBe(STATUS.match);
            });

            it('should report a workflow GitHub does not know yet', () => {
                const {'release.yaml': removed, ...others} = actual().workflows;

                expect(removed).toBe('active');
                expect(statusOf(compareSettings(EXPECTED, actual({workflows: others})), 'release.yaml')).toBe(STATUS.missing);
            });
        });

        describe('protections', () => {
            const TAGS = 'Tag ruleset v*';
            const BRANCHES = 'Branch ruleset master and release-*';

            it('should report the tag ruleset when there is none, when it is not enforced and when a rule is not on', () => {
                const without = (rule) => ({...TAG_RULESET, rules: TAG_RULESET.rules.filter((candidate) => candidate !== rule)});

                expect(statusOf(compareSettings(EXPECTED, actual({rulesets: [MASTER_RULESET, RELEASE_BRANCH_RULESET]})), TAGS)).toBe(STATUS.missing);
                expect(statusOf(compareSettings(EXPECTED, actual({rulesets: [{...TAG_RULESET, enforcement: 'evaluate'}, MASTER_RULESET, RELEASE_BRANCH_RULESET]})), TAGS)).toBe(STATUS.missing);
                expect(statusOf(compareSettings(EXPECTED, actual({rulesets: [without('creation'), MASTER_RULESET, RELEASE_BRANCH_RULESET]})), TAGS)).toBe(STATUS.different);
            });

            it('should leave the bypass list of the tag ruleset to a person', () => {
                // The rules say what is restricted, not who may pass them.
                expect(row(compareSettings(EXPECTED, actual()), TAGS).note).toContain('우회');
            });

            it('should not take a ruleset for other tags as the one for version tags', () => {
                const result = compareSettings(EXPECTED, actual({rulesets: [{...TAG_RULESET, include: ['refs/tags/nightly-*']}, MASTER_RULESET, RELEASE_BRANCH_RULESET]}));

                expect(statusOf(result, TAGS)).toBe(STATUS.missing);
            });

            it('should report the branch rulesets when master is not linear or the release branches are not covered', () => {
                const masterWithoutLinearHistory = {...MASTER_RULESET, rules: ['deletion', 'non_fast_forward']};

                expect(statusOf(compareSettings(EXPECTED, actual({rulesets: [TAG_RULESET, masterWithoutLinearHistory, RELEASE_BRANCH_RULESET]})), BRANCHES)).toBe(STATUS.different);
                expect(statusOf(compareSettings(EXPECTED, actual({rulesets: [TAG_RULESET, MASTER_RULESET]})), BRANCHES)).toBe(STATUS.different);
                expect(statusOf(compareSettings(EXPECTED, actual({rulesets: [TAG_RULESET]})), BRANCHES)).toBe(STATUS.missing);
            });

            it('should accept master named by its branch name as well as by the default branch', () => {
                const named = {...MASTER_RULESET, include: ['refs/heads/master']};

                expect(statusOf(compareSettings(EXPECTED, actual({rulesets: [TAG_RULESET, named, RELEASE_BRANCH_RULESET]})), BRANCHES)).toBe(STATUS.match);
            });

            it.each([
                ['Approval of workflow runs from fork pull requests', {forkPullRequestApproval: 'first_time_contributors'}],
                ['Default workflow permissions', {defaultWorkflowPermissions: 'write'}],
                ['Runners', {selfHostedRunners: 1}],
                ['Push protection', {pushProtection: 'disabled'}],
                ['Pull requests by GitHub Actions', {canApprovePullRequestReviews: true}],
                ['Pinned actions', {shaPinningRequired: false}],
            ])('should report %s when it is not as expected', (name, overrides) => {
                expect(statusOf(compareSettings(EXPECTED, actual(overrides)), name)).toBe(STATUS.different);
            });

            it('should leave what is outside GitHub, or cannot be judged by a number, to a person', () => {
                const result = compareSettings(EXPECTED, actual());

                for (const name of ['Write access', 'Role of the release storage (AWS)', 'Token and server of the bot', 'Upload policy of the report service', 'Direct pushes to master', 'Required status checks for the end-to-end tests']) {
                    expect(statusOf(result, name)).toBe(STATUS.manual);
                }
                expect(row(result, 'Write access').note).toContain('2');
            });

            it('should know every protection of the list of this repository', () => {
                const result = compareSettings({...EXPECTED, protections: automation.protections}, actual());

                for (const {name} of automation.protections) {
                    expect([STATUS.match, STATUS.manual]).toContain(statusOf(result, name));
                }
            });
        });

        describe('the webhook to the bot', () => {
            const BOT_WEBHOOK = 'Repository webhook to the bot';

            it('should find it by the four events the bot listens to', () => {
                expect(statusOf(compareSettings(EXPECTED, actual()), BOT_WEBHOOK)).toBe(STATUS.match);
            });

            it('should report it when no active webhook sends those events', () => {
                expect(statusOf(compareSettings(EXPECTED, actual({webhooks: []})), BOT_WEBHOOK)).toBe(STATUS.missing);
                expect(statusOf(compareSettings(EXPECTED, actual({webhooks: [{active: true, events: ['push']}]})), BOT_WEBHOOK)).toBe(STATUS.missing);
                expect(statusOf(compareSettings(EXPECTED, actual({webhooks: [{active: false, events: ['pull_request', 'push', 'workflow_run', 'issue_comment']}]})), BOT_WEBHOOK)).toBe(STATUS.missing);
            });
        });

        describe('whether a release can start', () => {
            it('should not wait for what only the end-to-end tests, the nightly or the auxiliary automation need', () => {
                const result = compareSettings(EXPECTED, actual({secrets: ['RELEASE_SECRET'], variables: [], labels: [], webhooks: []}));

                expect(result.releaseReady).toBe(true);
            });

            it('should wait for a release secret and for the required protections GitHub can be asked about', () => {
                expect(compareSettings(EXPECTED, actual({secrets: ['E2E_SECRET']})).releaseReady).toBe(false);
                expect(compareSettings(EXPECTED, actual({rulesets: []})).releaseReady).toBe(false);
                expect(compareSettings(EXPECTED, actual({defaultWorkflowPermissions: 'write'})).releaseReady).toBe(false);
            });

            it('should not wait for a recommended protection', () => {
                expect(compareSettings(EXPECTED, actual({pushProtection: 'disabled', shaPinningRequired: false})).releaseReady).toBe(true);
            });
        });
    });

    describe('formatReport', () => {
        it('should print one line per item with its status in Korean, and whether a release can start', () => {
            const text = formatReport(compareSettings(EXPECTED, actual({secrets: ['E2E_SECRET'], variables: undefined})));

            expect(text).toMatch(/없음\s+RELEASE_SECRET/);
            expect(text).toMatch(/맞음\s+E2E_SECRET/);
            expect(text).toMatch(/확인하지 못함\s+NIGHTLY_VARIABLE/);
            expect(text).toMatch(/직접 확인\s+Write access/);
            expect(text).toContain('릴리스에 필수인 항목: 아직 갖춰지지 않았다');
            expect(text).not.toContain('undefined');
        });

        it('should say when everything a release needs is there', () => {
            expect(formatReport(compareSettings(EXPECTED, actual()))).toContain('릴리스에 필수인 항목: 모두 맞다');
        });
    });
});
