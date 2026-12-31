// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

export type UpstreamChangeRecords = {

    /** The files of brand/connection-points.json. */
    connectionPoints: string[];

    /** The files of the table in brand/UPSTREAM-CHANGES.md. */
    notice: string[];

    /** The files of the table in spec-docs/workflow.md. */
    workflowTable: string[];

    /** UPSTREAM_PROTECTED_PATHS of .specify/workflow.env. */
    protectedPaths: RegExp;

    /** The upstream files that differ from upstream, when git history is available. */
    changedInGit?: string[];
};

export type UpstreamChangeFinding = {
    file: string;
    missingFrom: 'connectionPoints' | 'notice' | 'workflowTable' | 'protectedPaths' | 'changedInGit';
};

const TABLE_ROW_FILE = /^\|\s*`([^`]+)`\s*\|/;

function filesOfTableAfter(markdown: string, heading: string): string[] {
    const lines = markdown.split('\n');
    const start = lines.findIndex((line) => line.trim() === heading);
    if (start === -1) {
        return [];
    }

    const files: string[] = [];
    for (const line of lines.slice(start + 1)) {
        if (line.startsWith('#')) {
            break;
        }
        const match = TABLE_ROW_FILE.exec(line);
        if (match) {
            files.push(match[1]);
        }
    }
    return files;
}

export function filesInNotice(markdown: string): string[] {
    return filesOfTableAfter(markdown, '## Changed files');
}

export function filesInWorkflowTable(markdown: string): string[] {
    return filesOfTableAfter(markdown, '### 수정한 원본 소유 파일');
}

export function protectedPathsPattern(env: string): RegExp {
    const match = (/^UPSTREAM_PROTECTED_PATHS=(['"])(.*)\1\s*$/m).exec(env);
    if (!match) {
        throw new Error('UPSTREAM_PROTECTED_PATHS is not set');
    }
    return new RegExp(match[2]);
}

/**
 * Compares the records of the upstream files the fork changed. Every difference
 * is returned with the place the file is missing from.
 */
export function auditUpstreamChanges(records: UpstreamChangeRecords): UpstreamChangeFinding[] {
    const findings: UpstreamChangeFinding[] = [];
    const listed = new Set(records.connectionPoints);
    const report = (file: string, missingFrom: UpstreamChangeFinding['missingFrom']) => {
        if (!findings.some((finding) => finding.file === file && finding.missingFrom === missingFrom)) {
            findings.push({file, missingFrom});
        }
    };

    for (const place of ['notice', 'workflowTable'] as const) {
        const files = new Set(records[place]);
        for (const file of records.connectionPoints) {
            if (!files.has(file)) {
                report(file, place);
            }
        }
        for (const file of records[place]) {
            if (!listed.has(file)) {
                report(file, 'connectionPoints');
            }
        }
    }

    for (const file of records.connectionPoints) {
        if (!records.protectedPaths.test(file)) {
            report(file, 'protectedPaths');
        }
    }

    if (records.changedInGit) {
        const changed = new Set(records.changedInGit);
        for (const file of records.changedInGit) {
            if (!listed.has(file)) {
                report(file, 'connectionPoints');
            }
        }
        for (const file of records.connectionPoints) {
            if (!changed.has(file)) {
                report(file, 'changedInGit');
            }
        }
    }

    return findings;
}
