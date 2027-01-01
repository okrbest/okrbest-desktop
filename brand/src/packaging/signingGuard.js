// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// The upstream packaging configuration signs only when the signing values are
// there, and packages without a signature when they are not. That is right for
// a developer machine and for the pull request checks. In the workflows that
// publish what users install it would upload unsigned files, so there a missing
// value stops the build before anything is packaged.
//
// Which workflows those are is written in brand/automation.json
// (`requiresSigning`). The running workflow is told apart by its name, so the
// upstream workflow files need no extra line for this.

const fs = require('fs');
const path = require('path');

const automation = require('../../automation.json');
const brandDefinition = require('../../brand.json');

const MAC_PROFILE = 'mac.provisionprofile';
const MAS_PROFILE = 'mas.provisionprofile';

/**
 * @param {object} [list] the contents of brand/automation.json
 * @returns {string[]} the names of the workflows whose packaging has to be signed
 */
function signingWorkflowNames(list = automation) {
    return list.workflows.filter((workflow) => workflow.requiresSigning).map((workflow) => workflow.name);
}

function emptyBrandValues(brand, names) {
    return names.filter((name) => {
        const value = name.split('.').reduce((node, key) => (node === undefined || node === null ? undefined : node[key]), brand);
        return typeof value !== 'string' || value === '';
    });
}

/**
 * Lists what a signed build of one target needs and does not have. Only names
 * are returned, never a value.
 *
 * @param {object} input
 * @param {string} input.target `win32`, `darwin`, `mas` or `linux`
 * @param {string} [input.workflowName] GITHUB_WORKFLOW; undefined for a local build
 * @param {Record<string, string|undefined>} input.env the environment of the build
 * @param {(file: string) => boolean} input.hasContent whether a file exists and is not empty
 * @param {object} input.brand the contents of brand/brand.json
 * @param {string[]} input.signingWorkflows the names of the workflows that have to sign
 * @returns {string[]} the names of the missing values; empty when the build may go on
 */
function missingSigningValues({target, workflowName, env, hasContent, brand, signingWorkflows}) {
    if (!workflowName || !signingWorkflows.includes(workflowName)) {
        return [];
    }

    // A secret that is not registered reaches the build as an empty string.
    const unset = (names) => names.filter((name) => !env[name]);

    switch (target) {
    case 'win32':
        return [
            ...unset(['AZURE_CLIENT_ID', 'AZURE_CLIENT_SECRET', 'AZURE_TENANT_ID']),
            ...emptyBrandValues(brand, [
                'distribution.windows.signing.accountName',
                'distribution.windows.signing.certificateProfileName',
                'distribution.windows.signing.endpoint',
                'distribution.windows.signing.publisherName',
            ]),
        ];
    case 'darwin':
        return [
            ...unset(['CSC_LINK', 'CSC_KEY_PASSWORD', 'APPLE_API_KEY_ID', 'APPLE_API_ISSUER']),
            ...(env.APPLE_API_KEY && hasContent(env.APPLE_API_KEY) ? [] : ['APPLE_API_KEY (key file)']),
            ...(hasContent(MAC_PROFILE) ? [] : [MAC_PROFILE]),
        ];
    case 'mas':
        return [
            ...unset(['CSC_LINK', 'CSC_KEY_PASSWORD']),
            ...(hasContent(MAS_PROFILE) ? [] : [MAS_PROFILE]),
            ...emptyBrandValues(brand, ['distribution.apple.teamId', 'urls.macAppStoreUpdate']),
        ];
    default:

        // Linux packages are not signed.
        return [];
    }
}

/**
 * Stops the packaging of one target when a workflow that has to sign lacks a
 * signing value.
 *
 * @param {object} context what electron-builder passes to the beforePack hook
 */
function assertSigningValues(context) {
    const projectDir = context.packager?.projectDir || process.cwd();
    const workflowName = process.env.GITHUB_WORKFLOW;

    const missing = missingSigningValues({
        target: context.electronPlatformName,
        workflowName,
        env: process.env,
        hasContent: (file) => {
            const fullPath = path.resolve(projectDir, file);
            return fs.existsSync(fullPath) && fs.statSync(fullPath).size > 0;
        },
        brand: brandDefinition,
        signingWorkflows: signingWorkflowNames(),
    });

    if (missing.length > 0) {
        throw new Error(`The ${workflowName} workflow has to sign the ${context.electronPlatformName} build, but these are missing or empty: ${missing.join(', ')}`);
    }
}

module.exports = {assertSigningValues, missingSigningValues, signingWorkflowNames};
