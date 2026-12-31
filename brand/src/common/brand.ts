// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import brandJson from '../../brand.json';

/**
 * The brand definition. `brand/brand.json` is the only place where the values
 * are written; everything under `brand/src/` reads them through this module.
 * Files under `src/` read the generated mirror `src/common/brandValues.ts`.
 */
export type Brand = typeof brandJson;

const brand: Brand = brandJson;

export default brand;
