# Contract: 자동화 목록과 점검

**Date**: 2027-01-01 | **Spec**: [spec.md](../spec.md) FR-020~FR-032 | **Research**: [research.md](../research.md) R1, R10~R14

원본에서 온 자동화마다 무엇에 의존했고 무엇으로 대체하는지, 어떤 준비물이 있어야 켜지는지를 정한다.
이 표가 `brand/automation.json`의 초기 내용이다. 구조는 [data-model.md](../data-model.md)의 2절에 있다.

## 상태

| 상태 | 뜻 |
|---|---|
| 동작(`active`) | 고치지 않고 동작한다 |
| 고쳐서 동작(`adapted`) | OKR Best의 인프라로 동작하게 고쳤다. 준비물이 있어야 실제로 돈다 |
| 대체됨(`replaced`) | 포크 소유의 자동화가 대신한다. 지금은 스크립트 두 개만 이 상태다 |
| 대기(`waiting`) | 준비물이 갖춰지지 않았다. GitHub에서 꺼 두고, 준비물과 켜는 방법을 문서에 적는다 |

담당자가 2027-01-01에 종단 테스트와 보조 자동화를 원본의 절차로 돌리기로 정했다(명세의 Clarifications).
그래서 대기인 자동화에는 "준비된 뒤의 상태"가 있다. 값을 받아 파일을 고치고 준비물이 등록되면 그 상태로 바꾼다.

## 워크플로 목록

### 릴리스와 배포

| 파일 | 하는 일 | Mattermost의 무엇에 의존했나 | OKR Best의 무엇으로 대체하나 | 상태 | 준비물 |
|---|---|---|---|---|---|
| `release.yaml` | 버전 태그에서 세 운영체제를 빌드하고 서명해서 올리고 초안 릴리스를 만든다 | 서명 계정, 배포 저장소, 알림 채널, 보낸 이 이름과 아이콘, 안내문의 주소, 봇의 토큰 | Azure와 Apple의 OKR Best 계정, OKR Best의 배포 저장소, O'talk 서버의 웹훅, 포크 소유의 안내문 생성기, 실행의 기본 토큰 | 고쳐서 동작 | Azure 값 3, macOS 값 3, Apple API 키 3, 배포 저장소 값 2, 릴리스 웹훅, 태그 규칙 |
| `release-mas.yaml` | 시험판과 스토어 심사용 태그에서 스토어용 빌드를 올린다 | 스토어용 서명과 Apple 계정 | OKR Best의 팀과 App Store Connect 앱 | 고쳐서 동작 | 스토어용 값 3, Apple API 키 3, 팀 식별자, 스토어 주소 |
| `update-latest-version.yml` | 최신 버전 안내 파일을 올린다 | 배포 저장소 | OKR Best의 배포 저장소(값만 바꾼다) | 동작 | 배포 저장소 값 2 |
| `run-release-script.yml` | 릴리스 스크립트를 실행하고 브랜치와 태그를 올린다 | 봇의 토큰과 커밋 작성자 | OKR Best의 토큰과 저장소 변수(값만 바꾼다) | 동작 | 토큰, 변수 2. 없으면 로컬에서 스크립트를 실행한다 |
| `otalk-release-preflight.yml` | 릴리스의 사전 점검(포크 소유, 새 파일) | 해당 없음 | 해당 없음 | 동작 | 없음 |

### 나이틀리

| 파일 | 하는 일 | Mattermost의 무엇에 의존했나 | OKR Best의 무엇으로 대체하나 | 상태 | 준비물 |
|---|---|---|---|---|---|
| `nightly-builds.yaml` | 날마다 나이틀리 버전의 태그를 만들고 아래 두 워크플로를 부른다 | 태그 작성자의 주소 | GitHub Actions 봇의 이름과 주소 | 고쳐서 동작 | 아래 두 워크플로의 준비물. 준비 전에는 GitHub에서 꺼 둔다 |
| `nightly-main.yml` | 서명한 나이틀리를 배포 저장소에 올리고 `nightly.txt`를 갱신하며 스토어용 빌드를 시험 배포로 올린다 | 서명 계정, 배포 저장소, 알림 채널, 링크의 주소 | `release.yaml`과 같은 값, 나이틀리 웹훅, OKR Best의 배포 주소 | 고쳐서 동작 | 릴리스와 스토어의 준비물 전부, 나이틀리 웹훅 |
| `nightly-rainforest.yml` | 같은 빌드를 시험용 저장소에 올린다 | 시험용 저장소의 이름과 키 | OKR Best의 시험용 저장소 | 고쳐서 동작 | 시험용 저장소의 키 2, 변수 `OTALK_DAILY_BUILDS_BUCKET` |

### 종단 테스트와 호환성 시험

원본의 워크플로 열 개를 그대로 쓴다(R12). Mattermost가 운영하던 봇, 서버를 만드는 체계, 결과 수집 서비스는 OKR Best가 저장소 밖에서 운영한다.
열 개는 함께 대기에서 벗어난다. 공통 준비물은 표 아래에 적었다.

| 파일 | 하는 일 | Mattermost의 무엇에 의존했나 | OKR Best의 무엇으로 대체하나 | 상태 | 준비된 뒤의 상태 |
|---|---|---|---|---|---|
| `e2e-pr-trigger.yml` | 이 저장소의 브랜치에서 온 PR에 `E2E/Run` 라벨을 붙이고 상태를 다룬다 | 봇이 라벨을 보고 테스트를 시작한다 | OKR Best의 봇 | 대기 | 동작 |
| `e2e-functional.yml` | 봇의 호출을 받아 테스트를 나누어 돌리고 결과를 모아 상태와 알림을 만든다 | 봇, 결과 수집 서비스의 주소, AI 분류, 알림 채널 | OKR Best의 봇과 결과 수집 서비스, OKR Best의 키, O'talk 서버의 웹훅 | 대기 | 고쳐서 동작 |
| `e2e-functional-template.yml` | 한 운영체제에서 종단 테스트를 실행하고 결과를 올린다 | Mattermost의 올리기 액션(주소가 액션 안에 있다) | OKR Best가 복제한 올리기 액션 | 대기 | 고쳐서 동작 |
| `e2e-policy.yml` | 정책 테스트를 실행하고 결과를 올린다 | 위와 같다 | 위와 같다 | 대기 | 고쳐서 동작 |
| `e2e-install.yml` | 종단 테스트의 의존성을 설치한다 | 없음 | 없음 | 대기 | 동작 |
| `e2e-post-os-status.yml` | 결과 수집 서비스의 보고서로 운영체제별 커밋 상태를 정한다 | 결과 수집 서비스(주소는 보조 스크립트에 있다) | OKR Best의 결과 수집 서비스 | 대기 | 동작 |
| `e2e-label-cleanup.yml` | 실행이 끝나면 라벨을 정리한다 | `e2e-functional.yml`의 실행 | 없음 | 대기 | 동작 |
| `e2e-tests-rerun.yml` | 분류 결과에 따라 실패한 부분을 다시 돌린다 | `e2e-functional.yml`의 실행 | 없음 | 대기 | 동작 |
| `cmt-provisioner.yml` | 시험판 태그에서 봇에 신호를 준다 | 봇이 서버 버전마다 서버를 만든다 | OKR Best의 봇 | 대기 | 동작 |
| `compatibility-matrix-testing.yml` | 서버 버전마다 종단 테스트를 돌린다 | 봇, 결과 수집 서비스, `mattermost/desktop`의 커밋 상태, 알림 채널 | OKR Best의 봇과 결과 수집 서비스, 이 저장소의 커밋 상태, O'talk 서버의 웹훅 | 대기 | 고쳐서 동작 |

공통 준비물:

- 브랜드 값: 결과 수집 서비스의 주소(`distribution.e2e.reportsUrl`)
- OKR Best가 복제한 올리기 액션의 저장소와 커밋
- 저장소 밖의 서비스: 결과 수집 서비스, 서버를 만드는 체계, 봇
- 저장소의 웹훅(봇으로 가는 것), 라벨 `E2E/Run`·`E2E/Override`·`E2E/Reset-Servers`
- 비밀 값: `MM_DESKTOP_E2E_USER_NAME`, `MM_DESKTOP_E2E_USER_CREDENTIALS`, `ANTHROPIC_API_KEY`, `MM_DESKTOP_E2E_WEBHOOK_URL`, `MM_E2E_MASTER_HEALTH_WEBHOOK_URL`, `MM_E2E_RELEASE_WEBHOOK_URL`

호출로만 시작하는 세 개(`e2e-policy.yml`, `e2e-install.yml`, `e2e-post-os-status.yml`)는 GitHub에서 끌 필요가 없다. 나머지 일곱 개는 준비가 끝날 때까지 꺼 둔다.
`e2e-functional-template.yml`은 호출로도 시작하지만 손으로도 실행할 수 있어서 꺼 두는 쪽에 든다. 대기 중에 손으로 실행하면 결과를 Mattermost의 서버로 올리려 한다.

### PR의 검사와 보조 자동화

| 파일 | 하는 일 | Mattermost의 무엇에 의존했나 | OKR Best의 무엇으로 대체하나 | 상태 | 준비된 뒤의 상태 | 준비물 |
|---|---|---|---|---|---|---|
| `ci.yaml` | PR에서 세 운영체제를 빌드하고 검사한다 | 없음 | 없음 | 동작 | | 없음 |
| `workflow-check.yml` | 워크플로 구성의 검사(포크 소유) | 없음 | 없음 | 동작 | | 없음 |
| `i18n.yml` | 번역 파일의 검사. Mattermost의 공개 재사용 워크플로를 쓴다 | 공개된 코드 | 그대로 쓴다 | 동작 | | 없음 |
| `codeql-analysis.yml`, `scorecards-analysis.yml` | 코드와 공급망의 보안 분석 | 없음 | 없음 | 동작 | | 없음 |
| `build-for-pr.yml` | 라벨을 붙인 PR의 서명된 시험 빌드를 만든다 | 서명 계정 | OKR Best의 서명 값(값만 바꾼다) | 동작 | | Azure 값 3, macOS 값 3, Apple API 키 3. 외부에서 온 PR에는 값이 전달되지 않는다 |
| `pr-test-analysis.yml` | PR의 테스트가 충분한지 AI로 분석해서 댓글과 커밋 상태를 남긴다 | 실행 조건과 대상이 `mattermost/desktop`이다. Mattermost의 키 | 이 저장소(`github.repository`), OKR Best의 키 | 대기 | 고쳐서 동작 | Claude GitHub 앱의 설치, `ANTHROPIC_API_KEY` |
| `pr-test-analysis-override.yml` | 댓글 명령으로 분석의 실패를 재정의한다 | 실행 조건과 대상이 `mattermost/desktop`이다. Mattermost의 토큰 | 이 저장소, OKR Best의 토큰 | 대기 | 고쳐서 동작 | `GH_TOKEN` |
| `docs-impact-review.yml` | PR이 문서에 주는 영향을 AI로 검토해서 댓글과 라벨을 남긴다 | `mattermost/docs`를 받아 온다. 지시문이 그 문서의 구조를 설명한다. Mattermost의 키 | O'talk의 문서 저장소, OKR Best의 키 | 대기 | 고쳐서 동작 | 브랜드 값 `distribution.docs.repository`, Claude GitHub 앱의 설치, `ANTHROPIC_API_KEY`, 라벨 `Docs/Needed` |
| `snyk-sbom.yml` | 릴리스를 게시하면 구성 요소의 목록을 만들어 그 릴리스에 붙인다 | Mattermost가 계약한 Snyk | OKR Best가 계약한 Snyk | 대기 | 동작 | `SNYK_TOKEN` |

합계는 원본에서 온 워크플로 26개, 포크가 이미 더한 것 1개, 이 기능이 더하는 것 1개로 28개다.
상태별로는 동작 9개(새 파일 1개 포함), 고쳐서 동작 5개, 대기 14개다. 준비가 모두 끝나면 동작 16개, 고쳐서 동작 12개가 된다.
비밀 값을 원본과 같이 저장소 수준에 두므로, 값만 바꾸면 되는 워크플로(`update-latest-version.yml`, `run-release-script.yml`, `build-for-pr.yml`, `snyk-sbom.yml`)는 파일을 고치지 않는다.

## 스크립트

| 파일 | 상태 | 비고 |
|---|---|---|
| `scripts/release.sh` | 고쳐서 동작 | 원격을 찾는 패턴 한 줄을 고친다(R8) |
| `scripts/generate_latest_version.sh`, `scripts/cp_artifacts.sh` | 동작 | |
| `scripts/generate_release_markdown.sh` | 대체됨 | `brand/src/ci/releaseNotes.js`(R9) |
| `scripts/generate_release_post.sh` | 대체됨 | `brand/src/ci/releasePost.js`(R9) |
| `e2e/utils/tsio-report-status.js` | 대기(준비된 뒤 고쳐서 동작) | 결과 수집 서비스의 주소 한 줄(R12) |
| `e2e/utils/cmt-channel-notify.js` | 고쳐서 동작 | 알림의 아이콘 한 줄과 기본 저장소 이름 세 곳(R12, FR-030) |
| `e2e/utils/cmt-triage-verdict.js` | 고쳐서 동작 | 기본 저장소 이름 한 곳(R12) |
| `scripts/ci-retry-network.sh`, `fastlane/Fastfile` | 동작 | 동작하는 워크플로가 실행한다. 점검이 읽게 하려고 목록에 둔다 |
| `brand/src/ci/preflight.js`, `brand/src/ci/releaseNotes.js`, `brand/src/ci/releasePost.js` | 동작 | 포크 소유. 워크플로가 실행한다 |
| `.github/actions/e2e-triage/action.yml` | 대기(준비된 뒤 고쳐서 동작) | 분류 액션에 결과 수집 서비스의 주소를 넘기는 한 줄(R12). 저장소 안의 액션이며 자동화 목록의 `scripts[]`에 함께 둔다 |

## 원본 파일에 넣는 변경

모두 연결 지점으로 기록한다(FR-026). 줄 수는 계획 시점의 어림이다. 열일곱 개다.

| 파일 | 변경 | 필요한 값 |
|---|---|---|
| `.github/workflows/release.yaml` | 사전 점검을 호출하는 작업을 맨 앞에 더한다. 첫 작업이 그 작업을 기다리게 한다. 보낸 이 이름과 아이콘 네 줄을 바꾼다. 초안 릴리스 작업의 토큰을 기본 토큰으로 바꾸고 쓰기 권한을 준다. 안내문과 알림 글의 스크립트 호출 두 줄을 바꾼다 | 없음 |
| `.github/workflows/release-mas.yaml` | 사전 점검을 호출하는 작업을 더하고, 빌드 작업이 그것을 기다리게 한다 | 없음 |
| `.github/workflows/nightly-builds.yaml` | 맨 위의 `permissions`(읽기)와 작업 두 개의 `permissions`, 태그 작성자 두 줄 | 없음 |
| `.github/workflows/nightly-main.yml` | 링크의 주소 세 줄, 맨 위의 `permissions`(읽기) | 없음 |
| `.github/workflows/nightly-rainforest.yml` | 시험용 저장소의 줄 하나, 파일의 이름을 바꾸는 패턴 두 줄 | 없음 |
| `scripts/release.sh` | 원격을 찾는 패턴 한 줄 | 없음 |
| `.github/workflows/pr-test-analysis.yml` | 실행 조건과 대상 저장소 두 줄을 `github.repository`로 바꾼다 | 없음 |
| `.github/workflows/pr-test-analysis-override.yml` | 실행 조건을 포크가 아닌 저장소에서만 도는 조건으로, 대상 저장소를 `github.repository`로 바꾼다 | 없음 |
| `.github/workflows/compatibility-matrix-testing.yml` | 커밋 상태를 쓸 저장소 한 줄을 `${{ github.repository }}`로 바꾼다 | 없음 |
| `e2e/utils/cmt-channel-notify.js` | 알림의 아이콘 한 줄을 브랜드 정의의 아이콘 주소로 바꾼다. 보고서에 저장소 이름이 없을 때 쓰는 기본값 세 곳을 이 저장소로 바꾼다 | 없음 |
| `e2e/utils/cmt-triage-verdict.js` | 같은 기본값 한 곳을 이 저장소로 바꾼다 | 없음 |
| `.github/workflows/e2e-functional-template.yml` | 올리기 액션의 `uses:` 한 줄 | 복제한 액션의 저장소와 커밋 |
| `.github/workflows/e2e-policy.yml` | 올리기 액션의 `uses:` 한 줄 | 위와 같다 |
| `.github/workflows/e2e-functional.yml` | `TSIO_BASE_URL` 한 줄 | 결과 수집 서비스의 주소 |
| `e2e/utils/tsio-report-status.js` | 보고서를 읽는 주소 한 줄 | 위와 같다 |
| `.github/actions/e2e-triage/action.yml` | 분류 액션에 `tsio-base-url`을 넘기는 한 줄 | 위와 같다 |
| `.github/workflows/docs-impact-review.yml` | 받아 오는 저장소와 폴더의 목록, 지시문에서 대상 저장소와 문서의 구조를 설명하는 부분 | 확정된 문서 저장소 |

`electron-builder.ts`와 `src/`의 파일은 이 기능에서 더 고치지 않는다. 서명 값과 업데이트 값은 단계 1의 연결 지점을 거쳐 들어간다.
값이 필요한 여섯 개는 담당자가 값을 알려 준 뒤에 고친다. 그때까지 해당 워크플로는 대기다.

## 허용하는 공개 액션

`uses:`로 부르는 Mattermost의 것과 OKR Best의 복제본은 아래의 것만 허용한다. 커밋 해시로 고정되어 있어야 한다.

| 저장소 경로 | 쓰는 곳 | Mattermost의 서버에 닿는가 |
|---|---|---|
| `mattermost/action-mattermost-notify` | `release.yaml` 등 알림을 보내는 워크플로 | 닿지 않는다. 넘겨받은 웹훅 주소로만 보낸다 |
| `mattermost/mattermost/.github/workflows/i18n-project-check.yml` | `i18n.yml` | 닿지 않는다 |
| `mattermost/actions/delivery/update-commit-status` | `compatibility-matrix-testing.yml` | 닿지 않는다. 넘겨받은 저장소의 커밋 상태를 쓴다 |
| `mattermost/actions-workflows/.github/workflows/snyk-sbom.yml` | `snyk-sbom.yml` | 닿지 않는다. Snyk과 이 저장소의 릴리스에만 닿는다 |
| `mattermost/mattermost-test-automation-toolkit`의 분류, 취합, 재실행 액션 | `.github/actions/e2e-triage`, `e2e-functional.yml`, `e2e-tests-rerun.yml` | 분류 액션은 `tsio-base-url`이 비어 있으면 Mattermost의 결과 수집 서비스를 읽는다. 그래서 그 입력을 반드시 넘긴다 |
| `mattermost/mattermost-test-automation-toolkit`의 재사용 워크플로 두 개 | `pr-test-analysis.yml`, `pr-test-analysis-override.yml` | 닿지 않는다. 알림의 웹훅을 등록하지 않는다(R13) |
| OKR Best가 복제한 결과 수집 서비스 저장소의 올리기 액션 | `e2e-functional-template.yml`, `e2e-policy.yml` | 닿지 않는다. OKR Best의 결과 수집 서비스로 올린다 |

`mattermost/mattermost-test-system-io`의 액션은 허용하지 않는다. 주소가 액션 안에 고정되어 있어서 결과가 Mattermost의 서버로 간다.
위의 표에서 Mattermost의 것은 처음부터 `brand/automation.json`의 허용 목록에 둔다. OKR Best의 복제본은 담당자가 저장소와 커밋을 알려 준 뒤에 더한다.

## 금지하는 값

상태가 동작이나 고쳐서 동작인 워크플로와 스크립트, 저장소 안의 액션, 포크 소유의 자동화에 아래의 값이 있으면 점검이 실패한다(FR-020, FR-026).

| 패턴 | 이유 |
|---|---|
| `mattermost`가 든 호스트(`releases.mattermost.com`, `test-io.test.mattermost.com`, `*.mattermost.cloud` 등)와 메일 주소 | Mattermost의 서버다 |
| `uses: mattermost/mattermost-test-system-io` | 결과를 Mattermost의 서버로 올리는 액션이다 |
| `mattermost-desktop-daily-builds` | Mattermost의 시험용 저장소다 |
| `MattermostRelease` | Mattermost의 알림 이름이다(FR-030) |
| 대상으로 쓰인 `mattermost/desktop`, `mattermost/docs` | Mattermost의 저장소에 쓰거나 그것을 받아 온다 |
| `mattermost.atlassian.net` | Mattermost의 이슈 관리 주소다 |

비밀 값의 이름(`MM_DESKTOP_*`, `MATTERMOST_BUILD_GH_TOKEN`)과 액션의 입력 이름(`MATTERMOST_WEBHOOK_URL`), OIDC의 대상 이름(`mattermost-test-system-io`)은 금지하지 않는다. 이름일 뿐이고 값과 서버는 OKR Best의 것이다(R1, R12).
주석에만 있는 글자는 파일별 예외(`allowedLiterals`)로 이유와 함께 적는다.

## 점검의 규칙

저장소 안의 점검(`brand/src/audit/automation.ts`)은 아래를 확인하고, 어긋나면 파일과 줄을 지목한다.

1. `.github/workflows/`의 모든 파일이 목록에 있고, 목록의 모든 파일이 있다.
2. 목록의 `name`이 파일의 `name:`과 같다.
3. 동작과 고쳐서 동작인 파일에 금지하는 값이 없다.
4. 동작과 고쳐서 동작인 파일의 `uses:` 가운데 Mattermost의 것과 OKR Best의 복제본이 허용 목록에 있고 40자의 커밋 해시로 고정되어 있다.
5. 동작과 고쳐서 동작인 파일이 읽는 `secrets.<이름>`과 `vars.<이름>`이 목록의 `secrets[]`와 `variables[]`에 있다.
6. 대기인 워크플로와 대체됨인 스크립트를 동작하는 워크플로가 호출하지 않는다.
7. 고친 원본 파일이 연결 지점 목록(`brand/connection-points.json`)에 있다. 고쳐서 동작인 파일과, 대기 가운데 값을 기다리지 않고 먼저 고친 파일이 여기에 든다.
8. `release.yaml`의 보낸 이 이름과 아이콘, `e2e/utils/cmt-channel-notify.js`의 아이콘이 브랜드 정의의 값과 같다.
9. 종단 테스트의 워크플로가 동작이나 고쳐서 동작이면, 결과 수집 서비스의 주소가 적힌 세 곳(`e2e-functional.yml`, `e2e/utils/tsio-report-status.js`, `.github/actions/e2e-triage/action.yml`)이 브랜드 정의의 `distribution.e2e.reportsUrl`과 같고 그 값이 비어 있지 않다.
10. `docs-impact-review.yml`이 고쳐서 동작이면, 받아 오는 저장소가 브랜드 정의의 `distribution.docs.repository`와 같고 그 값이 비어 있지 않다.
11. 종단 테스트의 워크플로 열 개가 같은 쪽(모두 대기이거나 모두 대기가 아니다)에 있다.
12. 동작과 고쳐서 동작인 워크플로, `.github/actions/`의 액션이 실행하는 스크립트(`scripts/`, `e2e/utils/`, `e2e/helpers/`, `brand/src/ci/`, fastlane)가 목록의 `scripts[]`에 있다. 목록에 있는 스크립트는 3번과 13번으로 읽는다. 목록에 없는 액션은 고치지 않은 원본의 것으로 보고 같은 규칙으로 읽는다.
13. 금지하는 값의 목록에 없더라도, 동작하는 파일의 주석이 아닌 줄에 소문자 `mattermost`가 있으면 지목한다(`uses:`의 값은 4번이 본다). 값을 바꾸거나 `allowedLiterals`에 이유와 함께 적는다.
14. 동작과 고쳐서 동작인 워크플로가 `pull_request_target`으로 시작하지 않는다.
15. `release.yaml`과 `release-mas.yaml`에 사전 점검을 호출하는 작업이 있고, 나머지 작업이 모두 `needs:`로 그 작업에 닿는다.

4번은 소유자의 대소문자를 구분하지 않고, 5번은 `secrets['이름']` 모양도 읽는다.

저장소 설정의 점검(`brand/src/ci/checkRepoSettings.js`)은 [repository-settings.md](repository-settings.md)의 기대 상태와 GitHub의 실제 설정을 비교한다.
봇과 프로비저너, 결과 수집 서비스의 상태는 저장소 밖에 있어서 이 점검의 대상이 아니다. 그 확인은 [검증 절차](../quickstart.md)의 실행으로 한다.
