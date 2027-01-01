// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The automation audit. `brand/automation.json` lists every workflow of this
// repository with what it depended on at Mattermost and what replaces that at
// OKR Best. This module compares the list with the workflow files, so that a
// workflow added by an upstream sync, or a Mattermost address that comes back
// with one, fails the quality gate.
//
// The files are read line by line. YAML is not parsed: the root package takes no
// YAML dependency for this, and every rule can be decided from single lines.

export type AutomationState = 'active' | 'adapted' | 'replaced' | 'waiting';

export type AllowedLiteral = {

    /** Text of a line that may carry a forbidden value. */
    literal: string;
    reason: string;
};

export type WorkflowEntry = {

    /** The file name under .github/workflows/. */
    file: string;
    name: string;
    owner: 'upstream' | 'fork';
    state: AutomationState;

    /** Only while `state` is `waiting`: the state once the prerequisites are there. */
    stateWhenReady?: 'active' | 'adapted';
    purpose: string;
    dependedOn: string[];
    replacement: string;
    prerequisites: string[];
    enabledOnGitHub: boolean;
    requiresSigning: boolean;
    allowedLiterals?: AllowedLiteral[];
};

export type ScriptEntry = {

    /** The path from the repository root. */
    file: string;
    state: AutomationState;
    stateWhenReady?: 'active' | 'adapted';
    replacement?: string;
    allowedLiterals?: AllowedLiteral[];
};

export type SecretEntry = {
    name: string;
    scope: 'repository';
    purpose: string;
    source: string;
    format: string;
    rotation: string;
    requiredBy: string[];
};

export type VariableEntry = {
    name: string;
    purpose: string;
    example: string;
    requiredBy: string[];
};

export type ProtectionEntry = {
    name: string;
    expected: string;
    level: 'required' | 'recommended';
};

export type LabelEntry = {
    name: string;
    purpose: string;
    requiredBy: string[];
};

export type ExternalServiceEntry = {
    name: string;
    purpose: string;
    source: string;
    forkRequired: string;
    connectedBy: string[];
};

export type AllowedAction = {

    /** `<owner>/<repository>[/<path>]`, without the ref. Paths below it are allowed as well. */
    path: string;
    note: string;
};

export type ForbiddenPattern = {

    /** The source of a regular expression. It is matched without regard to case. */
    pattern: string;
    description: string;
};

export type AutomationList = {
    workflows: WorkflowEntry[];
    scripts: ScriptEntry[];
    secrets: SecretEntry[];
    variables: VariableEntry[];
    protections: ProtectionEntry[];
    labels: LabelEntry[];
    externalServices: ExternalServiceEntry[];
    allowedActions: AllowedAction[];
    forbiddenPatterns: ForbiddenPattern[];
};

export type AutomationAuditInput = {
    list: AutomationList;

    /** The file names found under .github/workflows/. */
    workflowFiles: string[];

    /** The definition files of the local actions (.github/actions/<name>/action.yml), from the repository root. */
    actionFiles: string[];

    /** Returns the text of a file of the repository, or undefined when it is missing. */
    readFile: (file: string) => string | undefined;

    /** The values of brand/brand.json the automation has to agree with. */
    brand: {
        repository: string;
        distribution: {
            notifications: {username: string; iconUrl: string};
            e2e: {reportsUrl: string};
            docs: {repository: string};
        };
    };

    /** The files of brand/connection-points.json. */
    connectionPoints: string[];
};

export type AutomationRule =
    'unlisted-workflow' |
    'missing-file' |
    'duplicate-entry' |
    'invalid-entry' |
    'name-mismatch' |
    'forbidden-value' |
    'upstream-literal' |
    'unlisted-script' |
    'untrusted-trigger' |
    'preflight-not-gating' |
    'action-not-allowed' |
    'action-not-pinned' |
    'unknown-secret' |
    'unknown-variable' |
    'calls-inactive' |
    'not-a-connection-point' |
    'changed-but-active' |
    'notification-mismatch' |
    'reports-url-mismatch' |
    'docs-repository-mismatch' |
    'e2e-group-split' |
    'waiting-but-enabled';

export type AutomationProblem = {
    file: string;

    /** The line the problem is on, counted from 1. Left out when the problem is not about one line. */
    line?: number;
    rule: AutomationRule;
    detail: string;
};

export const WORKFLOW_DIRECTORY = '.github/workflows/';
export const AUTOMATION_LIST_FILE = 'brand/automation.json';
export const BRAND_FILE = 'brand/brand.json';

export const AUTOMATION_STATES: AutomationState[] = ['active', 'adapted', 'replaced', 'waiting'];
export const REQUIRED_BY = ['release', 'mas', 'nightly', 'e2e', 'aux', 'release-script', 'optional', 'unregistered'];

/**
 * The workflows of the upstream end-to-end procedure. They leave the waiting
 * state together: the bot, the provisioner and the report service serve all of them.
 */
export const E2E_WORKFLOWS = [
    'e2e-pr-trigger.yml',
    'e2e-functional.yml',
    'e2e-functional-template.yml',
    'e2e-policy.yml',
    'e2e-install.yml',
    'e2e-post-os-status.yml',
    'e2e-label-cleanup.yml',
    'e2e-tests-rerun.yml',
    'cmt-provisioner.yml',
    'compatibility-matrix-testing.yml',
];

// The places that carry a value of the brand definition in plain text.
const RELEASE_WORKFLOW = 'release.yaml';
const CHANNEL_NOTIFY_SCRIPT = 'e2e/utils/cmt-channel-notify.js';
const E2E_FUNCTIONAL_WORKFLOW = 'e2e-functional.yml';
const REPORT_STATUS_SCRIPT = 'e2e/utils/tsio-report-status.js';
const TRIAGE_ACTION = '.github/actions/e2e-triage/action.yml';
const DOCS_REVIEW_WORKFLOW = 'docs-impact-review.yml';

// The release workflows start with the fork-owned preflight, and every other job of theirs waits for it.
const PREFLIGHT_WORKFLOW = 'otalk-release-preflight.yml';
const GATED_WORKFLOWS = ['release.yaml', 'release-mas.yaml'];

// An event that runs a workflow with the secrets of the repository for code of a pull request from outside.
const UNTRUSTED_TRIGGER = 'pull_request_target';

// A path a workflow runs: a script, or the fastlane command, which runs fastlane/Fastfile.
// The tooling of the spec workflow (.specify/) is left out: it reads the public upstream repository by design.
const SCRIPT_REFERENCE = /(?:^|[\s"'`(=])(?:\.\/)?((?:scripts|e2e\/utils|e2e\/helpers|brand\/src\/ci|fastlane)\/[\w./-]+\.(?:sh|js|mjs|rb|py))(?![\w.-])/g;
const FASTLANE_COMMAND = /(?:^|\s)fastlane\s+[a-z_]+/;
const FASTLANE_FILE = 'fastlane/Fastfile';

// The token GitHub gives every run. It is not a secret of the repository.
const BUILT_IN_SECRETS = ['GITHUB_TOKEN'];

const UPSTREAM_OWNER = 'mattermost';
const COMMIT_SHA = /^[0-9a-f]{40}$/;

const isRunning = (state: AutomationState) => state === 'active' || state === 'adapted';
const isYaml = (file: string) => (/\.ya?ml$/).test(file);

// A line that is only a comment, in YAML, shell or JavaScript.
const isCommentLine = (line: string) => (/^\s*(#|\/\/|\*|\/\*)/).test(line);
const unquote = (value: string) => value.replace(/^(['"])(.*)\1$/, '$2');
const isBlank = (value: unknown) => typeof value !== 'string' || value.trim() === '';

type Report = (file: string, rule: AutomationRule, detail: string, line?: number) => void;

type Target = {

    /** The path from the repository root. */
    path: string;
    state: AutomationState;
    allowedLiterals: AllowedLiteral[];
    workflow?: WorkflowEntry;
    lines: string[];
};

/**
 * Reads the events that start a workflow from its `on:` block.
 */
export function triggersOf(lines: string[]): string[] {
    const start = lines.findIndex((line) => (/^(on|'on'|"on"):/).test(line));
    if (start === -1) {
        return [];
    }

    const inline = lines[start].replace(/^[^:]+:/, '').replace(/#.*$/, '').trim();
    if (inline) {
        return inline.replace(/[[\]]/g, '').split(',').map((event) => event.trim()).filter(Boolean);
    }

    const events: string[] = [];
    for (const line of lines.slice(start + 1)) {
        if ((/^[^\s#]/).test(line)) {
            break;
        }
        const event = (/^ {2}([A-Za-z_]+):/).exec(line);
        if (event) {
            events.push(event[1]);
        }
    }
    return events;
}

export type WorkflowJob = {
    name: string;

    /** The line of the job, counted from 1. */
    line: number;
    needs: string[];

    /** The reusable workflow the job calls, when it calls one. */
    uses?: string;
};

/**
 * Reads the jobs of a workflow with the jobs each of them waits for.
 */
export function jobsOf(lines: string[]): WorkflowJob[] {
    const start = lines.findIndex((line) => (/^jobs:\s*(#.*)?$/).test(line));
    if (start === -1) {
        return [];
    }

    const jobs: WorkflowJob[] = [];
    let current: WorkflowJob | undefined;
    let inNeeds = false;
    const names = (text: string) => text.replace(/[[\]'"]/g, '').split(',').map((name) => name.trim()).filter(Boolean);

    for (let index = start + 1; index < lines.length; index++) {
        const line = lines[index];
        if ((/^[^\s#]/).test(line)) {
            break;
        }

        const header = (/^ {2}([A-Za-z0-9_-]+):\s*(#.*)?$/).exec(line);
        if (header) {
            current = {name: header[1], line: index + 1, needs: []};
            jobs.push(current);
            inNeeds = false;
            continue;
        }
        if (!current) {
            continue;
        }

        const needs = (/^ {4}needs:\s*(.*)$/).exec(line);
        if (needs) {
            const inline = needs[1].replace(/#.*$/, '').trim();
            current.needs.push(...names(inline));
            inNeeds = inline === '';
            continue;
        }
        if (inNeeds) {
            const item = (/^ {4,}-\s*(['"]?[A-Za-z0-9_-]+['"]?)\s*(#.*)?$/).exec(line);
            if (item) {
                current.needs.push(...names(item[1]));
                continue;
            }
            if (line.trim() !== '' && !isCommentLine(line)) {
                inNeeds = false;
            }
        }

        const uses = (/^ {4}uses:\s*(\S+)/).exec(line);
        if (uses) {
            current.uses = uses[1];
        }
    }
    return jobs;
}

function auditEntries(list: AutomationList, report: Report) {
    const invalid = (detail: string) => report(AUTOMATION_LIST_FILE, 'invalid-entry', detail);

    const unique = (kind: string, names: string[]) => {
        const seen = new Set<string>();
        for (const name of names) {
            if (seen.has(name)) {
                report(AUTOMATION_LIST_FILE, 'duplicate-entry', `${kind} ${name} is listed more than once`);
            }
            seen.add(name);
        }
    };

    const state = (kind: string, file: string, entry: {state: AutomationState; stateWhenReady?: string; replacement?: string}) => {
        if (!AUTOMATION_STATES.includes(entry.state)) {
            invalid(`${kind} ${file}: state ${String(entry.state)} is not one of ${AUTOMATION_STATES.join(', ')}`);
        }
        if (entry.state === 'waiting' && entry.stateWhenReady !== 'active' && entry.stateWhenReady !== 'adapted') {
            invalid(`${kind} ${file}: a waiting entry names the state it will have when ready (active or adapted)`);
        }
        if (entry.state !== 'waiting' && entry.stateWhenReady !== undefined) {
            invalid(`${kind} ${file}: only a waiting entry names a state for later`);
        }
        if (entry.state === 'replaced' && isBlank(entry.replacement)) {
            invalid(`${kind} ${file}: a replaced entry names what replaces it`);
        }
    };

    const literals = (kind: string, file: string, allowed: AllowedLiteral[] | undefined) => {
        for (const literal of allowed ?? []) {
            if (isBlank(literal.literal) || isBlank(literal.reason)) {
                invalid(`${kind} ${file}: an allowed literal needs its text and a reason`);
            }
        }
    };

    const requiredBy = (kind: string, name: string, values: string[]) => {
        if (!Array.isArray(values) || values.length === 0 || values.some((value) => !REQUIRED_BY.includes(value))) {
            invalid(`${kind} ${name}: requiredBy takes one or more of ${REQUIRED_BY.join(', ')}`);
        }
    };

    unique('workflow', list.workflows.map((entry) => entry.file));
    for (const entry of list.workflows) {
        const kind = 'workflow';
        if (isBlank(entry.file) || isBlank(entry.name) || isBlank(entry.purpose)) {
            invalid(`${kind} ${entry.file}: file, name and purpose are required`);
        }
        if (entry.owner !== 'upstream' && entry.owner !== 'fork') {
            invalid(`${kind} ${entry.file}: owner is upstream or fork`);
        }
        state(kind, entry.file, entry);
        if (entry.state === 'waiting' && (!Array.isArray(entry.prerequisites) || entry.prerequisites.length === 0)) {
            invalid(`${kind} ${entry.file}: a waiting workflow lists what it waits for`);
        }
        if (!Array.isArray(entry.dependedOn) || !Array.isArray(entry.prerequisites)) {
            invalid(`${kind} ${entry.file}: dependedOn and prerequisites are lists`);
        }
        if (typeof entry.enabledOnGitHub !== 'boolean' || typeof entry.requiresSigning !== 'boolean') {
            invalid(`${kind} ${entry.file}: enabledOnGitHub and requiresSigning are true or false`);
        }
        literals(kind, entry.file, entry.allowedLiterals);
    }

    unique('script', list.scripts.map((entry) => entry.file));
    for (const entry of list.scripts) {
        if (isBlank(entry.file)) {
            invalid('script: file is required');
        }
        state('script', entry.file, entry);
        literals('script', entry.file, entry.allowedLiterals);
    }

    unique('secret', list.secrets.map((entry) => entry.name));
    for (const entry of list.secrets) {
        const kind = 'secret';
        if (isBlank(entry.name) || isBlank(entry.purpose)) {
            invalid(`${kind} ${entry.name}: name and purpose are required`);
        }
        if (entry.scope !== 'repository') {
            invalid(`${kind} ${entry.name}: every secret is kept at repository level`);
        }
        requiredBy(kind, entry.name, entry.requiredBy);

        // A name that is read but deliberately not registered has no value to describe.
        const registered = !(entry.requiredBy ?? []).includes('unregistered');
        if (registered && (isBlank(entry.source) || isBlank(entry.format) || isBlank(entry.rotation))) {
            invalid(`${kind} ${entry.name}: source, format and rotation are required`);
        }
    }

    unique('variable', list.variables.map((entry) => entry.name));
    for (const entry of list.variables) {
        if (isBlank(entry.name) || isBlank(entry.purpose) || isBlank(entry.example)) {
            invalid(`variable ${entry.name}: name, purpose and example are required`);
        }
        requiredBy('variable', entry.name, entry.requiredBy);
    }

    unique('protection', list.protections.map((entry) => entry.name));
    for (const entry of list.protections) {
        if (isBlank(entry.name) || isBlank(entry.expected)) {
            invalid(`protection ${entry.name}: name and expected are required`);
        }
        if (entry.level !== 'required' && entry.level !== 'recommended') {
            invalid(`protection ${entry.name}: level is required or recommended`);
        }
    }

    unique('label', list.labels.map((entry) => entry.name));
    for (const entry of list.labels) {
        if (isBlank(entry.name) || isBlank(entry.purpose)) {
            invalid(`label ${entry.name}: name and purpose are required`);
        }
        requiredBy('label', entry.name, entry.requiredBy);
    }

    unique('external service', list.externalServices.map((entry) => entry.name));
    for (const entry of list.externalServices) {
        if (isBlank(entry.name) || isBlank(entry.purpose) || isBlank(entry.source) || isBlank(entry.forkRequired)) {
            invalid(`external service ${entry.name}: name, purpose, source and forkRequired are required`);
        }
        if (!Array.isArray(entry.connectedBy) || entry.connectedBy.length === 0) {
            invalid(`external service ${entry.name}: connectedBy lists where this repository meets the service`);
        }
    }

    for (const entry of list.allowedActions) {
        if (isBlank(entry.path)) {
            invalid('allowed action: path is required');
        }
    }

    for (const entry of list.forbiddenPatterns) {
        if (isBlank(entry.pattern) || isBlank(entry.description)) {
            invalid('forbidden pattern: pattern and description are required');
        }
    }
}

function compilePatterns(list: AutomationList, report: Report): Array<{expression: RegExp; description: string}> {
    const compiled = [];
    for (const {pattern, description} of list.forbiddenPatterns) {
        try {
            compiled.push({expression: new RegExp(pattern, 'i'), description});
        } catch {
            report(AUTOMATION_LIST_FILE, 'invalid-entry', `forbidden pattern ${pattern} is not a regular expression`);
        }
    }
    return compiled;
}

/**
 * Compares the automation list with the workflow files, the scripts they run
 * and the brand definition. Every difference is returned with the file, the
 * line when there is one, and the rule it breaks.
 */
export function auditAutomation({list, workflowFiles, actionFiles, readFile, brand, connectionPoints}: AutomationAuditInput): AutomationProblem[] {
    const problems: AutomationProblem[] = [];
    const report: Report = (file, rule, detail, line) => {
        problems.push(line === undefined ? {file, rule, detail} : {file, line, rule, detail});
    };

    auditEntries(list, report);
    const forbidden = compilePatterns(list, report);

    // Rule 1: the list and the files name the same workflows.
    const listedWorkflows = new Set(list.workflows.map((entry) => entry.file));
    for (const file of workflowFiles) {
        if (!listedWorkflows.has(file)) {
            report(WORKFLOW_DIRECTORY + file, 'unlisted-workflow', `add this workflow to ${AUTOMATION_LIST_FILE} with its state`);
        }
    }

    const targets: Target[] = [];
    for (const entry of list.workflows) {
        const path = WORKFLOW_DIRECTORY + entry.file;
        const content = workflowFiles.includes(entry.file) ? readFile(path) : undefined;
        if (content === undefined) {
            report(path, 'missing-file', `${AUTOMATION_LIST_FILE} lists this workflow but the file is gone`);
            continue;
        }
        targets.push({path, state: entry.state, allowedLiterals: entry.allowedLiterals ?? [], workflow: entry, lines: content.split('\n')});
    }
    for (const entry of list.scripts) {
        const content = readFile(entry.file);
        if (content === undefined) {
            report(entry.file, 'missing-file', `${AUTOMATION_LIST_FILE} lists this file but it is gone`);
            continue;
        }
        targets.push({path: entry.file, state: entry.state, allowedLiterals: entry.allowedLiterals ?? [], lines: content.split('\n')});
    }

    // A local action the list does not name is an upstream one that was not changed: it runs as it is.
    const listedScripts = new Set(list.scripts.map((entry) => entry.file));
    for (const file of actionFiles) {
        const content = listedScripts.has(file) ? undefined : readFile(file);
        if (content !== undefined) {
            targets.push({path: file, state: 'active', allowedLiterals: [], lines: content.split('\n')});
        }
    }

    const workflowStates = new Map(list.workflows.map((entry) => [entry.file, entry.state]));
    const secretNames = new Set([...list.secrets.map((entry) => entry.name), ...BUILT_IN_SECRETS]);
    const variableNames = new Set(list.variables.map((entry) => entry.name));
    const changedFiles = new Set(connectionPoints);
    const checkedOwners = [UPSTREAM_OWNER, (/github\.com\/([^/]+)\//).exec(brand.repository)?.[1]?.toLowerCase()].filter(Boolean);

    // What a running workflow may not call: the scripts and local actions that wait or were replaced.
    const inactiveScripts = list.scripts.
        filter((entry) => !isRunning(entry.state)).
        map((entry) => ({state: entry.state, needle: entry.file.replace(/\/action\.ya?ml$/, '')}));

    for (const target of targets) {
        const {path, state, lines, workflow} = target;

        if (workflow) {
            // Rule 2: the name signing and triggers are keyed by is the name in the file.
            const nameLine = lines.findIndex((line) => (/^name:/).test(line));
            const name = nameLine === -1 ? undefined : unquote(lines[nameLine].replace(/^name:/, '').trim());
            if (name !== workflow.name) {
                report(path, 'name-mismatch', `the list says ${workflow.name}, the file says ${name ?? 'nothing'}`, nameLine === -1 ? undefined : nameLine + 1);
            }

            if (state === 'waiting' && workflow.enabledOnGitHub === true && triggersOf(lines).some((event) => event !== 'workflow_call')) {
                report(AUTOMATION_LIST_FILE, 'waiting-but-enabled', `${workflow.file} starts by itself, so it stays disabled on GitHub while it waits`);
            }

            if (isRunning(state) && triggersOf(lines).includes(UNTRUSTED_TRIGGER)) {
                const line = lines.findIndex((candidate) => candidate.includes(UNTRUSTED_TRIGGER));
                report(path, 'untrusted-trigger', `${UNTRUSTED_TRIGGER} runs with the secrets of the repository for a pull request from outside`, line === -1 ? undefined : line + 1);
            }
        }

        if (!isRunning(state)) {
            continue;
        }

        // Rule 7: a changed upstream file is recorded, and an unchanged one is not.
        const upstreamOwned = !workflow || workflow.owner === 'upstream';
        if (state === 'adapted' && !changedFiles.has(path)) {
            report(path, 'not-a-connection-point', 'an adapted file is listed in brand/connection-points.json');
        }
        if (state === 'active' && upstreamOwned && changedFiles.has(path)) {
            report(path, 'changed-but-active', 'a file listed in brand/connection-points.json was changed, so its state is adapted');
        }

        lines.forEach((line, index) => {
            const lineNumber = index + 1;
            const isComment = isCommentLine(line);

            // Rule 3: no Mattermost server, repository or name.
            if (!target.allowedLiterals.some(({literal}) => literal && line.includes(literal))) {
                const hit = forbidden.find(({expression}) => expression.test(line));
                if (hit) {
                    report(path, 'forbidden-value', hit.description, lineNumber);
                } else if (!isComment && line.replace(/uses:\s*\S+/, '').includes(UPSTREAM_OWNER)) {
                    // The patterns above are a list of known values. Whatever else names the upstream product
                    // in lowercase outside a comment (a file name pattern, another host) is looked at by a
                    // person: it is changed, or allowed with a reason. Names of inputs and secrets are in capitals.
                    report(path, 'upstream-literal', `the line names ${UPSTREAM_OWNER}; change it or allow it with a reason`, lineNumber);
                }
            }

            if (isComment) {
                return;
            }

            const uses = (/^\s*(?:-\s+)?uses:\s*['"]?([^\s'"#]+)/).exec(line)?.[1];
            if (uses) {
                const [actionPath, ref = ''] = uses.split('@');

                if (actionPath.startsWith(`./${WORKFLOW_DIRECTORY}`)) {
                    // Rule 6: a running workflow does not call one that waits.
                    const called = workflowStates.get(actionPath.slice(`./${WORKFLOW_DIRECTORY}`.length));
                    if (called && !isRunning(called)) {
                        report(path, 'calls-inactive', `${actionPath} is ${called}`, lineNumber);
                    }
                } else if (checkedOwners.includes(actionPath.split('/')[0].toLowerCase())) {
                    // Rule 4: only the listed actions of Mattermost and of the fork, pinned to a commit.
                    // GitHub does not tell owners and repositories apart by case.
                    const lowerPath = actionPath.toLowerCase();
                    const allowed = list.allowedActions.some((action) => {
                        const allowedPath = action.path.toLowerCase();
                        return allowedPath && (lowerPath === allowedPath || lowerPath.startsWith(`${allowedPath}/`));
                    });
                    if (!allowed) {
                        report(path, 'action-not-allowed', `${actionPath} is not in allowedActions`, lineNumber);
                    } else if (!COMMIT_SHA.test(ref)) {
                        report(path, 'action-not-pinned', `${actionPath} is pinned to ${ref || 'nothing'}, not to a full commit hash`, lineNumber);
                    }
                }
            }

            // Rule 6: nor a script or local action that waits or was replaced.
            if (workflow) {
                for (const inactive of inactiveScripts) {
                    if (line.includes(inactive.needle)) {
                        report(path, 'calls-inactive', `${inactive.needle} is ${inactive.state}`, lineNumber);
                    }
                }
            }

            if (!isYaml(path)) {
                return;
            }

            // What a running workflow or action runs is in the list, so that it is read as well.
            const referenced = [...line.matchAll(SCRIPT_REFERENCE)].map(([, script]) => script);
            if (FASTLANE_COMMAND.test(line)) {
                referenced.push(FASTLANE_FILE);
            }
            for (const script of referenced) {
                if (!listedScripts.has(script)) {
                    report(path, 'unlisted-script', `${script} is run here but is not in scripts of ${AUTOMATION_LIST_FILE}`, lineNumber);
                }
            }

            // Rule 5: every secret and variable that is read has a name in the list.
            for (const [, kind, dotted, bracketed] of line.matchAll(/\b(secrets|vars)(?:\.([A-Za-z_][A-Za-z0-9_]*)|\[\s*['"]([^'"]+)['"]\s*\])/g)) {
                const name = dotted ?? bracketed;
                if (kind === 'secrets' && !secretNames.has(name)) {
                    report(path, 'unknown-secret', `secrets.${name} is not in ${AUTOMATION_LIST_FILE}`, lineNumber);
                }
                if (kind === 'vars' && !variableNames.has(name)) {
                    report(path, 'unknown-variable', `vars.${name} is not in ${AUTOMATION_LIST_FILE}`, lineNumber);
                }
            }
        });
    }

    const targetOf = (path: string) => targets.find((target) => target.path === path);

    // Compares the values a file carries on matching lines with a value of the brand definition.
    const carries = (path: string, rule: AutomationRule, matcher: RegExp, expected: string, what: string, required: boolean) => {
        const target = targetOf(path);
        if (!target) {
            return;
        }
        let found = 0;
        target.lines.forEach((line, index) => {
            const value = matcher.exec(line)?.[1];
            if (value === undefined) {
                return;
            }
            found++;
            if (unquote(value) !== expected) {
                report(path, rule, `${what} is ${unquote(value)}, the brand definition says ${expected || 'nothing'}`, index + 1);
            }
        });
        if (required && found === 0) {
            report(path, rule, `the file does not carry ${what}`);
        }
    };

    // Rule 8: notifications are sent under the name and the icon of the brand definition.
    const {username, iconUrl} = brand.distribution.notifications;
    const release = targetOf(WORKFLOW_DIRECTORY + RELEASE_WORKFLOW);
    if (release && isRunning(release.state)) {
        carries(release.path, 'notification-mismatch', /^\s*MATTERMOST_USERNAME:\s*(.+?)\s*$/, username, 'the sender name', false);
        carries(release.path, 'notification-mismatch', /^\s*MATTERMOST_ICON_URL:\s*(.+?)\s*$/, iconUrl, 'the icon', false);
    }
    const channelNotify = targetOf(CHANNEL_NOTIFY_SCRIPT);
    if (channelNotify && isRunning(channelNotify.state)) {
        carries(channelNotify.path, 'notification-mismatch', /\bicon_url:\s*(['"][^'"]*['"])/, iconUrl, 'the icon', true);
    }

    // Rules 9 and 11: the end-to-end workflows move together, and once they run they
    // read and write reports at the address of the brand definition.
    const e2eStates = E2E_WORKFLOWS.map((file) => workflowStates.get(file)).filter((state): state is AutomationState => state !== undefined);
    const e2eWaiting = e2eStates.filter((state) => state === 'waiting').length;
    if (e2eWaiting !== 0 && e2eWaiting !== e2eStates.length) {
        report(AUTOMATION_LIST_FILE, 'e2e-group-split', 'the end-to-end workflows are all waiting or none of them is');
    }
    if (e2eStates.some(isRunning)) {
        const {reportsUrl} = brand.distribution.e2e;
        if (reportsUrl === '') {
            report(BRAND_FILE, 'reports-url-mismatch', 'distribution.e2e.reportsUrl is empty, so the end-to-end workflows are waiting');
        }
        carries(WORKFLOW_DIRECTORY + E2E_FUNCTIONAL_WORKFLOW, 'reports-url-mismatch', /^\s*TSIO_BASE_URL:\s*(\S+)/, reportsUrl, 'the report address', true);
        carries(REPORT_STATUS_SCRIPT, 'reports-url-mismatch', /^\s*const\s+(?:PRODUCTION_URL|STAGING_URL)\s*=\s*(['"][^'"]*['"])/, reportsUrl, 'the report address', true);
        carries(TRIAGE_ACTION, 'reports-url-mismatch', /^\s*tsio-base-url:\s*(\S+)/, reportsUrl, 'the report address', true);
    }

    // The release does not start before the preflight has passed: each job of the release
    // workflows reaches the job that calls it through `needs`.
    for (const file of GATED_WORKFLOWS) {
        const gated = targetOf(WORKFLOW_DIRECTORY + file);
        if (!gated || !isRunning(gated.state) || !listedWorkflows.has(PREFLIGHT_WORKFLOW)) {
            continue;
        }

        const jobs = jobsOf(gated.lines);
        const gate = jobs.find((job) => job.uses?.split('@')[0] === `./${WORKFLOW_DIRECTORY}${PREFLIGHT_WORKFLOW}`);
        if (!gate) {
            report(gated.path, 'preflight-not-gating', `the workflow does not call ${PREFLIGHT_WORKFLOW}`);
            continue;
        }

        const byName = new Map(jobs.map((job) => [job.name, job]));
        const reachesGate = (job: WorkflowJob, seen: Set<string>): boolean => job.needs.some((name) => {
            if (name === gate.name) {
                return true;
            }
            const needed = byName.get(name);
            if (!needed || seen.has(name)) {
                return false;
            }
            seen.add(name);
            return reachesGate(needed, seen);
        });
        for (const job of jobs) {
            if (job !== gate && !reachesGate(job, new Set())) {
                report(gated.path, 'preflight-not-gating', `the job ${job.name} does not wait for ${gate.name}`, job.line);
            }
        }
    }

    // Rule 10: the documentation review checks out the repository of the brand definition.
    const docsReview = targetOf(WORKFLOW_DIRECTORY + DOCS_REVIEW_WORKFLOW);
    if (docsReview && isRunning(docsReview.state)) {
        const {repository} = brand.distribution.docs;
        if (repository === '') {
            report(BRAND_FILE, 'docs-repository-mismatch', 'distribution.docs.repository is empty, so the documentation review is waiting');
        }

        // An expression such as ${{ github.repository }} checks out this repository, not the documentation.
        carries(docsReview.path, 'docs-repository-mismatch', /^\s*repository:\s*((?!\$\{\{)\S+)/, repository, 'the documentation repository', true);
    }

    return problems;
}
