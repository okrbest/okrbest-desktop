# Implementation Plan: O'talk 서명과 배포 (단계 2)

**Branch**: `003-otalk-distribution` | **Date**: 2027-01-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/003-otalk-distribution/spec.md`

**Note**: 근거가 된 조사와 결정은 [research.md](research.md), 승인된 설계는 [전략 문서](../../spec-docs/otalk-rebrand-strategy.md)의 11절과 16절이다.

## Summary

O'talk의 설치 파일을 OKR Best의 이름으로 서명해서 `https://releases.okrbest.com/desktop`으로 내보내고, 설치한 앱이 새 버전을 알리게 한다.
이 일은 원본의 자동화를 O'talk으로 리브랜딩하는 일이다. 자동화가 쓰는 Mattermost의 값(서명 계정, 배포 주소, 알림 채널, 시험 서버)을 OKR Best의 값으로 바꾸고, 자동화는 끄지 않는다.
원본의 워크플로 파일은 되도록 그대로 두고, 값과 로직은 포크 소유의 자리에 둔다.

출발점은 지금의 원본 워크플로다. 이 저장소에서 전에 해 둔 자동화 설정과 실행 기록은 근거로 삼지 않고, 저장소 밖의 준비물은 모두 새로 마련하는 것으로 계획한다(명세의 Clarifications).

핵심 방법은 다섯 가지다.

1. **비밀 값의 이름**: 원본의 워크플로가 읽는 이름으로 OKR Best의 값을 등록한다. 워크플로에는 글자로 적힌 Mattermost의 값의 교체와 포크 소유 파일의 호출만 넣는다(research R1).
2. **비밀 값의 자리와 보호**: 원본과 같이 비밀 값을 저장소 수준에 두고 승인 단계를 두지 않는다. 보호는 GitHub의 저장소 설정(쓰기 권한의 범위, `v*` 태그의 규칙, 외부 PR의 실행 승인)과 AWS 역할의 조건으로 한다.
   릴리스의 맨 앞에서는 포크 소유의 사전 점검이 준비물과 태그를 확인한다(R2, R3).
3. **서명 값**: 계정 이름, 프로파일 이름, 게시자 이름, 팀 식별자를 `brand/brand.json`에 두고 단계 1의 `applyBrand`가 패키징 설정을 덮어쓴다.
   서명이 필요한 워크플로에서 값이 없으면 빌드가 멈춘다. 스토어용 권한 파일은 빌드할 때 원본의 파일에서 만든다(R4~R6).
4. **업데이트 알림**: 브랜드 정의의 값 세 개를 바꿔서 켠다. `src/`의 코드는 고치지 않는다(R7).
5. **자동화의 대체와 점검**: 자동화마다 상태와 준비물을 `brand/automation.json`에 적는다. 종단 테스트와 호환성 시험, 보조 자동화는 원본의 워크플로와 절차를 그대로 쓰고,
   글자로 적힌 Mattermost의 주소와 저장소 이름만 고친다. 원본에서 Mattermost가 운영하던 봇과 서버 생성 체계, 결과 수집 서비스는 OKR Best가 저장소 밖에서 운영한다(R12, R13).
   Mattermost의 주소가 다시 들어오거나 분류하지 않은 워크플로가 생기면 브랜드 점검이 실패한다(R10~R14).

저장소 밖의 준비물은 담당자가 [준비 안내](../../spec-docs/otalk-distribution-setup.md)와 [종단 테스트 인프라 준비 안내](../../spec-docs/otalk-e2e-infra-setup.md)를 따라 마련한다.
준비물이 없는 동안에도 저장소 안의 작업은 끝내고 반영할 수 있다(R16). 종단 테스트의 인프라는 규모가 커서 릴리스보다 늦게 준비될 수 있고, 릴리스는 그것을 기다리지 않는다.

담당자가 2027-01-01에 정한 방식은 다음과 같다(명세의 Clarifications). 비밀 값의 이름, 고치는 범위, 공개 값의 자리는 계획의 권고안대로 한다.
승인 단계와 비밀 값의 자리, 종단 테스트, 보조 자동화는 되도록 원본의 절차대로 한다.

### 명세와 달라진 점

계획 단계에서 명세를 여섯 가지 고쳤다.

| 항목 | 처음의 명세 | 고친 내용 | 이유 |
|---|---|---|---|
| 전제 | 이 저장소에서 전에 해 둔 자동화 설정을 현재 상태로 적고 그 위에서 계획했다 | 전에 해 둔 자동화 설정과 실행 기록을 근거로 삼지 않는다. 준비물은 모두 새로 마련한다 | 담당자가 2027-01-01에 정했다. 이전의 기록이 결정에 혼동을 주었다 |
| FR-028(나이틀리의 자리) | 시험용 저장소에만 올리고 정식 배포 주소는 바꾸지 않는다 | 원본과 같이 배포 저장소의 나이틀리 폴더와 `nightly.txt`, 시험용 저장소에 올린다. 정식판과 시험판의 파일은 바꾸지 않는다 | 원본의 나이틀리가 그렇게 동작한다. 나이틀리 사용자의 알림도 이 파일을 읽는다 |
| FR-032(보조 자동화) | 키가 등록되면 동작한다 | 원본과 같은 절차로 동작한다. 대상은 이 저장소와 O'talk의 문서 저장소다 | 담당자가 2027-01-01에 원본의 절차를 골랐다. 실행 조건과 대상이 Mattermost의 저장소로 적혀 있어서 그 줄을 바꾼다(R13) |
| FR-029(종단 테스트) | OKR Best의 O'talk 서버와 시험용 계정을 상대로 실행한다 | 원본과 같은 절차로 실행한다. 시험 서버를 만드는 체계와 결과 수집 서비스를 OKR Best가 운영한다 | 담당자가 2027-01-01에 원본의 절차를 골랐다. 계획에서 제안한 포크 소유의 실행 워크플로는 만들지 않는다(R12) |
| 승인 단계와 비밀 값의 자리(FR-007) | 담당자의 승인 뒤에만 서명과 올리기를 실행한다 | 원본과 같이 승인 단계를 두지 않고 비밀 값을 저장소 수준에 둔다. 저장소 설정으로 보호하고 쓰기 권한을 제한한다(FR-033) | 담당자가 2027-01-01에 정했다. 승인 단계는 담당자의 요구가 아니라 계획에서 더한 것이었다 |

Edge Cases에는 원본과 이름이 같은 태그에 대한 항목과 시험 인프라가 멈췄을 때의 항목을 더했고, SC-003과 SC-008을 승인 단계가 없는 절차에 맞게 고쳤다.
US5에는 보조 자동화의 시나리오를 더했다.

## Technical Context

**Language/Version**: TypeScript 5.3.3, JavaScript(CommonJS: 패키징 설정과 CI 스크립트), Node.js 24(`.nvmrc`), GitHub Actions의 워크플로 YAML, Bash(원본의 릴리스 스크립트)

**Primary Dependencies**: Electron 45.8.0, electron-builder 26.6.0(Azure 서명 설정, `beforePack`, macOS 서명과 공증), GitHub Actions(OIDC, 재사용 워크플로, 규칙), fastlane 2.241.2(스토어 올리기, 원본의 설정 그대로), AWS CLI(러너에 있는 것).
루트 의존성은 더하지 않는다. CI 스크립트는 Node.js의 기본 모듈만 쓴다

**Storage**: 해당 없음. 사용자 데이터의 형식과 위치를 바꾸지 않는다. 배포 저장소(S3와 공개 주소)는 저장소 밖에 있고 구조는 [contracts/distribution-layout.md](contracts/distribution-layout.md)가 정한다

**Testing**: Jest 29.4.1(`brand/src/**`의 점검과 계약 테스트, CI 스크립트의 테스트), node:test(`scripts/*.test.mjs`, `.specify/scripts/tests/`). 워크플로의 실제 동작은 GitHub에서 실행해서 확인한다

**Target Platform**: Windows(x64, arm64), macOS(x64, arm64, universal, Mac App Store), Linux(x64, arm64). 자동화는 GitHub가 제공하는 러너에서 돈다

**Project Type**: desktop-app(Electron)과 그 배포 자동화

**Performance Goals**: 태그를 올린 때부터 초안 릴리스까지 60분 안(SC-003). 앱은 한 시간마다 안내 파일 하나를 읽는다(원본과 같다)

**Constraints**: `package.json`(릴리스 브랜치의 버전 올리기는 원본의 스크립트가 한다), `src/assets/**`, `i18n/*.json`, `resources/**`, `electron-builder.ts`를 고치지 않는다. 비밀 값을 저장소에 넣지 않는다.
저장소가 공개되어 있어서 계정과 버킷의 실제 이름, 시험 서버의 주소를 문서와 워크플로에 적지 않는다. 결과 수집 서비스의 주소는 워크플로에 적히는 공개 값이다.
GitHub가 제공하는 러너만 쓴다. Mattermost 소유의 서버, 저장소, 알림 채널에 닿지 않는다. 봇과 프로비저너, 결과 수집 서비스는 저장소 밖에 있어서 이 저장소의 검사로 확인할 수 없다.
개발 환경은 WSL2(Linux)여서 Windows와 macOS의 서명은 CI의 산출물과 담당자의 확인에 의존한다

**Scale/Scope**: 워크플로 28개의 분류(원본 26, 포크 1, 새 파일 1), 고치는 원본 소유 파일 17개(워크플로 12, 저장소 안의 액션 1, 스크립트 4), 포크 소유의 새 파일 약 18개(`brand/automation.json`, 패키징 모듈 2, CI 스크립트 4, 점검 1, 워크플로 1과 각각의 테스트, 문서 3),
바꾸는 브랜드 값 4개와 새 항목 9개, 비밀 값 27개와 변수 6개의 이름. 저장소 밖에는 OKR Best가 운영할 서비스 세 가지와 유지할 복제본 두 개가 생긴다

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

constitution 1.0.0의 원칙 VIII~XI는 초안이며 확정 절차를 거치지 않았다(`specs/001-adopt-workflow/tasks.md`의 T025). 아래 판정은 초안의 문구를 기준으로 했다.

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. 작업 브랜치와 선형 반영 | 통과(사유 기록) | `003-otalk-distribution`에서 작업하고 `master`에는 `--ff-only`로 반영한다. 릴리스에 쓰는 `release-X.Y` 브랜치는 constitution에 없는 브랜치 유형이다. Complexity Tracking 참조 |
| II. 기존 아키텍처와 규칙 | 통과 | 프로세스 경계와 IPC를 바꾸지 않는다. 생성 파일(`src/common/brandValues.ts`)은 생성 명령으로 다시 만든다. 원본의 저작권 헤더를 그대로 두고 새 파일에는 `brand/`의 헤더 규칙을 쓴다 |
| III. 도구와 검사 | 통과 | 루트의 `package.json`과 lock 파일을 고치지 않는다. 새 도구를 설치하지 않는다. 기준선 대비 새 실패를 0개로 유지한다 |
| IV. 증거 | 통과 | 동작을 정하는 로직(서명 절, 서명 점검, 권한 파일 변환, 사전 점검, 생성기, 자동화 점검)은 실패하는 테스트부터 쓴다. `quickstart.md`를 실행하고 SC별 결과를 `verification.md`에 적는다. 준비물이 없어 실행하지 못한 확인은 미검증으로 적는다 |
| V. 역할 분담 | 통과 | 계획과 과제는 이 디렉터리의 산출물 하나로 관리하고, 구현은 구현 규율의 Superpowers 절차를 따른다. 요구가 모였고 담당자가 단계를 지정해서 brainstorming은 따로 하지 않았다(명세의 Assumptions) |
| VI. 경로 | 통과 | 문서와 설정에 저장소 상대 경로만 쓴다. 개인 경로와 계정, 시험 서버의 주소를 적지 않는다 |
| VII. 한국어 | 통과 | |
| VIII. 프로세스 경계와 IPC | 통과 | 외부 API의 범위, 인자 검증, fuses를 바꾸지 않는다. 스토어용 권한 파일의 값을 바꾸므로 단순 수정이 아니라 이 명세로 다룬다. 권한의 종류는 원본과 같고 팀과 앱 식별자만 바뀐다 |
| IX. 세 플랫폼 | 통과 | 운영체제별 확인 절차를 정했다(quickstart 5~7절). 확인하지 못한 운영체제는 미검증으로 적는다 |
| X. 문자열은 영어 원문에서 시작 | 통과 | 새 문자열을 만들지 않는다. 업데이트 화면의 문구는 원본의 것이고 앱 이름을 넣는 자리표시자를 쓴다. 번역 카탈로그를 고치지 않는다 |
| XI. 포크의 값과 원본의 값 | 통과 | 이 원칙이 기능의 출발점이다. 서명 값과 배포 값을 브랜드 정의에 두고, 고친 원본 파일 열일곱 개를 연결 지점 목록, 변경 고지 파일, 운영 문서의 표, 보호 경로에 기록한다. 값이 없는 상태에서 서명이나 배포가 동작한다고 가정하지 않는다(R5) |

Phase 1 설계 뒤에 다시 확인했다. 판정은 같다.

## Project Structure

### Documentation (this feature)

```text
specs/003-otalk-distribution/
├── spec.md              # 명세
├── plan.md              # 이 파일
├── research.md          # Phase 0: 조사한 사실과 결정 17개
├── data-model.md        # Phase 1: 브랜드 정의의 추가 항목, 자동화 목록, 릴리스와 배포 저장소
├── quickstart.md        # Phase 1: 검증 절차
├── contracts/
│   ├── distribution-layout.md    # 배포 주소의 구조와 파일 이름
│   ├── automation-inventory.md   # 자동화 목록, 원본 파일에 넣는 변경, 점검의 규칙
│   └── repository-settings.md    # 저장소 밖의 설정(비밀 값의 이름, 변수, 보호 설정)
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks가 만든다
```

### Source Code (repository root)

```text
brand/                                  # 포크 소유
├── brand.json                          # distribution 항목을 더하고 features, urls의 값을 바꾼다
├── automation.json                     # 새 파일. 자동화 목록
├── connection-points.json              # 고친 원본 파일 17개를 더한다
├── UPSTREAM-CHANGES.md                 # 같은 17개를 더한다
└── src/
    ├── packaging/
    │   ├── builder.js                  # signing 절을 더하고 beforePack을 감싼다
    │   ├── signingGuard.js             # 새 파일. 서명이 필요한 워크플로에서 없는 값을 찾는다
    │   └── masEntitlements.js          # 새 파일. 원본의 권한 파일을 브랜드 값으로 바꾼다
    ├── ci/                             # 새 디렉터리. 워크플로가 node로 실행하는 스크립트(의존성 없음)
    │   ├── preflight.js                # 릴리스의 사전 점검
    │   ├── releaseNotes.js             # 초안 릴리스의 안내문
    │   ├── releasePost.js              # 릴리스 알림의 글
    │   └── checkRepoSettings.js        # 저장소 설정의 점검(gh로 읽는다)
    ├── audit/
    │   └── automation.ts               # 새 파일. 자동화 점검
    └── contracts/
        └── updateFeed.test.ts          # 새 파일. 업데이트 주소의 계약

src/common/brandValues.ts               # 브랜드 정의의 사본. 생성 명령으로 다시 만든다

.github/workflows/
├── otalk-release-preflight.yml         # 새 파일(포크 소유). 릴리스의 사전 점검
├── release.yaml                        # 연결 지점
├── release-mas.yaml                    # 연결 지점
├── nightly-builds.yaml                 # 연결 지점
├── nightly-main.yml                    # 연결 지점
├── nightly-rainforest.yml              # 연결 지점
├── e2e-functional.yml                  # 연결 지점(결과 수집 서비스의 주소 한 줄)
├── e2e-functional-template.yml         # 연결 지점(올리기 액션의 한 줄)
├── e2e-policy.yml                      # 연결 지점(올리기 액션의 한 줄)
├── compatibility-matrix-testing.yml    # 연결 지점(저장소 이름 한 줄)
├── pr-test-analysis.yml                # 연결 지점(저장소 이름 두 줄)
├── pr-test-analysis-override.yml       # 연결 지점(저장소 이름 두 줄)
└── docs-impact-review.yml              # 연결 지점(문서 저장소와 지시문)

.github/actions/e2e-triage/action.yml   # 연결 지점(분류 액션에 주소를 넘기는 한 줄)

e2e/utils/
├── tsio-report-status.js               # 연결 지점(결과 수집 서비스의 주소 한 줄)
├── cmt-channel-notify.js               # 연결 지점(알림의 아이콘 한 줄, 기본 저장소 이름 세 곳)
└── cmt-triage-verdict.js               # 연결 지점(기본 저장소 이름 한 곳). 구현에서 찾았다

scripts/release.sh                      # 연결 지점(한 줄)

.eslintrc.json                          # 단계 1의 연결 지점. brand/src/ci/에 패키징 모듈과 같은 규칙(CommonJS, 콘솔 출력)을 준다

spec-docs/
├── otalk-distribution-setup.md         # 담당자의 준비 안내. 계획과 함께 쓴다
├── otalk-e2e-infra-setup.md            # 종단 테스트 인프라의 준비 안내. 계획과 함께 쓴다
├── otalk-release-runbook.md            # 새 파일. 유지보수자용 문서(FR-024, FR-027, FR-031)
└── workflow.md                         # "수정한 원본 소유 파일" 표에 17개를 더하고 릴리스 브랜치의 규칙을 적는다

.specify/workflow.env                   # UPSTREAM_PROTECTED_PATHS가 17개를 모두 포함하게 한다(`e2e/utils/`의 세 파일을 더한다)
```

각 모듈의 테스트는 같은 디렉터리에 `*.test.js`나 `*.test.ts`로 둔다. `brand/src/`라는 자리는 Jest의 테스트 탐색 조건(`**/src/**`)에 맞춘 것이다(단계 1의 결정).

**Structure Decision**: 단계 1의 구조를 그대로 쓴다. 값은 `brand/brand.json`과 `brand/automation.json`에, 로직은 `brand/src/`에 둔다.
워크플로가 실행하는 스크립트는 `brand/src/ci/`에 CommonJS로 두어서 빌드 없이 `node`로 실행하고 Jest로 테스트한다.
포크 소유의 워크플로는 GitHub가 읽는 자리(`.github/workflows/`)에 두되 이름을 `otalk-`로 시작해서 원본의 파일과 구분한다.
`electron-builder.ts`와 `src/`의 원본 파일은 더 고치지 않는다. 단계 1의 연결 지점으로 충분하다.
종단 테스트와 보조 자동화에는 포크 소유의 파일을 더하지 않는다. 원본의 파일에서 값이 적힌 줄만 고친다.

### 구현 순서

사용자 시나리오의 우선순위를 따른다. 0~6단계는 준비물 없이 끝낼 수 있다. 7~9단계는 담당자가 값을 알려 주고 준비물을 마련하는 대로 진행한다.
7단계(릴리스의 검증)는 8~9단계를 기다리지 않는다.

| 순서 | 내용 | 대응하는 시나리오와 요구사항 | 준비물 |
|---|---|---|---|
| 0 | 기반: `brand/automation.json`, 자동화 점검, 브랜드 정의의 `distribution` 항목과 검증 규칙 | FR-020, FR-025, FR-026 | 없음 |
| 1 | 릴리스: 서명 절과 서명 점검, 사전 점검의 워크플로와 스크립트, 안내문과 알림 글의 생성기, `release.yaml`·`scripts/release.sh`의 연결 | US1, FR-001~FR-010, FR-024 | 없음 |
| 2 | 업데이트 알림: 꺼짐을 단정한 테스트의 변경, 브랜드 값, 사본, 업데이트 주소의 계약 테스트 | US3, FR-011~FR-016 | 없음 |
| 3 | Mac App Store: 권한 파일의 변환, `beforePack`의 연결, `release-mas.yaml`의 연결 | US4, FR-017~FR-019 | 없음(값은 비워 둔다) |
| 4 | 나이틀리: `nightly-*.y*ml` 세 개의 연결 | US5, FR-028, FR-030 | 없음 |
| 5 | 값을 기다리지 않는 연결: `pr-test-analysis.yml`·`pr-test-analysis-override.yml`·`compatibility-matrix-testing.yml`의 저장소 이름, `e2e/utils/cmt-channel-notify.js`의 아이콘 | US5, FR-030, FR-032 | 없음 |
| 6 | 기록: 연결 지점의 네 곳, 저장소 설정의 점검 스크립트, 유지보수자용 문서(보호 설정과 쓰기 권한의 범위, 봇과 복제본의 유지 절차 포함), 운영 문서의 릴리스 브랜치 규칙 | FR-007, FR-024, FR-026, FR-027, FR-031~FR-033 | 없음 |
| 7 | 릴리스의 검증: 담당자가 넣은 브랜드 값(서명 계정, 팀 식별자, 스토어 주소), 저장소 설정의 점검, 시험판 릴리스, 서명과 알림의 확인, 스토어, 나이틀리, 취약점 검사, PR의 테스트 분석, `verification.md` | US2, SC-001~SC-011 | 릴리스와 보조 자동화의 준비물 |
| 8 | 종단 테스트의 연결과 검증: 결과 수집 서비스의 주소와 복제한 올리기 액션의 커밋을 받아 다섯 곳을 고친다. 손으로 시작한 실행, 봇이 시작한 실행, 호환성 시험의 순서로 확인한다 | US5, FR-029~FR-031, SC-011 | 값 두 개(연결), 결과 수집 서비스(첫 확인), 서버를 만드는 체계와 봇(나머지) |
| 9 | 문서 영향 검토의 연결과 검증: 확정된 문서 저장소에 맞게 대상과 지시문을 고치고 켠다 | US5, FR-032 | 문서 저장소의 확정, Claude GitHub 앱과 키 |

1단계의 끝에서 작업 브랜치를 올려 PR의 검사로 워크플로 파일을 GitHub가 읽는지 먼저 확인한다. 릴리스 워크플로는 태그에서만 돌기 때문에 문법 오류가 첫 릴리스에서야 드러날 수 있다(R16).
7단계에서 담당자가 브랜드 값을 알려 주면 그 값을 넣는 커밋을 따로 만든다.
8단계와 9단계의 연결은 값만 정해지면 인프라가 서기 전에도 반영할 수 있다. 워크플로는 준비가 끝날 때까지 GitHub에서 꺼 둔다.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| 원칙 I: `master`로 돌아오지 않는 `release-X.Y` 브랜치를 쓴다 | 원본의 릴리스 스크립트와 최신 버전 안내의 갱신이 릴리스 브랜치의 `package.json`을 전제로 한다. 버전을 올리는 커밋은 그 브랜치에만 있다(R8) | `master`에서 바로 태그를 만들면 `package.json`의 버전을 `master`에서 바꿔야 해서 원본의 버전 커밋과 충돌한다. 브랜치의 규칙을 운영 문서에 적고, constitution의 개정이 필요한지는 담당자가 정한다 |
| 원칙 XI: 원본이 자주 고치는 워크플로 다섯 개를 연결 지점으로 만든다 | 글자로 적힌 Mattermost의 값이 그 파일에 있다(FR-020, FR-030). 사전 점검의 호출과 나이틀리의 권한도 그 파일에 넣어야 한다 | 비밀 값을 원본과 같이 저장소 수준에 두어서 환경을 지정하는 줄은 넣지 않는다. 넣는 변경을 값의 교체와 호출 블록으로 제한하고, 로직은 포크 소유의 파일에 둔다(R1, R2) |
| 원칙 XI: 종단 테스트와 보조 자동화의 원본 파일 열한 개를 연결 지점으로 더한다 | 담당자가 원본의 절차를 골랐다. 결과 수집 서비스의 주소와 올리기 액션, 저장소 이름, 문서 저장소가 그 파일들에 글자로 적혀 있다(R12, R13) | 포크 소유의 실행 워크플로로 대신하는 안(처음의 계획)은 원본 파일을 고치지 않지만 원본의 절차가 아니다. 넣는 변경을 값이 적힌 줄로 제한한다. 문서 영향 검토만 지시문의 문서 구조 설명까지 바꾼다 |
| 저장소 밖에 운영할 서비스 세 가지와 유지할 복제본 두 개가 생긴다 | 원본의 종단 테스트가 Mattermost가 운영하는 봇, 서버 생성 체계, 결과 수집 서비스 위에서 돈다. 올리기 액션은 주소를 입력으로 받지 않고, 봇은 서버의 이미지를 지정하지 않는다(R12) | 복제하지 않고 그대로 쓰면 결과가 Mattermost의 서버로 가고 시험 서버가 Mattermost의 이미지로 만들어진다. 운영과 유지의 부담은 담당자가 원본의 절차를 고르면서 받아들였다 |
| 자동화의 일부 상태가 저장소 밖에 있다(워크플로의 켜짐과 꺼짐, 규칙, 쓰기 권한) | GitHub의 설정이어서 저장소의 파일로 정할 수 없다 | 기대하는 상태를 `brand/automation.json`과 계약 문서에 적고, 점검 스크립트로 실제 상태와 비교한다(R14) |

## 프로젝트 검토

- 시작 브랜치와 기준 커밋: `003-otalk-distribution`, `d9ff1aed`(명세를 커밋한 상태). `master`는 `bfa39833`, 원본은 `79e97729`다. 계획 산출물과 명세의 수정은 `3d076d55`에 커밋했다.
- 관련 프로젝트 지침과 필요한 스킬: 루트 `AGENTS.md`, [운영 문서](../../spec-docs/workflow.md), [원본 정책](../../.specify/upstream-policy.md), `brand/README.md`, `e2e/AGENTS.md`, 단계 1의 [계획](../002-otalk-rebrand/plan.md)과 [검증 기록](../002-otalk-rebrand/verification.md).
  구현에는 `using-git-worktrees`, `subagent-driven-development` 또는 `executing-plans`, `test-driven-development`, `systematic-debugging`, `requesting-code-review`, `receiving-code-review`, `verification-before-completion`을 쓴다.
- 영역별 변경을 나눌 방법: "구현 순서"의 단계마다 커밋을 나눈다. 같은 단계 안에서도 포크 소유 파일(`brand/`, `otalk-*.yml`)과 원본 파일의 연결 지점을 따로 커밋한다. 원본 동기화 때 연결 지점의 변경만 골라 볼 수 있다.
  담당자가 알려 준 브랜드 값을 넣는 커밋은 따로 둔다.
- worktree 준비·재사용 방법과 새 환경으로 전달할 명세 커밋: 구현 전에 이 디렉터리의 산출물과 준비 안내를 커밋하고 그 커밋에서 worktree를 만든다. 새 worktree에서는 `npm ci`를 먼저 실행한다.
  worktree가 `.worktrees/` 아래에 있는 동안에는 메인 체크아웃의 Jest가 중복된 테스트로 실패하므로 검사는 worktree 안에서 실행한다(단계 1에서 확인한 사실).
- Superpowers 실행 방식, 태스크 ID·의존성 전달 방법: 0단계는 뒤의 모든 단계가 의존하므로 순차로 한다. 1~5단계는 고치는 파일이 다르면 병렬로 할 수 있다.
  다만 `brand/brand.json`, `brand/automation.json`, `brand/src/packaging/builder.js`, `.github/workflows/release.yaml`은 여러 단계가 함께 고치므로 그 파일을 고치는 과제는 순차로 둔다. 과제 ID와 선행 과제는 `tasks.md`에 적는다.
- 명세 준수·코드 품질 리뷰 방법과 독립 리뷰 지원 여부: 단계마다 FR·SC와 대조하고, 마지막에 전체 diff를 독립 리뷰로 검토한다(서브에이전트를 쓸 수 있는 환경이다).
  워크플로의 변경은 보안에 닿으므로 리뷰에 "비밀 값이 외부 PR에 전달되는 경로가 있는가", "배포 저장소의 권한을 작업 브랜치에서 받을 수 있는가", "종단 테스트의 결과나 요청이 Mattermost의 서버로 가는 경로가 남아 있는가"를 따로 묻는다.
- 원본 충돌 가능성과 포크가 수정한 원본 소유 파일에 대한 영향: 연결 지점이 25개에서 42개로 는다. 새로 더하는 열일곱 개 가운데 워크플로는 원본이 자주 고치는 파일들이다(최근 300개 커밋에서 `release.yaml` 81번, `nightly-main.yml` 66번, `nightly-rainforest.yml` 63번, `e2e-functional-template.yml` 58번, `e2e-functional.yml` 46번).
  종단 테스트의 워크플로에서 올리기 액션의 `uses:` 줄은 원본이 액션의 판을 올릴 때마다 충돌한다. 그때 OKR Best의 복제본을 같은 판으로 맞추고 그 커밋을 적는다.
  넣는 변경은 값이 적힌 줄의 교체와 호출 블록이고, 원본이 같은 줄을 고칠 때만 충돌한다. 비밀 값의 이름이 있는 줄은 건드리지 않는다. 원본이 새 워크플로를 더하거나 Mattermost의 주소를 다시 넣으면 자동화 점검이 실패해서 동기화 브랜치에서 드러난다.
- 기준선·품질 게이트·종단 검증 명령: 기준선은 `bfa39833`에서 품질 게이트가 모두 통과한 결과다(Jest 116개 묶음, 2550개 테스트. 단계 1의 검증 기록). 명령과 종단 검증은 [quickstart.md](quickstart.md)에 있다.
- 개인 경로 없이 다른 체크아웃에서 재현할 방법: 저장소를 받고 `npm ci`와 `quickstart.md`의 1~2절을 실행한다. 3절 이후는 저장소의 관리 권한과 저장소 밖의 준비물, 각 운영체제의 컴퓨터가 필요하다.
