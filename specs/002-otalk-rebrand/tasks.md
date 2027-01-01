---

description: "O'talk 리브랜딩(단계 1)의 실행 과제"
---

# Tasks: O'talk 리브랜딩 (단계 1)

**Input**: Design documents from `/specs/002-otalk-rebrand/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: 포함한다. 구현 규율(`.specify/implementation-discipline.md`)에 따라 동작을 바꾸는 과제는 실패하는 테스트를 먼저 쓰고, 실패를 확인한 뒤에 구현한다.
설정과 문서, 자산만 바꾸는 과제에는 관련 검사만 실행한다.

**Organization**: 과제는 사용자 시나리오별로 묶었다. 시나리오마다 따로 구현하고 따로 확인할 수 있다.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 병렬로 할 수 있다(파일이 서로 다르고, 끝나지 않은 과제에 의존하지 않는다)
- **[Story]**: 과제가 속한 사용자 시나리오(US1~US6)
- 설명에는 고치는 파일의 경로를 적는다. 줄 번호는 기준 커밋 `3726686d`의 값이며 근거는 research.md의 해당 절에 있다
- 과제 아래의 `선행`은 먼저 끝나야 하는 과제, `확인`은 완료 조건과 검증 명령이다
- 데이터 모델의 필드는 `data-model.md`의 `엔티티.필드`로 가리킨다. 엔티티 이름은 그 문서의 절 제목이다:
  브랜드 정의(1절), 값의 사본(1절), 브랜드 문구(2절), 유지 항목(3절), 아이콘 원본과 생성 결과(4절), 연결 지점 목록(5절), 점검 허용 목록(6절), 정책 템플릿(7절)

## Path Conventions

- 포크 소유의 새 파일은 `brand/` 아래에 둔다. 예외는 `src/common/brandValues.ts` 하나다(research R13)
- 원본 파일은 연결 지점만 고친다. 원본 파일을 고치는 과제는 같은 과제 안에서 `brand/connection-points.json`에 항목(`file`, `summary`, `marker`, `kind`)을 더한다
- `src/`의 파일은 값을 `common/brandValues`로 읽고, 로직이 필요하면 `brand/src/`의 함수를 상대 경로로 가져온다.
  `src/common/config/buildConfig.ts`와 `src/common/constants.ts`만은 사본을 상대 경로(`../brandValues`, `./brandValues`)로 가져온다
- `package.json`, `src/assets/**`, `i18n/*.json`, `resources/**`, 코드의 메시지 정의, 원본 소스의 저작권 헤더는 고치지 않는다

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 격리 환경과 기준선을 준비한다

- [X] T001 명세 산출물(`specs/002-otalk-rebrand/`의 파일들과 `spec-docs/otalk-rebrand-strategy.md`, `AGENTS.md`의 관리 구간)이 `002-otalk-rebrand`에 커밋되어 있는지 확인하고, `using-git-worktrees`로 격리 환경을 준비하거나 기존 작업 공간을 확인한다
  - 확인: `git status --short`가 비어 있다. 커밋은 담당자의 요청에 따른다. 격리를 하지 못하면 이유를 `specs/002-otalk-rebrand/verification.md`에 적는다
- [X] T002 `specs/002-otalk-rebrand/verification.md`의 뼈대를 만든다: 요청 분류, 기준선, 과제별 실패·통과 증거의 표, SC-001~SC-009의 표, `Otalk`으로 보이는 표면의 목록(FR-002), 미검증 목록, 리뷰 기록
  - 선행: T001
- [X] T003 `npm ci`를 실행하고 시작 커밋에서 품질 게이트 5종(`npm run check`, `npm run i18n-extract:check`, `npm run i18n-check`, `npm run test:i18n-scripts`, `npm run test:ci-utils`)과 `node .specify/scripts/check-workflow-wiring.mjs`를 실행해서 기준선을 `specs/002-otalk-rebrand/verification.md`에 적는다
  - 선행: T002
  - 확인: 명령마다 종료 코드, 단위 테스트의 스위트 수와 건수를 적는다. 도입 시점의 값은 86개 스위트 2091건이다
- [X] T004 종단 테스트의 기준선을 잰다: `npm --prefix e2e ci`와 `npm run build-test` 뒤에, 이 기능이 고치는 spec 세 개(`e2e/specs/server_management/popout_windows.test.ts`, `e2e/specs/menu_bar/help_menu.test.ts`, `e2e/specs/policy/policy.test.ts`)를 시작 커밋에서 실행한다
  - 선행: T003
  - 확인: 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다. 서버나 운영체제가 없어서 실행하지 못한 spec은 미측정으로 적고 이유를 남긴다(`e2e/AGENTS.md` 참조)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 모든 시나리오가 쓰는 브랜드 정의, 값의 사본, 헤더 규칙, 패키징 설정의 연결, 연결 지점 목록을 만든다

**⚠️ CRITICAL**: 이 단계가 끝나기 전에는 어떤 시나리오도 시작하지 않는다

- [X] T005 `.eslintrc.json`의 `overrides`에 `brand/`용 규칙을 더한다. 기본 헤더 규칙과 기존 재정의는 바꾸지 않는다(FR-022)
  - 내용: (1) `brand/**`의 소스와 `src/common/brandValues.ts`에는 헤더 `// Copyright (c) 2026-present OKR Best Inc. All Rights Reserved.`와 `// See LICENSE.txt for license information.`를 요구한다.
    (2) `brand/src/**/*.test.js`, `brand/src/**/*.test.ts`에는 기존 테스트 재정의(`src/**/*.test.*`)와 같은 환경과 규칙을 준다. (3) `brand/src/packaging/**`와 `brand/tools/**`에서는 `import/no-commonjs`와 `no-console`을 끈다
  - 주의: `files` 패턴의 끝이 `*`가 아니면 ESLint가 `--ext`에 없는 확장자(`.mjs`, `.json`)의 파일도 검사 대상으로 삼는다. JSON 파일이 검사 대상이 되지 않게 패턴을 정한다
  - 확인: 두 헤더를 각각 쓴 임시 파일을 `brand/src/`와 `src/`에 두고 `npx eslint <파일>`로 통과와 실패가 바뀌는지 본 뒤 임시 파일을 지운다. `npm run lint:js-quiet`가 종료 코드 0이다
- [X] T006 실패하는 테스트를 쓴다: `brand/src/common/brand.test.ts`가 브랜드 정의의 규칙을 검사한다
  - 대상 필드: data-model.md의 `브랜드 정의.displayName`, `브랜드 정의.fileName`, `브랜드 정의.packageName`, `브랜드 정의.appId`, `브랜드 정의.company.email`, `브랜드 정의.protocol.schemes`,
    `브랜드 정의.windows.policyRegistryPath`, `브랜드 정의.windows.msiUpgradeCode`, `브랜드 정의.linux.startupWMClass`, `브랜드 정의.mac.usageDescriptions`,
    `브랜드 정의.urls.help`·`urls.reportProblem`·`urls.upgrade`·`urls.changelog`·`urls.linuxUpdate`·`urls.linuxRelease`, `브랜드 정의.urls.onlineCheck`,
    `브랜드 정의.urls.academy`·`urls.updateFeed`·`urls.macAppStoreUpdate`·`urls.windowsStoreUpdate`, `브랜드 정의.features.updateNotifications`, `브랜드 정의.server.defaultSiteNames`,
    `브랜드 정의.messages.productToken`, `브랜드 정의.messages.keys`, 그리고 `유지 항목.schemes`(스킴 목록이 이 값을 모두 포함하는지)
  - 이 과제가 더하는 조건: `messages.keys`의 키 12개가 모두 `i18n/en.json`에 있고 그 영어 문구에 `messages.productToken`이 들어 있다. `windows.msiUpgradeCode`는 GUID 형식이며 원본의 값 `{8523DAF0-699D-4CC7-9A65-C5E696A9DE6D}`와 다르다
  - 선행: T005
  - 확인: `npm run test:unit -- brand/src/common/brand.test.ts`가 파일이 없다는 이유로 실패한다
- [X] T007 `brand/brand.json`과, 그 값을 타입과 함께 내보내는 `brand/src/common/brand.ts`를 만들어 T006을 통과시킨다
  - 내용: data-model.md의 브랜드 정의(1절)와 유지 항목(3절)의 모든 필드를 표의 값으로 채운다. `브랜드 정의.windows.msiUpgradeCode`는 새 GUID를 한 번 만들어 넣는다. `브랜드 정의.linux.startupWMClass`의 초기값은 `브랜드 정의.appId`다
  - 선행: T006
  - 확인: `npm run test:unit -- brand/src/common/brand.test.ts`가 통과한다
- [X] T008 실패하는 테스트를 쓴다: `brand/src/contracts/brandValuesSync.test.ts`가 `src/common/brandValues.ts`의 기본 내보내기와 `brand/brand.json`이 같은지, 사본이 다른 모듈을 가져오지 않는지 검사한다
  - 대상: data-model.md의 `값의 사본.내용`, `값의 사본.가져올 수 있는 것`
  - 선행: T007
  - 확인: 사본 파일이 없어서 실패한다
- [X] T009 `brand/tools/sync-brand-values.mjs`를 쓰고 실행해서 `src/common/brandValues.ts`를 만든다(research R13). 스크립트는 의존성 없이 Node만으로 실행되어야 한다
  - 대상: data-model.md의 `값의 사본.고치는 방법`, `값의 사본.읽는 쪽`
  - 선행: T008
  - 확인: `npm run test:unit -- brand/src/contracts/brandValuesSync.test.ts`가 통과한다. 스크립트를 두 번 실행해도 `git status --porcelain src/common/brandValues.ts`의 결과가 같다. `npm run lint:js-quiet`와 `npm run check-types`가 종료 코드 0이다
- [X] T010 [P] 목록 파일의 뼈대를 만든다: `brand/connection-points.json`(첫 항목은 T005에서 고친 `.eslintrc.json`), `brand/audit-allowlist.json`(네 필드, 비어 있음), `brand/UPSTREAM-CHANGES.md`(머리말), `brand/README.md`(목차)
  - 대상: data-model.md의 `연결 지점 목록.file`, `연결 지점 목록.summary`, `연결 지점 목록.marker`, `연결 지점 목록.kind`,
    `점검 허용 목록.retainedProductNameInMessages`, `점검 허용 목록.identifierLiteralExceptions`, `점검 허용 목록.assetExclusions`, `점검 허용 목록.unbrandedUpstreamFiles`
  - 선행: T005
- [X] T011 실패하는 테스트를 쓴다: `brand/src/audit/connectionPoints.test.ts`가 (1) 목록의 파일이 저장소에 있고 `marker` 문자열을 담고 있는지, (2) `kind`가 허용한 값인지, (3) 중복이 없는지 검사하고, (4) `marker`가 없는 파일을 넣은 입력에서 점검 함수가 그 파일을 지목하는지 검사한다
  - 선행: T010
  - 확인: 점검 함수가 없어서 실패한다
- [X] T012 `brand/src/audit/connectionPoints.ts`를 구현해서 T011을 통과시킨다
  - 선행: T011
  - 확인: `npm run test:unit -- brand/src/audit`가 통과한다
- [X] T013 실패하는 테스트를 쓴다: `brand/src/packaging/builder.test.js`가 (1) `applyBrand`에 표본 설정을 넣었을 때 브랜드와 무관한 블록(`files`, `asarUnpack`, `mas`)을 바꾸지 않는지, (2) `electron-builder.ts`가 내보낸 설정이 `applyBrand`를 거친 값인지 검사한다
  - 선행: T007
  - 확인: `brand/src/packaging/builder.js`가 없어서 실패한다
- [X] T014 `brand/src/packaging/builder.js`에 `applyBrand(config, pkg)`를 만들고(처음에는 받은 설정을 그대로 돌려준다), `electron-builder.ts`의 마지막 내보내기를 이 함수로 감싼다(research R14). `CI_MAC_ZIP_ONLY` 블록 뒤에서 감싼다
  - 선행: T013
  - 확인: `npm run test:unit -- brand/src/packaging/builder.test.js`가 통과한다. `brand/connection-points.json`에 `electron-builder.ts`를 더한다. 이 과제 뒤로 `electron-builder.ts`는 다시 고치지 않는다

**Checkpoint**: 브랜드 정의와 사본, 패키징 설정의 연결이 준비되었다. `npm run check`가 통과하는지 확인한 뒤 시나리오를 시작한다

---

## Phase 3: User Story 1 - 설치하고 실행하면 O'talk으로 보인다 (Priority: P1) 🎯 MVP

**Goal**: 패키징한 앱의 이름과 아이콘이 O'talk이고, 파일 이름과 경로에는 `Otalk`만 쓰인다(FR-001~FR-005)

**Independent Test**: Linux 패키지를 만들어 실행하고, 창 제목, 메뉴, 트레이, 알림, 앱 안의 로고, 설치 경로와 사용자 데이터 경로를 표면 점검표로 확인한다(quickstart.md 4절과 5절)

### Tests for User Story 1 ⚠️

> 구현하기 전에 쓰고, 실패하는 것을 확인한다

- [X] T015 [P] [US1] 실패하는 테스트를 쓴다: `brand/src/main/bootstrap.test.ts`. Electron의 `app`을 흉내 내서 (1) `getPath`로 `userData`, `sessionData`, `logs`, `crashDumps`를 읽는 일이 `setName`보다 먼저인지, (2) 읽은 값을 그대로 `setPath`와 `setAppLogsPath`에 넘기는지, (3) 마지막에 `setName`을 표시 이름으로 부르는지, (4) 고정한 경로에 아포스트로피가 없는지 검사한다(research R1)
- [X] T016 [P] [US1] 실패하는 테스트를 쓴다: `brand/src/packaging/builder.test.js`에 이름 항목을 더한다. `electron-builder.ts`의 결과에서 contracts/os-identity.md의 "이름이 보이는 곳"과 "파일과 경로" 표의 값을 단정한다
  - 대상 값: `productName`과 `extraMetadata.productName`은 `브랜드 정의.fileName`, `extraMetadata.name`은 `브랜드 정의.packageName`, `extraMetadata.author`는 `{name, email}` 객체(`브랜드 정의.company.email`), `extraMetadata.homepage`·`description`·`desktopName`,
    `mac.extendInfo.CFBundleDisplayName`과 `linux.desktop.entry.Name`, `msi.shortcutName`은 `브랜드 정의.displayName`, `mac.extendInfo.CFBundleName`은 `브랜드 정의.fileName`, `deb.synopsis`와 `copyright`에 `Mattermost`가 없다.
    패키지 정보의 저장소 주소는 data-model.md의 브랜드 정의에 있는 `repository`의 값이다(FR-019)
  - 이 과제가 더하는 조건: `productName`, `extraMetadata.name`, `linux.executableName`, `artifactName`에 아포스트로피가 없다(FR-003). `LICENSE.txt`와 `NOTICE.txt`를 싣는 항목이 세 운영체제의 설정에 그대로 있다(FR-016)
- [X] T017 [P] [US1] 실패하는 테스트를 쓴다: `brand/src/packaging/webpackMain.test.js`. `webpack.config.main.js`의 결과에서 (1) `entry.index`가 배열이고 첫 항목이 `brand/src/main/bootstrap.ts`, 둘째가 원래의 진입점인지, (2) 복사 규칙에 `brand/assets`를 `assets/`로 덮어쓰는 항목(`force: true`, 원본 규칙보다 높은 `priority`)이 있고 `source/`와 `manifest.json`은 복사하지 않는지 검사한다(research R3)
- [X] T018 [P] [US1] 실패하는 테스트를 쓴다: `brand/src/packaging/webpackRenderer.test.js`. `webpack.config.renderer.js`의 결과에서 모든 `HtmlWebpackPlugin`의 제목에 `Mattermost`가 없고 `브랜드 정의.displayName`이 들어 있는지 검사한다
- [X] T019 [P] [US1] 실패하는 테스트를 쓴다: `brand/src/packaging/afterpack.test.js`. `@electron/fuses`를 흉내 내고 `scripts/afterpack.js`의 기본 함수를 불러서, Windows에서는 `<productFilename>.exe`, macOS에서는 `<productFilename>.app`, Linux에서는 `executableName`의 경로로 fuses를 설정하는지 검사한다(research R10)
- [X] T020 [P] [US1] 실패하는 테스트를 쓴다: `brand/src/contracts/autoLaunch.test.ts`. `app.name`이 표시 이름일 때도 `AutoLauncher`가 `auto-launch`에 넘기는 `name`이 `브랜드 정의.fileName`이고 아포스트로피가 없는지 검사한다(research R2)

### Implementation for User Story 1

**이름**

- [X] T021 [US1] `brand/src/main/bootstrap.ts`를 구현해서 T015를 통과시킨다. 이 모듈은 Electron과 브랜드 정의 외에는 아무것도 가져오지 않는다
  - 선행: T015
  - 확인: `npm run test:unit -- brand/src/main`이 통과한다
- [X] T022 [US1] `brand/src/packaging/builder.js`에 이름 항목을 구현해서 T016을 통과시킨다(research R1의 표)
  - 선행: T014, T016
  - 확인: `npm run test:unit -- brand/src/packaging/builder.test.js`가 통과한다
- [X] T023 [US1] `brand/src/packaging/webpackMain.js`를 만들고 `webpack.config.main.js`의 내보내기를 이 함수로 감싸서 T017을 통과시킨다. `brand/assets`에 아직 생성 파일이 없어도 빌드가 실패하지 않아야 한다
  - 선행: T017, T021
  - 확인: 테스트가 통과하고 `npm run build:main`이 종료 코드 0이다. `brand/connection-points.json`에 `webpack.config.main.js`를 더한다
- [X] T024 [US1] `brand/src/packaging/webpackRenderer.js`를 만들고 `webpack.config.renderer.js`의 내보내기를 이 함수로 감싸서 T018을 통과시킨다
  - 선행: T018
  - 확인: 테스트가 통과하고 `npm run build:renderer`가 종료 코드 0이며 `dist/renderer/*.html`의 제목에 `Mattermost`가 없다. `brand/connection-points.json`에 `webpack.config.renderer.js`를 더한다.
    이미 만들어진 플러그인의 `userOptions.title`을 바꾸는 방식이 동작하지 않으면 제목 16줄을 직접 고치고 research R14에 그 사실을 적는다
- [X] T025 [P] [US1] `scripts/afterpack.js:24-36`에서 Windows와 macOS의 실행 파일 이름을 `context.packager.appInfo.productFilename`에서 읽게 고쳐서 T019를 통과시킨다. fuses의 설정 값은 바꾸지 않는다
  - 선행: T019
  - 확인: 테스트가 통과한다. `brand/connection-points.json`에 더한다
- [X] T026 [P] [US1] `src/main/AutoLauncher.ts:18,28`의 이름을 `common/brandValues`의 `fileName`으로 바꿔서 T020을 통과시킨다
  - 선행: T020
  - 확인: T020과 기존 `src/main/AutoLauncher.test.js`가 통과한다. `brand/connection-points.json`에 더한다
- [X] T027 [P] [US1] `e2e/specs/server_management/popout_windows.test.ts:145-146`의 제목 단정을 브랜드 정의에서 읽은 값으로 바꾼다
  - 선행: T024
  - 확인: T004에서 실행할 수 있었으면 같은 방법으로 다시 실행한다. 실행하지 못하면 미검증으로 적는다. `brand/connection-points.json`에 `kind: test`로 더한다
- [X] T028 [US1] 이름이 기대한 곳에 들어가는지 Linux 패키지로 먼저 확인하고 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다(전략 문서 14절의 첫 위험). `npm run build-prod` 뒤에 `npm run package:linux:arch-x64 -- deb tar.gz --x64 --publish=never`를 실행한다
  - 선행: T022, T023, T024, T025, T026
  - 확인: quickstart.md 4절의 명령으로 패키지 이름, `/opt/Otalk`, desktop 항목의 `Name`, 경로의 아포스트로피 0건을 확인한다. `release/linux-unpacked`의 앱을 실행해서 창 제목과 트레이 툴팁이 `O'talk`이고 `~/.config/Otalk`가 생기는지 본다.
    실패하면 `systematic-debugging`으로 원인을 찾는다
- [X] T029 [US1] Windows와 macOS의 이름을 CI 산출물로 먼저 확인하고 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다. 작업 브랜치를 push하고 `master`로 PR을 열어야 하므로 담당자의 승인을 받은 뒤에 한다
  - 선행: T028
  - 확인: `build-windows`와 `build-macos` 산출물에서 실행 파일과 앱 번들의 이름, MSI 빌드가 아포스트로피가 든 바로 가기 이름을 받아들이는지 본다. 승인을 받지 못했으면 미검증으로 적고 다음 과제로 간다

**아이콘**

- [X] T030 [US1] Figma에서 아이콘 원본을 받는다. Figma MCP로 파일 키 `aPhgeZ1wi6CU0b5cTUqJBG`의 node `602:1217`(마크 벡터)과 `19:13839`(전체 아이콘)를 받아 `brand/assets/source/mark.svg`, `brand/assets/source/app-icon.png`에 두고 `brand/assets/source/SOURCE.md`를 쓴다(FR-005)
  - 대상: data-model.md의 `아이콘 원본과 생성 결과.source/mark.svg`, `아이콘 원본과 생성 결과.source/app-icon.png`, `아이콘 원본과 생성 결과.source/SOURCE.md`
  - 확인: `SOURCE.md`에 파일 키, node, 받은 날짜, 배경색 `#0866FF`, 받을 때 쓴 설정이 있다. Figma MCP를 쓸 수 없으면 과제를 멈추고 담당자에게 알린다
- [X] T031 [US1] 아이콘 생성 도구의 패키지와 생성 목록을 만든다: `brand/tools/package.json`과 lock 파일(`sharp`의 판을 고정한다), `brand/assets/manifest.json`(research R4의 "만들 파일의 규격" 표에 있는 묶음 전부)
  - 대상: data-model.md의 `아이콘 원본과 생성 결과.manifest.json`
  - 선행: T030
  - 확인: `npm --prefix brand/tools ci`가 종료 코드 0이다. `git status --short`에 `brand/tools/node_modules`가 보이지 않는다. 루트의 `package.json`과 lock 파일은 바뀌지 않는다
- [X] T032 [US1] 실패하는 테스트를 쓴다: `brand/src/audit/assets.test.ts`가 `brand/assets/manifest.json`의 모든 항목이 `brand/assets`에 있고 PNG의 크기가 목록과 같은지 검사한다
  - 선행: T031
  - 확인: 생성 파일이 없어서 실패한다
- [X] T033 [US1] `brand/tools/generate-icons.mjs`를 구현하고 실행해서 `brand/assets`의 아이콘을 만든다. `.icns`와 `.ico`는 `node_modules/app-builder-bin`의 `icon` 명령으로 묶는다(research R4). Figma에 없는 변형(단색, 배지, macOS용 형태, 설치 화면 배경)은 전략 문서 10절의 규칙으로 만든다
  - 대상: data-model.md의 `아이콘 원본과 생성 결과.그 밖의 파일`
  - 선행: T032
  - 확인: T032가 통과한다. 스크립트를 한 번 더 실행한 뒤 `git status --porcelain brand/assets`의 결과가 바뀌지 않는다(같은 원본에서 같은 결과). 만든 아이콘을 열어서 마크와 배지, 단색 변형이 맞는지 눈으로 확인한다
- [X] T034 [P] [US1] 실패하는 테스트를 쓴다: `brand/src/packaging/builder.test.js`에 자산 경로를 더한다. `mac.icon`, `win.icon`, `linux.icon`, `dmg.background`가 `brand/assets` 아래를 가리키고, `linux.extraFiles`가 `src/assets/linux`가 아니라 `brand/assets/linux`에서 `create_desktop_file.sh`, `app_icon.png`, `README.md`를 싣는지 검사한다
  - 선행: T022
- [X] T035 [P] [US1] 실패하는 테스트를 쓴다: `brand/src/packaging/webpackRenderer.test.js`에 바꿔 끼우기를 더한다. `renderer/components/Images/Logo`, `renderer/components/LoadingAnimation/LoadingIcon`, `assets/thumbnails/mattermost.svg`(`src/renderer/css/downloadsDropdown.scss:88`이 쓴다)가 `brand/`의 대응 파일로 바뀌는지 검사한다
  - 선행: T024
- [X] T036 [US1] `brand/src/packaging/builder.js`에 자산 경로를 구현하고, `src/assets/linux/create_desktop_file.sh`와 `README.md`의 브랜드용 사본을 `brand/assets/linux/`에 만들어서 T034를 통과시킨다. 사본의 식별자와 안내문은 브랜드 정의의 값을 쓴다
  - 선행: T033, T034
  - 확인: 테스트가 통과한다. 원본 스크립트와 `src/assets/linux/create_desktop_file.test.js`는 바뀌지 않는다
- [X] T037 [US1] `brand/src/renderer/Logo.tsx`, `brand/src/renderer/LoadingIcon.tsx`, `brand/assets/thumbnails/mattermost.svg`를 만들고 `brand/src/packaging/webpackRenderer.js`에 바꿔 끼우는 규칙을 더해서 T035를 통과시킨다. `LoadingIcon`은 `LoadingAnimation__*` 클래스 이름을 원본과 같게 둔다(research R3)
  - 선행: T033, T035
  - 확인: 테스트가 통과하고 `npm run build`가 종료 코드 0이다. 기존 렌더러 테스트(`npm run test:unit -- src/renderer`)가 통과한다
- [X] T038 [US1] 아이콘이 화면에 맞게 나오는지 확인하고 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다. T028의 방법으로 Linux 패키지를 다시 만들어 실행하고 로딩 화면, 환영 화면의 로고, 트레이 아이콘, 알림 아이콘, 창 아이콘을 본다
  - 선행: T036, T037
  - 확인: 사용자에게 보이는 곳에 Mattermost의 로고가 없다(FR-004). `dist/assets`의 아이콘 파일이 `brand/assets`의 것과 같은지 `cmp`로 두세 개 확인한다. 확인하지 못한 상태(읽지 않음, 멘션)가 있으면 미검증으로 적는다

**Checkpoint**: 패키징한 앱이 O'talk의 이름과 아이콘으로 보인다. 여기서 멈추고 US1만 따로 확인할 수 있다

---

## Phase 4: User Story 2 - Mattermost 공식 앱과 따로 설치되고 따로 동작한다 (Priority: P2)

**Goal**: 앱 식별자와 설치 식별자가 Mattermost와 겹치지 않고, 기존 설치본의 데이터를 읽지 않는다(FR-006~FR-008)

**Independent Test**: Mattermost 공식 앱이 있는 컴퓨터에서 O'talk을 설치, 실행, 제거하고 그때마다 공식 앱의 상태를 확인한다(quickstart.md 7절과 8절). 자동 검사는 최종 패키징 설정의 식별자를 단정한다

### Tests for User Story 2 ⚠️

- [X] T039 [US2] 실패하는 테스트를 쓴다: `brand/src/contracts/osIdentity.test.ts`. contracts/os-identity.md의 "식별자" 표를 단정한다
  - 대상 값: `electron-builder.ts`의 결과에서 `appId`와 `linux.appId`, `linux.executableName`, `extraMetadata.desktopName`이 `브랜드 정의.appId`에서 나온 값이고, `linux.desktop.entry.StartupWMClass`는 `브랜드 정의.linux.startupWMClass`, `msi.upgradeCode`는 `브랜드 정의.windows.msiUpgradeCode`다
  - 이 과제가 더하는 조건: (1) 최종 설정의 `mas`와 서명 설정을 뺀 어디에도 `Mattermost.Desktop`이 없다. (2) `src/main/app/initialize.ts`, `src/main/notifications/dnd-windows.ts`, `src/main/utils.ts`의 소스에 `Mattermost.Desktop`이라는 값이 남아 있지 않다.
    (3) `patches/app-builder-lib+26.6.0.patch`가 더하는 줄에 `Mattermost.exe`, `Mattermost is still running`, `Programs\mattermost-desktop`이 없다
  - 선행: T022
  - 확인: 세 조건 모두에서 실패한다

### Implementation for User Story 2

- [X] T040 [US2] `brand/src/packaging/builder.js`에 식별자(`appId`, Linux의 앱 ID와 실행 파일 이름, `desktopName`, `StartupWMClass`, `msi.upgradeCode`)를 구현한다
  - 선행: T039
  - 확인: `npm run test:unit -- brand/src/contracts/osIdentity.test.ts`에서 패키징 설정에 관한 단정이 통과한다
- [X] T041 [US2] 앱 식별자가 직접 적힌 세 곳을 `common/brandValues`의 `appId`로 바꾼다: `src/main/app/initialize.ts:334`, `src/main/notifications/dnd-windows.ts:23`, `src/main/utils.ts:132`
  - 선행: T039
  - 확인: T039의 (2)가 통과하고 기존 테스트(`npm run test:unit -- src/main/app/initialize.test.js src/main/notifications src/main/utils.test.js src/main/utils.test.ts`)가 통과한다. 세 파일을 `brand/connection-points.json`에 더한다
- [X] T042 [US2] Windows 설치 프로그램의 템플릿 패치를 고친다(research R8). `node_modules/app-builder-lib`의 MSI 템플릿과 생성 코드에서 실행 파일 이름과 안내 문장을 변수로 바꾸고, 제품 표시 이름용 변수를 더하고, Mattermost의 예전 설치본을 찾아 정리하는 부분을 뺀 뒤 `npx patch-package app-builder-lib`로 `patches/app-builder-lib+26.6.0.patch`를 다시 만든다.
  `brand/src/packaging/builder.js`가 표시 이름용 값을 넘긴다
  - 선행: T040
  - 확인: T039의 (3)이 통과한다. `npx patch-package`가 종료 코드 0으로 패치를 다시 적용한다. `brand/connection-points.json`에 `kind: patch`로 더한다.
    WiX가 아포스트로피가 든 값으로 끝까지 빌드되는지는 T029나 T086의 CI 산출물로 확인하고, 실패하면 "앱 및 기능"의 이름을 `Otalk`으로 두고 그 사실을 `specs/002-otalk-rebrand/verification.md`에 적는다
- [X] T043 [US2] Linux의 창 식별자를 재서 맞춘다(research R10). Linux 패키지를 다시 만들어 `release/linux-unpacked`의 앱을 실행하고 `xprop WM_CLASS`로 값을 잰 뒤, `brand/brand.json`의 `linux.startupWMClass`를 그 값으로 고치고 `node brand/tools/sync-brand-values.mjs`를 실행한다
  - 대상: data-model.md의 `브랜드 정의.linux.startupWMClass`
  - 선행: T040
  - 확인: `npm run test:unit -- brand/src`가 통과한다. `xprop`을 쓸 수 없으면 초기값을 그대로 두고 미검증으로 적는다
- [X] T044 [US2] 기존 설치본의 데이터를 읽지 않는지 확인한다(FR-008). `brand/src/main/bootstrap.test.ts`에 "고정한 경로에 `Mattermost`가 없다"는 단정을 더하고, `~/.config/Mattermost`에 설정 파일이 있는 상태에서 `release/linux-unpacked`의 앱을 처음 실행한다
  - 선행: T043
  - 확인: 앱이 서버가 없는 빈 상태로 시작하고 `~/.config/Mattermost`의 파일이 바뀌지 않는다. 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다

**Checkpoint**: 식별자가 Mattermost와 겹치지 않는다. Windows와 macOS의 공존은 Phase 9의 직접 확인에서 본다

---

## Phase 5: User Story 3 - OKR Best 서버에서 지금처럼 동작한다 (Priority: P2)

**Goal**: 서버와의 약속을 유지하고 테스트로 고정하며, `otalk://`을 함께 받는다(FR-010~FR-013, FR-026)

**Independent Test**: 유지 항목 테스트가 통과하고, 유지 값을 일부러 바꾸면 실패한다. OKR Best 서버에서 User-Agent와 "앱에서 열기"를 확인한다(quickstart.md 6절)

### Tests for User Story 3 ⚠️

- [X] T045 [P] [US3] 실패하는 테스트를 쓴다: `brand/src/common/userAgent.test.ts`. 앱 자신의 이름으로 시작하는 토큰(`Otalk/…`, `O'talk/…`)과 `Mattermost/…` 토큰은 지우고 `Electron/…`, `Chrome/…` 같은 토큰은 남기는지 검사한다(research R2)
- [X] T046 [P] [US3] 실패하는 테스트를 쓴다: `brand/src/common/deepLink.test.ts`. `otalk://host/path`가 `mattermost://host/path`로 바뀌고, `mattermost://`와 `mattermost-dev://`, 스킴이 아닌 인자는 그대로인지, 인자 목록에서 두 스킴의 링크를 모두 찾는지 검사한다(research R7)
- [X] T047 [P] [US3] 실패하는 테스트를 쓴다: `brand/src/common/serverName.test.ts`. 사이트 이름이 `브랜드 정의.server.defaultSiteNames`의 값(`Mattermost`, `O'talk`)이면 기본값으로, 그 밖의 이름과 빈 값은 기본값이 아닌 것으로 판별하는지 검사한다(FR-026)
- [X] T048 [P] [US3] 실패하는 테스트를 쓴다: `brand/src/contracts/serverContracts.test.ts`. contracts/server-contracts.md의 "검사" 목록을 단정한다
  - 대상 값: `유지 항목.userAgentToken`(`composeUserAgent`의 결과에 `Mattermost/<버전>`과 `Electron`이 있고 자신의 이름으로 된 토큰이 없다), `유지 항목.schemes`와 `유지 항목.devScheme`(`MATTERMOST_PROTOCOL`의 값, `electron-builder.ts` 결과의 스킴 목록에 `mattermost`와 `otalk`),
    `유지 항목.cookies`(`src/common/constants.ts:48-50`), `유지 항목.headers`(`src/main/security/preAuthManager.ts`), `유지 항목.pluginIds`(`src/common/utils/constants.ts`), `유지 항목.apiPackage`(`api-types/package.json`의 이름), `유지 항목.internalProtocol`
  - 이 과제가 더하는 조건: `src/main/ParseArgs.ts`의 `parse`와 `src/main/app/utils.ts`의 `getDeeplinkingURL`에 `otalk://server-1.com`을 넣은 결과가 `mattermost://server-1.com`을 넣은 결과와 같다. `buildConfig.allowedProtocols`에 `mattermost`와 `otalk`이 있다
  - 확인: `otalk`에 관한 단정과 자신의 이름으로 된 토큰에 관한 단정이 실패한다

### Implementation for User Story 3

- [X] T049 [US3] `brand/src/common/userAgent.ts`를 구현하고 `src/main/utils.ts:82`의 필터가 이 함수를 쓰게 한다. `Mattermost/<버전>`을 붙이는 `:88`은 고치지 않는다
  - 선행: T041, T045, T048
  - 확인: T045와 T048의 User-Agent 단정, 기존 `src/main/utils.test.js`와 `src/main/utils.test.ts`가 통과한다
- [X] T050 [US3] `brand/src/common/deepLink.ts`를 구현하고 `src/main/ParseArgs.ts:18`과 `src/main/app/utils.ts:51`이 이 함수로 두 스킴을 찾고 `otalk://`을 `mattermost://`로 바꾸게 한다. 개발용 스킴의 분기는 그대로 둔다
  - 선행: T046, T048
  - 확인: T046과 T048의 딥링크 단정, 기존 `src/main/ParseArgs.test.js`와 `src/main/app/utils.test.js`가 통과한다. 두 파일을 `brand/connection-points.json`에 더한다
- [X] T051 [US3] `src/main/app/initialize.ts:237`에서 `common/brandValues`의 `protocol.schemes`를 모두 등록하게 하고, `brand/src/packaging/builder.js`에 `protocols`(이름은 `브랜드 정의.protocol.name`, 스킴은 `브랜드 정의.protocol.schemes`)를 구현한다
  - 선행: T041, T048
  - 확인: T048의 스킴 단정과 기존 `src/main/app/initialize.test.js`가 통과한다
- [X] T052 [US3] `src/common/config/buildConfig.ts:44-45`의 `allowedProtocols`가 `../brandValues`의 스킴을 포함하게 한다. 사본은 상대 경로로 가져온다(research R13)
  - 선행: T048
  - 확인: `npm run check-build-config`가 종료 코드 0이고 `dist/common/config/buildConfig.js`가 지금과 같은 위치에 만들어진다. T048의 해당 단정이 통과한다. `brand/connection-points.json`에 더한다
- [X] T053 [US3] `brand/src/common/serverName.ts`를 구현하고 `src/app/serverHub.ts:401`의 비교가 이 함수를 쓰게 한다
  - 선행: T047
  - 확인: T047과 기존 `src/app/serverHub.test.js`가 통과한다. `brand/connection-points.json`에 더한다
- [X] T054 [US3] 유지 항목이 바뀌면 테스트가 실패하는지 실제로 확인한다(FR-013). `src/main/utils.ts:88`의 `Mattermost/`와 `src/common/constants.ts`의 쿠키 이름 하나를 임시로 바꿔서 `npm run test:unit -- brand/src/contracts/serverContracts.test.ts`가 실패하는 것을 본 뒤 되돌린다
  - 선행: T049, T050, T051, T052
  - 확인: 실패한 단정의 이름을 `specs/002-otalk-rebrand/verification.md`에 적는다. 되돌린 뒤 `git diff --stat`에 임시 변경이 남아 있지 않다

**Checkpoint**: 서버와의 약속이 테스트로 고정되었다. 서버에서의 직접 확인은 Phase 9에서 한다

---

## Phase 6: User Story 4 - 문구와 링크가 O'talk과 OKR Best를 가리킨다 (Priority: P3)

**Goal**: 모든 로캘의 문구에서 제품명이 O'talk으로 보이고, 링크와 요청이 Mattermost 소유의 주소로 가지 않는다(FR-014~FR-019)

**Independent Test**: 영어, 한국어, 다른 언어 하나로 화면을 열어 문구를 확인하고, 도움말 메뉴의 링크와 앱이 보내는 요청의 대상을 확인한다(quickstart.md 5절)

### Tests for User Story 4 ⚠️

- [X] T055 [P] [US4] 실패하는 테스트를 쓴다: `brand/src/common/brandMessages.test.ts`
  - 문구 처리 함수: 허용 목록의 키에서만 `브랜드 정의.messages.productToken`을 표시 이름으로 바꾼다. 허용 목록 밖의 키는 `Mattermost`가 있어도 건드리지 않는다. `brand/messages/<로캘>.json`의 문구가 있으면 통째로 바꾼다.
    로캘에 없는 허용 키는 영어 문구를 같은 순서로 처리해서 채운다. `{appName}` 같은 자리표시자는 그대로 둔다
  - 대상: data-model.md의 `브랜드 문구.키`(허용 목록에 없는 키가 `brand/messages/`에 있으면 실패한다), `브랜드 문구.값`(값에 `Mattermost`가 있으면 실패한다)
  - 통합: `i18n/i18n.ts`가 내보내는 모든 로캘에서 12개 키의 문구에 `Mattermost`가 없고 표시 이름이 있다. 영어의 `renderer.components.developerModeIndicator.tooltip`에 `an O'talk developer`가 있다(research R5)
- [X] T056 [P] [US4] 실패하는 테스트를 쓴다: `brand/src/contracts/urls.test.ts`
  - 대상 값: `src/common/constants.ts`와 `src/common/config/buildConfig.ts`가 내보내는 주소가 research R6의 표대로 `브랜드 정의.urls.*`와 같다. `enableUpdateNotifications`는 `브랜드 정의.features.updateNotifications`다.
    `브랜드 정의.urls.academy`·`urls.updateFeed`·`urls.macAppStoreUpdate`·`urls.windowsStoreUpdate`에 대응하는 값은 빈 문자열이다
  - 이 과제가 더하는 조건: 두 모듈이 내보내는 어떤 주소에도 `mattermost`가 든 호스트가 없다. `src/main/updateNotifier.ts`의 설치 파일 이름이 `브랜드 정의.packageName`으로 시작한다.
    `electron-builder.ts` 결과의 `mac.extendInfo`에 있는 권한 안내문에 `Mattermost`가 없고 `브랜드 정의.mac.usageDescriptions`와 같다

### Implementation for User Story 4

- [X] T057 [US4] `brand/src/common/brandMessages.ts`와 `brand/messages/en.json`을 만들고, `i18n/i18n.ts`의 `toMessages` 호출(`:85-87`)이 로캘 이름과 함께 문구 처리를 거치게 해서 T055를 통과시킨다. 카탈로그 파일과 코드의 메시지 정의는 고치지 않는다
  - 선행: T055
  - 확인: T055가 통과한다. `npm run i18n-extract:check`와 `npm run i18n-check`가 종료 코드 0이고 `git status --porcelain i18n`에 `i18n/i18n.ts`만 나온다. `brand/connection-points.json`에 더한다
- [X] T058 [US4] `src/common/constants.ts:46,52-57`의 주소와 `src/common/config/buildConfig.ts:33-42`의 주소와 업데이트 설정을 사본에서 읽게 한다. 두 파일은 사본을 상대 경로(`./brandValues`, `../brandValues`)로 가져온다(research R13)
  - 선행: T052, T056
  - 확인: T056의 주소 단정이 통과한다. `npm run check-build-config`가 종료 코드 0이다. `src/common/constants.ts`를 `brand/connection-points.json`에 더한다
- [X] T059 [P] [US4] `src/main/updateNotifier.ts:236`의 접두사를 `common/brandValues`의 `packageName`으로 바꾼다
  - 선행: T056
  - 확인: T056의 해당 단정과 기존 `src/main/updateNotifier.test.ts`가 통과한다. `brand/connection-points.json`에 더한다
- [X] T060 [US4] `brand/src/packaging/builder.js`에 macOS의 권한 안내문을 구현한다
  - 선행: T051, T056
  - 확인: T056의 해당 단정이 통과한다
- [X] T061 [US4] 값이 바뀌어 실패하는 원본 테스트를 고친다: `src/app/menus/appMenu/help.test.js:294,310`은 문제 신고 주소를 `common/constants`에서 읽게 하고, `e2e/specs/menu_bar/help_menu.test.ts:147`은 브랜드 정의의 주소를 쓰게 한다
  - 선행: T058
  - 확인: `npm run test:unit -- src/app/menus`가 통과한다. 종단 테스트는 T004와 같은 방법으로 실행하고, 실행하지 못하면 미검증으로 적는다. 두 파일을 `brand/connection-points.json`에 `kind: test`로 더한다
- [X] T062 [US4] 메뉴와 요청을 자동으로 확인할 수 있는 범위에서 확인한다. Academy 주소가 비어 있을 때와 업데이트 확인이 꺼져 있을 때 메뉴 항목이 나오지 않는다는 것과, 서버가 준 도움말 주소를 기본 링크보다 먼저 쓴다는 것(FR-018)을 단정하는 기존 테스트가 `src/app/menus/appMenu/help.test.js`에 있는지 보고, 없는 것은 `brand/src/contracts/urls.test.ts`에 메뉴 구성의 단정으로 더한다
  - 선행: T061
  - 확인: `npm run build-prod` 뒤에 `grep -rl "sentry.io" dist/index.js`의 결과로 오류 보고 주소가 비어 있는지 본다(빌드 환경 변수를 주지 않는다). 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다
- [X] T063 [US4] 화면의 문구를 확인하고 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다. `npm run build`와 `npm start`로 앱을 띄워 영어, 한국어, 독일어에서 환영 화면, 서버 추가 화면, 개발자 모드의 툴팁, 도움말 메뉴를 본다
  - 선행: T057, T058
  - 확인: 제품을 가리키는 말이 `O'talk`이고 아포스트로피가 깨지지 않는다. 개발 실행에서 제품명이 개발용 이름으로 보이는 문구는 명세의 가정대로 기록만 한다

**Checkpoint**: 문구와 주소가 브랜드 정의를 따른다

---

## Phase 7: User Story 5 - 관리자가 O'talk 전용 정책으로 앱을 관리한다 (Priority: P3)

**Goal**: 정책을 O'talk의 이름공간에서만 읽고, O'talk의 정책 템플릿을 배포물에 싣는다(FR-009)

**Independent Test**: Mattermost의 정책 키와 O'talk의 정책 키에 서로 다른 값을 넣고 O'talk이 자신의 값만 따르는지 확인한다(quickstart.md 7절)

### Tests for User Story 5 ⚠️

- [X] T064 [US5] 실패하는 테스트로 바꾼다: `src/common/config/policyConfigLoader.test.js:28,48,123,134,137`의 기대 경로를 `common/brandValues`의 `windows.policyRegistryPath`에서 읽게 하고, `SOFTWARE\Policies\Mattermost`를 읽는 호출이 없다는 경우를 더한다
  - 대상: data-model.md의 `브랜드 정의.windows.policyRegistryPath`
  - 확인: `npm run test:unit -- src/common/config/policyConfigLoader.test.js`가 실패한다. `brand/connection-points.json`에 `kind: test`로 더한다
- [X] T065 [P] [US5] 실패하는 테스트를 쓴다: `brand/src/contracts/policy.test.ts`
  - 대상: data-model.md의 `정책 템플릿.otalk.admx, en-US/otalk.adml`(키가 `브랜드 정의.windows.policyRegistryPath`와 같고, 정책의 이름과 값의 형식이 `resources/windows/gpo/mattermost.admx`와 같다),
    `정책 템플릿.mdm/example-managed-preferences.plist, mdm/README.md`(도메인이 `브랜드 정의.appId`이고 예시 주소에 Mattermost 소유의 호스트가 없다), `정책 템플릿.README.md`
  - 이 과제가 더하는 조건: `electron-builder.ts` 결과의 `win.extraFiles`가 `resources/windows/gpo`가 아니라 `brand/policy`의 Windows 템플릿을 `gpo`로 싣고, macOS 배포물에 MDM 예시가 들어간다

### Implementation for User Story 5

- [X] T066 [US5] `src/common/config/policyConfigLoader.ts:14`의 경로를 `common/brandValues`에서 읽게 해서 T064를 통과시킨다. macOS에서 정책 도메인이 앱의 bundle ID에서 정해지는지 같은 파일의 `cf-prefs` 호출부로 확인하고, 근거를 research.md의 R9에 한 줄로 더한다
  - 선행: T064
  - 확인: `npm run test:unit -- src/common/config`가 통과한다. `brand/connection-points.json`에 더한다
- [X] T067 [US5] `brand/policy/`의 파일(`otalk.admx`, `en-US/otalk.adml`, `mdm/example-managed-preferences.plist`, `mdm/README.md`, `README.md`)을 만들고 `brand/src/packaging/builder.js`가 이 파일들을 싣게 해서 T065를 통과시킨다. 원본의 `resources/windows/gpo/`와 `resources/mac/mdm/`는 고치지 않는다
  - 선행: T060, T065
  - 확인: `npm run test:unit -- brand/src/contracts/policy.test.ts`가 통과한다
- [X] T068 [P] [US5] `e2e/specs/policy/policy.test.ts:18-19`의 정책 경로를 브랜드 정의에서 읽게 한다
  - 선행: T066
  - 확인: T004와 같은 방법으로 실행하고, 실행하지 못하면 미검증으로 적는다. `brand/connection-points.json`에 `kind: test`로 더한다

**Checkpoint**: 정책 이름공간이 분리되었다. Windows에서의 직접 확인은 Phase 9에서 한다

---

## Phase 8: User Story 6 - 원본을 받아도 브랜드가 유지되고, 빠진 곳은 검사가 알려 준다 (Priority: P3)

**Goal**: 네 가지 브랜드 점검이 품질 게이트 안에서 동작하고, 고친 원본 파일의 기록이 네 곳에서 일치한다(FR-021, FR-023, FR-024)

**Independent Test**: 네 가지 위반을 일부러 넣고 `npm run test:unit -- brand/src`가 각각 실패하는지 확인한다

### Tests for User Story 6 ⚠️

- [X] T069 [P] [US6] 실패하는 테스트를 쓴다: `brand/src/audit/identifiers.test.ts`. (1) 브랜드 정의의 값(앱 식별자, 파일 이름, 패키지 이름, 정책 경로, 연락 메일 주소)이 직접 적힌 가짜 파일을 넣으면 점검 함수가 위치를 돌려준다. (2) 저장소의 추적 파일(`brand/`, `specs/`, `spec-docs/`, `src/common/brandValues.ts` 제외)에서는 위반이 0건이다
  - 대상: data-model.md의 `점검 허용 목록.identifierLiteralExceptions`(예외마다 이유가 있어야 한다)
- [X] T070 [P] [US6] 실패하는 테스트를 쓴다: `brand/src/audit/productName.test.ts`. (1) 허용 목록 밖의 키에 `Mattermost`가 든 가짜 문구를 넣으면 점검 함수가 그 키를 지목한다. (2) 문구 처리를 거친 영어와 한국어의 전체 문구에서는 위반이 0건이다
  - 대상: data-model.md의 `점검 허용 목록.retainedProductNameInMessages`(항목마다 이유가 있어야 한다)
  - 선행: T057
- [X] T071 [P] [US6] 실패하는 테스트를 쓴다: `brand/src/audit/assets.test.ts`에 원본과의 비교를 더한다. (1) `src/assets`의 모든 파일이 `brand/assets/manifest.json`의 대응 항목이나 제외 목록에 있다. (2) 두 목록 어디에도 없는 가짜 파일을 넣으면 점검 함수가 그 파일을 보고한다
  - 대상: data-model.md의 `점검 허용 목록.assetExclusions`
  - 선행: T033
- [X] T072 [P] [US6] 실패하는 테스트를 쓴다: `brand/src/audit/upstreamChanges.test.ts`. (1) `brand/connection-points.json`, `brand/UPSTREAM-CHANGES.md`, `spec-docs/workflow.md`의 "수정한 원본 소유 파일" 표가 같은 파일을 가리킨다. (2) 목록의 모든 파일이 `.specify/workflow.env`의 `UPSTREAM_PROTECTED_PATHS`에 걸린다.
  (3) 한 곳에서 파일을 뺀 가짜 입력에서는 점검 함수가 그 파일을 지목한다. (4) `upstream-master`가 있는 체크아웃에서는 `git diff --name-only upstream-master...HEAD` 가운데 원본에 있던 파일이 목록과 같다. 없으면 이 비교를 건너뛰고 건너뛴 사실을 출력한다
  - 대상: data-model.md의 `점검 허용 목록.unbrandedUpstreamFiles`
- [X] T073 [P] [US6] 실패하는 테스트를 쓴다: `brand/src/packaging/noUpstreamName.test.js`. `electron-builder.ts`의 결과에서 허용한 블록(`mas`, `masDev`, 서명 설정)과 원본의 경로 값(`resources/…`)을 뺀 모든 문자열 값에 `Mattermost`가 없는지, 웹팩 설정 결과의 HTML 제목에도 없는지 검사한다(research R14)

### Implementation for User Story 6

- [X] T074 [US6] `brand/src/audit/identifiers.ts`, `brand/src/audit/productName.ts`를 구현하고 `brand/src/audit/assets.ts`에 원본과의 비교를 더해서 T069~T071을 통과시킨다. 예외는 `brand/audit-allowlist.json`에 이유와 함께 적는다
  - 선행: T069, T070, T071
  - 확인: `npm run test:unit -- brand/src/audit`가 통과한다. 허용 목록의 항목마다 이유가 있다
- [X] T075 [US6] `brand/src/packaging/builder.js`에 남은 값(T073이 지목하는 값)을 정리하고, 고치지 않기로 한 값은 테스트의 허용 블록이나 `brand/audit-allowlist.json`의 `unbrandedUpstreamFiles`에 이유와 함께 둔다
  - 선행: T067, T073
  - 확인: `npm run test:unit -- brand/src/packaging`이 통과한다
- [X] T076 [US6] `brand/UPSTREAM-CHANGES.md`를 완성한다. `brand/connection-points.json`의 파일마다 변경 요지를 적고, 이 파일이 세 운영체제의 배포물에 `LICENSE.txt`, `NOTICE.txt`와 함께 들어가게 `brand/src/packaging/builder.js`를 고친다(FR-024). `brand/src/packaging/builder.test.js`에 그 단정을 더한다
  - 선행: T075
  - 확인: 단정이 먼저 실패하고 구현 뒤에 통과한다. 원본 파일 안에는 고지 줄을 더하지 않는다
- [X] T077 [US6] `spec-docs/workflow.md`의 "수정한 원본 소유 파일" 표에 연결 지점의 파일과 고친 원본 테스트를 더하고, `.specify/workflow.env`의 `UPSTREAM_PROTECTED_PATHS`에 빠져 있는 경로를 더한다(FR-023)
  - 선행: T076
  - 확인: `brand/src/audit/upstreamChanges.ts`를 구현해서 T072가 통과한다. `node .specify/scripts/check-workflow-wiring.mjs`, `node .specify/scripts/tests/workflow-env.test.mjs`, `node .specify/scripts/tests/upstream-sync.test.mjs`가 종료 코드 0이다
- [X] T078 [P] [US6] `brand/README.md`를 완성한다: 값을 바꾸는 방법과 사본을 다시 만드는 명령, 아이콘을 다시 만드는 방법, 문구 처리의 설명(번역 파일에는 Mattermost로 적혀 있고 화면에는 O'talk으로 보인다), 유지 항목, 원본을 받은 뒤 점검이 실패했을 때 할 일, 패키징 도구의 판이 올라 패치 파일의 이름이 바뀌었을 때 할 일
  - 선행: T074
- [X] T079 [US6] 네 점검이 실제 위반을 잡는지 확인한다(SC-008). 다음을 하나씩 넣고 `npm run test:unit -- brand/src`가 실패하는 것을 본 뒤 되돌린다: (1) `src/main/utils.ts`에 앱 식별자를 직접 적는다. (2) `i18n/en.json`에 `Mattermost`가 든 새 키를 임시로 더한다. (3) `src/assets`에 임시 PNG를 둔다. (4) `brand/UPSTREAM-CHANGES.md`에서 파일 하나를 지운다
  - 선행: T077
  - 확인: 위반마다 실패한 테스트의 이름과 메시지를 `specs/002-otalk-rebrand/verification.md`에 적는다. 끝난 뒤 `git status --short`에 임시 변경이 없다

**Checkpoint**: 모든 시나리오의 구현이 끝났다

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: 전체 검증, 리뷰, 기록, 마무리

- [X] T080 품질 게이트 5종과 구성 검사를 최신 코드에서 실행하고 T003의 기준선과 비교해서 `specs/002-otalk-rebrand/verification.md`에 적는다(quickstart.md 1절)
  - 확인: 모두 종료 코드 0이고 새 실패가 0개다. `i18n/en.json`이 바뀌지 않는다
- [X] T081 고치지 않기로 한 파일과 아이콘의 재현을 확인하고 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다(quickstart.md 2절과 3절)
  - 선행: T080
  - 확인: `git diff --stat upstream-master...HEAD -- package.json src/assets resources ':(glob)i18n/*.json'`의 출력이 비어 있다(SC-007). 아이콘을 다시 만든 뒤 `git status --porcelain brand/assets`가 비어 있다
- [X] T082 Linux 패키지를 만들어 내용을 확인하고 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다(quickstart.md 4절). `deb`와 `tar.gz`를 만들고, `rpm`, `appimage`, `flatpak`은 `npm run package:linux`로 시도한다
  - 선행: T080
  - 확인: 4절의 기대 결과를 항목별로 적는다. 도구가 없어서 만들지 못한 대상은 미검증으로 적는다(SC-009)
- [X] T083 Linux에서 `release/linux-unpacked`의 앱을 실행해서 표면과 나가는 요청을 확인하고 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다(quickstart.md 5절)
  - 선행: T082
  - 확인: 표면 점검표의 결과, `Otalk`으로 보이는 표면, Mattermost 소유의 주소로 간 요청의 수(0이어야 한다. SC-006)를 적는다
- [X] T084 OKR Best 서버에서 서버와의 약속을 확인하고 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다(quickstart.md 6절). 서버 계정이 필요하므로 담당자와 함께 하거나 담당자가 한다
  - 선행: T083
  - 확인: User-Agent, "앱에서 열기", `otalk://` 링크, 알림과 내려받기의 결과를 적는다(SC-005). 하지 못한 항목은 미검증으로 적는다
- [X] T085 CI(`.github/workflows/ci.yaml`)로 세 운영체제의 패키지를 만들고 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다. 작업 브랜치의 push와 `master`로의 PR 생성은 담당자의 승인을 받은 뒤에 한다
  - 선행: T080
  - 확인: `build-linux`, `build-windows`, `build-macos` 산출물의 파일 이름을 대상 9종과 대조한다(SC-009, FR-025). CI가 만들지 않는 대상은 T082의 결과와 합쳐서 적는다
- [ ] T086 Windows에서 `msi`를 설치해 확인하고 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다(quickstart.md 7절): 표면, 경로, Mattermost 공식 앱과의 공존(설치 순서를 바꿔서도), 정책 이름공간, "앱 및 기능"의 이름
  - 선행: T085
  - 확인: 7절의 표를 항목별로 적는다(SC-002, SC-003, SC-004). 확인할 환경이 없으면 미검증으로 적는다
- [ ] T087 macOS에서 `dmg`를 설치해 확인하고 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다(quickstart.md 8절). Mac이 없으면 이 절 전체를 미검증으로 적는다
  - 선행: T085
- [X] T088 `specs/002-otalk-rebrand/verification.md`를 완성한다: SC-001~SC-009의 결과, `Otalk`으로 보이는 표면의 목록, 미검증 목록, 과제별 실패·통과 증거, 받아들인 위험(`mattermost://` 링크를 어느 앱이 여는지는 운영체제가 정한다)
  - 선행: T081~T087
- [X] T089 `specs/002-otalk-rebrand/research.md`의 미검증 항목(macOS의 표시 이름, WiX와 아포스트로피, `WM_CLASS`, `rpm`과 `flatpak`)을 확인한 결과로 고치고, 구현이 계획과 달라진 곳이 있으면 `specs/002-otalk-rebrand/`의 plan.md와 data-model.md, contracts/에 반영한다
  - 선행: T088
- [X] T090 `requesting-code-review`로 전체 변경을 명세 준수와 코드 품질의 두 기준으로 검토하고, `receiving-code-review`로 지적을 확인해 반영한다. 리뷰의 범위와 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다
  - 선행: T088
  - 확인: Critical과 Important 문제가 남아 있지 않다. 독립 리뷰를 하지 못했으면 그 사실도 적는다. 반영한 뒤 T080을 다시 실행한다
- [X] T091 `verification-before-completion`으로 최신 검사 결과를 확인하고 `speckit-converge`로 명세와 구현을 비교한다. 남은 과제는 `specs/002-otalk-rebrand/tasks.md`에 더한다
  - 선행: T089, T090
  - 확인: 남은 과제가 있으면 구현, 리뷰, 검증으로 돌아간다
- [X] T092 `finishing-a-development-branch`로 브랜치를 마무리한다. 반영은 `--ff-only` 또는 rebase merge로만 하고, 병합과 push는 담당자가 정한다. 마무리의 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다
  - 선행: T091

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 선행 조건이 없다
- **Foundational (Phase 2)**: Setup 뒤에 한다. 모든 시나리오를 막는다
- **US1 (Phase 3)**: Foundational 뒤에 한다. 다른 시나리오에 의존하지 않는다
- **US2 (Phase 4)**: `brand/src/packaging/builder.js`의 이름 항목(T022) 뒤에 한다
- **US3 (Phase 5)**: `src/main/app/initialize.ts`와 `src/main/utils.ts`를 US2의 T041 뒤에 고친다. 그 밖의 과제는 Foundational 뒤에 시작할 수 있다
- **US4 (Phase 6)**: `src/common/config/buildConfig.ts`를 US3의 T052 뒤에 고친다. 문구 처리(T055, T057)는 Foundational 뒤에 시작할 수 있다
- **US5 (Phase 7)**: `brand/src/packaging/builder.js`를 US4의 T060 뒤에 고친다. 정책 경로(T064, T066)는 Foundational 뒤에 시작할 수 있다
- **US6 (Phase 8)**: 연결 지점이 모두 등록된 뒤에 끝낼 수 있다. 점검 함수의 테스트(T069~T073)는 표시한 선행 과제 뒤에 시작할 수 있다
- **Polish (Phase 9)**: 모든 시나리오 뒤에 한다

### 여러 과제가 함께 고치는 파일

같은 파일을 고치는 과제는 병렬로 하지 않고 아래 순서로 한다.

| 파일 | 과제의 순서 |
|---|---|
| `brand/src/packaging/builder.js` | T014 → T022 → T036 → T040 → T042 → T051 → T060 → T067 → T075 → T076 |
| `brand/src/packaging/builder.test.js` | T013 → T016 → T034 → T076 |
| `brand/src/packaging/webpackRenderer.js`와 그 테스트 | T018 → T024 → T035 → T037 |
| `brand/brand.json`과 `src/common/brandValues.ts` | T007 → T009 → T043. 값을 고칠 때마다 사본을 다시 만든다 |
| `brand/connection-points.json` | 원본 파일을 고치는 과제마다 항목을 더한다. 이 과제들은 서로 병렬로 하지 않는다 |
| `src/main/app/initialize.ts` | T041 → T051 |
| `src/main/utils.ts` | T041 → T049 |
| `src/common/config/buildConfig.ts` | T052 → T058 |
| `brand/src/audit/assets.test.ts` | T032 → T071 |
| `specs/002-otalk-rebrand/verification.md` | 기록하는 과제는 순서대로 쓴다 |

### 요구사항과 과제의 대응

| 요구사항 | 과제 |
|---|---|
| FR-001 표시 이름 | T015, T021, T023, T024, T028 |
| FR-002 설치 프로그램과 앱 목록의 이름, `Otalk`으로 보이는 표면의 기록 | T016, T022, T028, T029, T086, T087, T088 |
| FR-003 경로의 아포스트로피 | T015, T016, T020, T026, T082 |
| FR-004 아이콘과 로고 | T033, T036, T037, T038 |
| FR-005 Figma 원본과 재현 | T030~T033, T081 |
| FR-006 앱 식별자와 업그레이드 식별자 | T039~T042 |
| FR-007 공존 | T026, T039, T042, T086, T087 |
| FR-008 기존 설치본의 데이터를 읽지 않는다 | T044 |
| FR-009 정책 이름공간과 템플릿 | T064~T068 |
| FR-010 User-Agent | T045, T048, T049 |
| FR-011 두 스킴 | T046, T048, T050, T051, T052 |
| FR-012 쿠키, 플러그인 ID, 공개 API | T048 |
| FR-013 유지 항목의 자동 검사 | T048, T054 |
| FR-014 영어와 한국어 문구 | T055, T057, T063, T070 |
| FR-015 그 밖의 언어 | T055, T057 |
| FR-016 저작권자와 오픈소스 고지 | T016, T022, T076 |
| FR-017 Mattermost 소유의 주소로 요청을 보내지 않는다 | T056, T058, T062, T083 |
| FR-018 링크와 Academy 메뉴 | T056, T058, T061, T062 |
| FR-019 패키지 정보 | T016, T022 |
| FR-020 한 곳의 정의와 고치지 않는 파일 | T006~T009, T014, T081 |
| FR-021 브랜드 점검 | T069~T074, T077, T079 |
| FR-022 헤더 | T005 |
| FR-023 고친 원본 파일의 기록 | T077 |
| FR-024 변경 고지 파일 | T072, T076 |
| FR-025 패키지 9종 | T082, T085 |
| FR-026 서버의 기본 사이트 이름 | T047, T053 |

### Within Each User Story

- 테스트를 먼저 쓰고 실패를 확인한 뒤에 구현한다. 실패를 보지 않은 테스트는 구현 전 증거로 쓰지 않는다
- 원본 파일을 고친 과제는 그 파일 옆의 기존 테스트를 함께 실행한다
- 과제는 `확인`의 조건을 충족한 뒤에만 완료로 표시한다

### Parallel Opportunities

- Phase 2: T010은 T006~T009와 병렬로 할 수 있다
- US1: 테스트 여섯 개(T015~T020)는 파일이 모두 다르다. 구현에서는 T025, T026, T027이 서로 다른 원본 파일을 고치지만 `brand/connection-points.json`의 항목은 차례로 더한다
- US3: 테스트 네 개(T045~T048)
- US4: 테스트 두 개(T055, T056), 그리고 문구 처리(T057)와 주소(T058)의 구현은 파일이 다르다
- US6: 테스트 다섯 개(T069~T073)
- Foundational이 끝나면 US3의 순수 함수(T045~T047과 그 구현의 `brand/src/common/` 부분)와 US4의 문구 처리(T055, T057), US5의 정책 템플릿(T065의 템플릿 부분)은 US1과 병렬로 진행할 수 있다

---

## Parallel Example: User Story 1

```bash
# US1의 테스트를 함께 쓴다(파일이 모두 다르다):
Task: "T015 brand/src/main/bootstrap.test.ts"
Task: "T016 brand/src/packaging/builder.test.js의 이름 항목"
Task: "T017 brand/src/packaging/webpackMain.test.js"
Task: "T018 brand/src/packaging/webpackRenderer.test.js"
Task: "T019 brand/src/packaging/afterpack.test.js"
Task: "T020 brand/src/contracts/autoLaunch.test.ts"

# 아이콘 생성(T030~T033)은 이름 과제(T021~T027)와 파일이 겹치지 않으므로 함께 진행할 수 있다
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1과 Phase 2를 끝낸다
2. Phase 3(US1)을 끝낸다. T028에서 Linux 패키지로 이름을 먼저 확인하고, 이름이 기대한 곳에 들어가지 않으면 아이콘으로 넘어가기 전에 research R1을 다시 본다
3. **멈추고 확인한다**: 패키징한 앱이 O'talk의 이름과 아이콘으로 보이는지 본다
4. 이 시점의 앱은 Mattermost와 같은 식별자를 쓰므로 배포하지 않는다. 배포할 수 있는 최소 범위는 US1부터 US4까지다

### Incremental Delivery

1. US1: 이름과 아이콘
2. US2: 식별자의 분리. 이 뒤로는 Mattermost 공식 앱과 함께 설치할 수 있다
3. US3: 서버와의 약속. 이 뒤로는 OKR Best 서버에서 확인할 수 있다
4. US4: 문구와 주소. 이 뒤로는 Mattermost 소유의 주소로 요청이 가지 않는다
5. US5와 US6: 정책과 유지보수

### 실행 방식

- 서브에이전트를 쓸 수 있으면 `subagent-driven-development`로, 아니면 `executing-plans`로 실행한다. 실행 스킬에는 이 파일과 spec.md, plan.md, constitution, quickstart.md, 현재 과제 ID를 넘긴다
- 과제를 위임할 때는 과제의 설명과 `선행`, `확인`, 그리고 "여러 과제가 함께 고치는 파일" 표를 함께 넘긴다
- 커밋은 담당자가 구현을 맡길 때 정한 범위에 따른다. 커밋할 때는 포크 소유의 파일(`brand/`)과 원본 파일의 연결 지점을 나눠서, 원본 동기화 때 연결 지점의 변경만 골라 볼 수 있게 한다

---

## Notes

- 과제가 예상과 다르게 실패하면 `systematic-debugging`으로 재현, 원인 가설, 최소 확인, 수정의 순서를 따른다
- 구현 중에 새 요구나 설계의 변경이 드러나면 구현을 멈추고 spec.md, plan.md, 이 파일을 먼저 고친다
- 담당자의 승인이 필요한 과제는 T001(커밋), T029와 T085(push와 PR), T084와 T086, T087(서버 계정과 다른 운영체제에서의 확인), T092(병합)다. 승인을 받지 못한 과제는 미검증으로 적고 통과로 쓰지 않는다
- 줄 번호는 기준 커밋의 값이다. 원본을 받아 줄이 밀렸으면 research.md의 해당 절에 적힌 내용으로 위치를 찾는다
- 구현하면서 과제의 설명과 다르게 한 곳이 있다. bootstrap이 고정하는 경로(T015, T021), `.ico`와 `.icns`를 만드는 방법(T033), `desktopName`의 값(T040, T043), 한국어 브랜드 문구(T057), 변경 고지에 넣는 파일(T076)이다.
  이유와 근거는 [verification.md](verification.md)의 "결정 기록"과 [research.md](research.md)의 "구현에서 확인"에 있다
- 2026-12-31에 담당자가 승인한 결정은 두 가지다. 문구는 번역 파일을 고치지 않고 한 지점에서 처리한다(T055, T057). `O'talk`도 서버의 기본 사이트 이름으로 본다(T047, T053)


## 검증 과제 (삭제하지 않는다)

- 실행 입력: 태스크 ID, 선행 의존, 변경 파일, 완료 조건과 검증 명령을 적는다. Superpowers 실행 스킬은 이 tasks.md를 정본으로 사용한다.
- 작업 격리: 구현 코드 수정 전에 worktree를 준비·확인하고 같은 기능의 spec·plan·tasks가 있는지 확인한다.
- 코드 리뷰: 명세 준수·코드 품질을 검토하고 Critical·Important 문제를 해결한다. 독립 리뷰를 못 하면 그 한계를 기록한다.
- 품질 게이트: 변경 범위에 맞는 검사와 운영 문서(spec-docs/workflow.md)의 품질 게이트를 실행하고, 기준선 대비 새 실패가 0개인지 기록한다.
- 종단 검증: quickstart.md를 실제로 실행하고 결과를 verification.md에 기록한다.
- SC 검증: spec.md의 SC-###마다 측정·확인 결과를 남긴다.
- 동작 테스트에는 구현 전 실패와 구현 후 통과를 연결한다. 문서·번역만 바꾸면 해당 없음과 이유를 기록한다.
- 브랜치 마무리: 최신 검증과 converge 뒤에 진행한다. 남은 과제가 있으면 구현·리뷰·검증으로 돌아간다.
- 원본 관련 변경이면 원본 SHA와 cherry-pick·adapt·exclude·spec·건너뜀·기준선 판정을 남긴다.

이 기능에서 위 항목에 대응하는 과제는 다음과 같다.

| 항목 | 과제 |
|---|---|
| 작업 격리 | T001 |
| 기준선 | T003, T004 |
| 구현 전 실패와 구현 후 통과의 연결 | 시나리오마다 "Tests" 절의 과제와 그 선행 관계. 증거는 T002가 만든 표에 적는다 |
| 코드 리뷰 | T090 |
| 품질 게이트 | T080 |
| 종단 검증 | T081~T087 |
| SC 검증 | T088. SC-001은 T070과 T063, SC-002는 T083·T086·T087, SC-003은 T016·T082·T086, SC-004는 T086·T087, SC-005는 T084, SC-006은 T083, SC-007은 T081, SC-008은 T079·T080, SC-009는 T082·T085 |
| 명세와의 비교 | T091 |
| 브랜치 마무리 | T092 |
| 원본 관련 변경 | 이 기능은 원본 커밋을 받지 않는다. 기준이 되는 원본은 `79e97729`이며, 고친 원본 파일의 기록은 T076과 T077이 맡는다 |

## Phase 10: Convergence

- [ ] T093 Mac에서 `CI_MAC_ZIP_ONLY`를 설정하지 않고 `npm run package:mac`을 실행해 `dmg`를 만들고, 파일 이름과 설치 화면의 배경, 볼륨 이름을 `specs/002-otalk-rebrand/verification.md`에 적는다(quickstart.md 8절). Mac이 없으면 미검증으로 적는다 per FR-025, SC-009, US1/AC1 (partial)
- [ ] T094 `flatpak`과 `flatpak-builder`가 있는 Linux에서 `npm run package:linux:arch-x64 -- flatpak --x64 --publish=never`를 실행하고, 산출물의 파일 이름과 앱 ID(`com.okrbest.otalk.Desktop`)를 `specs/002-otalk-rebrand/verification.md`에 적는다 per FR-025, SC-009, FR-006 (partial)
- [ ] T095 헝가리어를 아는 사람이 `brand/messages/hu.json`의 아홉 문구를 검토하고 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다. 검토할 사람이 없거나 문구가 틀렸으면 그 파일의 문구를 영어 문구로 바꾼다 per Edge Cases(다른 언어의 문법), FR-015 (contradicts)

## Phase 11: 앱 식별자 변경 (담당자 결정 2027-01-01)

**Goal**: 앱 식별자를 `com.okrbest.otalk.Desktop`으로 바꾼다(FR-006). `mattermost://` 스킴의 등록은 그대로 둔다(FR-011)

**Independent Test**: `npm run test:unit -- brand/src`가 통과하고, 패키징한 Linux 앱의 실행 파일·desktop 항목·창의 `WM_CLASS`가 새 식별자다

- [X] T096 담당자의 두 결정을 명세 쪽 산출물에 반영한다: `specs/002-otalk-rebrand/spec.md`(Clarifications, FR-006, Edge Cases), `spec-docs/otalk-rebrand-strategy.md`, `specs/002-otalk-rebrand/data-model.md`, `specs/002-otalk-rebrand/contracts/os-identity.md`, `specs/002-otalk-rebrand/quickstart.md`, `specs/002-otalk-rebrand/research.md`
- [X] T097 실패하는 테스트를 쓴다: `brand/src/common/brand.test.ts`에서 앱 식별자의 기대값을 `com.okrbest.otalk.Desktop`으로 바꾸고, 식별자가 소문자 `.desktop`으로 끝나지 않으며 모바일 앱의 식별자와 다르다는 단정을 더한다(data-model.md의 `브랜드 정의.appId`)
  - 선행: T096
  - 확인: 값을 바꾸기 전에 이 테스트가 실패한다
- [X] T098 `brand/brand.json`의 `appId`와 `linux.startupWMClass`를 바꾸고 `node brand/tools/sync-brand-values.mjs`로 사본을 다시 만든다. 손으로 쓴 사본(`brand/assets/linux/create_desktop_file.sh`, `brand/assets/linux/README.md`, `brand/policy/README.md`, `brand/policy/mdm/README.md`)을 맞춘다
  - 선행: T097
  - 확인: T097과 `npm run test:unit -- brand/src`가 통과한다. 저장소에 예전 식별자가 남은 곳은 명세 문서의 이력과 측정 기록뿐이다
- [X] T099 Linux 패키지를 다시 만들어 실행 파일과 desktop 파일의 이름, desktop 항목의 `StartupWMClass`, 실행 중인 창의 `WM_CLASS`, 자동 시작 파일의 이름을 확인하고 결과를 `specs/002-otalk-rebrand/verification.md`와 `specs/002-otalk-rebrand/research.md`(R10)에 적는다. `WM_CLASS`가 `linux.startupWMClass`와 다르면 잰 값으로 맞춘다
  - 선행: T098
- [X] T100 품질 게이트를 다시 실행하고, 변경을 `requesting-code-review`로 검토받아 지적을 반영한 뒤 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다
  - 선행: T099

## Phase 12: 앱 아이콘의 모서리 (담당자 결정 2027-01-01)

**Goal**: Windows와 Linux의 앱 아이콘을 모서리가 둥근 판으로 바꾼다(FR-004). macOS의 아이콘과 같은 모서리 비율을 쓴다

**Independent Test**: `npm run test:unit -- brand/src/audit`가 통과하고, 다시 만든 아이콘의 네 모서리가 투명하다

- [X] T101 담당자의 결정을 명세 쪽 산출물에 반영한다: `specs/002-otalk-rebrand/spec.md`(Clarifications, FR-004), `spec-docs/otalk-rebrand-strategy.md`(10절), `specs/002-otalk-rebrand/research.md`(R4)
- [X] T102 실패하는 테스트를 쓴다: `brand/src/audit/iconShape.ts`와 `brand/src/audit/iconShape.test.ts`. 생성 목록에서 앱 아이콘 규칙(`app-icon`, `app-icon-with-spacing`, `app-icon-macos`)의 파일을 읽어, 모든 크기에서 판의 네 모서리가 투명한지 검사한다
  - 선행: T101
  - 확인: 지금의 `icon.ico`, `linux/app_icon.png`, `appicon_48.png`, `appicon_with_spacing_32.png`에서 실패한다
- [X] T103 `brand/tools/generate-icons.mjs`의 `app-icon`과 `app-icon-with-spacing` 규칙을 모서리가 둥근 판으로 바꾸고 `node brand/tools/generate-icons.mjs`로 아이콘을 다시 만든다
  - 선행: T102
  - 확인: T102가 통과하고 `node brand/tools/generate-icons.mjs --check`가 종료 코드 0이다. 바뀐 파일은 네 개뿐이고, 다시 만든 아이콘을 그림으로 확인한다
- [X] T104 Linux 패키지를 다시 만들어 패키지 안의 아이콘이 새 파일인지 확인하고, 품질 게이트와 리뷰의 결과를 `specs/002-otalk-rebrand/verification.md`에 적는다
  - 선행: T103
