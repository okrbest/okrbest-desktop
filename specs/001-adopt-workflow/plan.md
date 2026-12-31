# 001. 도입 계획

**Branch**: `001-adopt-workflow` | **Date**: 2026-12-31 | **Spec**: [spec.md](spec.md)

## 요약

spec-workflow v1.5.0의 포크 프로젝트 도입 절차(기본 모듈 + 원본 동기화 모듈)를 따른다.
스캐폴딩은 임시 디렉터리에서 specify CLI 1.4.5로 만들고 결과만 가져왔다. 저장소에서 `specify init`을 직접 실행하지 않았다.

## 기술 맥락

- 언어와 실행 환경: TypeScript·JavaScript, Electron, Node.js 24(`.nvmrc`), npm
- 테스트: Jest 단위 테스트(`src/**/*.test.{js,ts}`), node:test(`scripts/`, `e2e/utils/`, `e2e/helpers/`), Playwright 종단 테스트(`e2e/`)
- 워크플로 도구: specify CLI 1.4.5, Superpowers 플러그인, 의존성 없는 Node 스크립트(`.specify/scripts/`)
- 대상 에이전트: Claude Code, Codex, Cursor

## 프로필에서 정한 값

| 항목 | 값 | 근거 |
|---|---|---|
| `WORKFLOW_PROJECT_NAME` | `OKRBEST Desktop` | 포크 저장소의 제품 이름. 문서 제목에만 쓴다 |
| `WORKFLOW_MAIN_BRANCH` | `master` | `origin/HEAD`가 가리키는 브랜치 |
| `WORKFLOW_AGENTS` | `claude codex cursor-agent` | 세 앱에 모두 적용한다 |
| `WORKFLOW_DEFAULT_AGENT` | `claude` | 표준의 기본값 |
| `WORKFLOW_CONTEXT_FILES` | `AGENTS.md` | 아래 "문맥 파일" 참조 |
| `WORKFLOW_DOC` | `spec-docs/workflow.md` | 표준의 기본값 |
| `WORKFLOW_FORK` | `true` | `upstream` 원격이 `mattermost/desktop`을 가리키고 원본을 계속 받아 온다 |
| `UPSTREAM_REMOTE` / `UPSTREAM_BRANCH` | `upstream` / `master` | `git remote -v`, 원본의 기본 브랜치 |
| `UPSTREAM_MIRROR` | `upstream-master` | 이미 있는 로컬 브랜치. 원본과 같은 커밋이라 그대로 쓴다 |
| `UPSTREAM_COMMIT_URL` | `https://github.com/mattermost/desktop/commit` | 원본 저장소 |
| `UPSTREAM_LEDGER` | `spec-docs/upstream/upstream-unmerged-commits.md` | 표준의 기본값 |
| `WORKFLOW_EXTRA_CHECKS` | 비움 | 아래 "커밋 훅과 포매터" 참조 |

## 판단

### 문맥 파일

이 저장소의 개발 규칙(아키텍처, IPC, 코드 규칙, 테스트)은 모두 루트 `AGENTS.md`에 있다. 워크플로 블록을 `AGENTS.md` 한 곳에만 넣고,
`CLAUDE.md`는 `@AGENTS.md` 한 줄로 가져오게 했다. 세 앱이 같은 규칙과 같은 블록을 읽고, 블록이 두 파일에서 어긋날 일이 없다.
Codex와 Cursor는 `AGENTS.md`를 직접 읽는다. 구성 검사는 `CLAUDE.md`의 `@AGENTS.md` 줄로 Claude의 진입점을 확인한다.

### 포크의 시작 상태

`master`, `upstream/master`, `upstream-master`가 모두 `79e97729`다. 원본의 모든 커밋이 HEAD의 조상이므로 표준 04의 상태 A에 해당한다.
기준선 기록은 필요 없고, 첫 `update`의 `pending`은 0이다. origin에 있는 예전 mirror 사본(`origin/upstream-master`)은 건드리지 않았다.

### 보호 경로와 마이그레이션 경로

`UPSTREAM_PROTECTED_PATHS`에는 원본 커밋을 반영할 때 따로 검토할 경로를 넣었다.

| 경로 | 이유 |
|---|---|
| `AGENTS.md`, `.gitignore` | 워크플로 도입으로 고친 원본 파일 |
| `.github/`, `fastlane/`, `scripts/`의 릴리스·패키징 스크립트 | CI·릴리스 설정. 원본 조직의 시크릿과 계정을 전제로 한다 |
| `electron-builder.ts`, `package.json`, `src/common/config/buildConfig.ts`, `resources/` | 패키징·서명 설정과 제품 식별 값 |
| `src/assets/` | 브랜드 자산 |
| `i18n/` | 로캘 카탈로그 |
| `LICENSE.txt`, `NOTICE.txt`, `.eslintrc.json` | 라이선스 고지와 저작권 헤더 규칙 |

이 저장소에는 DB가 없다. `UPSTREAM_MIGRATION_PATHS`에는 저장된 사용자 설정을 새 형식으로 옮기는 코드
(`src/common/config/`의 `upgradePreferences`, `migrationPreferences`, `pastDefaultPreferences`)를 넣어 같은 신호로 표시하게 했다.

### 커밋 훅과 포매터

husky·lint-staged·pre-commit·포매터 설정이 없다. ESLint는 점으로 시작하는 디렉터리(`.specify/`, `.claude/`, `.agents/`, `.cursor/`)를
기본으로 검사하지 않으며, `.specify/scripts/check-workflow-wiring.mjs`를 직접 지정해도 "File ignored by default"로 건너뛰는 것을 확인했다.
Jest의 `testMatch`는 `src/` 아래만 본다. 관리 파일을 고치는 도구가 없으므로 `WORKFLOW_EXTRA_CHECKS`와 `.eslintignore`는 바꾸지 않았다.

### 의존성과 기준선

도입을 시작할 때 설치된 의존성이 lock 파일보다 오래된 상태였다(Electron 41.2.0, lock은 45.8.0). `npm ci`로 맞춘 뒤 기준 커밋에서 품질 게이트를 측정했다.
결과는 [verification.md](verification.md)에 있다.

### 채택하지 않은 것

- UI 디자인 스킬 모듈(표준 문서 13): 서드파티 스킬과 검색 데이터를 저장소에 커밋하는 선택 모듈이다. 채택 여부를 정한 뒤 별도 작업으로 넣는다.
- `WORKFLOW_CONTEXT_FILES`에 `CLAUDE.md`를 넣는 기본 구성: 위 "문맥 파일"의 이유로 쓰지 않았다.

## 고친 기존 파일

| 파일 | 수정 내용 |
|---|---|
| `AGENTS.md` | 첫 제목 아래에 워크플로 블록과 `SPECKIT` 관리 구간을 넣었다. 원본 내용은 그대로다 |
| `.gitignore` | 끝에 로컬 상태와 임시 경로의 무시 규칙 6줄을 더했다 |

## 새로 만든 파일

- `.specify/`: 설정(`workflow.env`), constitution, 구현 규율, 원본 정책, preset, extension, 검사 스크립트와 테스트
- `.claude/skills/speckit-*`, `.agents/skills/speckit-*`, `.cursor/skills/speckit-*`: 통합마다 스킬 11개
- `CLAUDE.md`: `@AGENTS.md` import
- `spec-docs/workflow.md`, `spec-docs/upstream/upstream-unmerged-commits.md`: 운영 문서와 ledger
- `.github/workflows/workflow-check.yml`: 구성 검사 CI
- `specs/001-adopt-workflow/`: 이 도입 명세

## Constitution Check

| 원칙 | 판정 |
|---|---|
| I. 작업 브랜치와 선형 반영 | 준수. `001-adopt-workflow`에서 작업했고 `master`에는 `--ff-only`로 반영한다 |
| II. 기존 아키텍처와 규칙 | 준수. 기존 지침을 지우지 않았고 제품 코드를 바꾸지 않았다 |
| III. 도구와 검사 | 준수. 기준 커밋과 도입 뒤에 같은 품질 게이트를 실행했다 |
| IV. 증거 | 준수. 명령과 결과를 `verification.md`에 적었다 |
| V. 역할 분담 | 해당 없음. spec-kit 명령은 설치가 끝난 뒤부터 쓸 수 있어 이 명세는 손으로 썼다 |
| VI. 경로 | 준수. 구성 검사의 개인 경로 검사를 통과했다 |
| VII. 한국어 | 준수 |
| VIII~XI | 해당 없음. 제품 코드, IPC, 번역, 서명 값을 바꾸지 않았다 |

## 프로젝트 검토

- 시작 브랜치와 기준 커밋: `master`, `79e97729`
- 관련 프로젝트 지침과 필요한 스킬: 루트 `AGENTS.md`. 이 작업은 표준의 도입 절차를 따랐고 Superpowers 실행 스킬은 쓰지 않았다
- 영역별 변경을 나눌 방법: 워크플로 파일만 더했다. 제품 코드 영역의 변경은 없다
- worktree 준비·재사용 방법: 문서와 설정만 바꾸는 작업이라 worktree 없이 작업 브랜치에서 진행했다
- Superpowers 실행 방식: 해당 없음(도입 절차의 단계 목록을 순차로 실행했다)
- 명세 준수·코드 품질 리뷰 방법: 구성 검사와 표준 테스트로 확인했다. 독립 리뷰는 하지 않았다
- 원본 충돌 가능성: 원본이 `AGENTS.md`의 첫 제목 주변이나 `.gitignore`의 끝을 고치면 충돌한다. 운영 문서의 "수정한 원본 소유 파일" 표가 해결 기준이다
- 기준선·품질 게이트·종단 검증 명령: `verification.md` 참조
- 다른 체크아웃에서 재현할 방법: 저장소를 받고 `node .specify/scripts/check-workflow-wiring.mjs`와 `.specify/scripts/tests/`의 테스트를 실행한다
