# Implementation Plan: O'talk 리브랜딩 (단계 1)

**Branch**: `002-otalk-rebrand` | **Date**: 2026-12-31 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/002-otalk-rebrand/spec.md`

**Note**: 근거가 된 조사는 [research.md](research.md), 승인된 설계는 [전략 문서](../../spec-docs/otalk-rebrand-strategy.md)다.

## Summary

데스크톱 앱이 O'talk으로 보이고 Mattermost 공식 앱과 따로 설치되게 한다. 포크 소유의 `brand/` 디렉터리에 값(`brand.json`)과 자산, 코드를 모으고,
원본 파일에는 그 값을 읽는 연결 지점만 둔다. `package.json`, `src/assets`, 번역 카탈로그, `resources/`는 고치지 않는다.

핵심 방법은 네 가지다.

1. **이름**: 패키징의 제품명에는 파일 이름 `Otalk`을 넣고, 표시 이름 `O'talk`은 운영체제별 표시 항목과 메인 번들의 첫 모듈(bootstrap)이 넣는다. bootstrap은 경로를 먼저 고정한 뒤 앱 이름을 바꾼다(research R1).
   빌드 설정 파일 세 개는 내보내는 설정을 `brand/`의 함수로 감싸는 줄만 고친다(R14).
2. **자산**: 실행 중에 읽는 아이콘은 복사 규칙으로 덮어쓰고, 패키징이 읽는 아이콘은 경로를 지정하며, 화면 안의 로고 컴포넌트는 빌드할 때 바꿔 끼운다(R3). 아이콘은 Figma 원본에서 스크립트로 만든다(R4).
3. **문구**: 번역 카탈로그가 앱으로 들어오는 한 지점에서 제품명을 바꾼다. 영어와 한국어를 포함한 카탈로그 파일은 고치지 않는다(R5).
4. **점검**: 브랜드 점검과 유지 항목 테스트를 `brand/src/` 아래의 Jest 테스트로 두어 `npm run check`에 포함시킨다(R11).

값은 `brand/brand.json` 한 곳에 정의한다. `src/`의 연결 지점은 그 사본인 `src/common/brandValues.ts`로 값을 읽는다.
`check-build-config`가 `buildConfig.ts`를 단독으로 컴파일하기 때문에 `src/` 밖의 파일을 가져올 수 없어서다(R13).

### 전략 문서와 달라진 점

| 항목 | 전략 문서 | 이 계획 | 상태 |
|---|---|---|---|
| 영어·한국어 문구 | 코드의 메시지 정의 12곳을 `{appName}`으로 바꾸고 `i18n/ko.json`의 8개 키를 고친다(7절, 15절 4번) | 카탈로그와 메시지 정의를 고치지 않고 한 지점에서 처리한다(R5) | 담당자가 2026-12-31에 승인했다 |
| 연결 지점의 수 | 약 15개 파일 | 원본 파일 18개와 원본 테스트 5개(R9) | 조사 결과 |
| `scripts/linux_dev_setup.js` | 연결 지점 | 고치지 않는다. 개발용이며 배포물에 들어가지 않는다 | 조사 결과 |
| 서버의 기본 사이트 이름 | 언급 없음 | `O'talk`도 기본값으로 본다(R9의 14번, FR-026) | 담당자가 2026-12-31에 승인했다 |
| "앱 및 기능"과 작업 관리자, macOS 메뉴 막대 | "일부 표면은 `Otalk`으로 보여도 된다" | 어느 표면인지 확정했다(R1). "앱 및 기능"은 패치로 `O'talk`을 시도한다(R8) | 조사 결과 |

표의 "전략 문서" 열은 처음 승인된 내용이다. 승인을 받은 뒤 전략 문서의 6절, 7절, 15절을 이 계획과 같은 내용으로 고쳤다.

## Technical Context

**Language/Version**: TypeScript 5.3.3, JavaScript(설정과 스크립트), Node.js 24(`.nvmrc`)

**Primary Dependencies**: Electron 45.8.0, electron-builder 26.6.0, webpack 5.100.2(copy-webpack-plugin 10.2.4, html-webpack-plugin 5.5.0), React 17.0.2, react-intl 6.6.2, `@electron/fuses` 1.8.0, patch-package 8.0.1. 루트 의존성은 더하지 않는다. 아이콘 생성 도구만 `brand/tools/`의 별도 패키지에 `sharp`을 둔다

**Storage**: 해당 없음. 사용자 데이터의 형식은 바꾸지 않고 저장 위치의 이름만 `Otalk`이 된다. 기존 설치본의 데이터는 읽지 않는다

**Testing**: Jest 29.4.1(`**/src/**/*.test.{js,ts}`, `brand/src/`도 포함된다), node:test(`scripts/*.test.mjs`), Playwright(`e2e/`)

**Target Platform**: Windows(x64, arm64), macOS(x64, arm64, universal), Linux(x64, arm64)

**Project Type**: desktop-app(Electron). 메인 프로세스, 내부 화면(렌더러), preload로 나뉜다

**Performance Goals**: 시작 시간과 메모리에 눈에 띄는 변화가 없어야 한다. bootstrap은 사용자 데이터 경로를 읽어 고정하는 일만 하고, 문구 처리는 카탈로그를 읽을 때 한 번 실행된다

**Constraints**: `package.json`, `src/assets/**`, `i18n/*.json`, `resources/**`, 원본 소스의 저작권 헤더를 고치지 않는다. 경로에 아포스트로피가 없어야 한다. User-Agent의 `Mattermost/<버전>` 토큰과 `mattermost://` 스킴을 유지한다. Mattermost 소유의 주소로 요청을 보내지 않는다. 서명은 하지 않는다.
`src/common/config/buildConfig.ts`와 `src/common/constants.ts`는 `src/` 밖의 파일과 JSON을 가져오면 안 된다(R13)

**Scale/Scope**: 포크 소유의 새 디렉터리 1개(`brand/`)와 `src/` 안의 생성 파일 1개(`src/common/brandValues.ts`), 연결 지점이 되는 원본 파일 18개, 원본 테스트 5개 수정, 생성하는 아이콘 약 45개, 처리하는 문구 키 12개, 패키지 대상 9종

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

constitution 1.0.0의 원칙 VIII~XI는 초안이며 확정 절차를 거치지 않았다(`specs/001-adopt-workflow/tasks.md`의 T025). 아래 판정은 초안의 문구를 기준으로 했다.

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. 작업 브랜치와 선형 반영 | 통과 | `002-otalk-rebrand`에서 작업하고 `master`에는 `--ff-only`로 반영한다 |
| II. 기존 아키텍처와 규칙 | 통과 | 프로세스 경계와 IPC 구조를 바꾸지 않는다. 생성 파일(`i18n/en.json`, `api-types/lib/`)을 고치지 않는다. 원본의 저작권 헤더와 기본 헤더 규칙을 그대로 두고, `brand/`에만 적용하는 규칙을 더한다 |
| III. 도구와 검사 | 통과(사유 기록) | 루트의 `package.json`과 lock 파일을 고치지 않는다. 아이콘 생성 도구의 의존성을 `brand/tools/`의 별도 lock 파일로 둔다. Complexity Tracking 참조 |
| IV. 증거 | 통과 | 동작을 바꾸는 부분(bootstrap, 문구 처리, User-Agent, 스킴, 점검)은 실패하는 테스트부터 쓴다. `quickstart.md`를 실행하고 SC별 결과를 `verification.md`에 적는다 |
| V. 역할 분담 | 통과 | 계획과 과제는 이 디렉터리의 산출물 하나로 관리하고, 구현은 구현 규율의 Superpowers 절차를 따른다 |
| VI. 경로 | 통과 | 문서와 설정에 저장소 상대 경로만 쓴다 |
| VII. 한국어 | 통과 | |
| VIII. 프로세스 경계와 IPC | 통과 | 외부 API의 범위와 인자 검증, fuses를 바꾸지 않는다. 정책을 읽는 경로와 딥링크 진입 지점을 고치므로 단순 수정이 아니라 이 명세로 다룬다 |
| IX. 세 플랫폼 | 통과 | 운영체제별 확인 대상과 방법을 정했다(R10). 확인하지 못한 운영체제는 미검증으로 적는다 |
| X. 문자열은 영어 원문에서 시작 | 통과(사유 기록) | 새 문자열을 만들지 않고 번역 카탈로그를 고치지 않는다. 기존 키의 표시만 바꾸는 브랜드 문구를 `brand/messages/`에 둔다. Complexity Tracking 참조 |
| XI. 포크의 값과 원본의 값 | 통과 | 고친 원본 파일을 연결 지점 목록, 운영 문서의 표, 보호 경로에 기록한다. 업데이트와 오류 보고를 끄고, 서명과 배포가 동작한다고 가정하지 않는다 |

Phase 1 설계 뒤에 다시 확인했다. 판정은 같다.

## Project Structure

### Documentation (this feature)

```text
specs/002-otalk-rebrand/
├── spec.md              # 명세
├── plan.md              # 이 파일
├── research.md          # Phase 0: 결정 12개와 근거
├── data-model.md        # Phase 1: 브랜드 정의와 목록 파일의 구조
├── quickstart.md        # Phase 1: 검증 절차
├── contracts/
│   ├── server-contracts.md   # 서버와의 약속(유지 항목)
│   └── os-identity.md        # 운영체제에 보이는 이름과 식별자
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks가 만든다
```

### Source Code (repository root)

```text
brand/                                  # 포크 소유. 원본에 없는 디렉터리
├── brand.json                          # 모든 브랜드 값의 유일한 정의
├── README.md                           # 값을 바꾸는 방법, 아이콘을 다시 만드는 방법, 문구 처리의 설명
├── UPSTREAM-CHANGES.md                 # 변경 고지 파일. 설치 패키지에 들어간다
├── connection-points.json              # 고친 원본 파일의 목록
├── audit-allowlist.json                # 점검의 예외와 이유
├── messages/
│   └── en.json                         # 통째로 바꿀 문구
├── assets/                             # src/assets와 같은 경로 구조
│   ├── source/                         # Figma에서 받은 원본과 SOURCE.md
│   ├── manifest.json                   # 생성 파일의 목록과 규칙
│   ├── icon.icns, icon.ico, appicon_48.png, appicon_with_spacing_32.png
│   ├── windows/, osx/, linux/, thumbnails/
├── policy/                             # 정책 템플릿과 예시
├── src/                                # Jest가 테스트를 찾는 경로(**/src/**)
│   ├── main/bootstrap.ts               # 경로 고정과 표시 이름 설정
│   ├── common/                         # 값 읽기, 문구 처리, 딥링크 정규화, User-Agent 토큰 판별, 사이트 이름 판별
│   ├── renderer/                       # Logo, LoadingIcon의 대체 컴포넌트
│   ├── packaging/                      # 빌드 설정을 감싸는 함수(builder.js, webpackMain.js, webpackRenderer.js)
│   ├── audit/                          # 네 가지 점검
│   └── contracts/                      # 유지 항목, 운영체제 식별자, 사본 일치의 테스트
└── tools/                              # 아이콘 생성 도구(자체 package.json과 lock 파일), 값 사본을 만드는 스크립트

src/common/brandValues.ts               # 포크 소유. brand/brand.json에서 만든 사본(R13). 손으로 고치지 않는다

# 원본 파일의 연결 지점 (research R9)
electron-builder.ts
webpack.config.main.js
webpack.config.renderer.js
scripts/afterpack.js
patches/app-builder-lib+26.6.0.patch
.eslintrc.json
i18n/i18n.ts
src/main/app/initialize.ts
src/main/app/utils.ts
src/main/ParseArgs.ts
src/main/utils.ts
src/main/updateNotifier.ts
src/main/notifications/dnd-windows.ts
src/common/constants.ts
src/common/config/buildConfig.ts
src/common/config/policyConfigLoader.ts
src/app/serverHub.ts
src/app/views/webContentEventsCommon.ts # 코드 리뷰 뒤에 더했다. src/main/AutoLauncher.ts는 목록에서 뺐다

# 값이 바뀌어 함께 고치는 원본 테스트
src/common/config/policyConfigLoader.test.js
src/app/menus/appMenu/help.test.js
e2e/specs/server_management/popout_windows.test.ts
e2e/specs/menu_bar/help_menu.test.ts
e2e/specs/policy/policy.test.ts

# 함께 갱신하는 워크플로 파일
spec-docs/workflow.md                   # "수정한 원본 소유 파일" 표
.specify/workflow.env                   # UPSTREAM_PROTECTED_PATHS
```

**Structure Decision**: 기존의 단일 프로젝트 구조(`src/main`, `src/app`, `src/common`, `src/renderer`)를 그대로 쓴다. 새 코드는 모두 `brand/` 아래에 둔다.
`src/`의 연결 지점은 값을 `common/brandValues`로 읽고(R13), 로직이 필요하면 `brand/src/`의 함수를 상대 경로로 가져온다. 새 경로 별칭은 만들지 않는다(R12).
빌드 설정 파일 세 개는 `brand/src/packaging/`의 함수로 감싼다(R14). `brand/src/`라는 이름은 Jest의 테스트 탐색 조건에 맞추기 위한 것이다(R11).

### 구현 순서

사용자 시나리오의 우선순위를 따른다. 각 단계는 따로 확인할 수 있다.

| 순서 | 내용 | 대응하는 시나리오와 요구사항 |
|---|---|---|
| 0 | 기반: `brand/brand.json`, 값 읽기와 사본, `.eslintrc.json`의 규칙, 빌드 설정을 감싸는 연결, 연결 지점 목록과 점검의 뼈대 | FR-020, FR-022 |
| 1 | 이름: 패키징 설정, bootstrap, 진입점, `afterpack.js`, 자동 실행 항목의 이름 확인, HTML 제목 | US1, FR-001~FR-003 |
| 2 | 아이콘: Figma 원본 받기, 생성 도구, 덮어쓰기, 로고 컴포넌트 | US1, FR-004, FR-005 |
| 3 | 식별자: 앱 식별자, upgradeCode, MSI 템플릿 패치, 정책 경로와 템플릿 | US2, US5, FR-006~FR-009 |
| 4 | 서버와의 약속: User-Agent 정리, 스킴, 기본 사이트 이름, 유지 항목 테스트 | US3, FR-010~FR-013, FR-026 |
| 5 | 문구와 링크: 브랜드 문구 처리, 주소, 업데이트 끄기 | US4, FR-014~FR-019 |
| 6 | 유지보수: 네 점검의 완성, 변경 고지 파일, 운영 문서의 표와 보호 경로, 원본 테스트 수정 | US6, FR-021, FR-023, FR-024 |
| 7 | 검증: Linux 패키지, CI 산출물, 직접 확인, `verification.md` | SC-001~SC-009, FR-025 |

1단계의 초반에 세 운영체제의 패키지를 한 번 만들어서(로컬과 CI) 이름이 기대한 곳에 들어가는지 먼저 확인한다. 전략 문서 14절의 첫 위험에 대한 대응이다.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| 원칙 III: `brand/tools/`에 루트와 별개인 `package.json`과 lock 파일을 둔다 | SVG를 그림으로 바꿀 도구가 루트 의존성과 이 환경에 없고, 루트의 `package.json`은 고칠 수 없다(FR-020) | 시스템 도구를 설치해 쓰면 개발자마다 결과가 달라져 FR-005(같은 원본에서 같은 결과)를 지킬 수 없다. 생성 결과를 커밋하므로 이 패키지는 아이콘을 다시 만들 때만 설치한다 |
| 원칙 X: 사용자에게 보이는 문구 일부를 메시지 정의가 아니라 `brand/messages/`에 둔다 | 치환만으로 문법이 맞지 않는 문구가 있다(영어의 관사). 메시지 정의를 고치면 원본 파일 수정이 8개 늘고 원본의 번역 갱신과 충돌한다 | 새 문자열을 만드는 것이 아니라 허용 목록에 있는 기존 키의 표시만 바꾼다. 키가 허용 목록에 없으면 점검이 실패한다 |
| 원본 테스트 5개를 고친다 | 정책 경로, 문제 신고 주소, HTML 제목을 단정하는 테스트가 값의 변경으로 실패한다 | 테스트를 그대로 두면 품질 게이트가 실패한다. 값을 브랜드 정의에서 읽게 고쳐서 다음 변경 때 다시 고치지 않게 한다 |
| FR-020: 브랜드 값의 사본 `src/common/brandValues.ts`를 `src/` 안에 둔다 | `check-build-config`가 `buildConfig.ts`를 단독으로 컴파일해서 `src/` 밖의 파일과 JSON을 가져올 수 없다(R13). `package.json`의 명령은 고칠 수 없다 | 값을 두 원본 파일에 직접 적으면 주소를 바꿀 때 세 곳을 고쳐야 한다. 사본은 스크립트가 만들고, 정의와 다르면 테스트가 실패한다 |

## 프로젝트 검토

- 시작 브랜치와 기준 커밋: `002-otalk-rebrand`, `3726686d`(전략 문서와 명세를 커밋한 상태). `master`는 `f4d1245a`, 원본은 `79e97729`다.
- 관련 프로젝트 지침과 필요한 스킬: 루트 `AGENTS.md`, `src/main/AGENTS.md`, `src/common/config/AGENTS.md`, `src/renderer/AGENTS.md`, `e2e/AGENTS.md`, `i18n/README.md`.
  구현에는 `using-git-worktrees`, `subagent-driven-development` 또는 `executing-plans`, `test-driven-development`, `systematic-debugging`, `requesting-code-review`, `receiving-code-review`, `verification-before-completion`을 쓴다.
  Figma 원본을 받을 때는 Figma MCP의 `download_assets`를 쓴다.
- 영역별 변경을 나눌 방법: "구현 순서" 표의 단계마다 커밋을 나눈다. 포크 소유 파일(`brand/`)과 원본 파일의 연결 지점을 같은 단계 안에서도 따로 커밋해서, 원본 동기화 때 연결 지점의 변경만 골라 볼 수 있게 한다.
- worktree 준비·재사용 방법과 새 환경으로 전달할 명세 커밋: 구현 전에 이 디렉터리의 산출물(계획, 조사, 계약, 검증 절차, 과제)을 커밋하고, 그 커밋에서 worktree를 만든다. 새 worktree에서는 `npm ci`를 먼저 실행한다.
- Superpowers 실행 방식, 태스크 ID·의존성 전달 방법: 0단계(기반)는 뒤의 모든 단계가 의존하므로 순차로 한다. 1~6단계는 `brand/`의 파일이 서로 다르면 병렬로 할 수 있지만,
  `brand/src/packaging/builder.js`, `brand/brand.json`, `src/main/app/initialize.ts`는 여러 단계가 함께 고치므로 그 파일을 고치는 과제는 순차로 둔다.
  `electron-builder.ts`와 웹팩 설정 두 개는 감싸는 줄을 한 번만 고친다. 과제 ID와 선행 과제는 [tasks.md](tasks.md)에 적는다.
- 명세 준수·코드 품질 리뷰 방법과 독립 리뷰 지원 여부: 단계마다 FR·SC와 대조하는 리뷰를 하고, 마지막에 전체 diff를 리뷰한다. 서브에이전트를 쓸 수 있는 환경에서는 독립 리뷰로 하고, 아니면 순차 diff 검토로 하며 그 사실을 적는다.
- 원본 충돌 가능성과 포크가 수정한 원본 소유 파일에 대한 영향: 고치는 원본 파일이 18개와 테스트 5개로 늘어난다. 원본의 최근 300개 커밋에서 `electron-builder.ts`는 7번, `src/common/constants.ts`는 7번, `src/main/utils.ts`는 4번 바뀌었다.
  `patches/app-builder-lib+26.6.0.patch`는 원본이 패키징 도구의 판을 올릴 때 파일 이름이 바뀌므로 그때마다 다시 적용해야 한다. 모든 연결 지점을 운영 문서의 표와 `UPSTREAM_PROTECTED_PATHS`에 넣는다.
- 기준선·품질 게이트·종단 검증 명령: 기준선은 `79e97729`에서 품질 게이트 8종이 모두 통과한 결과다(`specs/001-adopt-workflow/verification.md`). 명령과 종단 검증은 [quickstart.md](quickstart.md)에 있다.
- 개인 경로 없이 다른 체크아웃에서 재현할 방법: 저장소를 받고 `npm ci`와 `quickstart.md`의 1~4절을 실행한다. 5절 이후는 서버 계정과 각 운영체제가 필요하다.
