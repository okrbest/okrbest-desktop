# AGENTS.md — Mattermost Desktop App

<!-- spec-workflow v1.5.0: handoff -->
## spec-kit + Superpowers 워크플로

요청을 받으면 [운영 문서](spec-docs/workflow.md)의 분류 절차를 읽고 적용한다. 변경 작업에는 [constitution](.specify/memory/constitution.md)도 확인한다.
원본 동기화 전에는 [원본 정책](.specify/upstream-policy.md)도 읽는다. `upstream-master` 브랜치는 원본을 따라가는 mirror이며 자체 커밋을 넣지 않는다.
`master` 브랜치는 공표 기준이다. 편집 전에 작업 브랜치를 준비하거나 기존 작업 브랜치를 확인한다. 반영은 선형(`--ff-only` 또는 rebase merge)으로만 한다.
spec-kit 스킬은 .claude/skills, .agents/skills, .cursor/skills에 있다. Superpowers 규율은 자동으로 적용되지 않는다. 단계마다 해당 스킬을 실제로 로드한다.
구성은 `node .specify/scripts/check-workflow-wiring.mjs`로 검사한다.
사용자의 요청으로 사용자에게 설명을 제공하거나 작성을 요청하는 문서를 만들 때는 `spec-docs/` 아래에 만든다.

### 요청을 먼저 분류한다

<!-- spec-workflow v1.5.0: routing -->
의도 → 관련 지침·기존 산출물·작업 상태 → 영향 범위 순으로 확인한다. 아래를 위에서부터 적용한다.

1. **조회·설명·검토**: 읽고 답한다. 수정하거나 브랜치·worktree·spec을 새로 만들지 않는다.
2. **원본 동기화**: 포크 모듈의 원본 정책과 `speckit-sync`를 따른다. 커밋별 결정 절차를 유지하고 `spec` 결정은 전체 결합 흐름으로 넘긴다.
3. **원칙 변경**: constitution과 영향받는 명세·계획·규칙을 갱신한다. 기능 변경은 전체 결합 흐름으로 연결한다.
4. **기존 작업 재개**: 기존 spec·plan·tasks가 요청과 수용 기준을 포함하면 같은 기능의 미완료 단계부터 이어간다. 새 요구는 먼저 관련 산출물에 반영한다.
5. **단순 수정**: 동작·수용 기준·API·데이터·권한·호환성이 그대로이고 영향 범위와 검증 방법이 분명하며 새 설계 선택이 없을 때만 적용한다. 작업 브랜치에서 수정 → diff 검토 → 관련 검사로 끝낸다.
6. **국소 버그 수정**: 기대 동작이 확인되고 기존 설계 안의 제한된 원인만 고친다. 원인 조사 → 격리 확인 → 실패하는 회귀 테스트 → 수정 → 리뷰·완료 전 검증을 적용한다.
7. **전체 결합 흐름**: 새 기능·설계·계약 변경이 있거나 단축 조건을 충족하지 못하면 아래 결합 흐름을 적용한다.

편집 전에 `분류: … / 근거: … / 절차: …`를 알린다. 파일 수·줄 수로 판단하지 않는다. 판단 근거가 부족하면 먼저 읽기 전용으로 조사한다.
사용자가 명시한 단계·방식을 우선하고 선행 조건만 확인한다. 분류나 이미 승인한 범위의 절차 전환에 별도 승인을 요구하지 않는다.
단축 작업 중 새 요구·설계 또는 API·데이터·권한·호환성 변화가 드러나면 구현을 멈추고 `재분류: … / 근거: … / 재개 단계: …`를 알린다.
spec·plan·tasks를 만들거나 갱신한 뒤 재개한다. 사용자 판단이 필요한 요구 변경만 확인한다. 유효한 기존 작업은 보존한다.
단순 수정에는 새 명세나 worktree를 강제하지 않는다. 국소 버그 수정은 아래 격리·TDD·리뷰·검증 규율을 적용한다.
분류와 검증 결과는 기존 기능의 verification.md 또는 응답·PR·이슈에 남긴다. 구성 검사만으로 실제 분류·실행을 검증했다고 보고하지 않는다.

### 설계에서 명세로 넘긴다

기능 개발은 `brainstorming` → `speckit-constitution` → `speckit-specify` → 선택적 clarify → plan → tasks → 선택적 analyze → implement 순서다.
원칙은 처음 수립하고 이후 기능에서는 기존 constitution을 확인한다. 요구·설계가 이미 충분하면 brainstorming에서 짧게 확인한다.
사용자가 명시적으로 생략한 단계는 이유를 기록한다. 이미 승인한 범위를 다시 승인받지 않는다.

brainstorming의 기본 `writing-plans` 전환 대신 spec-kit으로 넘긴다. 기술 계획은 `plan.md`, 실행 태스크와 완료 상태는 `tasks.md` 하나로 관리한다.
임시 설계는 `docs/superpowers/`에 둘 수 있지만 확정한 내용은 `specs/<feature>/`로 옮긴다. 로컬 문서만을 구현 근거로 남기지 않는다.

### 구현은 Superpowers로 실행한다

`speckit-implement`는 [.specify/implementation-discipline.md](.specify/implementation-discipline.md)를 읽고 다음을 실행한다.

1. `using-git-worktrees`: 코드 수정 전에 격리 환경을 준비하거나 기존 worktree를 확인한다.
2. `subagent-driven-development` 또는 `executing-plans`: 지원 기능과 위임 권한에 맞게 선택해 spec-kit의 `tasks.md`를 실행한다.
3. `test-driven-development`: 실패 테스트 확인 → 최소 구현 → 통과 → 리팩터링을 반복한다.
4. `requesting-code-review`와 `receiving-code-review`: 명세 준수·코드 품질을 검토하고 중요 문제를 해결한다.
5. `verification-before-completion`과 `speckit-converge`: 최신 검사와 성공 기준을 확인한다. 남은 일은 tasks·implement로 돌린다.
6. `finishing-a-development-branch`: 검증 후 병합·PR·유지 등 마무리를 진행한다. 프로젝트의 선형 반영 규칙을 우선한다.

태스크가 막혔거나 예상 밖의 실패가 생기면 `systematic-debugging`을 적용한다.
스킬·서브에이전트가 없으면 구현 규율의 동등한 순차 절차를 쓰고 미실행·대체 실행을 기록한다.

## Project overview

Electron application wrapping the Mattermost Web App for a native desktop experience, enabling some additional features for end-users and admins. Supports multiple simultaneous Mattermost server connections, each in its own isolated process.

Repository: https://github.com/mattermost/desktop

## Architecture

### Electron process model

- **Main process**: Node.js process with access to Electron APIs and the OS. Composed of three source directories:
  - `src/main/` — Electron integrations: OS-level functionality (notifications, auto-launch, downloads), security, and app lifecycle. Entry point: `src/main/app/index.ts` → `initialize()`.
  - `src/app/` — High-level app modules: windows, tabs, modals, menus, and Calls integration.
  - `src/common/` — Shared modules: configuration, server/view management, logging, IPC constants, utilities.
- **Renderer processes** (`src/renderer/`): Chromium instances for the app's internal UI (top bar, settings, modals). React-based.
- **External views**: Each Mattermost server runs in its own `WebContentsView`, loading the web app directly from that server.
- **Preload scripts** (`src/app/preload/`): Bridge between main and renderer via `contextBridge`:
  - `internalAPI.js` → `window.desktop` (full API for trusted internal views)
  - `externalAPI.ts` → `window.desktopAPI` (restricted API for external server views)

### Directory structure

```
api-types/          # @mattermost/desktop-api types package (DesktopAPI interface)
i18n/               # Translation catalogs and glossary; see i18n/README.md
src/
├── main/           # Electron integrations: OS-level functionality, app lifecycle
│   ├── app/        # App initialization and some config handlers
│   ├── notifications/
│   ├── diagnostics/
│   ├── security/   # Certificate store, permissions, pre-auth
│   └── server/     # Server info fetching, server API
├── app/            # High-level app modules: windows, tabs, modals, menus
│   ├── mainWindow/ # Main BrowserWindow, modals, dropdowns
│   ├── views/      # MattermostWebContentsView, loading screen, web content events
│   ├── windows/    # BaseWindow, popout manager
│   ├── menus/      # App menu, tray menu
│   ├── tabs/       # Tab management
│   ├── preload/    # Preload scripts (internalAPI, externalAPI)
│   └── system/     # Badge, tray
├── renderer/       # React UI for internal views
│   ├── components/ # MainPage, settings, modals, dropdowns
│   ├── modals/     # Modal components
│   ├── hooks/      # React hooks (useConfig, useAnimationEnd, useTransitionEnd)
│   └── css/        # SCSS styles
├── common/         # Generic shared main process modules (no Electron-specific imports)
│   ├── config/     # Config reading/writing, defaults, upgrades, Windows GPO, macOS MDM
│   ├── servers/    # ServerManager singleton
│   ├── views/      # ViewManager, MattermostView
│   └── utils/      # URL utilities, constants, validators
├── jest/           # Jest test setup files
├── assets/         # Icons, images
└── types/          # Shared TypeScript type definitions
```

Module-specific documentation lives in `AGENTS.md` files within each subdirectory.

## Development

### Common commands

| Command | Description |
|---|---|
| `npm run watch` | Dev mode with auto-rebuild and restart |
| `npm run build` | Development build (main + preload + renderer in parallel) |
| `npm run build-prod` | Production build |
| `npm start` | Run the built app |
| `npm run restart` | Build then start |
| `npm run check` | Run lint + type check + unit tests in parallel |
| `npm run lint:js` | ESLint |
| `npm run fix:js` | ESLint with auto-fix |
| `npm run check-types` | TypeScript type checking (no emit) |
| `npm run test:unit` | Jest unit tests |
| `npm run e2e` | Build test bundle and run E2E tests (Playwright, in `e2e/`) |

### Path aliases

Configured in webpack and `tsconfig.json` (`baseUrl: ./src`): `renderer`, `main`, `app`, `common`, `assets`.

Use in imports: `import Config from 'common/config';`. Never use `require` in the `src/` directory.

## Build system

### Webpack

Three configs merging from `webpack.config.base.js`:

| Config | Target | Entry point(s) |
|---|---|---|
| `webpack.config.main.js` | `electron-main` | `src/main/app/index.ts` |
| `webpack.config.preload.js` | `electron-preload` | `src/app/preload/internalAPI.js`, `externalAPI.ts` |
| `webpack.config.renderer.js` | `web` | Multiple entries in `src/renderer/`, one for each window or `WebContentsView` |

The base config provides Babel transpilation, path alias resolution, and `DefinePlugin` compile-time constants. The main process config marks native modules as webpack externals.

#### Compile-time constants

`DefinePlugin` in `webpack.config.base.js` injects globals for build-specific configuration (e.g., `__IS_MAC_APP_STORE__` to guard MAS-specific behavior). Available as bare globals in source — no import needed. When adding a new one, also add it to the `globals` in the `jest` config in `package.json`.

#### Renderer entry points

Each UI surface (modal, dropdown, screen) needs an entry in `webpack.config.renderer.js` and a matching `HtmlWebpackPlugin` instance. To add a new one: create the React entry point in `src/renderer/`, add both to the webpack config, then load it from the main process via `mattermost-desktop://renderer/myPage.html`.

### electron-builder

Configured in `electron-builder.json`. Output to `release/`.

- **Lifecycle hooks**: `scripts/beforepack.js` (output dirs), `scripts/afterpack.js` (Electron fuses, Linux sandbox permissions)
- **Windows**: zip + MSI (x64, ARM64). Azure code signing. GPO templates bundled.
- **macOS**: zip + DMG (x64, ARM64, Universal). Hardened runtime, notarization. Separate Mac App Store config.
- **Linux**: tar.gz, deb, rpm, AppImage, Flatpak.

### Native Node modules

Native modules extend OS-specific functionality for features like Do Not Disturb detection or Windows registry access. Most target a single OS, and implement system-level calls in C++ and expose those to Node. When adding one, it must be declared as a webpack external in `webpack.config.main.js`, included in `electron-builder.json` (`files` and `asarUnpack`), and may need a patch to no-op on other platforms so the app doesn't crash. Always test builds on all platforms after adding one.

### Patches (`patches/`)

Applied via `patch-package` during `postinstall`. Used when we need to change the behavior of a dependency and there's no better alternative (upstream fix, config option, wrapper). Avoid adding patches when possible — they create maintenance burden on dependency upgrades. When one is necessary, keep the diff minimal and document the reason in a comment at the top of the patch or in the PR.

### Key scripts

| Script | Purpose |
|---|---|
| `scripts/watch.js` | Dev mode with auto-rebuild and Electron restart |
| `scripts/afterpack.js` | Electron fuses and Linux sandbox permissions |
| `scripts/release.sh` | Release tagging (`start`, `rc`, `pre-final`, `final`, `patch`) |
| `scripts/generate_latest_version.sh` | Generates `latest.json` for auto-updater |

## CI/CD (GitHub Actions)

| Workflow | Trigger | Purpose |
|---|---|---|
| `ci.yaml` | Every PR | Build all platforms, lint, type check, unit tests |
| `build-for-pr.yml` | `Build Apps for PR` label | Full signed builds for manual testing |
| `release.yaml` | Push of `v*` tag | Full release: build, sign, S3 upload, draft GitHub Release |
| `release-mas.yaml` | Push of `v*-rc.*` or `v*-mas.*` tag | Mac App Store release build |
| `nightly-builds.yaml` | Cron (daily, Mon-Sat 4 AM UTC) | Nightly build + QA |

Release flow: `release-X.Y` branch → `release.sh start` (first RC) → push tag → iterate with `release.sh rc` → `release.sh pre-final` (MAS) → `release.sh final` (GA).

## Code conventions

### File header

Every source file must start with:

```
// Copyright (c) 2016-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.
```

Some legacy files have a three-line header crediting the original author. Do not change existing headers.

### Imports

Always use ES module `import`/`export`, never `require()`. Import order is enforced by ESLint: builtins → external → `@mattermost/*` → internal aliases (`app`, `common`, `main`, `renderer`) → `types` → siblings/parent/index. Groups separated by blank lines, alphabetized within groups.

### Singletons

Most main-process modules are singletons: export the class (for tests), create a single instance, default-export it.

```typescript
import {EventEmitter} from 'events';

import {Logger} from 'common/log';

const log = new Logger('MyModule');

export class MyModule extends EventEmitter {
    constructor() {
        super();
    }

    init = () => {
    };
}

const myModule = new MyModule();
export default myModule;
```

Only use for modules needing a single global instance. Use regular classes when multiple instances are needed (e.g., `MattermostWebContentsView` per server, `LoadingScreen` per window).

Import singletons using PascalCase as if importing the class, since they represent the single instance: `import MyModule from 'app/myModule';`. For example: `import ServerManager from 'common/servers/serverManager';`, `import MainWindow from 'app/mainWindow/mainWindow';`.

### IPC channels

1. Define the channel constant in `src/common/communication.ts`.
2. Register the handler in `src/main/app/initialize.ts` (global) or in a module's constructor (scoped).
3. Choose the pattern: `handle`/`invoke` for request/response, `on`/`send` for fire-and-forget.
4. Expose to renderer via the appropriate preload script (`internalAPI.js` or `externalAPI.ts`).

```typescript
// 1. src/common/communication.ts — define channel:
export const GET_MY_DATA = 'get-my-data';

// 2. src/main/app/initialize.ts — register handler:
ipcMain.handle(GET_MY_DATA, handleGetMyData);   // request-response
ipcMain.on(DO_SOMETHING, handleDoSomething);     // fire-and-forget

// Handler implementations live in src/main/app/intercom.ts:
export function handleGetMyData() {
    return {result: 'data'};
}

export function handleDoSomething(e: IpcMainEvent, arg: string) {
    // perform side effect
}
```

#### Validating renderer-supplied arguments

If the handler reads any arguments that originate from the renderer (i.e. anything reachable through `externalAPI.ts`, or any internal API call carrying renderer-controlled data), wrap the registration with `ipcValidate` from `common/Validator`. The wrapper validates each positional argument against a Joi schema, drops the call and logs on failure, and only invokes the handler when every argument is well-typed.

```typescript
import Joi from 'joi';
import {ipcValidate} from 'common/Validator';

ipcMain.on(DO_SOMETHING, ipcValidate(
    handleDoSomething,
    [Joi.string().required()],
));
```

Reuse the shared schema exports (`themeSchema`, `joinCallOptsSchema`, etc.) from `common/Validator` for complex payloads; add new exports there rather than declaring schemas in the handler module. Handlers whose arguments are entirely main-process-internal don't need a wrapper.

### Event-driven communication

Modules extending `EventEmitter` broadcast state changes. Define event constants in `communication.ts`, emit from the source, listen from consumers. Prefer events over direct calls when multiple modules react to the same change.

## Testing

- **Unit tests**: Jest, co-located as `*.test.js` or `*.test.ts`. Mock singletons with `jest.mock()` using `__esModule: true` + `default`. Use `jest.mocked()` for type safety.
- **E2E tests**: Playwright, in `e2e/` (separate `package.json`).
- **Test globals**: `__HASH_VERSION__`, `__IS_NIGHTLY_BUILD__`, `__IS_MAC_APP_STORE__`, `__DISABLE_GPU__`, `__SKIP_ONBOARDING_SCREENS__`, `__SENTRY_DSN__`

### Mocking singletons

Singletons use default exports. Mock them with `__esModule: true` + `default`:

```javascript
jest.mock('common/config', () => ({
    __esModule: true,
    default: {
        set: jest.fn(),
        enableServerManagement: true,
        predefinedServers: [],
        localServers: [],
    },
}));
```

Use `jest.mocked()` for type-safe access to mock functions:

```typescript
const Config = jest.mocked(OriginalConfig);
Config.set.mockImplementation(() => {});
```

## Responding to review bots (CodeRabbit, Bugbot)

- Before fixing any finding, verify it against the code: read the callee, check
  whether the behavior is already handled, and confirm the PR's diff introduces
  or worsens it.
- Fix a Critical or Major finding once you have confirmed it is real. If it is
  wrong, or the diff neither introduces nor worsens it, reply with the reason
  instead. Don't dismiss a finding only because the underlying failure predates
  the PR: if the diff makes it worse, it counts.
- Fix a Minor finding only if it is a defect someone would hit: wrong behavior,
  a security or privacy gap, data loss, a crash or hang, a realistic race, a
  flaky or falsely passing test, a docs command that fails, a wrong fact, or a
  control unusable by keyboard or screen reader.
- For any other Minor finding (wording, typos, qualifying accurate text, extra
  assertions, defensive checks for inputs that won't occur, refactors), do not
  change code. Reply once: "Skipping: nit, no user impact."
- Batch all review fixes into one commit per review round.
- Never argue with the bot to create a learning; leave design disagreements for
  a human.
- If CodeRabbit says "Reviews paused", comment `@coderabbitai resume`. If findings
  are fixed but it still requests changes, reply `@coderabbitai resolve` on each
  fixed finding's thread, not as a top-level PR comment.
  Use `@coderabbitai review` only for new commits it has not reviewed.

| Situation | Command |
| --- | --- |
| A notice says "Reviews paused" | `@coderabbitai resume` |
| New commits, not paused, no review after 20 minutes | `@coderabbitai review` |
| Findings fixed, but CodeRabbit still requests changes | `@coderabbitai resolve` as a reply on each fixed finding's thread, not a top-level PR comment |

## Troubleshooting

### Debug logging

Open Settings (`Ctrl/Cmd+,`) → switch logging to **Debug** → reproduce → **View → Show Logs**. Turn off after.

### Developer Tools

| Target | How to open |
|---|---|
| Web App (current server) | **View → Developer Tools for Current Server** |
| Main Window wrapper | **View → Developer Tools for Application Wrapper** |
| Calls Widget (while active) | **View → Developer Tools for Calls Widget** |
| Modals | Run with `MM_DEBUG_MODALS=true` |

### Troubleshooting sequence

1. **Reproduce in browser** — determines if desktop-specific or server/webapp issue.
2. **Reload** — `Ctrl/Cmd+R`. Clear cache: `Ctrl/Cmd+Shift+R`.
3. **Restart** app (and computer if needed).
4. **Reset data** — **View → Clear All Data**, or delete the config directory.
5. **Collect debug logs and heap snapshots**.


## Cursor Cloud specific instructions

Environment and server setup can be found in .cursor/SETUP.md. GUI testing with the `computerUse` subagent and the E2E suite against a local server are covered in .cursor/AGENTS.md.

<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan
at specs/001-adopt-workflow/plan.md
<!-- SPECKIT END -->
