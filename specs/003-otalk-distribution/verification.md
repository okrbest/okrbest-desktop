# 003. 검증 기록

- 대상: 브랜치 `003-otalk-distribution-impl`(시작 커밋 `0ca059bc`, `003-otalk-distribution`에서 갈라졌다), 원본 기준 커밋 `79e97729`
- 실행일: 2027-01-01부터
- 실행 환경: WSL2(Linux 5.15), Node.js 24.16.0
- 범위: [tasks.md](tasks.md)의 A부(T001~T052). B부(T053~T091)는 담당자의 준비물이 있어야 해서 이번 실행의 범위가 아니다

## 요청 분류

- 분류: 기존 작업 재개(전체 결합 흐름의 구현 단계)
- 근거: `specs/003-otalk-distribution/`의 spec.md, plan.md, tasks.md가 요청을 모두 포함하고 미완료 단계가 구현이다
- 절차: `speckit-implement` → `using-git-worktrees` → `executing-plans` → `test-driven-development` → 리뷰 → 완료 전 검증 → `speckit-converge`

## 실행 방식과 격리

| 항목 | 내용 |
|---|---|
| 격리 | `using-git-worktrees`로 `.worktrees/003-otalk-distribution-impl`에 worktree를 만들었다. 브랜치는 `003-otalk-distribution-impl`이고 시작 커밋은 `0ca059bc`다. `.worktrees/`는 `.gitignore`로 무시된다 |
| worktree를 만든 방법 | 도구의 기본 생성은 `origin/master`에서 갈라지므로 명세 커밋이 없다. 그래서 `git worktree add`로 현재 커밋에서 만들고 세션을 그 경로로 옮겼다 |
| 기능 경로 | `.specify/feature.json`은 로컬 상태여서 worktree에 복사했다(`specs/003-otalk-distribution`) |
| 실행 스킬 | `executing-plans`. 과제를 이 세션에서 순차로 실행한다. 서브에이전트에 과제를 나눠 맡기지 않았다 |
| 순차 실행을 고른 이유 | 담당자가 위임을 따로 요청하지 않았고, 과제 다수가 `brand/automation.json`과 기록 네 곳을 차례로 고친다 |
| 보조 스크립트 | `executing-plans`의 `task-start`, `task-done`은 `### Task N:` 형식을 전제하므로 쓰지 않았다. 완료 상태는 tasks.md, 증거와 결정은 이 파일에 적는다 |
| 커밋 | 과제별 커밋을 만들지 않았다. A부의 구현과 리뷰 반영이 끝난 뒤 담당자의 요청으로 세 커밋으로 나눠 커밋했다: `8bf4b2ee`(포크 소유의 파일), `778d2071`(원본 파일의 연결 지점과 기록), `56b2f24a`(문서와 검증 기록). 검사는 마지막 커밋에서 통과한다 |

## 기준선

### 품질 게이트 (T003)

worktree에서 `npm ci`(종료 코드 0)를 실행한 뒤 시작 커밋 `0ca059bc`에서 실행했다. 이 커밋의 제품 코드는 `master`(`bfa39833`)와 같다.

| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `npm run check` | 0 | lint, 빌드 설정 검사, 타입 검사 통과. 단위 테스트 116개 묶음 2550건 통과 |
| `npm run i18n-extract:check` | 0 | `i18n/en.json` 변화 없음 |
| `npm run i18n-check` | 0 | |
| `npm run test:i18n-scripts` | 0 | |
| `npm run test:ci-utils` | 0 | |
| `node .specify/scripts/check-workflow-wiring.mjs` | 0 | `Workflow wiring OK` |
| `node .specify/scripts/tests/workflow-env.test.mjs` | 0 | |
| `node .specify/scripts/tests/upstream-sync.test.mjs` | 0 | |
| `node brand/tools/sync-brand-values.mjs --check` | 0 | |

`master`의 기록(단계 1의 검증 기록: 116개 묶음, 2550건)과 같다. 실행 뒤 `git status --short`가 비어 있었다.

## 과제별 실패·통과 증거

동작을 바꾸는 과제는 구현 전의 실패와 구현 후의 통과를 함께 적는다. 워크플로 파일을 고치는 과제는 자동화 목록의 상태를 먼저 바꿔서 본 실패를 적는다.

| 과제 | 구현 전 | 구현 후 |
|---|---|---|
| T005 | `brand/src/ci/`의 임시 파일에 `require`와 `console.log`를 쓰면 `import/no-commonjs`, `no-console` 2건으로 실패했다 | `.eslintrc.json`의 재정의에 경로를 더한 뒤 `npx eslint`가 종료 코드 0이다 |
| T006 → T007 | `npx jest brand/src/common/brand.test.ts`: 9건 실패(`distribution`이 없다) | 42건 통과. `node brand/tools/sync-brand-values.mjs --check`가 종료 코드 0이다 |
| T008 → T009 | `Cannot find module './automation'` | 69건 통과 |
| T010 → T011 | 2건 실패(`brand/automation.json is missing`) | 71건 통과. 워크플로 27개가 모두 목록에 있다 |
| T013 → T017 | `Cannot find module './signingGuard'` | `npx jest brand/src/packaging/signingGuard.test.js` 통과 |
| T012 → T018 | 서명 절의 5건 실패: `AZURE_CLIENT_ID`가 있으면 결과에 원본의 값(`mattermost-desktop-app`)이 남고, 브랜드 값이 비어 있어도 실패하지 않는다 | `npx jest brand/src/packaging` 84건 통과. 서명 값 없이 `npm run package:linux:arch-x64 -- tar.gz --x64 --publish=never`가 종료 코드 0이고 `otalk-desktop-6.5.0-develop.1-linux-x64.tar.gz`가 만들어졌다 |
| T014 → T019, T015 → T020, T016 → T021 | 세 모듈이 없어서 실패 | `npx jest brand/src/ci` 39건 통과. `node brand/src/ci/preflight.js`를 값 없이 실행하면 없는 항목의 이름만 출력하고 종료 코드 1로 끝난다 |
| T022 | (1) 워크플로 파일이 없어서 3건 실패 (2) 파일을 만들면 자동화 점검이 `unlisted-workflow`로 실패 (3) 역할의 등록 여부를 넘기는 이름이 비밀 값의 이름과 달라서 1건 실패 | 목록에 더하고 이름을 맞춘 뒤 94건 통과 |
| T023 | 상태를 `adapted`로 바꾸면 33·34·252·253행이 `forbidden-value`와 `notification-mismatch`, 226·245행이 `calls-inactive`, 파일이 `not-a-connection-point`로 지목된다 | `npx jest brand/src/audit` 161건 통과. 바뀐 줄 가운데 비밀 값의 이름이 있는 줄은 초안 릴리스의 토큰 한 줄뿐이다(research R8) |
| T024 | 원격을 찾는 패턴이 `github.com:mattermost\|https://github.com/mattermost`여서 1건 실패 | 162건 통과. `bash -n scripts/release.sh`가 종료 코드 0이다 |
| T026, T027 → T028 | 네 파일에서 16건 실패(꺼짐을 켜짐으로 바꾼 단정 6건, 기준 주소가 비어 있어서 실패한 업데이트 주소의 계약 10건) | 브랜드 값 세 개를 바꾸고 사본을 다시 만든 뒤 관련 22개 묶음 357건 통과, 전체 122개 묶음 2716건 통과 |
| T029 → T031 | `Cannot find module './masEntitlements'` | `npx jest brand/src/packaging/masEntitlements.test.js` 통과. `git status --short resources`가 비어 있다 |
| T030 → T032 | 스토어용 설정의 검사 실패(`mas.entitlements`가 원본의 파일을 가리킨다) | `npx jest brand/src/packaging` 100건 통과. 도중에 1건이 실패했는데 테스트 사이에 남은 mock 때문이었고(`jest.resetModules`로 고쳤다) 제품 코드의 문제가 아니었다 |
| T033 | 상태를 `adapted`로 바꾸면 `not-a-connection-point` | 162건 통과 |
| T034 | 250·252·254행 `forbidden-value`, `not-a-connection-point` | 162건 통과 |
| T035 | 149행 `forbidden-value`, `not-a-connection-point` | 162건 통과 |
| T036 | 21행 `forbidden-value`, `not-a-connection-point` | 162건 통과 |
| T037 → T038, T039, T040 | 9건 실패(세 워크플로의 `mattermost/desktop`, 기록되지 않은 세 파일, 두 스크립트의 기본 저장소 이름, 알림 아이콘) | `npx jest brand/src/audit` 171건 통과. `npm run test:ci-utils` 228건 통과(기준선과 같은 수) |
| T041 → T042 | `Cannot find module './checkRepoSettings'`. 테스트를 쓴 뒤 실행하기 전에 구현을 써 버려서, 구현을 잠시 치우고 실패를 확인했다 | 28건 통과. 가짜 `gh`를 PATH 앞에 두고 명령줄을 실행해서 점검표와 종료 코드 1을 확인했다 |
| T043 → T044 | 9건 실패(문서가 없다) | 9건 통과 |

## A부의 검증 (T047, T048)

### 품질 게이트

작업 트리(시작 커밋 `0ca059bc`에 A부의 변경을 더한 상태)에서 실행했다.

| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `npm run check` | 0 | lint, 빌드 설정 검사, 타입 검사 통과. 단위 테스트 125개 묶음 2778건 통과. 첫 실행은 lint 오류 2건(`brand/src/contracts/updateFeed.test.ts`의 제네릭 표기)으로 종료 코드 1이었고, 고친 뒤 다시 실행했다 |
| `npm run i18n-extract:check` | 0 | `i18n/en.json` 변화 없음 |
| `npm run i18n-check` | 0 | |
| `npm run test:i18n-scripts` | 0 | |
| `npm run test:ci-utils` | 0 | 228건 통과 |
| `node .specify/scripts/check-workflow-wiring.mjs` | 0 | `Workflow wiring OK` |
| `node .specify/scripts/tests/workflow-env.test.mjs` | 0 | |
| `node .specify/scripts/tests/upstream-sync.test.mjs` | 0 | |
| `node brand/tools/sync-brand-values.mjs --check` | 0 | |

기준선보다 묶음이 9개, 테스트가 228건 늘었고 새 실패는 0개다(SC-010).

### 이 기능의 테스트 (quickstart.md 2절)

| 명령 | 결과 |
|---|---|
| `npx jest brand/src/audit/automation.test.ts` | 81건 통과 |
| `npx jest brand/src/packaging` | 100건 통과 |
| `npx jest brand/src/ci` | 70건 통과 |
| `npx jest brand/src/contracts/updateFeed.test.ts brand/src/contracts/urls.test.ts brand/src/contracts/helpMenu.test.ts` | 34건 통과 |

### 패키징

| 명령 | 결과 |
|---|---|
| `npm run package:linux:arch-x64 -- tar.gz --x64 --publish=never` | 종료 코드 0. 서명 값 없이 `release/6.5.0-develop.1/otalk-desktop-6.5.0-develop.1-linux-x64.tar.gz`가 만들어졌다. 감싼 `beforePack`이 원본의 훅을 이어서 호출한다(FR-003, FR-021) |
| `npm run package:linux-tar` | 종료 코드 1. x64는 만들어졌고 arm64에서 실패했다. 이 환경에 교차 컴파일러(`aarch64-linux-gnu-gcc`)가 없어서 네이티브 모듈을 arm64로 다시 빌드하지 못한다. 단계 1의 검증 기록에 적힌 환경의 제약과 같다. **arm64는 미검증** |

### 고치지 않기로 한 파일과 목록의 합계

- `git diff --stat master -- package.json package-lock.json electron-builder.ts src/assets resources ':(glob)i18n/*.json' fastlane`의 출력이 비어 있다.
- `git diff --stat master -- src`에는 `src/common/brandValues.ts`만 있다.
- `brand/automation.json`: 워크플로 28개(동작 9, 고쳐서 동작 5, 대기 14). GitHub에서 꺼 두는 것은 12개다. 비밀 값 27개와 등록하지 않는 이름 4개, 변수 6개, 라벨 5개다.
- 연결 지점은 36개다(단계 1의 25개에 11개를 더했다). 이 기능이 지금까지 고친 원본 파일은 워크플로 8개와 스크립트 3개이고, 단계 1에서 이미 연결 지점이던 `.eslintrc.json`에 경로 한 줄을 더했다.
- 고친 워크플로 파일은 `js-yaml`로 읽어서 YAML 문법과 `needs`가 가리키는 작업의 이름을 확인했다. GitHub의 워크플로 문법 검사는 아니다.

## 준비물 묶음의 상태

tasks.md의 "준비물의 묶음"에 대응한다. 이 표는 담당자가 알려 준 내용으로만 채운다. 이 저장소에서 전에 해 둔 설정을 찾아서 채우지 않는다(명세의 Clarifications).

| 묶음 | 내용 | 상태 |
|---|---|---|
| 준비 A | 릴리스 | 준비 전 |
| 준비 B | Mac App Store | 준비 전 |
| 준비 C | 나이틀리 | 준비 전 |
| 준비 D | 종단 테스트의 값 | 준비 전 |
| 준비 E | 결과 수집 서비스 | 준비 전 |
| 준비 F | 서버를 만드는 체계와 봇 | 준비 전 |
| 준비 G | AI의 키와 Claude GitHub 앱 | 준비 전 |
| 준비 H | 문서 저장소의 확정 | 준비 전 |
| 준비 I | Snyk | 준비 전 |
| 준비 J | 확인에 쓸 컴퓨터 | 준비 전 |

## 성공 기준

| SC | 결과 | 근거 |
|---|---|---|
| SC-001 | 미검증 | 준비 A와 Windows 컴퓨터가 필요하다(T070). 저장소 안에서는 서명 설정이 브랜드 정의의 값으로 만들어지고 원본의 서명 값이 남지 않는 것을 테스트로 확인했다 |
| SC-002 | 미검증 | 준비 A와 Mac이 필요하다(T071) |
| SC-003 | 미검증 | 실제 태그의 실행이 필요하다(T069) |
| SC-004 | 미검증 | T069, T072. 저장소 안에서는 안내문의 링크가 배포 구조의 계약과 같은 것을 테스트로 확인했다 |
| SC-005 | 미검증 | T074. 저장소 안에서는 앱이 읽는 안내 파일의 이름과 여는 내려받기 주소가 계약과 같은 것을 실제 업데이트 확인 코드로 확인했다 |
| SC-006 | 일부 확인 | 안내문, 알림 글, 앱의 업데이트 요청과 링크에 Mattermost의 주소가 0건인 것을 테스트로 확인했다. 실제 실행의 기록은 T069와 T074에서 확인한다 |
| SC-007 | 일부 확인 | 스토어용 권한 파일의 변환 결과에 원본의 팀 식별자와 `Mattermost`가 0건인 것을 테스트로 확인했다. 실제 빌드는 T076에서 확인한다 |
| SC-008 | 미검증 | T069, T073, T081 |
| SC-009 | 미검증 | 30일의 실행 기록이 필요하다(T087) |
| SC-010 | 통과 | 품질 게이트가 모두 종료 코드 0이고 새 실패가 0개다. 단계 1의 브랜드 점검과 유지 항목 테스트가 통과한다. Linux arm64의 패키징, Windows와 macOS는 미검증으로 적었다 |
| SC-011 | 일부 확인 | 워크플로 28개가 모두 자동화 목록에 있고, 대기인 14개에는 준비물과 켜는 방법이 적혀 있다. 실행해서 확인하는 일은 B부의 과제다 |

## 확인 필요 항목

research.md에 "확인 필요"로 적은 것과 확인한 결과다.

| 항목 | 출처 | 결과 |
|---|---|---|
| 호출되는 나이틀리 워크플로가 `id-token: write`를 받는지 | R11 | 미확인. T077에서 확인한다 |
| Apple API 키를 담는 비밀 값의 형식 | R6 | 미확인. T069에서 확인한다 |
| 배포 저장소가 `us-east-1`이 아닌 지역에 있을 때의 올리기 | contracts/repository-settings.md | 미확인. T069에서 확인한다 |
| O'talk 서버의 이미지가 Mattermost Operator와 봇의 초기 설정에서 뜨는지 | R12 | 미확인. 담당자의 준비(T063)에서 확인한다 |
| `bifrost` 방식에 필요한 것과 프로비저너의 IAM 권한 | R12 | 미확인. 담당자의 준비(T063)에서 확인한다 |
| 손으로 넣는 `instance_details`의 형식 | R12 | 미확인. T080에서 확인한다 |
| `GH_TOKEN`에 필요한 권한 | R13 | 미확인. T082에서 확인한다 |
| Snyk의 요금제 | R13 | 미확인. 담당자의 준비(T066)에서 확인한다 |
| arm64의 `deb`·`rpm`·AppImage, `dmg`, `flatpak`의 파일 이름 | contracts/distribution-layout.md | 미확인. T069에서 확인한다 |

## 결정 기록

구현하면서 과제의 설명이나 계획과 다르게 한 곳, 과제가 정하지 않은 것을 정한 곳을 적는다.

| 과제 | 결정 | 이유 | 틀렸을 때의 비용 |
|---|---|---|---|
| T004, T011 | 꺼 두는 워크플로에 `e2e-functional-template.yml`을 더해서 열두 개로 했다 | 이 파일은 호출로도 시작하지만 수동 실행(`workflow_dispatch`)도 있다. 대기 중에 손으로 실행하면 결과를 Mattermost의 서버로 올리려 한다 | 꺼 둔 워크플로를 다른 워크플로가 호출할 수 없다면, 종단 테스트를 켤 때 이 파일도 함께 켜야 한다. 안내 문서의 켜는 목록에 더해 두었다 |
| T008, T011 | 자동화 목록의 `scripts[]`에 저장소 안의 액션(`.github/actions/e2e-triage/action.yml`)을 함께 둔다. `allowedLiterals`는 글자와 이유를 가진 객체의 배열로 한다 | 데이터 모델에 액션의 자리가 없었고, 예외에는 이유가 붙어야 한다. data-model.md를 같이 고쳤다 | 항목의 이름이 `scripts`여서 액션이 여기에 있다는 것을 놓칠 수 있다 |
| T011 | 금지하는 값에서 `@mattermost.com`을 `mattermost\.com` 하나로 합쳤다. 허용하는 공개 액션 가운데 Mattermost의 것은 처음부터 목록에 둔다 | 두 패턴이 같은 줄을 잡는다. 허용 목록은 계약 문서의 표와 같게 두는 편이 대조하기 쉽다 | 없음. 계약 문서의 문장을 같이 고쳤다 |
| T011 | `scripts/release.sh`는 T024 전까지 `active`로 두었다 | 동작 중인 `run-release-script.yml`이 이 스크립트를 호출한다. `waiting`으로 두면 규칙 6을 어긴다 | 없음 |
| T014, T019 | 사전 점검은 스토어용 호출에서 `-mas.<번호>`를 뗀 이름으로 태그를 비교하고, 배포 저장소의 폴더는 직접 배포용 호출에서만 본다. 역할이 등록되어 있지 않으면 역할을 받는 단계를 건너뛰고 점검이 이름으로 알린다 | 원본의 릴리스 스크립트가 스토어 심사용 태그에서 `package.json`의 버전에 접미사를 넣지 않는다. 역할을 받는 액션이 먼저 실패하면 무엇이 없는지 알 수 없다 | 스토어용 호출은 같은 버전을 다시 올려도 멈추지 않는다. 빌드 번호가 실행 번호에서 만들어지므로 다시 돌리면 새 빌드로 올라간다 |
| T012, T018 | 서명 절은 `AZURE_CLIENT_ID`의 유무를 원본 설정의 값이 아니라 환경 변수로 직접 판단한다 | 원본이 서명 설정을 넣는 조건을 바꿔도 원본의 서명 값이 결과에 남지 않게 한다 | 원본이 다른 환경 변수로 서명을 켜게 바꾸면 서명 없이 만들어진다. 서명이 필요한 워크플로에서는 서명 점검이 멈춘다 |
| T015, T020 | 릴리스 안내문에 macOS의 `zip`을 따로 묶어 넣었다. 목록은 넘겨받은 파일에서만 만들고, 이 버전의 설치 파일이 아닌 것(`latest.yml` 등)은 넣지 않는다 | 계약 문서가 링크를 "실제로 만들어진 파일마다" 만들라고 정했다. 원본의 안내문에는 macOS의 `zip`이 없다 | 없음 |
| T016, T021 | 릴리스 알림 글에서 커밋 제목의 PR 번호와 티켓 번호를 링크로 만들지 않는다. 변경 목록은 `git log`의 제목 전체에서 만들고 40건에서 자른다 | 제목의 `(#번호)`는 거의 모두 원본의 PR 번호다. 이 저장소로 링크하면 다른 PR이 열리고, 원본으로 링크하면 FR-010을 어긴다. 원본의 스크립트는 `(#번호)`가 있는 제목만 골라서 포크의 커밋이 빠진다. 글이 서버의 길이 제한을 넘으면 릴리스의 마지막 작업이 실패한다 | research R9의 "PR 링크는 이 저장소를 가리킨다"와 다르다. R9를 같이 고친다(T046) |
| T025 | 작업 브랜치의 push와 초안 PR은 하지 않았다 | 담당자의 승인이 필요한 행동이다 | GitHub가 워크플로 파일을 읽는지의 확인이 T052로 미뤄진다 |
| T030, T032 | 스토어용 권한 파일을 `release/brand/entitlements.mas.plist`에 쓴다 | research R6은 `dist/brand/`로 정했는데, `dist/`는 패키징 설정의 `files`에 따라 통째로 앱에 들어간다. R6을 같이 고쳤다 | 없음. `release/`는 Git이 무시하고, 올리는 스크립트는 버전 폴더와 `*.yml`만 가져간다 |
| T038 | `pr-test-analysis-override.yml`의 실행 조건을 `github.event.repository.fork == false`로 바꿨다 | 원본의 조건은 "정본 저장소에서만 돈다"는 뜻이다. `github.repository`와 비교하면 언제나 참이 되어 조건이 없어진다. 저장소 이름을 글자로 적지 않는다는 결정(R13)도 지킨다 | 이 저장소가 나중에 GitHub의 포크 관계가 되면 재정의 명령이 돌지 않는다 |
| T040 | 보조 스크립트의 기본 저장소 이름 `mattermost/desktop`을 이 저장소로 바꿨다. `e2e/utils/cmt-channel-notify.js` 세 곳과 `e2e/utils/cmt-triage-verdict.js` 한 곳이다. 고친 원본 파일이 열일곱 개가 되었다 | 조사에서 놓친 자리다. 글자로 적힌 Mattermost의 값만 고친다는 결정의 대상이고, 그대로 두면 알림의 링크가 Mattermost의 저장소를 가리킬 수 있다 | 연결 지점이 하나 늘어서 원본 동기화 때 볼 파일이 하나 더 있다 |
| T042 | 저장소 설정의 점검을 실제 저장소를 상대로 실행하지 않았다. 가짜 `gh`로 명령줄의 동작만 확인했다 | 이 저장소에서 전에 해 둔 설정을 결정의 근거로 삼지 않는다는 담당자의 결정을 따랐다. 실제 실행은 준비가 끝난 뒤의 T068이다 | GitHub의 API 경로(외부 PR의 승인 설정, 커밋 해시 고정 설정)가 실제와 다르면 그 항목이 "확인하지 못함"으로 나온다. T068에서 확인한다 |
| T044 | 유지보수자용 문서의 비밀 값, 변수, 라벨의 표는 계약 문서(contracts/repository-settings.md)의 표에서 옮겼다 | 두 문서의 설명이 달라지지 않게 한다. 이름은 테스트가 자동화 목록과 대조한다 | 계약 문서의 설명을 고치면 유지보수자용 문서도 손으로 맞춰야 한다 |

## 미검증 목록

| 항목 | 이유 | 확인할 과제 |
|---|---|---|
| Windows와 macOS에서 서명 값이 있을 때의 서명 절과 서명 점검 | 서명 값이 없다. 서명 없는 빌드는 PR 40의 검사로 확인했다 | T069 |
| 사전 점검 워크플로의 실제 실행(재사용 워크플로의 호출, 권한, `aws s3 ls`의 종료 코드) | 태그의 실행이 필요하다 | T069 |
| 저장소 설정 점검의 실제 실행 | 결정 기록의 T042 | T068 |
| 릴리스, 서명, 업데이트 알림, 스토어, 나이틀리, 종단 테스트, 보조 자동화의 실제 동작 | 저장소 밖의 준비물이 필요하다 | B부(T067~T087) |

## 리뷰 기록

### T050: 독립 리뷰 (2027-01-02)

`requesting-code-review`의 양식으로 서브에이전트 한 개에 맡겼다. 대상은 작업 트리 전체(시작 커밋 `0ca059bc`와의 차이)이고, 리뷰는 읽기 전용이었다.
묻는 항목은 plan.md의 "프로젝트 검토"에 적은 네 가지에 서명 없는 산출물, 사전 점검의 정확성, 테스트, 문서를 더한 여덟 가지다.
리뷰어는 관련 테스트와 전체 Jest(125개 묶음 2778건)를 다시 돌렸고, 점검 함수를 일부러 망가뜨린 입력으로 확인했다. GitHub의 설정은 읽지 않았다.

판정은 "고친 뒤 반영 가능"이고 Critical은 없었다. 지적은 코드와 대조해서 모두 사실로 확인했다(`receiving-code-review`).
반영한 뒤 품질 게이트 아홉 개를 다시 실행했다. 모두 종료 코드 0이고, 단위 테스트는 125개 묶음 2814건, `npm run test:ci-utils`는 228건이 통과했다. 새 실패는 0개다.

| 지적 | 등급 | 확인한 내용 | 처리 |
|---|---|---|---|
| 사전 점검은 원본의 태그를 멈추지 못한다 | Important | GitHub는 태그가 가리키는 커밋의 워크플로 파일을 실행한다. 원본의 커밋에는 사전 점검이 없고, 비밀 값의 이름이 같아서 OKR Best의 값이 전달된다. 문서 다섯 곳의 설명이 틀렸다 | 명세의 Edge Cases, research R3과 R8, 계약 문서, 유지보수자용 문서, 준비 안내, 스크립트의 주석을 고쳤다. "막지 못하는 것"에 더했다. 커밋과 관계없이 막는 방법은 담당자가 정할 일로 남겼다 |
| 사전 점검이 빌드를 실제로 막는지 검사하는 테스트가 없다 | Important | `needs:` 한 줄을 지워도 점검이 통과했다 | 점검에 규칙을 더했다(`preflight-not-gating`). 초안 릴리스의 토큰과 권한을 검사하는 테스트를 더했다 |
| `nightly-builds.yaml`의 권한이 모든 나이틀리 작업에 퍼진다 | Important | 맨 위의 `contents: write`와 `id-token: write`가 호출되는 워크플로의 빌드 작업까지 내려간다 | 권한을 작업 단위로 좁혔다. `nightly-main.yml`에 맨 위의 읽기 권한을 더했다 |
| `nightly-rainforest.yml`이 파일의 이름을 `mattermost`라는 글자로 바꾼다 | Important | 146~147행의 패턴이 O'talk의 파일에는 맞지 않아서 아무 파일도 바뀌지 않는다. 계획에서도 놓쳤다 | 패턴을 O'talk의 패키지 이름에 맞췄다. 같은 규칙으로 실제 파일 이름이 바뀌는 것을 확인했다 |
| 점검이 읽지 않는 파일이 있다 | Important | 목록의 워크플로와 스크립트만 읽었다. 저장소 안의 액션, 워크플로가 실행하는 다른 스크립트, fastlane은 읽지 않았다. 실행 조건의 변화, 소유자의 대소문자, `secrets['이름']` 모양도 놓쳤다 | 규칙 네 가지를 더하고(`unlisted-script`, `upstream-literal`, `untrusted-trigger`, `preflight-not-gating`) 두 가지를 고쳤다. 금지하는 값의 호스트 패턴을 넓혔다. 자동화 목록에 스크립트 다섯 개를 더했다 |
| 유지보수자용 문서의 안내 하나가 동작하지 않는다 | Important | 브랜드 값이 비어서 멈춘 릴리스는 다시 돌려도 같은 커밋의 값을 읽는다 | 비밀 값과 브랜드 값의 경우를 나눠서 고쳤다 |
| 보호 범위가 실제보다 강하게 적혀 있다 | Important | `MATTERMOST_BUILD_GH_TOKEN`을 등록하면 쓰기 권한자가 버전 태그를 만들 수 있다. 쓰기 권한자가 `master`에 직접 push하면 배포 저장소의 역할을 받을 수 있다 | 계약 문서와 유지보수자용 문서, 준비 안내의 "막지 못하는 것"에 더했다. `master`의 직접 push를 막는 설정을 권장 항목으로 더했다. 어느 쪽으로 할지는 담당자가 정한다 |

리뷰어가 Minor로 적은 것 가운데 효과가 큰 것은 함께 고쳤다.

| 지적 | 처리 |
|---|---|
| 릴리스 스크립트가 안내하는 `git push --follow-tags`가 로컬에 남은 원본의 태그를 올린다 | 첫 번째 Important와 이어지는 실제 경로여서 Important로 다시 매겼다. 유지보수자용 문서에 로컬의 원본 태그를 지우는 명령과 이름으로 올리는 절차를 적었다. origin에는 `v*` 태그가 없는 것을 확인했다 |
| 알림 글이 가장 나중에 만든 태그를 이전 버전으로 본다 | 버전의 순서에서 바로 아래 버전을 고르게 했다. 리뷰어가 제안한 "가장 가까운 조상 태그"는 쓰지 않았다. 릴리스 태그는 릴리스 브랜치에만 있어서 새 판의 첫 시험판에서 조상 태그가 없기 때문이다 |
| 사전 점검이 `release-`로 시작하는 모든 브랜치를 릴리스 브랜치로 본다 | `release-<주>.<부>` 모양만 보게 했다 |
| 배포 저장소의 자리가 `/`로 끝나지 않으면 "이미 올라간 버전"의 확인이 조용히 통과한다 | 모양을 확인해서 이름으로 알리게 했다. AWS 명령의 종료 코드를 해석하는 부분에 테스트를 더했다 |
| 저장소 설정의 점검이 태그 규칙의 우회 목록을 읽지 않는다 | "맞음"에 우회 목록은 화면에서 확인하라는 말을 붙였다 |

과제별 실패·통과 증거:

| 고친 것 | 구현 전 | 구현 후 |
|---|---|---|
| 점검의 규칙 네 가지와 두 가지 보완 | 새 검사 14건 실패 | `brand/src/audit/automation.test.ts` 통과. 실제 저장소의 검사가 `nightly-rainforest.yml` 146·147행, `scripts/release.sh` 45행, 목록에 없는 스크립트 다섯 개를 지목했고, 고친 뒤 통과했다 |
| 사전 점검을 기다리는지의 검사 | `release.yaml`에서 `needs:`를 지우면 7개 작업이 `preflight-not-gating`으로 지목된다(되돌렸다) | 통과 |
| 초안 릴리스의 토큰 | 원본의 토큰으로 되돌리면 1건 실패(되돌렸다) | 통과 |
| 나이틀리의 권한 | 2건 실패(맨 위에 쓰기 권한이 있다) | 통과 |
| 사전 점검의 보완 | 5건 실패 | `brand/src/ci/preflight.test.js` 29건 통과 |
| 알림 글의 이전 버전 | 6건 실패 | `brand/src/ci/releasePost.test.js` 통과 |
| 저장소 설정 점검의 우회 목록 안내 | 1건 실패 | 통과 |

리뷰어가 판단하지 않고 넘긴 것에 대한 결정:

| 넘긴 것 | 결정 | 틀렸을 때의 비용 |
|---|---|---|
| 커밋 해시로 고정한 Mattermost의 공개 액션과 재사용 워크플로의 내용 | 계약 문서의 기록대로 둔다. 종단 테스트와 PR 분석의 것은 조사에서 소스를 읽었다. 알림 액션과 커밋 상태 액션, 번역 검사는 이 실행에서 다시 읽지 않았다 | 액션이 다른 곳으로 값을 보내면 알 수 없다. 해시로 고정되어 있어서 내용이 바뀌지는 않는다 |
| GitHub에서만 알 수 있는 동작(워크플로 파일의 수락, 호출된 워크플로의 권한, 호출된 워크플로 안의 `GITHUB_WORKFLOW`, 꺼 둔 재사용 워크플로의 호출) | 미검증으로 둔다. T052의 PR과 T069, T077, T080에서 확인한다 | 첫 실행에서 실패할 수 있다. 서명 점검의 이름 목록에는 호출하는 쪽과 호출되는 쪽의 이름이 모두 있다 |
| 대기인 워크플로 14개와 그 스크립트. `snyk-sbom.yml`이 Mattermost의 재사용 워크플로에 `secrets: inherit`를 넘긴다 | B부에서 다룬다. T086에서 켜기 전에 고정한 커밋의 그 워크플로가 `SNYK_TOKEN`만 읽는지 다시 확인한다 | 그 워크플로가 다른 비밀 값을 읽으면 Mattermost가 관리하는 코드에 값이 전달된다 |
| 원본의 동작을 그대로 둔 것: `nightly-main.yml`을 손으로 실행하면 사전 점검 없이 그 버전의 폴더를 덮어쓴다. `update-latest-version.yml`은 파일이 없는 버전도 안내할 수 있다. 커밋 제목이 알림 글에 그대로 들어간다. `run:` 안에서 `${{ }}`를 쓴다 | 그대로 둔다. 앞의 두 가지는 "막지 못하는 것"과 릴리스 절차의 순서로 문서에 적었다 | 쓰기 권한자의 실수나 악의로 게시한 파일이 바뀔 수 있다. 쓰기 권한의 범위가 통제다 |
| 시험용 저장소의 이름이 실행 기록에 보인다 | research R11의 결정대로 둔다. 저장소 변수는 공개되어도 되는 값만 담는다고 문서에 적혀 있다 | 버킷의 이름이 알려진다. 쓰기는 키가 있어야 한다 |
| 사전 점검을 더한 뒤에도 60분 안에 끝나는지(SC-003) | 미검증. T069에서 잰다 | |

미루는 Minor:

| 지적 | 미루는 이유 |
|---|---|
| 개발자의 셸에 `AZURE_CLIENT_ID`가 있고 브랜드의 서명 값이 비어 있으면 어떤 대상도 패키징되지 않고 Jest의 일부 묶음이 읽히지 않는다 | research R4가 정한 동작이다. 담당자가 값을 알려 주면(T067) 없어진다 |
| 서명이 필요한 워크플로에서 `forceCodeSigning`을 켜면 인증서의 종류가 틀린 경우도 확실히 멈춘다 | 설계의 보강이다. 지금도 그 경우는 공증에서 실패한다. 첫 시험판(T069)에서 서명 실패의 모습을 본 뒤에 정한다 |
| 서명 값 네 개의 이름이 세 파일에 적혀 있다 | 세 파일이 쓰는 모양이 달라서 지금은 두었다 |
| `release.yaml`에서 알림의 줄이 없어지면 규칙 8이 할 일이 없어진다 | 원본의 값이 돌아오면 금지하는 값의 규칙이 잡는다 |
| 나이틀리는 역할이나 버킷, 웹훅이 빠지면 서명한 빌드 두 개를 만든 뒤에야 실패한다 | 원본의 동작이다. 나이틀리를 켜기 전에 저장소 설정의 점검으로 확인한다(T077) |
| 점검이 `container:`와 `docker://`의 이미지를 보지 않는다 | 지금 그런 줄을 쓰는 워크플로가 없다 |
| `src/common/brandValues.ts`에 CI에서만 쓰는 값(서명 계정, 결과 수집 서비스의 주소)이 함께 들어가서 앱에 실린다 | 모두 공개 값이다. 사본에서 빼려면 생성 도구와 사본의 검사를 함께 고쳐야 한다 |

### T051: 완료 전 검증과 명세와의 비교 (2027-01-02)

`verification-before-completion`: 위의 품질 게이트를 리뷰 반영 뒤의 작업 트리에서 다시 실행한 결과로 판단했다. 이전 실행의 결과를 쓰지 않았다.

`speckit-converge`(A부의 범위): 명세의 요구사항과 계획의 결정, 과제를 지금의 작업 트리와 대조했다. B부의 과제(T053~T091)와 그 과제가 확인할 성공 기준은 이 비교의 대상이 아니다.

| 대조한 것 | 결과 |
|---|---|
| FR-001, FR-004, FR-025: 서명 설정과 서명 값의 자리 | 충족. 서명 절, 서명 점검, 사전 점검과 그 테스트 |
| FR-005~FR-010: 릴리스 자동화 | 저장소 안의 부분은 충족. `release.yaml`의 연결, 안내문과 알림 글의 생성기, 릴리스 스크립트의 원격 패턴. 실제 실행은 T069 |
| FR-011~FR-016: 배포 주소와 업데이트 알림 | 충족. 브랜드 값 세 개와 업데이트 주소의 계약 테스트. 실제 알림은 T074 |
| FR-017~FR-019: Mac App Store | 저장소 안의 부분은 충족. 권한 파일의 변환, `release-mas.yaml`의 연결. 팀 식별자와 스토어 주소는 T067, T075 |
| FR-020, FR-026: 자동화의 대체와 기록 | 동작하는 워크플로 14개에 대해 충족. 자동화 점검과 기록 네 곳. 대기인 14개는 B부 |
| FR-021: PR의 검사 | 로컬에서 충족(서명 값 없는 패키징). 세 운영체제의 확인은 T052 |
| FR-023: GitHub가 제공하는 러너 | 충족. 동작하는 워크플로의 `runs-on:`은 모두 GitHub가 제공하는 러너의 이름이다. 종단 테스트의 워크플로는 러너의 이름을 입력값으로 받으며 대기 상태다 |
| FR-024, FR-027, FR-031, FR-033: 문서 | 충족. 유지보수자용 문서와 이름을 대조하는 테스트 |
| FR-028, FR-030, FR-032: 나이틀리, 알림의 이름과 아이콘, 보조 자동화 | 값을 기다리지 않는 부분은 충족. 나머지는 B부 |
| FR-007, FR-022, FR-029, SC-001~SC-009, SC-011: 저장소 설정과 실제 실행 | B부의 과제에 있다(미검증 목록) |
| 고치지 않기로 한 파일 | 충족. `package.json`, `electron-builder.ts`, `resources/`, `i18n/`, `src/`의 원본 파일에 차이가 없다 |

A부에서 남은 과제는 담당자의 승인이 필요한 세 개다: T004(워크플로 12개를 끄는 일), T025(작업 브랜치의 push와 초안 PR), T052(PR과 반영). 새로 더할 과제는 없다.
구현과 검증에서 달라진 설계는 모두 해당 문서에 반영했다(명세의 Edge Cases 두 항목, research R3·R6·R8·R9·R11·R13·R14, 데이터 모델의 자동화 목록, 계약 문서 두 개, 준비 안내 두 개).

### T004: 대기인 워크플로를 끈 결과 (2027-01-02)

담당자의 승인을 받아 `gh workflow disable <파일> -R okrbest/okrbest-desktop`으로 열두 개를 껐다. 작업 브랜치를 올리기 전에 했다.

`nightly-builds.yaml`, `e2e-pr-trigger.yml`, `e2e-functional.yml`, `e2e-functional-template.yml`, `e2e-label-cleanup.yml`, `e2e-tests-rerun.yml`, `cmt-provisioner.yml`, `compatibility-matrix-testing.yml`,
`pr-test-analysis.yml`, `pr-test-analysis-override.yml`, `docs-impact-review.yml`, `snyk-sbom.yml`

끈 뒤 `gh workflow list --all`의 상태를 `brand/automation.json`의 `enabledOnGitHub`와 대조했다. 목록의 28개 가운데 27개가 기대한 상태와 같고, 꺼진 것은 열두 개다.
나머지 하나(`otalk-release-preflight.yml`)는 이 기능이 새로 만든 파일이어서 `master`에 반영되기 전에는 GitHub의 목록에 없다.

### T025, T052: 작업 브랜치의 push와 PR (2027-01-02)

담당자의 승인을 받아 `003-otalk-distribution-impl`을 origin에 올리고 `master`로 가는 PR 40을 열었다. T025의 초안 PR은 따로 열지 않고 이 PR로 같은 확인을 했다.

첫 실행(커밋 `56b2f24a`)의 결과:

| 확인한 것 | 결과 |
|---|---|
| 시작한 워크플로 | `ci`, `CodeQL`, `Workflow wiring` 세 개. 꺼 둔 워크플로(종단 테스트의 라벨 붙이기, PR의 테스트 분석, 문서 영향 검토)는 시작하지 않았다(FR-031) |
| 워크플로 파일 | "workflow file issue"로 실패한 실행이 없다. 사전 점검을 호출하는 부분은 태그의 실행에서만 평가되므로 T069에서 확인한다 |
| `build-linux` | 통과(10분 17초). Linux arm64의 패키징이 여기에 들어 있다 |
| `build-mac-no-dmg` | 통과(6분 8초). 서명 값 없이 감싼 `beforePack`이 macOS에서 동작한다 |
| `build-win-no-installer` | **실패**. 테스트 단계에서 1건 실패(2796건 통과, 17건 건너뜀) |
| `report-test-results` | **실패**. Windows의 테스트 단계가 실패해서 결과 파일이 올라가지 않은 결과다 |
| `Analyze (javascript)`, `CodeQL`, `Workflow wiring` | 통과 |

Windows의 실패는 `systematic-debugging`의 순서로 다뤘다.

- 증상: `brand/src/ci/preflight.test.js`의 "should run the check of this directory and be started by a call only" 한 건이 Windows에서만 실패했다.
- 원인: 검사의 정규식이 줄바꿈을 `\n`으로 고정해 두었다. 저장소에 `.gitattributes`가 없어서 Windows의 러너는 워크플로 파일을 CRLF로 받는다. 같은 파일을 CRLF로 바꾼 글자에 정규식을 적용해서 로컬에서 재현했다(LF는 맞고 CRLF는 맞지 않는다).
- 제품 코드의 문제가 아니다. 같은 파일을 읽는 다른 검사와 자동화 점검은 Windows에서 통과했다.
- 고친 것: 그 묶음의 검사 세 개를 LF와 CRLF 두 가지로 모두 돌리게 하고(CRLF 쪽이 실패하는 것을 먼저 확인했다) 정규식이 두 줄바꿈을 모두 받게 했다. 로컬의 `npm run check`는 종료 코드 0, 125개 묶음 2817건이다.

두 번째 실행(커밋 `611462a6`)의 결과:

| 검사 | 결과 |
|---|---|
| `build-linux` | 통과(6분 58초) |
| `build-mac-no-dmg` | 통과(4분 30초) |
| `windows-install-deps`, `build-win-no-installer` | 통과(53초, 7분 33초) |
| `report-test-results`, `Unit Tests (Jest)` | 통과 |
| `Analyze (javascript)`, `CodeQL`, `Workflow wiring` | 통과 |

이것으로 확인한 것은 다음과 같다.

- 세 운영체제의 빌드와 테스트가 비밀 값 없이 통과한다(FR-021, US5의 3번).
- 감싼 `beforePack`과 서명 절이 Windows와 macOS, Linux arm64에서 서명 값 없이 지금과 같이 동작한다.
- GitHub가 고친 워크플로 파일을 읽는다. 사전 점검을 호출하는 부분과 나이틀리의 권한은 그 워크플로가 실제로 돌아야 평가되므로 T069와 T077에 남아 있다.

세 번째 실행(커밋 `1dcd8643`, 문서만 바꾼 커밋)에서도 검사 9개가 모두 통과했고, GitHub가 PR을 충돌 없이 병합할 수 있는 상태로 표시했다.

### T052: 반영 (2027-01-02)

담당자의 승인을 받아 PR 40을 rebase merge로 `master`에 반영한다. 이 기록을 담은 커밋이 `master`에 있으면 반영이 끝난 것이다.
rebase merge는 커밋을 새 해시로 다시 만들기 때문에, 이 문서에 적은 작업 브랜치의 해시(`8bf4b2ee`, `778d2071`, `56b2f24a`, `611462a6`, `1dcd8643`)는 `master`의 해시와 다르다. 커밋의 제목과 내용은 같다.
반영한 뒤의 확인(병합 결과의 품질 게이트, 대기인 워크플로에 새 실행이 없는지)은 PR 40의 댓글에 남긴다.

이것으로 A부의 과제 52개가 모두 끝났다. 남은 과제는 담당자의 준비물이 있어야 하는 B부(T053~T091)다.

