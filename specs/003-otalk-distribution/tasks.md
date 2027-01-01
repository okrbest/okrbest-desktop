---

description: "O'talk 서명과 배포(단계 2)의 실행 과제"
---

# Tasks: O'talk 서명과 배포 (단계 2)

**Input**: Design documents from `/specs/003-otalk-distribution/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: 포함한다. 구현 규율(`.specify/implementation-discipline.md`)에 따라 동작을 바꾸는 과제는 실패하는 테스트를 먼저 쓰고, 실패를 확인한 뒤에 구현한다.
워크플로 파일을 고치는 과제는 자동화 목록의 상태를 먼저 바꿔서 자동화 점검이 실패하는 것을 확인하고 파일을 고친다. 문서만 바꾸는 과제에는 관련 검사만 실행한다.

**Organization**: 과제를 두 부분으로 나눴다. A부(Phase 1~7)는 저장소 밖의 준비물 없이 끝낼 수 있고, B부(Phase 8~15)는 담당자가 준비물을 마련하고 값을 알려 준 뒤에 진행한다.
각 부분 안에서는 사용자 시나리오별로 묶었다. US2(경고 없는 설치)는 구현이 US1의 서명 설정과 같고 확인에 서명된 산출물이 필요해서, 과제가 모두 B부에 있다.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 병렬로 할 수 있다(파일이 서로 다르고, 끝나지 않은 과제에 의존하지 않는다)
- **[Story]**: 과제가 속한 사용자 시나리오(US1~US5)
- 설명에는 고치는 파일의 경로를 적는다. 줄 번호는 기준 커밋 `3d076d55`의 값이며 근거는 research.md의 해당 절에 있다
- 과제 아래의 `선행`은 먼저 끝나야 하는 과제, `확인`은 완료 조건과 검증 명령이다
- `담당: 담당자`는 담당자가 저장소 밖에서 하는 일이다. 에이전트는 이 과제를 대신하지 않고, 끝났는지만 확인한다
- `준비물: 준비 X`는 그 준비가 끝나야 시작할 수 있는 과제다. 준비의 내용은 아래 "준비물의 묶음"에 있다
- `승인`은 push, PR, 태그, 병합, GitHub 설정의 변경처럼 담당자의 승인을 받고 하는 행동이다
- 데이터 모델의 필드는 `data-model.md`의 `엔티티.필드`로 가리킨다. 엔티티 이름은 그 문서의 절이다:
  브랜드 정의(1절), 자동화 목록(2절), 릴리스(3절), 배포 저장소와 최신 버전 안내(4절), 저장소 설정(5절), 서명 점검(6절), 저장소 밖의 운영 대상(7절)

## 준비물의 묶음

담당자가 저장소 밖에서 마련하는 것이다. 방법은 [준비 안내](../../spec-docs/otalk-distribution-setup.md)와 [종단 테스트 인프라 준비 안내](../../spec-docs/otalk-e2e-infra-setup.md)에 있다.
비밀 값은 에이전트에게 알려 주지 않고 GitHub에 직접 등록한다. "알려 줄 값"은 모두 비밀이 아닌 값이다.

| 묶음 | 내용 | 안내 | 준비하는 과제 | 알려 줄 값 | 기다리는 과제 |
|---|---|---|---|---|---|
| 준비 A | 릴리스: Azure 서명, Apple의 직접 배포용 서명과 공증, 배포 저장소, 릴리스 알림 채널, 저장소의 보호 설정 | 준비 안내 2~6절 | T053~T057 | Azure의 계정 이름·프로파일 이름·서비스 주소·게시자 이름, Apple의 팀 식별자 | T067~T074 |
| 준비 B | Mac App Store: 앱 등록, 스토어용 인증서와 프로파일 | 준비 안내 8절 | T059 | App Store의 앱 번호 | T075, T076 |
| 준비 C | 나이틀리: 시험용 저장소와 키, 나이틀리 알림 채널 | 준비 안내 9절 | T060 | 없음(버킷 이름은 저장소 변수로 등록한다) | T077 |
| 준비 D | 종단 테스트의 값: 결과 수집 서비스의 공개 주소, 복제한 올리기 액션의 저장소와 커밋 | 인프라 안내 A, "알려 줄 값" | T061 | 그 두 가지 | T078, T079 |
| 준비 E | 결과 수집 서비스의 운영, 종단 테스트의 라벨과 비밀 값 | 인프라 안내 A, B | T062 | 없음 | T080 |
| 준비 F | 서버를 만드는 체계와 봇, 봇으로 가는 웹훅 | 인프라 안내 D, E, F | T063 | 없음 | T081 |
| 준비 G | AI의 키와 Claude GitHub 앱, 재정의 명령의 토큰 | 준비 안내 11-1, 11-2 | T064 | 없음 | T082, T085 |
| 준비 H | O'talk 문서 저장소의 확정 | 준비 안내 11-3 | T065 | 문서 저장소의 이름과 폴더 구조 | T083~T085 |
| 준비 I | Snyk의 계정과 토큰 | 준비 안내 11-4 | T066 | 없음 | T086 |
| 준비 J | 확인에 쓸 컴퓨터: Windows(x64, arm64), Mac(x64, arm64), Linux. O'talk을 설치한 적이 없어야 한다 | quickstart.md 5절 | 없음 | 없음 | T070~T072, T074, T076 |

## Path Conventions

- 포크 소유의 새 파일은 `brand/` 아래에 둔다. 예외는 GitHub가 읽는 자리에 두는 `.github/workflows/otalk-release-preflight.yml`과 문서(`spec-docs/`)다
- 원본 파일은 값이 적힌 줄과 호출 블록만 고친다. 비밀 값의 이름이 있는 줄은 건드리지 않는다(research R1)
- 원본 파일을 고치는 과제는 같은 과제 안에서 기록 네 곳을 함께 고친다: `brand/connection-points.json`(`file`, `summary`, `marker`, `kind`), `brand/UPSTREAM-CHANGES.md`의 표,
  `spec-docs/workflow.md`의 "수정한 원본 소유 파일" 표, `.specify/workflow.env`의 `UPSTREAM_PROTECTED_PATHS`(이미 패턴에 걸리면 그대로 둔다).
  단계 1의 점검(`brand/src/audit/upstreamChanges.ts`)이 네 곳을 비교하므로 하나라도 빠지면 `npm run check`가 실패한다
- `brand/automation.json`의 상태는 그 시점의 파일 상태를 적는다. 아직 고치지 않은 파일은 `waiting`으로 두고, 파일을 고치는 과제가 상태를 바꾼다.
  상태를 먼저 바꿔서 자동화 점검이 그 파일의 줄을 지목하며 실패하는 것을 보고(RED), 파일을 고쳐서 통과시킨다(GREEN)
- 워크플로가 실행하는 스크립트는 `brand/src/ci/`에 CommonJS로 두고 Node.js의 기본 모듈만 쓴다. 판정하는 함수와 명령줄 진입점을 나눠서 함수를 Jest로 테스트한다
- `package.json`, `package-lock.json`, `electron-builder.ts`, `src/assets/**`, `i18n/*.json`, `resources/**`, `src/`의 원본 파일, 원본 소스의 저작권 헤더는 고치지 않는다.
  `src/` 아래에서 바뀌는 파일은 생성 명령으로 다시 만드는 `src/common/brandValues.ts` 하나다
- 저장소가 공개되어 있다. 계정과 버킷의 실제 이름, 시험 서버의 주소, 비밀 값을 문서와 커밋, 워크플로에 적지 않는다

---

# A부: 준비물 없이 끝내는 과제

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 격리 환경과 기준선을 준비하고, 작업 중에 자동화가 잘못 실행되지 않게 한다

- [X] T001 명세 산출물이 `003-otalk-distribution`에 커밋되어 있는지 확인하고(`3d076d55`와 `specs/003-otalk-distribution/tasks.md`를 담은 커밋), `using-git-worktrees`로 격리 환경을 준비하거나 기존 작업 공간을 확인한 뒤 `npm ci`를 실행한다
  - 확인: `git status --short`가 비어 있다. 커밋은 담당자의 요청에 따른다. worktree가 `.worktrees/` 아래에 있는 동안에는 검사를 worktree 안에서 실행한다(plan.md의 "프로젝트 검토")
- [X] T002 `specs/003-otalk-distribution/verification.md`의 뼈대를 만든다: 요청 분류, 기준선, 과제별 실패·통과 증거의 표, 준비물 묶음(준비 A~J)의 상태 표, SC-001~SC-011의 표, research.md의 "확인 필요" 항목과 확인 결과의 표, 미검증 목록, 리뷰 기록
  - 선행: T001
- [X] T003 quickstart.md 1절의 명령 아홉 개를 시작 커밋에서 실행해서 기준선을 `specs/003-otalk-distribution/verification.md`에 적는다
  - 선행: T002
  - 확인: 명령마다 종료 코드, Jest의 묶음 수와 테스트 수를 적는다. `master`(`bfa39833`)의 값은 116개 묶음, 2550개 테스트다
- [X] T004 대기인 워크플로 열두 개를 GitHub에서 끈다: `.github/workflows/`의 `nightly-builds.yaml`, `e2e-pr-trigger.yml`, `e2e-functional.yml`, `e2e-functional-template.yml`, `e2e-label-cleanup.yml`, `e2e-tests-rerun.yml`, `cmt-provisioner.yml`, `compatibility-matrix-testing.yml`, `pr-test-analysis.yml`, `pr-test-analysis-override.yml`, `docs-impact-review.yml`, `snyk-sbom.yml`
  - 담당: 담당자. 담당자가 승인하면 에이전트가 `gh workflow disable <파일>`로 대신 실행한다(준비 안내 1절)
  - 이유: 이 브랜치의 push와 PR(T025, T052)보다 먼저 꺼야 한다. T038이 `pr-test-analysis.yml`의 실행 조건을 이 저장소로 바꾸면 PR마다 실행이 시작되고, `e2e-pr-trigger.yml`은 PR에 라벨을 붙이고 오지 않는 실행을 기다린다
  - 확인: `gh workflow list --all`에서 열두 개가 꺼진 상태다. 결과를 `specs/003-otalk-distribution/verification.md`에 적는다
- [X] T005 [P] `.eslintrc.json`에서 `brand/src/packaging/**/*.js`에 `import/no-commonjs`와 `no-console`을 끄는 기존 재정의의 `files`에 `brand/src/ci/**/*.js`를 더한다. 기본 규칙과 다른 재정의는 바꾸지 않는다
  - 주의: 이 파일은 단계 1에서 이미 연결 지점으로 기록되어 있다. 새 항목을 더하지 않고 `brand/UPSTREAM-CHANGES.md`와 `spec-docs/workflow.md`의 설명에 `brand/src/ci/`를 더한다
  - 확인: `require`와 `console.log`를 쓴 임시 파일을 `brand/src/ci/`에 두고 `npx eslint <파일>`이 통과하는지 본 뒤 임시 파일을 지운다. `npm run lint:js-quiet`가 종료 코드 0이다

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 모든 시나리오가 쓰는 브랜드 정의의 `distribution` 항목, 자동화 점검, 자동화 목록을 만든다(plan.md의 구현 순서 0)

**⚠️ CRITICAL**: 이 단계가 끝나기 전에는 어떤 시나리오도 시작하지 않는다

- [X] T006 [P] 실패하는 테스트를 쓴다: `brand/src/common/brand.test.ts`에 `distribution`의 규칙을 더한다
  - 대상 필드: data-model.md의 `브랜드 정의.distribution.windows.signing.accountName`, `브랜드 정의.distribution.windows.signing.certificateProfileName`, `브랜드 정의.distribution.windows.signing.endpoint`,
    `브랜드 정의.distribution.windows.signing.publisherName`, `브랜드 정의.distribution.apple.teamId`, `브랜드 정의.distribution.notifications.username`, `브랜드 정의.distribution.notifications.iconUrl`,
    `브랜드 정의.distribution.e2e.reportsUrl`, `브랜드 정의.distribution.docs.repository`, 그리고 같은 절의 "검증 규칙" 가운데 브랜드 정의만으로 확인할 수 있는 두 가지(Windows 서명 값 네 개의 묶음, 팀 식별자가 원본의 것과 다름)
  - 이 과제가 좁히는 조건: `distribution.notifications.iconUrl`의 "OKR Best 소유의 주소"는 이 저장소의 공개 파일 주소(`https://raw.githubusercontent.com/okrbest/okrbest-desktop/`으로 시작한다)이거나 호스트가 `okr.best`, `okrbest.com`으로 끝나는 주소로 본다
  - 주의: `features.updateNotifications`와 `urls`의 단정은 이 과제에서 바꾸지 않는다(T026)
  - 확인: `npx jest brand/src/common/brand.test.ts`가 `distribution`이 없다는 이유로 실패한다
- [X] T007 `brand/brand.json`에 `distribution`을 더하고 `node brand/tools/sync-brand-values.mjs`로 `src/common/brandValues.ts`를 다시 만들어 T006을 통과시킨다
  - 내용: Windows 서명 값 네 개, `distribution.apple.teamId`, `distribution.e2e.reportsUrl`, `distribution.docs.repository`는 빈 문자열로 둔다. `distribution.notifications.username`은 `OtalkRelease`(원본의 `MattermostRelease`에 대응한다),
    `distribution.notifications.iconUrl`은 `https://raw.githubusercontent.com/okrbest/okrbest-desktop/master/brand/assets/linux/app_icon.png`다(research R10)
  - 선행: T006
  - 확인: `npx jest brand/src/common/brand.test.ts brand/src/contracts/brandValuesSync.test.ts`가 통과하고 `node brand/tools/sync-brand-values.mjs --check`가 종료 코드 0이다
- [X] T008 [P] 실패하는 테스트를 쓴다: `brand/src/audit/automation.test.ts`가 자동화 점검의 함수를 시험용 입력으로 검사한다
  - 대상: contracts/automation-inventory.md의 "점검의 규칙" 1~11, "금지하는 값", "허용하는 공개 액션"
  - 대상 필드: data-model.md의 `자동화 목록.workflows[].file`, `workflows[].name`, `workflows[].owner`, `workflows[].state`, `workflows[].stateWhenReady`, `workflows[].purpose`, `workflows[].dependedOn`, `workflows[].replacement`,
    `workflows[].prerequisites`, `workflows[].enabledOnGitHub`, `workflows[].requiresSigning`, `workflows[].allowedLiterals`, `자동화 목록.scripts[].file`, `scripts[].state`, `scripts[].stateWhenReady`, `scripts[].replacement`,
    `자동화 목록.secrets[].name`, `secrets[].scope`, `secrets[].purpose`, `secrets[].source`, `secrets[].format`, `secrets[].rotation`, `secrets[].requiredBy`, `자동화 목록.variables[]`의 네 필드, `자동화 목록.protections[].name`, `protections[].expected`, `protections[].level`,
    `자동화 목록.labels[]`의 세 필드, `자동화 목록.externalServices[]`의 다섯 필드, `자동화 목록.allowedActions[]`, `자동화 목록.forbiddenPatterns[]`, 그리고 `브랜드 정의`의 검증 규칙 가운데 상태와 값을 함께 보는 것(값이 비어 있으면 `waiting`)
  - 실패 경로(quickstart.md 2절): 시험용 워크플로 글자에 `releases.mattermost.com`이 있을 때, Mattermost의 올리기 액션을 부를 때, 목록에 없는 파일이 있을 때, 결과 수집 서비스의 주소가 비어 있는데 종단 테스트의 상태가 `active`나 `adapted`일 때 그 파일과 줄을 지목한다
  - 이 과제가 더하는 조건: `secrets.GITHUB_TOKEN`은 GitHub가 주는 값이므로 규칙 5에서 뺀다. 점검은 YAML을 해석하지 않고 줄 단위로 읽는다(research R14). 저장소 안의 액션(`.github/actions/e2e-triage/action.yml`)은 그것을 쓰는 워크플로의 상태를 따른다
  - 확인: `npx jest brand/src/audit/automation.test.ts`가 모듈이 없다는 이유로 실패한다
- [X] T009 `brand/src/audit/automation.ts`를 만들어 T008을 통과시킨다. 파일을 읽는 함수를 인자로 받는 순수 함수로 쓰고, 문제마다 파일과 줄, 어긴 규칙을 돌려준다(단계 1의 `brand/src/audit/connectionPoints.ts`와 같은 모양)
  - 선행: T008
  - 확인: `npx jest brand/src/audit/automation.test.ts`가 통과한다
- [X] T010 실패하는 테스트를 쓴다: `brand/src/audit/automation.test.ts`에 실제 저장소의 검사를 더한다. `brand/automation.json`, `.github/workflows/`의 모든 파일, `.github/actions/e2e-triage/action.yml`, 목록의 스크립트, `brand/brand.json`, `brand/connection-points.json`을 읽어서 문제가 0건이어야 한다
  - 선행: T007, T009
  - 확인: `brand/automation.json`이 없어서 실패한다
- [X] T011 `brand/automation.json`을 만들어 T010을 통과시킨다. 내용은 contracts/automation-inventory.md와 contracts/repository-settings.md의 표에서 옮기고, 구조는 data-model.md 2절을 따른다
  - 내용: 지금 있는 워크플로 27개, 스크립트와 저장소 안의 액션 8개, 비밀 값 27개와 등록하지 않는 이름 4개(`requiredBy: ["unregistered"]`), 저장소 변수 6개, 보호 설정, 라벨 5개, 저장소 밖의 서비스 3개, 허용하는 공개 액션, 금지하는 값
  - 상태: 계약 문서의 표와 같게 적되, 아직 고치지 않은 파일(`release.yaml`, `release-mas.yaml`, `nightly-builds.yaml`, `nightly-main.yml`, `nightly-rainforest.yml`, `e2e/utils/cmt-channel-notify.js`)은 `waiting`과 `stateWhenReady: "adapted"`로 둔다("Path Conventions" 참조).
    `scripts/release.sh`는 동작 중인 `run-release-script.yml`이 호출하므로 T024 전까지 `active`로 둔다.
    `requiresSigning`은 `release`, `release-mas`, `nightly-builds`, `nightly-main`, `nightly-rainforest`에만 `true`다(research R5)
  - 선행: T010
  - 확인: `npx jest brand/src/audit/automation.test.ts`가 통과한다. 점검이 계약 문서에 없는 이름이나 값을 지목하면 계약 문서를 먼저 고치고 그 사실을 `specs/003-otalk-distribution/verification.md`에 적는다

**Checkpoint**: 브랜드 정의와 자동화 목록, 점검이 있다. `npm run check`가 통과한다

---

## Phase 3: User Story 1 - 버전 태그 하나로 서명된 릴리스가 만들어진다 (Priority: P1) 🎯 MVP

**Goal**: 버전 태그를 올리면 사전 점검을 거쳐 OKR Best의 값으로 서명하고 올리는 릴리스 자동화를 저장소 안에서 완성한다(plan.md의 구현 순서 1)

**Independent Test**: 이 단계의 Jest 테스트와 자동화 점검이 통과한다. 실제 릴리스의 확인은 준비 A가 끝난 뒤 Phase 9에서 한다

### Tests for User Story 1 ⚠️

> 테스트를 먼저 쓰고 실패를 확인한다

- [X] T012 [P] [US1] 실패하는 테스트를 쓴다: `brand/src/packaging/builder.test.js`에 서명 절의 검사를 더한다(research R4의 표)
  - 대상 필드: data-model.md의 `브랜드 정의.distribution.windows.signing.accountName`, `.certificateProfileName`, `.endpoint`, `.publisherName`이 `win.azureSignOptions`의 어느 항목으로 가는지
  - 경우: (1) `AZURE_CLIENT_ID`가 없으면 `win.azureSignOptions`가 없다. (2) `AZURE_CLIENT_ID`가 있고 브랜드 값이 채워져 있으면 그 값이 들어간다. (3) `AZURE_CLIENT_ID`가 있는데 브랜드 값이 비어 있으면 비어 있는 항목의 이름을 알리며 실패한다.
    (4) 어느 경우에도 결과에 원본의 서명 값(`mattermost-desktop-app`, `DesktopAppCodeSigning`, `Mattermost, Inc.`)이 없다. (5) `beforePack`이 함수이고, 서명 점검을 먼저 실행한 뒤 원본의 `scripts/beforepack.js`를 호출한다
  - 확인: `npx jest brand/src/packaging/builder.test.js`에서 새 검사가 실패한다
- [X] T013 [P] [US1] 실패하는 테스트를 쓴다: `brand/src/packaging/signingGuard.test.js`가 서명 점검의 함수를 검사한다
  - 대상: data-model.md의 `서명 점검`의 입력 여섯 가지와 결과(없는 항목의 이름 목록), research R5의 표(`win32`, `darwin`, `mas`, `linux`)
  - 경우: "서명 필요"가 아닌 워크플로(`build-for-pr`, `ci`)와 워크플로 이름이 없는 로컬 빌드는 언제나 통과한다. `release`에서 Azure의 값이 하나 빠지면 그 이름을 돌려준다. `darwin`에서 키 파일이 비어 있으면 그 이름을 돌려준다.
    `mas`에서 팀 식별자나 스토어 주소가 비어 있으면 그 이름을 돌려준다. `linux`는 언제나 통과한다. 결과에 값은 들어가지 않는다
  - 확인: 모듈이 없어서 실패한다
- [X] T014 [P] [US1] 실패하는 테스트를 쓴다: `brand/src/ci/preflight.test.js`가 사전 점검의 판정 함수를 검사한다(research R3)
  - 대상: data-model.md의 `릴리스`의 버전, 채널, 브랜치, 태그와 그 절의 규칙, `자동화 목록.secrets[].requiredBy`(직접 배포용은 `release`, 스토어용은 `mas`)
  - 경우: 태그와 버전이 다르다. 스토어용 호출에서 `-mas.<번호>`를 뗀 이름이 버전과 같으면 통과한다. 태그의 커밋이 `release-*` 브랜치에 없다. 필요한 비밀 값의 이름이 빠졌다. 브랜드 정의의 서명 값이 비어 있다.
    직접 배포용 호출에서 그 버전의 폴더가 이미 있다(스토어용 호출은 폴더를 보지 않는다). 모두 맞으면 통과한다
  - 이 과제가 더하는 조건: 문제의 설명에는 이름만 있고 값은 없다
  - 확인: 모듈이 없어서 실패한다
- [X] T015 [P] [US1] 실패하는 테스트를 쓴다: `brand/src/ci/releaseNotes.test.js`가 릴리스 안내문의 생성기를 검사한다
  - 대상: contracts/distribution-layout.md의 "릴리스 안내문"과 "설치 파일의 이름"
  - 경우: 링크가 실제로 넘겨받은 파일마다 `<기준 주소>/<버전>/<파일 이름>`이다. 체크섬은 넘겨받은 파일에서 계산한 SHA-256이다. 변경 기록의 주소가 `urls.changelog`다. 결과에 `mattermost`가 든 주소가 없다. 없는 형식의 파일은 링크를 만들지 않는다
  - 확인: 모듈이 없어서 실패한다
- [X] T016 [P] [US1] 실패하는 테스트를 쓴다: `brand/src/ci/releasePost.test.js`가 릴리스 알림 글의 생성기를 검사한다(research R9)
  - 경우: 이전 태그가 없어도 실패하지 않는다. 릴리스 페이지의 링크가 브랜드 정의의 `repository`를 가리킨다. 커밋 제목의 PR 번호와 티켓 번호는 글자로 두고, Mattermost의 이슈 관리 주소(`mattermost.atlassian.net`)와 `mattermost/desktop`의 링크를 만들지 않는다
  - 확인: 모듈이 없어서 실패한다

### Implementation for User Story 1

- [X] T017 [US1] `brand/src/packaging/signingGuard.js`를 만들어 T013을 통과시킨다. "서명 필요"인 이름은 `brand/automation.json`의 `requiresSigning`에서 읽는다
  - 선행: T011, T013
  - 확인: `npx jest brand/src/packaging/signingGuard.test.js`가 통과한다
- [X] T018 [US1] `brand/src/packaging/builder.js`에 `signing` 절을 더하고 `beforePack`을 감싸서 T012를 통과시킨다. `applyBrand`의 절 목록에 `signing`을 넣는다. `electron-builder.ts`는 고치지 않는다(research R4, R5)
  - 선행: T012, T017
  - 확인: `npx jest brand/src/packaging`이 통과한다. 서명 값 없이 `npm run package:linux:arch-x64 -- tar.gz --x64 --publish=never`가 지금과 같이 끝난다(빌드 산출물이 필요하면 `npm run build-prod`를 먼저 실행한다)
- [X] T019 [P] [US1] `brand/src/ci/preflight.js`를 만들어 T014를 통과시킨다. 판정 함수와 명령줄 진입점을 나눈다. 진입점은 환경 변수(태그, 호출의 종류, 비밀 값마다 등록 여부를 나타내는 참·거짓)와 `git`, `aws`의 결과를 모아 판정 함수에 넘기고, 문제가 있으면 이름을 출력하고 종료 코드 1로 끝난다
  - 선행: T011, T014
  - 확인: `npx jest brand/src/ci/preflight.test.js`가 통과한다
- [X] T020 [P] [US1] `brand/src/ci/releaseNotes.js`를 만들어 T015를 통과시킨다. 기준 주소와 패키지 이름은 `brand/brand.json`에서 읽는다
  - 선행: T015
  - 확인: `npx jest brand/src/ci/releaseNotes.test.js`가 통과한다
- [X] T021 [P] [US1] `brand/src/ci/releasePost.js`를 만들어 T016을 통과시킨다
  - 선행: T016
  - 확인: `npx jest brand/src/ci/releasePost.test.js`가 통과한다
- [X] T022 [US1] `.github/workflows/otalk-release-preflight.yml`을 새로 만들고 `brand/automation.json`에 더한다(`owner: "fork"`, `state: "active"`). `workflow_call`로 호출하고 입력값으로 호출의 종류(직접 배포용, 스토어용)를 받는다(research R3)
  - 내용: 작업 하나. `id-token: write`와 `contents: read`. 비밀 값마다 등록 여부만 환경 변수로 넘기고 값은 넘기지 않는다. 직접 배포용 호출에서만 배포 저장소의 역할을 받아 폴더를 확인한다. `node brand/src/ci/preflight.js`를 실행한다
  - 실패 확인: (1) `brand/src/ci/preflight.test.js`에 "워크플로가 넘기는 이름의 목록이 자동화 목록의 `requiredBy`와 같다"는 검사를 먼저 더한다. 워크플로 파일이 없어서 실패한다.
    (2) 파일을 만들면 T010의 검사가 "목록에 없는 파일"로 실패한다. 목록에 더해서 통과시킨다
  - 선행: T019
  - 확인: `npx jest brand/src/audit/automation.test.ts brand/src/ci/preflight.test.js`가 통과한다
- [X] T023 [US1] `.github/workflows/release.yaml`을 연결한다(contracts/automation-inventory.md의 "원본 파일에 넣는 변경")
  - 실패 확인: `brand/automation.json`에서 이 파일의 상태를 `adapted`로 바꾸면 자동화 점검이 보낸 이 이름과 아이콘의 네 줄(33~34행, 252~253행), 대체된 스크립트의 호출 두 줄(226행, 245행)을 지목하며 실패한다
  - 내용: (1) 맨 앞에 `otalk-release-preflight.yml`을 호출하는 작업을 두고 `begin-notification`이 그 작업을 기다리게 한다. (2) 보낸 이 이름과 아이콘의 네 줄을 `distribution.notifications.username`과 `distribution.notifications.iconUrl`의 값으로 바꾼다.
    (3) `github-release` 작업의 토큰(223행)을 실행의 기본 토큰으로 바꾸고 그 작업에 `permissions: contents: write`를 준다(research R8). (4) 안내문과 알림 글의 호출을 `node brand/src/ci/releaseNotes.js`와 `node brand/src/ci/releasePost.js`로 바꾼다
  - 기록: 네 곳. 연결 지점의 `marker`는 `otalk-release-preflight.yml`이다
  - 선행: T020, T021, T022
  - 확인: `npx jest brand/src/audit`가 통과한다. 비밀 값의 이름이 있는 줄이 바뀌지 않았는지 `git diff`로 본다
- [X] T024 [US1] `scripts/release.sh`에서 원격을 찾는 패턴(42행)을 OKR Best의 것으로 바꾼다(research R8). `brand/automation.json`의 상태를 `adapted`로 바꾸고 기록 네 곳을 고친다
  - 실패 확인: `brand/src/audit/automation.test.ts`의 실제 저장소 검사에 "릴리스 스크립트가 브랜드 정의의 `repository`가 속한 조직의 원격을 찾는다"는 검사를 먼저 더한다
  - 선행: T023
  - 확인: `bash -n scripts/release.sh`가 종료 코드 0이다. `npx jest brand/src/audit`가 통과한다
- [X] T025 [US1] 작업 브랜치를 origin에 올리고 초안 PR을 열어서, GitHub가 고친 워크플로 파일을 읽는지와 PR의 검사가 비밀 값 없이 통과하는지 확인한다(plan.md의 구현 순서, research R16)
  - 승인: push와 PR 생성. 승인을 받지 못하면 이 확인을 T052로 미루고 그 사실을 적는다
  - 선행: T004, T024
  - 확인: 실행 목록에 "workflow file issue"로 실패한 실행이 없다. 결과를 `specs/003-otalk-distribution/verification.md`에 적는다

**Checkpoint**: 릴리스 자동화가 저장소 안에서 완성되었다. 서명 값이 없는 동안 릴리스를 실행하면 사전 점검이 없는 항목을 알리며 멈춘다

---

## Phase 4: User Story 3 - 이전 버전의 앱이 새 버전을 알려 준다 (Priority: P2)

**Goal**: 업데이트 알림을 OKR Best의 배포 주소로 켠다(plan.md의 구현 순서 2)

**Independent Test**: 업데이트 주소의 계약 테스트가 통과한다. 실제 알림의 확인은 Phase 10에서 한다

### Tests for User Story 3 ⚠️

- [X] T026 [US3] 꺼짐을 단정한 테스트 세 곳을 켜짐으로 바꾸고 실패를 확인한다: `brand/src/common/brand.test.ts`, `brand/src/contracts/urls.test.ts`, `brand/src/contracts/helpMenu.test.ts`(research R7)
  - 대상 필드: data-model.md의 `브랜드 정의.features.updateNotifications`, `브랜드 정의.urls.updateFeed`, `브랜드 정의.urls.linuxRelease`, `브랜드 정의.urls.macAppStoreUpdate`(이 과제에서는 빈 값을 허용한다)
  - 선행: T007
  - 확인: `npx jest brand/src/common/brand.test.ts brand/src/contracts/urls.test.ts brand/src/contracts/helpMenu.test.ts`에서 바꾼 검사가 실패한다
- [X] T027 [P] [US3] 실패하는 테스트를 쓴다: `brand/src/contracts/updateFeed.test.ts`가 업데이트 주소의 계약을 검사한다
  - 대상: contracts/distribution-layout.md의 "기준 주소", "앱이 보내는 요청과 여는 주소". 앱이 만드는 주소는 `src/main/updateNotifier.ts`의 실제 코드로 만든다
  - 경우: 기준 주소가 `https://`로 시작하고 끝에 `/`가 없으며 `mattermost`를 담지 않는다. 안내 파일의 이름이 버전의 모양에 따라 `latest.txt`와 `<채널>.txt`로 갈린다. Windows와 macOS의 내려받기 주소가 아키텍처마다 표와 같다.
    Linux는 `urls.linuxUpdate`와 `<urls.linuxRelease>/v<버전>`을 쓴다. 스토어용 앱은 `urls.macAppStoreUpdate`를 쓴다
  - 확인: 기준 주소가 비어 있어서 실패한다

### Implementation for User Story 3

- [X] T028 [US3] `brand/brand.json`의 값 세 개(`features.updateNotifications`, `urls.updateFeed`, `urls.linuxRelease`)를 data-model.md 1절의 표대로 바꾸고 `src/common/brandValues.ts`를 다시 만든다. `src/`의 다른 파일은 고치지 않는다
  - 선행: T026, T027
  - 확인: T026과 T027의 검사가 통과한다. `npm run test:unit`에서 `src/main/updateNotifier`와 `src/common/config`의 기존 테스트가 통과한다

**Checkpoint**: 패키징한 앱이 OKR Best의 주소에서 업데이트를 확인한다. 안내 파일이 없는 동안에는 알림이 뜨지 않는다

---

## Phase 5: User Story 4 - Mac App Store에서 설치한다 (Priority: P3)

**Goal**: 스토어용 빌드가 OKR Best의 팀과 O'talk의 식별자로 서명되게 한다(plan.md의 구현 순서 3). 값은 비워 둔다

**Independent Test**: 권한 파일의 변환 결과에 원본의 팀 식별자가 0건이다. 실제 올리기의 확인은 Phase 11에서 한다

### Tests for User Story 4 ⚠️

- [X] T029 [P] [US4] 실패하는 테스트를 쓴다: `brand/src/packaging/masEntitlements.test.js`가 권한 파일의 변환 함수를 검사한다(research R6)
  - 대상 필드: data-model.md의 `브랜드 정의.distribution.apple.teamId`. 입력은 실제 `resources/mac/entitlements.mas.plist`다
  - 경우: 세 항목(`com.apple.security.application-groups`, `com.apple.application-identifier`, `com.apple.developer.team-identifier`)이 브랜드 값으로 바뀐다. 결과에 원본의 팀 식별자와 `Mattermost`가 0건이다. 그 밖의 항목은 그대로다.
    바꾼 뒤에도 원본의 값이 남는 입력에서는 실패한다. 팀 식별자가 비어 있으면 실패한다
  - 확인: 모듈이 없어서 실패한다
- [X] T030 [US4] 실패하는 테스트를 쓴다: `brand/src/packaging/builder.test.js`에 스토어용 설정의 검사를 더한다
  - 경우: `mas.entitlements`가 `release/brand/entitlements.mas.plist`를 가리킨다(`dist/`는 통째로 앱에 들어가므로 쓰지 않는다). 감싼 `beforePack`이 스토어용 대상에서 그 파일을 쓴다. 다른 대상에서는 쓰지 않는다
  - 선행: T018
  - 확인: 새 검사가 실패한다

### Implementation for User Story 4

- [X] T031 [US4] `brand/src/packaging/masEntitlements.js`를 만들어 T029를 통과시킨다. `resources/mac/entitlements.mas.plist`는 고치지 않는다
  - 선행: T029
  - 확인: `npx jest brand/src/packaging/masEntitlements.test.js`가 통과한다. `git status --short resources`가 비어 있다
- [X] T032 [US4] `brand/src/packaging/builder.js`의 `signing` 절과 감싼 `beforePack`에 스토어용 권한 파일의 경로와 변환을 더해서 T030을 통과시킨다
  - 선행: T030, T031
  - 확인: `npx jest brand/src/packaging`이 통과한다
- [X] T033 [US4] `.github/workflows/release-mas.yaml`을 연결한다: `otalk-release-preflight.yml`을 스토어용으로 호출하는 작업을 더하고, 기존 작업 `mac-app-store-preflight`가 그 작업을 기다리게 한다. 새 작업의 이름은 기존 작업과 구분되게 짓는다
  - 실패 확인: `brand/automation.json`에서 이 파일의 상태를 `adapted`로 바꾸면 자동화 점검이 규칙 7(연결 지점 목록에 없다)로 실패한다
  - 기록: 네 곳
  - 선행: T022, T032
  - 확인: `npx jest brand/src/audit`가 통과한다

**Checkpoint**: 스토어용 빌드는 팀 식별자와 스토어 주소가 비어 있는 동안 사전 점검과 서명 점검에서 멈춘다

---

## Phase 6: User Story 5 - 원본의 자동화가 OKR Best의 인프라로 동작하고, 바깥에서 건드릴 수 없다 (Priority: P3)

**Goal**: 나이틀리와 값을 기다리지 않는 연결을 끝내고, 저장소 설정의 점검과 유지보수자용 문서를 만든다(plan.md의 구현 순서 4~6)

**Independent Test**: 자동화 점검이 통과하고, 워크플로 28개가 모두 목록에 있으며, 유지보수자용 문서의 이름이 자동화 목록과 같다

### 나이틀리

- [X] T034 [US5] `.github/workflows/nightly-main.yml`의 링크 세 줄(250, 252, 254행)을 `urls.updateFeed`의 주소로 바꾼다(research R10)
  - 실패 확인: `brand/automation.json`에서 상태를 `adapted`로 바꾸면 자동화 점검이 `releases.mattermost.com`의 세 줄을 지목하며 실패한다
  - 기록: 네 곳
  - 선행: T028
  - 확인: `npx jest brand/src/audit`가 통과한다
- [X] T035 [US5] `.github/workflows/nightly-rainforest.yml`의 시험용 저장소 줄(149행)을 저장소 변수 `OTALK_DAILY_BUILDS_BUCKET`으로 바꾸고 `--acl public-read`를 뺀다(research R11)
  - 실패 확인: 상태를 `adapted`로 바꾸면 자동화 점검이 `mattermost-desktop-daily-builds`를 지목하며 실패한다
  - 기록: 네 곳
  - 선행: T034
  - 확인: `npx jest brand/src/audit`가 통과한다
- [X] T036 [US5] `.github/workflows/nightly-builds.yaml`에 맨 위의 `permissions`(`contents: write`, `id-token: write`)를 더하고 태그 작성자 두 줄(21~22행)을 GitHub Actions 봇의 이름과 주소로 바꾼다(research R10, R11)
  - 실패 확인: 상태를 `adapted`로 바꾸면 자동화 점검이 `@mattermost.com`을 지목하며 실패한다
  - 내용: `brand/automation.json`에서 `enabledOnGitHub`는 `false`로 둔다. T077에서 확인한 뒤에 켠다
  - 기록: 네 곳
  - 선행: T035(호출되는 두 워크플로가 먼저 `adapted`여야 규칙 6을 어기지 않는다)
  - 확인: `npx jest brand/src/audit`가 통과한다

### 값을 기다리지 않는 연결

- [X] T037 [US5] 실패하는 테스트를 쓴다: `brand/src/audit/automation.test.ts`의 실제 저장소 검사에 quickstart.md 2절의 "저장소 이름과 아이콘" 행을 더한다
  - 경우: `pr-test-analysis.yml`, `pr-test-analysis-override.yml`, `compatibility-matrix-testing.yml`에 `mattermost/desktop`이 대상으로 남아 있지 않다. `e2e/utils/cmt-channel-notify.js`의 아이콘이 `distribution.notifications.iconUrl`과 같다(규칙 8).
    대기이면서 먼저 고친 파일이 연결 지점 목록에 있다(규칙 7)
  - 선행: T011
  - 확인: 네 파일을 지목하며 실패한다
- [X] T038 [US5] `.github/workflows/pr-test-analysis.yml`(38, 43행)과 `.github/workflows/pr-test-analysis-override.yml`(20, 28행)의 저장소 이름을 `github.repository`로 바꾼다(research R13). `brand/automation.json`의 상태는 T011이 적은 대로(`waiting`, 준비된 뒤 `adapted`) 둔다
  - 기록: 두 파일 모두 네 곳
  - 선행: T004, T037
  - 확인: T037의 검사에서 두 파일이 빠진다
- [X] T039 [US5] `.github/workflows/compatibility-matrix-testing.yml`에서 커밋 상태를 쓸 저장소(136행)를 `${{ github.repository }}`로 바꾼다(research R12). `brand/automation.json`의 상태는 `waiting`으로 그대로 둔다
  - 기록: 네 곳
  - 선행: T038
  - 확인: T037의 검사에서 이 파일이 빠진다
- [X] T040 [US5] `e2e/utils/cmt-channel-notify.js`의 알림 아이콘(964행 부근)을 `distribution.notifications.iconUrl`의 값으로 바꾼다(FR-030). `brand/automation.json`의 상태를 `adapted`로 바꾼다.
  보고서에 저장소 이름이 없을 때 쓰는 기본값 `mattermost/desktop`도 이 저장소로 바꾼다: 같은 파일의 세 곳과 `e2e/utils/cmt-triage-verdict.js`의 한 곳(구현에서 찾았다)
  - 기록: 네 곳. `.specify/workflow.env`의 `UPSTREAM_PROTECTED_PATHS`에 `e2e/utils/cmt-channel-notify.js`가 걸리는 패턴을 더한다
  - 선행: T039
  - 확인: `npx jest brand/src/audit`와 `npm run test:ci-utils`가 통과한다

### 저장소 설정의 점검과 문서

- [X] T041 [P] [US5] 실패하는 테스트를 쓴다: `brand/src/ci/checkRepoSettings.test.js`가 저장소 설정을 비교하는 함수를 검사한다(research R14의 2)
  - 대상: data-model.md의 `저장소 설정`, `자동화 목록.secrets[].name`과 `secrets[].requiredBy`, `자동화 목록.variables[]`, `자동화 목록.labels[]`, `자동화 목록.protections[].expected`와 `protections[].level`, `자동화 목록.workflows[].enabledOnGitHub`. 기대하는 상태는 contracts/repository-settings.md다
  - 경우: 항목마다 "맞음", "없음", "다름", "확인하지 못함(권한)" 가운데 하나를 돌려준다. 릴리스에 필수인 항목이 모두 "맞음"인지를 따로 돌려준다. 출력에 비밀 값과 웹훅의 주소가 없다
  - 확인: 모듈이 없어서 실패한다
- [X] T042 [US5] `brand/src/ci/checkRepoSettings.js`를 만들어 T041을 통과시킨다. 진입점은 `gh`로 비밀 값과 변수의 이름, 라벨, 규칙, Actions의 권한 설정, 워크플로의 상태, 쓰기 권한자의 수, 자체 러너, 웹훅의 유무를 읽는다. 값은 읽지 않는다
  - 선행: T011, T041
  - 확인: `npx jest brand/src/ci/checkRepoSettings.test.js`가 통과한다. 로컬에서 `node brand/src/ci/checkRepoSettings.js`를 실행했을 때 권한이 없는 항목은 "확인하지 못함"으로 나오고 종료 코드와 출력에 값이 없다
- [X] T043 [P] [US5] 실패하는 테스트를 쓴다: `brand/src/contracts/releaseRunbook.test.ts`가 `spec-docs/otalk-release-runbook.md`의 표와 `brand/automation.json`을 비교한다(research R15)
  - 경우: 자동화 목록의 비밀 값과 변수, 라벨의 이름이 모두 문서에 있다. 문서의 표에 자동화 목록에 없는 이름이 없다. 대기인 워크플로마다 준비물과 켜는 방법이 문서에 있다
  - 확인: 문서가 없어서 실패한다
- [X] T044 [US5] `spec-docs/otalk-release-runbook.md`를 써서 T043을 통과시킨다(FR-024, FR-027, FR-031, FR-033)
  - 내용: 릴리스 절차(릴리스 브랜치, 릴리스 스크립트, 태그, 확인, 게시, 최신 버전 안내의 갱신), 비밀 값과 변수의 표(이름, 용도, 만드는 곳, 형식, 갱신 주기), 자동화의 상태와 켜는 방법, 갱신 달력, 보호 설정과 쓰기 권한의 범위,
    "이 설정으로 막지 못하는 것", 원본의 태그를 받지 않는 설정(research R8), 올리기 액션의 `uses:` 줄이 충돌했을 때 복제본을 맞추는 절차(research R12), `ci.yaml`의 Windows 캐시에 대한 주의(research R17)
  - 선행: T043
  - 확인: `npx jest brand/src/contracts/releaseRunbook.test.ts`가 통과한다. 문서에 계정과 버킷의 실제 이름, 시험 서버의 주소가 없다
- [X] T045 [P] [US5] `spec-docs/workflow.md`에 릴리스 브랜치(`release-X.Y`)의 규칙을 적고(research R8, plan.md의 Complexity Tracking), `brand/README.md`에 `brand/automation.json`과 `brand/src/ci/`, 자동화 점검을 설명하는 절을 더한다
  - 확인: `node .specify/scripts/check-workflow-wiring.mjs`가 종료 코드 0이다
- [X] T046 [US5] 준비 안내 두 개(`spec-docs/otalk-distribution-setup.md`, `spec-docs/otalk-e2e-infra-setup.md`)와 `specs/003-otalk-distribution/contracts/`의 내용이 구현과 같은지 대조해서 다른 곳을 고친다(명령의 이름, 꺼 두는 워크플로의 목록, 보낸 이 이름)
  - 선행: T042, T044
  - 확인: 문서의 상대 링크가 모두 열리고, 문서에 적힌 명령이 저장소에 있는 파일을 가리킨다

**Checkpoint**: 값을 기다리지 않는 작업이 모두 끝났다. 연결 지점은 36개다(25개에 열한 개를 더했다)

---

## Phase 7: 저장소 안의 검증과 반영

**Purpose**: A부를 검증하고 `master`에 반영한다. 준비물이 없는 동안 반영해도 실행되는 자동화가 없다(research R16)

- [X] T047 quickstart.md 1절과 2절을 최신 코드에서 실행하고 T003의 기준선과 비교해서 `specs/003-otalk-distribution/verification.md`에 적는다. `npm run package:linux-tar`로 서명 값 없는 패키징도 확인한다(FR-003, FR-021)
  - 선행: T011~T046
  - 확인: 모두 종료 코드 0이고 새 실패가 0개다. Jest의 묶음과 테스트가 기준선보다 늘었다(SC-010)
- [X] T048 고치지 않기로 한 파일과 자동화 목록의 합계를 확인해서 `specs/003-otalk-distribution/verification.md`에 적는다
  - 선행: T047
  - 확인: `git diff --stat master...HEAD -- package.json package-lock.json electron-builder.ts src/assets resources ':(glob)i18n/*.json'`의 출력이 비어 있다. `git diff --stat master...HEAD -- src`에는 `src/common/brandValues.ts`만 있다.
    `brand/automation.json`의 상태가 contracts/automation-inventory.md의 합계(워크플로 28개: 동작 9, 고쳐서 동작 5, 대기 14)와 같고 연결 지점이 36개다
- [X] T049 `specs/003-otalk-distribution/verification.md`에 SC-001~SC-011의 중간 결과를 적는다. 준비물이 필요한 항목은 미검증으로 적고, 어느 준비를 기다리는지와 확인할 과제를 함께 적는다
  - 선행: T048
- [X] T050 `requesting-code-review`로 A부의 변경 전체를 명세 준수와 코드 품질의 두 기준으로 검토하고, `receiving-code-review`로 지적을 확인해 반영한다
  - 리뷰에 따로 묻는 것(plan.md의 "프로젝트 검토"): 비밀 값이 외부 PR에 전달되는 경로가 있는가. 배포 저장소의 권한을 작업 브랜치에서 받을 수 있는가. 자동화의 결과나 요청이 Mattermost의 서버로 가는 경로가 남아 있는가. 사전 점검과 스크립트가 비밀 값을 출력하는 경로가 있는가
  - 선행: T049
  - 확인: Critical과 Important 문제가 남아 있지 않다. 독립 리뷰를 하지 못했으면 그 사실을 적는다. 반영한 뒤 T047을 다시 실행한다
- [X] T051 `verification-before-completion`으로 최신 검사 결과를 확인하고 `speckit-converge`로 A부의 범위를 명세와 비교한다. 남은 과제는 이 파일에 더한다
  - 선행: T050
- [X] T052 `finishing-a-development-branch`로 A부를 마무리한다. PR에서 세 운영체제의 검사가 비밀 값 없이 통과하는지 확인하고(FR-021, US5의 3번), 반영은 `--ff-only` 또는 rebase merge로만 한다
  - 승인: push, PR, 병합
  - 선행: T004, T051
  - 확인: PR의 검사 결과와 반영한 커밋을 `specs/003-otalk-distribution/verification.md`에 적는다. 반영한 뒤 `gh run list`에 대기인 워크플로의 새 실행이 없다(FR-031)

**Checkpoint**: 저장소 안의 작업이 `master`에 있다. 이 뒤의 과제는 담당자의 준비에 맞춰 진행한다

---

# B부: 담당자의 준비물이 있어야 하는 과제

## Phase 8: 담당자의 준비 (저장소 밖)

**Purpose**: 자동화가 쓸 계정과 값, 인프라를 마련한다. 모두 담당자가 하는 일이고 A부와 함께 시작할 수 있다. 시간이 오래 걸리는 T053(Azure의 신원 확인)과 T063(종단 테스트의 인프라)을 먼저 시작한다

- [ ] T053 [P] 준비 A: Azure에서 회사 신원 확인을 받고 서명 계정과 인증서 프로파일, 서명 역할만 가진 앱 등록을 만든다. 비밀 값 세 개(`MM_DESKTOP_MSI_INSTALLER_AZURE_*`)를 GitHub에 등록한다
  - 담당: 담당자. 안내: `spec-docs/otalk-distribution-setup.md` 2절
  - 알려 줄 값: 계정 이름, 인증서 프로파일 이름, 서비스 주소, 게시자 이름
- [ ] T054 [P] 준비 A: GitHub 저장소의 보호 설정을 한다: 쓰기 권한의 범위, `v*` 태그의 규칙, `master`와 `release-*` 브랜치의 규칙, 외부 PR의 실행 승인, 워크플로의 기본 권한, 푸시 보호(권장)
  - 담당: 담당자. 안내: `spec-docs/otalk-distribution-setup.md` 3절. 기대하는 상태는 `specs/003-otalk-distribution/contracts/repository-settings.md`의 "보호 설정"이다
- [ ] T055 [P] 준비 A: Apple에서 앱 식별자 `com.okrbest.otalk.Desktop`을 등록하고 직접 배포용 인증서와 프로파일, App Store Connect의 API 키를 만든다. 비밀 값 여섯 개(`MM_DESKTOP_MAC_INSTALLER_*` 세 개, `MM_DESKTOP_MAC_APP_STORE_MACOS_API_*` 세 개)를 등록한다
  - 담당: 담당자. 안내: `spec-docs/otalk-distribution-setup.md` 4절
  - 알려 줄 값: 팀 식별자
- [ ] T056 [P] 준비 A: AWS에 배포 저장소와 공개 주소 `releases.okrbest.com`, GitHub의 신원을 받는 공급자, `master`와 `v*` 태그로 제한한 역할을 만든다. 비밀 값 두 개(`MM_DESKTOP_RELEASE_AWS_ROLE_TO_ASSUME`, `MM_DESKTOP_RELEASE_BUCKET`)를 등록한다
  - 담당: 담당자. 안내: `spec-docs/otalk-distribution-setup.md` 5절
- [ ] T057 [P] 준비 A: O'talk 서버에 릴리스 알림 채널의 수신 웹훅을 만들어 `MM_DESKTOP_RELEASE_WEBHOOK_URL`로 등록하고, 라벨 `Build Apps for PR`을 만든다
  - 담당: 담당자. 안내: `spec-docs/otalk-distribution-setup.md` 6절
- [ ] T058 [P] 선택: 릴리스 스크립트를 GitHub에서 실행하려면 토큰 `MATTERMOST_BUILD_GH_TOKEN`과 저장소 변수 `UNIFIED_CI_USERNAME`, `UNIFIED_CI_EMAIL`을 등록한다. 없으면 담당자가 로컬에서 `scripts/release.sh`를 실행한다
  - 담당: 담당자. 안내: `spec-docs/otalk-distribution-setup.md` 12절
- [ ] T059 [P] 준비 B: App Store Connect에 앱을 등록하고 스토어용 인증서 두 개와 프로파일을 만든다. 비밀 값 세 개(`MM_DESKTOP_MAC_APP_STORE_CSC_LINK`, `MM_DESKTOP_MAC_APP_STORE_CSC_KEY_PASSWORD`, `MM_DESKTOP_MAC_APP_STORE_MAS_PROFILE`)를 등록한다
  - 담당: 담당자. 안내: `spec-docs/otalk-distribution-setup.md` 8절
  - 선행: T055
  - 알려 줄 값: App Store의 앱 번호
- [ ] T060 [P] 준비 C: 시험용 저장소와 그 버킷에만 쓸 수 있는 키를 만들어 비밀 값 두 개(`MM_DESKTOP_DAILY_AWS_*`)와 저장소 변수 `OTALK_DAILY_BUILDS_BUCKET`을 등록한다. 나이틀리 알림 채널의 웹훅을 `MM_DESKTOP_NIGHTLY_WEBHOOK_URL`로 등록한다
  - 담당: 담당자. 안내: `spec-docs/otalk-distribution-setup.md` 9절
- [ ] T061 [P] 준비 D: 결과 수집 서비스의 공개 주소를 정하고, 조직에 결과 수집 서비스 저장소의 공개 복제본을 만들어 올리기 액션의 주소를 바꾸고 다시 빌드한다
  - 담당: 담당자. 안내: `spec-docs/otalk-e2e-infra-setup.md`의 "A. 결과 수집 서비스"
  - 알려 줄 값: 결과 수집 서비스의 공개 주소, 복제한 저장소의 이름과 커밋. 서버를 세우기 전에 주소만 정해도 T078을 시작할 수 있다
- [ ] T062 준비 E: 결과 수집 서비스를 세우고 이 저장소의 토큰만 받는 올리기 정책을 둔다. 종단 테스트의 라벨 세 개와 비밀 값 여섯 개, 저장소 변수 `E2E_TRIAGE_MODE`를 등록한다
  - 담당: 담당자. 안내: `spec-docs/otalk-e2e-infra-setup.md`의 A, B
  - 선행: T061
- [ ] T063 [P] 준비 F: 서버를 만드는 체계(클러스터, 프로비저너, 공유 데이터베이스, 시험 서버의 도메인)와 봇을 세우고, 봇으로 가는 저장소 웹훅을 연결한다
  - 담당: 담당자. 안내: `spec-docs/otalk-e2e-infra-setup.md`의 D, E, F. AWS와 Kubernetes를 다뤄 본 사람이 맡는다
  - 확인할 것: O'talk 서버의 이미지가 Mattermost Operator와 봇의 초기 설정에서 뜨는지, `bifrost` 방식에 필요한 것(research R12의 "확인 필요")
- [ ] T064 [P] 준비 G: Claude GitHub 앱을 이 저장소에 설치하고 `ANTHROPIC_API_KEY`를 등록한다. 저장소 변수 `PR_TEST_ANALYSIS_DRY_RUN`을 `true`로 두고 토큰 `GH_TOKEN`을 등록한다
  - 담당: 담당자. 안내: `spec-docs/otalk-distribution-setup.md` 11-1, 11-2
  - 주의: `docs-impact-review.yml`이 꺼져 있는 상태에서 키를 등록한다(T004). 켜져 있으면 Mattermost의 문서를 대상으로 검토가 돈다
- [ ] T065 [P] 준비 H: O'talk 사용자 문서의 정본인 저장소를 확정하고 라벨 `Docs/Needed`를 만든다. 후보는 조직의 공개 저장소 `okrbest/okrbest-docs`다
  - 담당: 담당자. 안내: `spec-docs/otalk-distribution-setup.md` 11-3
  - 알려 줄 값: 문서 저장소의 이름, 검토에 쓸 폴더의 목록
- [ ] T066 [P] 준비 I: Snyk의 요금제가 `snyk sbom`을 지원하는지 확인하고 계약한 뒤 `SNYK_TOKEN`을 등록한다
  - 담당: 담당자. 안내: `spec-docs/otalk-distribution-setup.md` 11-4

---

## Phase 9: User Story 1·2 - 시험판 릴리스와 서명의 확인

**Goal**: 실제 태그로 서명된 릴리스가 만들어지는지(US1), 받은 파일이 경고 없이 설치되는지(US2) 확인한다(plan.md의 구현 순서 7).
같은 준비물로 확인할 수 있는 외부 PR과 권한(US5)도 여기서 확인한다

**Independent Test**: quickstart.md 3~5절

- [ ] T067 [US1] 담당자가 알려 준 값을 `brand/brand.json`에 넣고 `src/common/brandValues.ts`를 다시 만든다. 이 변경만 담은 커밋을 따로 만든다
  - 대상 필드: data-model.md의 `브랜드 정의.distribution.windows.signing.accountName`, `.certificateProfileName`, `.endpoint`, `.publisherName`, `브랜드 정의.distribution.apple.teamId`
  - 준비물: 준비 A(T053과 T055의 값)
  - 확인: `npx jest brand/src/common brand/src/packaging brand/src/contracts`가 통과한다. `npm run check`가 종료 코드 0이다
- [ ] T068 [US1] `node brand/src/ci/checkRepoSettings.js`를 실행해서 릴리스에 필수인 항목이 모두 "맞음"인지 확인하고 출력을 `specs/003-otalk-distribution/verification.md`에 적는다(quickstart.md 3절)
  - 준비물: 준비 A. 선행: T052, T067
  - 확인: 출력에 비밀 값이 없다. "없음"이나 "다름"이 있으면 담당자에게 항목의 이름을 알린다
- [ ] T069 [US1] 첫 시험판을 낸다: 릴리스 브랜치를 만들고 릴리스 스크립트로 태그를 올린 뒤 quickstart.md 4절의 표 두 개(결과와 실패 경로)를 확인해서 `specs/003-otalk-distribution/verification.md`에 적는다
  - 승인: 릴리스 브랜치와 태그의 push. 태그를 만들 권한이 없는 계정의 확인은 담당자가 한다
  - 준비물: 준비 A. 선행: T068
  - 확인: 대상 산출물과 주소(SC-004), 걸린 시간(SC-003), 시험판 표시, 알림의 보낸 이(FR-030), Mattermost의 주소 0건(SC-006)을 적는다. Apple API 키의 형식(research R6)과 배포 저장소의 지역에 대한 "확인 필요"의 결과도 적는다.
    arm64와 `dmg`, `flatpak`의 파일 이름이 contracts/distribution-layout.md와 다르면 계약 문서와 `brand/src/ci/releaseNotes.js`를 함께 고친다
- [ ] T070 [P] [US2] Windows에서 서명을 확인한다(quickstart.md 5절): x64와 arm64의 `msi`, 설치된 실행 파일, 설치 화면의 게시자
  - 준비물: 준비 A, 준비 J. 선행: T069
  - 확인: SC-001과 US2의 1번의 결과, 평판 경고의 유무를 `specs/003-otalk-distribution/verification.md`에 적는다. 확인할 컴퓨터가 없는 아키텍처는 미검증으로 적는다
- [ ] T071 [P] [US2] macOS에서 서명과 공증을 확인한다(quickstart.md 5절): x64와 arm64의 Mac에서 `dmg`를 받아 격리 속성을 지우지 않고 연다
  - 준비물: 준비 A, 준비 J. 선행: T069
  - 확인: SC-002와 US2의 2번의 결과를 적는다. 단계 1에서 남은 `dmg`의 확인 결과를 `specs/002-otalk-rebrand/verification.md`에도 적는다
- [ ] T072 [P] [US2] Linux 패키지와 배포 주소의 규칙을 확인한다(quickstart.md 5절, US2의 3번과 4번): 배포 주소에서 받은 패키지를 설치해 실행하고, 파일의 주소가 규칙을 따르는지 본다
  - 준비물: 준비 A, 준비 J. 선행: T069
  - 확인: FR-003의 결과를 적는다. 단계 1에서 남은 `flatpak`의 확인 결과를 `specs/002-otalk-rebrand/verification.md`에도 적는다
- [ ] T073 [US5] 외부 PR과 권한을 확인한다(quickstart.md 11절의 앞 세 행): 다른 계정의 포크에서 온 PR에 비밀 값이 0개인지, 작업 브랜치에서 배포 저장소의 역할을 받지 못하는지, 쓰기 권한자의 목록이 유지보수자용 문서와 같은지 본다. 라벨을 붙인 PR에서 `build-for-pr.yml`이 서명된 시험 빌드를 만드는지도 본다
  - 승인: 시험용 PR과 브랜치를 만들고 지우는 일. 포크에서 여는 PR은 담당자가 다른 계정으로 한다
  - 준비물: 준비 A. 선행: T069
  - 확인: FR-022, FR-033, SC-008의 결과를 적는다. 시험용 PR과 브랜치를 지웠는지 확인한다

**Checkpoint**: 서명된 시험판이 배포 주소에 있고, 사용자가 경고 없이 설치한다

---

## Phase 10: User Story 3 - 업데이트 알림의 확인

- [ ] T074 [US3] 두 번째 시험판을 내고 업데이트 알림을 세 운영체제에서 확인한다(quickstart.md 6절). 초안 릴리스를 게시한 뒤 `update-latest-version.yml`을 `master`에서 실행한다
  - 승인: 태그의 push, 릴리스의 게시, 최신 버전 안내의 갱신
  - 준비물: 준비 A, 준비 J. 선행: T070~T072(첫 시험판이 설치되어 있어야 한다)
  - 확인: 6절의 표를 항목별로 `specs/003-otalk-distribution/verification.md`에 적는다(SC-005, SC-006, FR-012~FR-016). 안내를 갱신하기 전에는 알림이 뜨지 않았는지도 적는다(US3의 6번)

---

## Phase 11: User Story 4 - Mac App Store의 확인

- [ ] T075 [US4] 담당자가 알려 준 앱 번호로 `brand/brand.json`의 `urls.macAppStoreUpdate`를 채우고 `src/common/brandValues.ts`를 다시 만든다. 이 변경만 담은 커밋을 따로 만든다
  - 대상 필드: data-model.md의 `브랜드 정의.urls.macAppStoreUpdate`
  - 준비물: 준비 B. 선행: T067
  - 확인: `npx jest brand/src/common brand/src/contracts`가 통과한다
- [ ] T076 [US4] 스토어용 빌드를 확인한다(quickstart.md 7절): 시험판 태그의 `release-mas` 실행, App Store Connect의 처리 상태, 시험 배포로 설치한 앱의 권한과 업데이트 안내
  - 준비물: 준비 B, 준비 J. 선행: T075. 시험판 태그는 T074의 것이나 새 태그를 쓴다
  - 확인: SC-007, FR-017~FR-019, US4의 2~4번의 결과를 적는다. 같은 Mac에 직접 배포용 앱이 있을 때 두 앱이 사용자 데이터를 어떻게 다루는지 적는다(명세의 Edge Cases)

---

## Phase 12: User Story 5 - 나이틀리의 확인

- [ ] T077 [US5] `nightly-builds.yaml`을 켜고 손으로 한 번 실행해서 quickstart.md 8절을 확인한다. 확인한 뒤 `brand/automation.json`에서 `enabledOnGitHub`를 `true`로 바꾼다
  - 승인: 워크플로를 켜고 실행하는 일
  - 준비물: 준비 A, 준비 B, 준비 C. 선행: T069, T076
  - 확인: FR-028, FR-030, US5의 1번의 결과를 적는다. 호출되는 워크플로가 권한을 받는지(research R11의 "확인 필요")도 적는다. 다음 날의 예약 실행을 확인한다

---

## Phase 13: User Story 5 - 종단 테스트의 연결과 확인

**Goal**: 원본의 종단 테스트를 OKR Best의 결과 수집 서비스와 봇으로 돌린다(plan.md의 구현 순서 8). T078과 T079는 값만 있으면 인프라가 서기 전에도 끝낼 수 있다

- [ ] T078 [US5] 담당자가 알려 준 주소를 `brand/brand.json`의 `distribution.e2e.reportsUrl`에 넣고 사본을 다시 만든 뒤, `brand/automation.json`에서 종단 테스트의 워크플로 열 개와 `e2e/utils/tsio-report-status.js`의 상태를 "준비된 뒤의 상태"로 바꾼다. 허용하는 공개 액션에 OKR Best의 복제본을 더한다
  - 대상 필드: data-model.md의 `브랜드 정의.distribution.e2e.reportsUrl`, `자동화 목록.workflows[].state`, `자동화 목록.externalServices[].connectedBy`, `자동화 목록.allowedActions[]`
  - 내용: `enabledOnGitHub`는 `false`로 둔다
  - 준비물: 준비 D. 선행: T052
  - 확인(실패): 자동화 점검이 규칙 9(주소가 적힌 세 곳이 브랜드 값과 다르다)와 Mattermost의 올리기 액션 두 줄, `test-io.test.mattermost.com`을 지목하며 실패한다
  - 주의: 상태를 바꾸면 점검이 종단 테스트의 워크플로가 실행하는 `e2e/utils/`의 스크립트 가운데 목록에 없는 것(`unlisted-script`)과, 주석이 아닌 줄의 소문자 `mattermost`(`upstream-literal`)도 지목한다. 스크립트는 읽고 `scripts`에 더하고, 글자는 값을 바꾸거나 이유와 함께 허용한다
- [ ] T079 [US5] 다섯 파일을 고쳐서 T078의 실패를 통과시킨다(research R12의 표)
  - 내용: `.github/workflows/e2e-functional-template.yml`(271행)과 `.github/workflows/e2e-policy.yml`(125행)의 `uses:`를 복제본과 그 커밋으로 바꾼다. `e2e/utils/tsio-report-status.js`(5~6행)의 주소를 바꾼다. 두 상수 어디에도 Mattermost의 주소가 남지 않게 한다.
    `.github/workflows/e2e-functional.yml`(811행)의 `TSIO_BASE_URL`을 바꾼다. `.github/actions/e2e-triage/action.yml`(107행 부근)에서 분류 액션에 `tsio-base-url`을 넘긴다. OIDC의 대상 이름은 바꾸지 않는다
  - 기록: 다섯 파일 모두 네 곳. `UPSTREAM_PROTECTED_PATHS`에 `e2e/utils/tsio-report-status.js`가 걸리는 패턴을 더한다. 연결 지점은 41개가 된다
  - 선행: T078
  - 확인: `npx jest brand/src/audit`와 `npm run test:ci-utils`가 통과한다. 종단 테스트의 워크플로와 보조 스크립트에 `test-io.test.mattermost.com`과 `mattermost/mattermost-test-system-io`가 0건이다(quickstart.md 9절의 1~2번)
- [ ] T080 [US5] 결과 수집 서비스와 손으로 시작한 실행을 확인한다(quickstart.md 9절의 3~7번). 이미 있는 시험 서버의 주소를 넣어 `e2e-functional.yml`을 작업 브랜치에서 실행한다
  - 승인: 워크플로를 켜고 실행하는 일. 시험 서버의 주소는 담당자가 실행할 때 직접 넣고 문서에 적지 않는다
  - 준비물: 준비 E. 선행: T079
  - 확인: FR-029, FR-030, US5의 7번, SC-009의 결과를 적는다. 손으로 넣는 `instance_details`의 형식(research R12의 "확인 필요")을 확인해서 인프라 안내의 예시를 고친다
- [ ] T081 [US5] 봇이 시작한 실행을 확인한다(quickstart.md 9절의 8~14번): PR의 라벨, 시험 서버의 이미지, PR을 닫았을 때의 정리, 포크에서 온 PR, `master`의 push, 시험판 태그의 호환성 시험, `E2E/Override`. 확인한 뒤 `brand/automation.json`에서 열 개의 `enabledOnGitHub`를 `true`로 바꾼다
  - 승인: 나머지 워크플로를 켜는 일, 시험용 PR
  - 준비물: 준비 F. 선행: T080
  - 확인: US5의 6번, SC-008, SC-011의 결과를 적는다. 실패한 테스트를 서버의 차이와 앱의 문제로 나눠 적는다(명세의 Edge Cases). 테스트를 고치지는 않는다(명세의 Out of Scope)

---

## Phase 14: User Story 5 - 보조 자동화의 연결과 확인

**Goal**: PR의 테스트 분석, 문서 영향 검토, 취약점 검사를 원본의 절차로 켠다(plan.md의 구현 순서 7의 일부와 9)

- [ ] T082 [US5] `pr-test-analysis.yml`과 `pr-test-analysis-override.yml`을 켜고 확인한다(quickstart.md 10절의 2, 3, 5행). 확인한 뒤 `brand/automation.json`에서 두 파일의 상태를 `adapted`로, `enabledOnGitHub`를 `true`로 바꾼다
  - 승인: 워크플로를 켜는 일, 시험용 PR
  - 준비물: 준비 G. 선행: T052
  - 확인: FR-032, US5의 9번의 결과를 적는다. `GH_TOKEN`에 필요한 권한(research R13의 "확인 필요")을 확인해서 준비 안내를 고친다
- [ ] T083 [US5] 담당자가 확정한 문서 저장소를 `brand/brand.json`의 `distribution.docs.repository`에 넣고 사본을 다시 만든 뒤, `brand/automation.json`에서 `docs-impact-review.yml`의 상태를 `adapted`로 바꾼다
  - 대상 필드: data-model.md의 `브랜드 정의.distribution.docs.repository`
  - 준비물: 준비 H. 선행: T052
  - 확인(실패): 자동화 점검이 규칙 10과 `mattermost/docs`를 지목하며 실패한다
- [ ] T084 [US5] `.github/workflows/docs-impact-review.yml`에서 받아 오는 저장소와 폴더의 목록, 지시문에서 대상 저장소와 문서의 구조를 설명하는 부분을 확정된 문서 저장소에 맞게 고쳐서 T083의 실패를 통과시킨다(research R13). 검토의 절차와 나머지 지시문은 그대로 둔다
  - 기록: 네 곳. 연결 지점은 42개가 된다
  - 선행: T083
  - 확인: `npx jest brand/src/audit`가 통과한다
- [ ] T085 [US5] `docs-impact-review.yml`을 켜고 확인한다(quickstart.md 10절의 4행). 확인한 뒤 `enabledOnGitHub`를 `true`로 바꾼다
  - 승인: 워크플로를 켜는 일, 시험용 PR
  - 준비물: 준비 G, 준비 H. 선행: T084
  - 확인: 실행 기록에 `mattermost/docs`를 받아 온 흔적이 없다(FR-020, FR-032)
- [ ] T086 [US5] `snyk-sbom.yml`을 켜고 게시된 릴리스에서 확인한다(quickstart.md 10절의 1행). 확인한 뒤 `brand/automation.json`에서 상태를 `active`로, `enabledOnGitHub`를 `true`로 바꾼다
  - 승인: 워크플로를 켜는 일
  - 준비물: 준비 I. 선행: T074(게시된 릴리스가 있어야 한다)
  - 확인: 그 릴리스에 구성 요소의 목록 파일이 붙는다(FR-032, US5의 9번)

---

## Phase 15: Polish & Cross-Cutting Concerns

**Purpose**: 남은 확인, 기록, 리뷰, 마무리

- [ ] T087 quickstart.md 11절의 남은 행을 확인한다: 꺼 둔 워크플로에 새 실행이 없는지, 30일 동안 Mattermost의 인프라에 닿은 실행이 없는지. 30일의 시작일과 확인한 날을 `specs/003-otalk-distribution/verification.md`에 적는다(SC-009)
  - 선행: T069
- [ ] T088 `specs/003-otalk-distribution/verification.md`를 완성하고 문서를 확인한 결과로 고친다: SC-001~SC-011의 결과, 미검증 목록, research.md의 "확인 필요" 항목, 구현이 계획과 달라진 곳(plan.md, data-model.md, contracts/), 유지보수자용 문서와 준비 안내 두 개
  - 선행: T067~T087 가운데 준비가 끝난 것. 준비가 끝나지 않은 과제는 미검증으로 적고 어느 준비를 기다리는지 적는다
- [ ] T089 `requesting-code-review`로 B부의 변경(값을 넣은 커밋, 종단 테스트의 다섯 파일, 문서 영향 검토)을 검토하고 `receiving-code-review`로 지적을 확인해 반영한다
  - 선행: T088
  - 확인: Critical과 Important 문제가 남아 있지 않다. 결과가 Mattermost의 서버로 가는 경로가 남아 있는지를 따로 묻는다
- [ ] T090 `verification-before-completion`으로 최신 검사 결과를 확인하고 `speckit-converge`로 명세와 구현을 비교한다. 남은 과제는 이 파일에 더한다
  - 선행: T089
- [ ] T091 `finishing-a-development-branch`로 마무리한다. 반영은 `--ff-only` 또는 rebase merge로만 하고, 병합과 push는 담당자가 정한다
  - 승인: push, PR, 병합
  - 선행: T090

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 선행 조건이 없다. T004는 push와 PR보다 먼저 끝낸다
- **Foundational (Phase 2)**: Setup 뒤에 한다. 모든 시나리오를 막는다
- **US1 구현 (Phase 3)**: Foundational 뒤에 한다
- **US3 구현 (Phase 4)**: Foundational 뒤에 한다. US1과 파일이 겹치지 않는다(`brand/brand.json`만 순서를 지킨다)
- **US4 구현 (Phase 5)**: `brand/src/packaging/builder.js`와 사전 점검의 워크플로를 US1(T018, T022) 뒤에 고친다
- **US5 구현 (Phase 6)**: `nightly-main.yml`의 주소는 T028 뒤에 바꾼다. 나머지는 Foundational 뒤에 시작할 수 있다
- **저장소 안의 검증과 반영 (Phase 7)**: Phase 3~6 뒤에 한다
- **담당자의 준비 (Phase 8)**: 저장소의 작업과 관계없이 지금 시작할 수 있다
- **Phase 9~14**: Phase 7의 반영(T052)과 각 과제에 적힌 준비 뒤에 한다. Phase 9(릴리스)는 Phase 13(종단 테스트)을 기다리지 않는다
- **Polish (Phase 15)**: 준비가 끝난 범위까지 한다

### 담당자의 준비와 기다리는 과제

```text
준비 A(T053~T057) → T067 → T068 → T069 → T070·T071·T072·T073 → T074
준비 B(T059)      → T075 → T076
준비 C(T060)      → T077(준비 A와 B의 확인 뒤)
준비 D(T061)      → T078 → T079
준비 E(T062)      → T080
준비 F(T063)      → T081
준비 G(T064)      → T082
준비 H(T065)      → T083 → T084 → T085(준비 G도 필요하다)
준비 I(T066)      → T086(게시된 릴리스가 있어야 한다)
```

### 여러 과제가 함께 고치는 파일

같은 파일을 고치는 과제는 병렬로 하지 않고 아래 순서로 한다.

| 파일 | 과제의 순서 |
|---|---|
| `brand/brand.json`과 `src/common/brandValues.ts` | T007 → T028 → T067 → T075 → T078 → T083. 값을 고칠 때마다 사본을 다시 만든다 |
| `brand/automation.json` | T011 → T022 → T023 → T024 → T033 → T034 → T035 → T036 → T040 → T077 → T078 → T081 → T082 → T083 → T085 → T086 |
| `brand/src/audit/automation.test.ts` | T008 → T010 → T037 |
| `brand/src/common/brand.test.ts` | T006 → T026 |
| `brand/src/packaging/builder.js` | T018 → T032 |
| `brand/src/packaging/builder.test.js` | T012 → T030 |
| `brand/src/ci/preflight.test.js` | T014 → T022 |
| 기록 네 곳(`brand/connection-points.json`, `brand/UPSTREAM-CHANGES.md`, `spec-docs/workflow.md`, `.specify/workflow.env`) | T005 → T023 → T024 → T033 → T034 → T035 → T036 → T038 → T039 → T040 → T045(`spec-docs/workflow.md`만) → T079 → T084 |
| `specs/003-otalk-distribution/verification.md` | 기록하는 과제는 순서대로 쓴다 |

### 요구사항과 과제의 대응

| 요구사항 | 과제 |
|---|---|
| FR-001 Windows 서명 | T012, T018, T053, T067, T070 |
| FR-002 macOS 서명과 공증 | T013, T017, T055, T069, T071 |
| FR-003 Linux 패키지 | T047, T072 |
| FR-004 서명이 없으면 실패한다 | T013, T014, T017, T018, T019 |
| FR-005 대상 산출물 | T069 |
| FR-006 배포 저장소와 초안 릴리스 | T015, T020, T023, T069 |
| FR-007 승인 단계 없이 저장소 설정으로 보호한다 | T014, T019, T022, T054, T056, T069, T073 |
| FR-008 하나라도 실패하면 올리지 않는다 | T014, T019, T023, T069 |
| FR-009 원본과 같은 버전 번호 | T044, T069 |
| FR-010 릴리스 안내문과 알림에 Mattermost의 것이 없다 | T015, T016, T020, T021, T023, T024 |
| FR-011 배포 주소의 구조 | T015, T027, T028 |
| FR-012 최신 버전 안내는 담당자가 바꾼다 | T011, T044, T074 |
| FR-013 업데이트 확인과 메뉴 | T026, T028, T074 |
| FR-014 운영체제별 안내 | T027, T074 |
| FR-015 시험판과 정식판의 채널 | T027, T074 |
| FR-016 Mattermost의 주소로 요청하지 않는다 | T027, T074 |
| FR-017 스토어용 서명과 식별자 | T029~T032, T076 |
| FR-018 스토어용 태그와 올리기 | T033, T059, T076 |
| FR-019 스토어의 업데이트 안내 | T027, T075, T076 |
| FR-020 자동화의 대체와 기록 | T008~T011, T023, T034~T040, T079, T084 |
| FR-021 PR의 검사는 비밀 값 없이 동작한다 | T012, T013, T025, T047, T052 |
| FR-022 외부 PR에 비밀 값이 가지 않는다 | T050, T073 |
| FR-023 GitHub가 제공하는 러너 | T011, T042, T054 |
| FR-024 비밀 값의 문서와 빠진 값의 알림 | T014, T019, T041~T044 |
| FR-025 브랜드 정의 한 곳 | T006, T007, T012, T018, T067 |
| FR-026 네 곳의 기록과 점검 | T008, T023~T040의 기록, T048, T079, T084 |
| FR-027 유지보수자용 문서 | T043~T045 |
| FR-028 나이틀리 | T034~T036, T060, T077 |
| FR-029 종단 테스트와 호환성 시험 | T039, T061~T063, T078~T081 |
| FR-030 알림의 채널과 보낸 이 | T007, T023, T034, T037, T040, T057, T069, T077, T080 |
| FR-031 준비되지 않은 자동화는 기다린다 | T004, T011, T044, T052, T087 |
| FR-032 보조 자동화 | T038, T064~T066, T082~T086 |
| FR-033 쓰기 권한의 범위 | T044, T054, T073 |

### Within Each User Story

- 테스트를 먼저 쓰고 실패를 확인한 뒤에 구현한다. 실패를 보지 않은 테스트는 구현 전 증거로 쓰지 않는다
- 워크플로 파일은 상태를 먼저 바꿔서 자동화 점검의 실패를 보고 고친다. 실패의 출력과 통과의 출력을 `verification.md`의 표에 적는다
- 과제는 `확인`의 조건을 충족한 뒤에만 완료로 표시한다. 준비물이 없어서 하지 못한 확인은 미검증으로 적고 통과로 쓰지 않는다

### Parallel Opportunities

- Phase 1: T005는 T002~T004와 병렬로 할 수 있다
- Phase 2: T006과 T008은 파일이 다르다
- US1: 테스트 다섯 개(T012~T016)는 파일이 모두 다르다. 구현에서는 T019, T020, T021이 서로 다른 파일을 만든다
- US3(Phase 4)과 US1(Phase 3)은 `brand/brand.json`을 빼면 파일이 겹치지 않는다
- US4: T029는 US1의 구현과 병렬로 쓸 수 있다
- US5: T041, T043, T045는 나이틀리와 연결의 과제와 파일이 겹치지 않는다
- Phase 8: 담당자의 준비는 서로 병렬로 진행할 수 있다. T059는 T055 뒤에, T062는 T061 뒤에 한다
- Phase 9: T070, T071, T072는 컴퓨터가 다르다

---

## Parallel Example: User Story 1

```bash
# US1의 테스트를 함께 쓴다(파일이 모두 다르다):
Task: "T012 brand/src/packaging/builder.test.js의 서명 절"
Task: "T013 brand/src/packaging/signingGuard.test.js"
Task: "T014 brand/src/ci/preflight.test.js"
Task: "T015 brand/src/ci/releaseNotes.test.js"
Task: "T016 brand/src/ci/releasePost.test.js"

# 구현에서 함께 할 수 있는 것:
Task: "T019 brand/src/ci/preflight.js"
Task: "T020 brand/src/ci/releaseNotes.js"
Task: "T021 brand/src/ci/releasePost.js"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1과 Phase 2를 끝낸다
2. Phase 3(US1)을 끝낸다. T025에서 GitHub가 워크플로 파일을 읽는지 먼저 확인한다
3. **멈추고 확인한다**: 서명 값이 없는 상태에서 로컬 패키징이 지금과 같고, 자동화 점검이 통과하는지 본다
4. 실제 릴리스는 준비 A가 끝나야 확인할 수 있다. 배포할 수 있는 최소 범위는 Phase 1~3과 준비 A, Phase 9다

### Incremental Delivery

1. A부(Phase 1~7)를 끝내고 `master`에 반영한다. 준비물이 없는 동안에는 실행되는 자동화가 없다
2. 준비 A가 끝나면 첫 시험판을 내고 서명을 확인한다(Phase 9). 이어서 업데이트 알림을 확인한다(Phase 10)
3. 준비 B와 C가 끝나면 스토어와 나이틀리를 확인한다(Phase 11, 12)
4. 보조 자동화는 준비 G, H, I가 끝나는 대로 하나씩 켠다(Phase 14)
5. 종단 테스트는 준비가 가장 오래 걸린다. 값(준비 D)을 받으면 연결을 먼저 반영하고, 결과 수집 서비스(준비 E)와 봇(준비 F)이 서는 순서대로 확인한다(Phase 13)

### 실행 방식

- 서브에이전트를 쓸 수 있으면 `subagent-driven-development`로, 아니면 `executing-plans`로 실행한다. 실행 스킬에는 이 파일과 spec.md, plan.md, constitution, quickstart.md, 현재 과제 ID를 넘긴다
- 과제를 위임할 때는 과제의 설명과 `선행`, `확인`, "Path Conventions", "여러 과제가 함께 고치는 파일" 표를 함께 넘긴다
- 커밋은 plan.md의 구현 순서마다 나누고, 같은 순서 안에서도 포크 소유의 파일(`brand/`, `otalk-*.yml`)과 원본 파일의 연결 지점을 따로 커밋한다. 담당자가 알려 준 값을 넣는 커밋(T067, T075, T078, T083)은 따로 둔다
- B부에서 저장소를 고치는 과제(T067, T075, T077~T079, T081~T086)는 `master`에서 새 작업 브랜치를 만들어 하고, 품질 게이트를 실행한 뒤 담당자의 승인을 받아 선형으로 반영한다. 여러 과제를 한 브랜치에 묶어도 된다

---

## Notes

- 과제가 예상과 다르게 실패하면 `systematic-debugging`으로 재현, 원인 가설, 최소 확인, 수정의 순서를 따른다
- 구현 중에 새 요구나 설계의 변경이 드러나면 구현을 멈추고 spec.md, plan.md, 이 파일을 먼저 고친다
- 담당자의 승인이 필요한 과제는 T004(워크플로를 끄는 일), T025와 T052, T091(push, PR, 병합), T069와 T074(태그, 게시, 안내의 갱신), T073·T077·T080~T082·T085·T086(워크플로를 켜는 일과 시험용 PR)이다.
  승인을 받지 못한 과제는 미검증으로 적고 통과로 쓰지 않는다
- 담당자가 저장소 밖에서 하는 과제는 T053~T066이다. 비밀 값은 에이전트에게 알려 주지 않고 GitHub에 직접 등록한다
- 줄 번호는 기준 커밋의 값이다. 원본을 받아 줄이 밀렸으면 research.md의 해당 절에 적힌 내용으로 위치를 찾는다
- 이 저장소에서 전에 해 둔 자동화 설정과 실행 기록은 근거로 삼지 않는다(명세의 Clarifications). T042의 점검은 기대하는 상태와 지금의 설정을 비교할 뿐이고, 예전의 설정을 찾아서 쓰지 않는다
- 과제를 쓰면서 설계 문서를 세 곳 고쳤다. 스토어 심사용 태그는 `-mas.<번호>`를 뗀 이름으로 버전과 비교한다(research R3, data-model.md 3절). 스크립트에도 대기 상태를 둔다(data-model.md 2절).
  `brand/src/ci/`에 쓸 ESLint 규칙을 plan.md의 파일 목록에 더했다(T005)
- 구현하면서 과제의 설명과 다르게 한 곳이 있다. 꺼 두는 워크플로가 열두 개다(T004). 보조 스크립트의 기본 저장소 이름을 함께 고쳐서 고친 원본 파일이 열일곱 개다(T040).
  스토어용 권한 파일을 `release/brand/`에 쓴다(T030). 릴리스 알림 글에서 PR 번호를 링크로 만들지 않는다(T016).
  이유와 근거는 [verification.md](verification.md)의 "결정 기록"에 있다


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
| 기준선 | T003 |
| 구현 전 실패와 구현 후 통과의 연결 | 시나리오마다 "Tests" 절의 과제와 그 선행 관계, 워크플로를 고치는 과제의 "실패 확인". 증거는 T002가 만든 표에 적는다 |
| 코드 리뷰 | T050(A부), T089(B부) |
| 품질 게이트 | T047. B부에서 저장소를 고친 뒤에는 같은 명령을 다시 실행한다 |
| 종단 검증 | quickstart.md 1~2절은 T047, 3절은 T068, 4절은 T069, 5절은 T070~T072, 6절은 T074, 7절은 T076, 8절은 T077, 9절은 T079~T081, 10절은 T082·T085·T086, 11절은 T073·T087 |
| SC 검증 | T049(중간), T088(최종). SC-001은 T070, SC-002는 T071, SC-003은 T069, SC-004는 T069·T072, SC-005는 T074, SC-006은 T015·T027·T069·T074, SC-007은 T029·T076, SC-008은 T069·T073·T081, SC-009는 T087, SC-010은 T047, SC-011은 T048·T068·T077·T080~T082·T085·T086 |
| 명세와의 비교 | T051(A부), T090(전체) |
| 브랜치 마무리 | T052(A부), T091(B부) |
| 원본 관련 변경 | 이 기능은 원본 커밋을 받지 않는다. 기준이 되는 원본은 `79e97729`이며, 고친 원본 파일의 기록은 파일을 고치는 과제가 함께 한다 |
