// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Compares the settings of the repository on GitHub with what
// brand/automation.json expects, and prints a checklist. The secrets, the
// variables, the labels, the rulesets and whether a workflow is enabled live
// on GitHub, not in the repository, so the quality gate cannot see them.
//
//     node brand/src/ci/checkRepoSettings.js
//
// It needs the GitHub CLI (`gh`), signed in as someone who may read the
// settings of the repository. It reads names and rules only: never the value
// of a secret or a variable, and never the address of a webhook. What it is not
// allowed to read is printed as "확인하지 못함".
//
// The expected state is described in
// specs/003-otalk-distribution/contracts/repository-settings.md.

const {execFileSync} = require('child_process');

const STATUS = {
    match: 'match',
    missing: 'missing',
    different: 'different',
    unknown: 'unknown',
    manual: 'manual',
};

// The checklist is read by the maintainers of this repository.
const STATUS_LABELS = {
    [STATUS.match]: '맞음',
    [STATUS.missing]: '없음',
    [STATUS.different]: '다름',
    [STATUS.unknown]: '확인하지 못함',
    [STATUS.manual]: '직접 확인',
};

const GROUPS = {
    secrets: '비밀 값',
    variables: '저장소 변수',
    labels: '라벨',
    workflows: '워크플로의 상태',
    protections: '보호 설정',
    connections: '웹훅과 앱',
};

// The workflows a release runs through.
const RELEASE_WORKFLOWS = ['release.yaml', 'release-mas.yaml', 'otalk-release-preflight.yml', 'update-latest-version.yml'];

// The events the bot of the end-to-end tests listens to.
const BOT_EVENTS = ['pull_request', 'push', 'workflow_run', 'issue_comment'];

const TAG_RULES = ['creation', 'update', 'deletion', 'non_fast_forward'];
const BRANCH_RULES = ['deletion', 'non_fast_forward'];
const LINEAR_HISTORY = 'required_linear_history';

const row = (status, note = '') => ({status, note});
const unreadable = () => row(STATUS.unknown, 'GitHub에서 읽지 못했다');
const isOrUnknown = (value, expected, note) => {
    if (value === undefined) {
        return unreadable();
    }
    return value === expected ? row(STATUS.match) : row(STATUS.different, note);
};

function activeRulesets(actual, target, covers) {
    return actual.rulesets.filter((ruleset) => {
        return ruleset.target === target && ruleset.enforcement === 'active' && ruleset.include.some((pattern) => pattern === '~ALL' || covers(pattern));
    });
}

function rulesIn(rulesets) {
    return new Set(rulesets.flatMap((ruleset) => ruleset.rules));
}

function tagRuleset(actual) {
    if (actual.rulesets === undefined) {
        return unreadable();
    }
    const rulesets = activeRulesets(actual, 'tag', (pattern) => pattern === 'refs/tags/v*');
    if (rulesets.length === 0) {
        return row(STATUS.missing, 'v* 태그에 적용되는 켜진 규칙이 없다');
    }
    const lacking = TAG_RULES.filter((rule) => !rulesIn(rulesets).has(rule));

    // The rules say what is restricted. Who may pass them is not read here.
    return lacking.length === 0 ? row(STATUS.match, '우회 목록에 관리자만 있는지는 규칙의 화면에서 확인한다') : row(STATUS.different, `빠진 규칙: ${lacking.join(', ')}`);
}

function branchRulesets(actual) {
    if (actual.rulesets === undefined) {
        return unreadable();
    }
    const master = activeRulesets(actual, 'branch', (pattern) => pattern === '~DEFAULT_BRANCH' || pattern === `refs/heads/${actual.defaultBranch}`);
    const release = activeRulesets(actual, 'branch', (pattern) => pattern === 'refs/heads/release-*');
    if (master.length === 0 && release.length === 0) {
        return row(STATUS.missing, '공표 기준 브랜치와 release-* 브랜치에 적용되는 켜진 규칙이 없다');
    }

    const lacking = [
        ...[...BRANCH_RULES, LINEAR_HISTORY].filter((rule) => !rulesIn(master).has(rule)).map((rule) => `공표 기준 브랜치의 ${rule}`),
        ...BRANCH_RULES.filter((rule) => !rulesIn(release).has(rule)).map((rule) => `release-*의 ${rule}`),
    ];
    return lacking.length === 0 ? row(STATUS.match) : row(STATUS.different, `빠진 규칙: ${lacking.join(', ')}`);
}

// How each protection of brand/automation.json is checked. The key is its `name`.
// What is outside GitHub, or cannot be judged from a number, is left to a person.
const PROTECTION_CHECKS = {
    'Write access': (actual) => row(STATUS.manual, actual.writers === undefined ? '쓰기 권한자의 수를 읽지 못했다' : `쓰기 권한자 ${actual.writers}명. 유지보수자용 문서에 적힌 범위와 대조한다`),
    'Tag ruleset v*': tagRuleset,
    'Branch ruleset master and release-*': branchRulesets,
    'Approval of workflow runs from fork pull requests': (actual) => isOrUnknown(actual.forkPullRequestApproval, 'all_external_contributors', '모든 외부 기여자에게 승인을 요구하지 않는다'),
    'Role of the release storage (AWS)': () => row(STATUS.manual, 'AWS의 신뢰 정책에서 확인한다'),
    'Default workflow permissions': (actual) => isOrUnknown(actual.defaultWorkflowPermissions, 'read', '기본 권한이 읽기가 아니다'),
    Runners: (actual) => isOrUnknown(actual.selfHostedRunners, 0, '자체 러너가 붙어 있다'),
    'Token and server of the bot': () => row(STATUS.manual, '봇의 설정과 서버에서 확인한다'),
    'Upload policy of the report service': () => row(STATUS.manual, '결과 수집 서비스의 설정에서 확인한다'),
    'Direct pushes to master': () => row(STATUS.manual, 'master의 브랜치 규칙에서 확인한다. master에서 시작한 실행은 배포 저장소의 역할을 받는다'),
    'Push protection': (actual) => isOrUnknown(actual.pushProtection, 'enabled', '푸시 보호가 꺼져 있다'),
    'Pull requests by GitHub Actions': (actual) => isOrUnknown(actual.canApprovePullRequestReviews, false, '워크플로가 PR을 만들고 승인할 수 있다'),
    'Pinned actions': (actual) => isOrUnknown(actual.shaPinningRequired, true, '액션을 커밋 해시로 고정하라는 설정이 꺼져 있다'),
    'Required status checks for the end-to-end tests': () => row(STATUS.manual, '종단 테스트가 안정된 뒤에 더한다'),
};

function named(expected, names, isUnregistered) {
    if (names === undefined) {
        return unreadable();
    }
    const present = names.includes(expected);
    if (isUnregistered) {
        return present ? row(STATUS.different, '등록하지 않기로 한 이름인데 등록되어 있다') : row(STATUS.match, '등록하지 않는다');
    }
    return present ? row(STATUS.match) : row(STATUS.missing);
}

function workflowState(entry, states) {
    if (states === undefined) {
        return unreadable();
    }
    const state = states[entry.file];
    if (state === undefined) {
        return row(STATUS.missing, 'GitHub가 이 워크플로를 아직 모른다. 파일이 기본 브랜치에 있어야 한다');
    }

    // A waiting workflow that is only started by a call runs nothing by itself.
    if (entry.state === 'waiting' && entry.enabledOnGitHub) {
        return row(STATUS.match);
    }

    const enabled = state === 'active';
    if (enabled === entry.enabledOnGitHub) {
        return row(STATUS.match);
    }
    return row(STATUS.different, entry.enabledOnGitHub ? '꺼져 있다. 켜져 있어야 한다' : '켜져 있다. 준비가 끝날 때까지 꺼 둔다');
}

/**
 * Compares the expected settings with what was read from GitHub.
 *
 * @param {object} expected the contents of brand/automation.json
 * @param {object} actual what was read; a value GitHub did not let it read is undefined
 * @returns {{rows: object[], releaseReady: boolean}} one row per item, and whether everything a
 *     release needs, and GitHub can be asked about, is in place
 */
function compareSettings(expected, actual) {
    const rows = [];
    const add = (group, name, result, requiredFor, level = 'required') => rows.push({group, name, ...result, requiredFor, level});

    for (const secret of expected.secrets) {
        add(GROUPS.secrets, secret.name, named(secret.name, actual.secrets, secret.requiredBy.includes('unregistered')), secret.requiredBy);
    }
    for (const variable of expected.variables) {
        add(GROUPS.variables, variable.name, named(variable.name, actual.variables, false), variable.requiredBy);
    }
    for (const label of expected.labels) {
        add(GROUPS.labels, label.name, named(label.name, actual.labels, false), label.requiredBy);
    }
    for (const entry of expected.workflows) {
        add(GROUPS.workflows, entry.file, workflowState(entry, actual.workflows), RELEASE_WORKFLOWS.includes(entry.file) ? ['release'] : []);
    }
    for (const protection of expected.protections) {
        const check = PROTECTION_CHECKS[protection.name];
        const result = check ? check(actual) : row(STATUS.unknown, '이 항목을 점검하는 방법이 brand/src/ci/checkRepoSettings.js에 없다');
        add(GROUPS.protections, protection.name, result, ['release'], protection.level);
    }

    const botWebhook = actual.webhooks === undefined ? unreadable() : row(actual.webhooks.some((hook) => hook.active && BOT_EVENTS.every((event) => hook.events.includes(event))) ? STATUS.match : STATUS.missing);
    add(GROUPS.connections, 'Repository webhook to the bot', botWebhook, ['e2e']);
    add(GROUPS.connections, 'Claude GitHub app', row(STATUS.manual, '저장소의 Settings → GitHub Apps에서 확인한다'), ['aux']);

    const releaseReady = rows.
        filter((item) => item.requiredFor.includes('release') && item.level === 'required' && item.status !== STATUS.manual).
        every((item) => item.status === STATUS.match);

    return {rows, releaseReady};
}

/**
 * @param {{rows: object[], releaseReady: boolean}} result what compareSettings returned
 * @returns {string} the checklist
 */
function formatReport({rows, releaseReady}) {
    const lines = [];

    // Hangul takes two columns in a terminal.
    const columns = (text) => [...text].reduce((count, character) => count + (character.charCodeAt(0) > 0x7f ? 2 : 1), 0);
    const width = Math.max(...Object.values(STATUS_LABELS).map(columns));
    const padded = (label) => label + ' '.repeat(width - columns(label));

    for (const group of Object.values(GROUPS)) {
        const inGroup = rows.filter((item) => item.group === group);
        if (inGroup.length === 0) {
            continue;
        }
        lines.push(`[${group}]`);
        for (const item of inGroup) {
            const details = [item.requiredFor.join(', '), item.level === 'recommended' ? '권장' : '', item.note].filter(Boolean).join(' · ');
            lines.push(`  ${padded(STATUS_LABELS[item.status])}  ${item.name}${details ? `  (${details})` : ''}`);
        }
        lines.push('');
    }

    lines.push(`릴리스에 필수인 항목: ${releaseReady ? '모두 맞다' : '아직 갖춰지지 않았다'}`);
    lines.push('"직접 확인"은 GitHub의 설정으로 알 수 없어서 사람이 확인하는 항목이다.');
    return lines.join('\n') + '\n';
}

// The rest asks GitHub.

// Runs `gh api` with a jq filter, so that only what the filter keeps is read. Returns
// undefined when GitHub refuses, which is usual for someone who is not an administrator.
function gh(path, filter, paginate = false) {
    try {
        const args = ['api', path, '--jq', filter, ...(paginate ? ['--paginate'] : [])];
        return execFileSync('gh', args, {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim();
    } catch {
        return undefined;
    }
}

const lines = (text) => (text === undefined ? undefined : text.split('\n').map((line) => line.trim()).filter(Boolean));
const json = (text) => {
    if (text === undefined || text === '') {
        return undefined;
    }
    try {
        return JSON.parse(text);
    } catch {
        return undefined;
    }
};

function readSettings(repository) {
    const repo = `repos/${repository}`;

    const workflows = lines(gh(`${repo}/actions/workflows`, '.workflows[] | "\\(.path)\\t\\(.state)"', true));
    const rulesetIds = lines(gh(`${repo}/rulesets`, '.[].id', true));
    const rulesets = rulesetIds && rulesetIds.map((id) => json(gh(`${repo}/rulesets/${id}`, '{target, enforcement, include: (.conditions.ref_name.include // []), rules: [.rules[].type]}')));
    const workflowPermissions = json(gh(`${repo}/actions/permissions/workflow`, '{default_workflow_permissions, can_approve_pull_request_reviews}'));
    const runners = gh(`${repo}/actions/runners`, '.total_count');
    const writers = lines(gh(`${repo}/collaborators?permission=push`, '.[].login', true));

    return {
        defaultBranch: gh(repo, '.default_branch'),

        // Names only. The value of a variable and the address of a webhook are not read.
        secrets: lines(gh(`${repo}/actions/secrets`, '.secrets[].name', true)),
        variables: lines(gh(`${repo}/actions/variables`, '.variables[].name', true)),
        labels: lines(gh(`${repo}/labels`, '.[].name', true)),
        workflows: workflows && Object.fromEntries(workflows.map((line) => {
            const [path, state] = line.split('\t');
            return [path.split('/').pop(), state];
        })),
        rulesets: rulesets && rulesets.every(Boolean) ? rulesets : undefined,
        defaultWorkflowPermissions: workflowPermissions?.default_workflow_permissions,
        canApprovePullRequestReviews: workflowPermissions?.can_approve_pull_request_reviews,
        shaPinningRequired: json(gh(`${repo}/actions/permissions`, '.sha_pinning_required')),
        forkPullRequestApproval: gh(`${repo}/actions/permissions/fork-pr-contributor-approval`, '.approval_policy') || undefined,
        selfHostedRunners: runners === undefined ? undefined : Number(runners),
        writers: writers && writers.length,
        webhooks: json(gh(`${repo}/hooks`, '[.[] | {active, events}]')),
        pushProtection: gh(repo, '.security_and_analysis.secret_scanning_push_protection.status') || undefined,
    };
}

function main() {
    /* eslint-disable global-require */
    const automation = require('../../automation.json');
    const brand = require('../../brand.json');
    /* eslint-enable global-require */

    const repository = brand.repository.replace(/^https:\/\/github\.com\//, '');
    const result = compareSettings(automation, readSettings(repository));

    console.log(`저장소 설정의 점검: ${repository}`);
    console.log('');
    process.stdout.write(formatReport(result));
    process.exitCode = result.releaseReady ? 0 : 1;
}

if (require.main === module) {
    main();
}

module.exports = {compareSettings, formatReport, STATUS, PROTECTION_CHECKS};
