# Research: O'talk 서명과 배포 (단계 2)

**Date**: 2027-01-01 | **Spec**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md)

이 문서는 계획에서 정한 것과 그 근거를 적는다. 사실은 2027-01-01에 이 저장소(`master` `bfa39833`)의 파일에서 확인했다.
출발점은 지금의 원본 워크플로다. 이 저장소에서 전에 해 둔 자동화 설정과 실행 기록은 근거로 삼지 않고, 저장소 밖의 준비물은 모두 새로 마련하는 것으로 본다(명세의 Clarifications).
확인하지 못한 것은 "확인 필요"로 적었고, 구현의 첫 과제나 첫 실행에서 확인한다.

## 조사한 사실

### 자동화의 현재 상태

- `.github/workflows/`에 워크플로가 27개 있다. 26개는 원본에서 왔고 `workflow-check.yml`은 포크가 더했다. 따로 끄지 않으면 모두 각자의 실행 조건에 따라 돈다.
- 워크플로가 읽는 비밀 값의 이름은 원본의 이름(`MM_DESKTOP_*`, `MATTERMOST_BUILD_GH_TOKEN`, `ANTHROPIC_API_KEY` 등)이다. 값은 Mattermost의 조직에 있던 것이므로 이 저장소에는 OKR Best의 값을 새로 등록해야 한다.
- 이 저장소는 공개 저장소이고, GitHub의 포크 관계가 아닌 독립 저장소다. 규칙(ruleset)과 저장소 변수는 이 기능에서 새로 만든다. 원본의 워크플로에는 환경(environment)을 쓰는 곳이 없다. 워크플로의 기본 권한은 GitHub의 기본값인 읽기를 전제로 한다.
- 최근 300개의 원본 커밋에서 `release.yaml`은 81번, `nightly-main.yml`은 66번, `nightly-rainforest.yml`은 63번, `e2e-functional-template.yml`은 58번, `build-for-pr.yml`은 47번, `e2e-functional.yml`은 46번 바뀌었다.
  대부분은 액션의 판을 올리는 커밋이고, 비밀 값의 이름이나 주소가 있는 줄도 자주 바뀐다(`release.yaml`에서 69줄).
- `nightly-builds.yaml`은 `nightly-main.yml`을 호출하고, 그 안의 `upload-to-s3` 작업은 `id-token: write`를 요구한다. 호출하는 쪽에는 `permissions`가 없다.
  기본 권한이 읽기인 저장소에서는 호출하는 쪽이 그 권한을 주지 않으면 실행이 시작되지 않는 것으로 알고 있다. 확인 필요.
- O'talk의 버전 태그는 아직 없다. 원본의 최신 태그는 `v6.4.3`이고 `package.json`의 버전은 `6.5.0-develop.1`이다. 원본을 받아 오는 로컬 저장소에는 원본의 `v*` 태그가 함께 들어온다.

### 워크플로가 의존하는 Mattermost의 것

| 의존 대상 | 쓰는 곳 | 성격 |
|---|---|---|
| matterwick(Mattermost가 운영하는 봇) | `e2e-pr-trigger.yml`, `e2e-functional.yml`, `cmt-provisioner.yml`, `compatibility-matrix-testing.yml` | 시험 서버를 만들고 워크플로를 호출한다. 소스는 공개되어 있고, 이 저장소에는 연결되어 있지 않다 |
| TSIO(`test-io.test.mattermost.com`) | `e2e-functional.yml`, `e2e-functional-template.yml`, `e2e-policy.yml`, `e2e-post-os-status.yml`, `compatibility-matrix-testing.yml`, `.github/actions/e2e-triage`, `e2e/utils/tsio-report-status.js` | 종단 테스트의 결과를 모으고 커밋 상태를 정한다. 소스는 공개되어 있다 |
| 배포 주소 `releases.mattermost.com/desktop` | `nightly-main.yml`(알림의 링크 3줄), `scripts/generate_release_markdown.sh` | 글자로 적힌 주소 |
| 시험용 저장소 `mattermost-desktop-daily-builds` | `nightly-rainforest.yml` | 글자로 적힌 버킷 이름 |
| 알림의 보낸 이 `MattermostRelease`와 `mattermost.com`의 아이콘 | `release.yaml`(두 곳) | 글자로 적힌 값 |
| `nightly-build@mattermost.com` | `nightly-builds.yaml` | 나이틀리 태그를 만드는 커밋의 작성자 |
| `mattermost/desktop`(저장소 이름) | `pr-test-analysis.yml`, `pr-test-analysis-override.yml`, `compatibility-matrix-testing.yml`, `scripts/generate_release_post.sh`, `scripts/release.sh` | 실행 조건, 대상 저장소, 링크 |
| `mattermost/docs`(문서 저장소) | `docs-impact-review.yml` | PR마다 이 저장소를 받아 온다 |
| Mattermost의 공개 액션과 재사용 워크플로 | `release.yaml`, `e2e-functional-template.yml`, `i18n.yml`, `snyk-sbom.yml`, `pr-test-analysis*.yml` | 공개 저장소의 코드를 커밋 해시로 고정해서 쓴다. Mattermost의 서버에 닿는 것과는 다르다 |

### 그대로 쓸 수 있는 것

- `e2e-functional-template.yml`은 `workflow_call`로 호출할 수 있고, 서버 주소(`MM_TEST_SERVER_URL`)만 넘기면 그 서버를 상대로 테스트를 돌린다.
  `tsio-config`를 비우면 TSIO에 보고하지 않고 Playwright의 결과로 작업의 성공과 실패를 정한다. 계정은 입력값이 없으면 `MM_DESKTOP_E2E_USER_NAME`과 `MM_DESKTOP_E2E_USER_CREDENTIALS`를 읽는다.
- 원본의 알림 액션(`mattermost/action-mattermost-notify`)은 수신 웹훅 주소로 JSON을 보낸다. O'talk 서버의 수신 웹훅이 같은 형식을 받는다.
- 앱의 업데이트 확인(`src/main/updateNotifier.ts`)은 단계 1에서 브랜드 값을 읽게 연결했다. 기준 주소에 `latest.txt`나 `<채널>.txt`를 붙여 읽고,
  Windows와 macOS에는 `<기준 주소>/<버전>/<패키지 이름>-<버전>-<win|mac>-<아키텍처>.<msi|dmg>`를, Linux에는 안내 주소와 `<릴리스 주소>/v<버전>`을 연다.
- `electron-builder.ts`는 내보내는 설정을 `brand/src/packaging/builder.js`의 `applyBrand`로 감싸고 있다. 서명 값도 이 함수에서 덮어쓸 수 있다.

### 원본의 종단 테스트를 움직이는 세 가지

2027-01-01에 Mattermost의 공개 저장소를 받아 소스에서 읽었다. 실행해서 확인한 것은 없다.
읽은 커밋은 `mattermost/matterwick` `f875b50`, `mattermost/mattermost-cloud` `b7850a5`, `mattermost/mattermost-test-system-io` `acae594`, `mattermost/mattermost-test-automation-toolkit` `025f453`(이 저장소의 워크플로가 고정한 커밋)이다.

**봇(matterwick)**

- Go로 쓴 서버 하나다. 포트 8077에서 GitHub의 웹훅(`POST /github_event`)을 받고, 설정은 JSON 파일 하나로 읽는다. 자체 데이터베이스가 없어서 추적 상태를 메모리에 둔다.
- 받는 이벤트는 `pull_request`, `push`, `workflow_run`, `issue_comment`다. 웹훅의 서명은 설정의 `GitHubWebhookSecret`으로 확인한다.
- 저장소의 이름에 소문자 `desktop`이 들어 있으면 데스크톱용 절차를 적용한다. 조직의 이름은 보지 않는다. 그래서 이 저장소에 그대로 쓸 수 있다.
- PR에 `E2E/Run` 라벨이 붙으면 시험 서버 세 대(`linux`, `macos`, `windows`)를 프로비저너에 요청하고, 서버가 뜨면 관리자 계정과 공개 팀 `ad-1`을 만든 뒤 `e2e-functional.yml`을 PR의 브랜치에서 호출한다.
  넘기는 입력값은 `instance_details`(운영체제, 러너, 서버 주소, 서버 버전의 목록), `version_name`, `MM_TEST_USER_NAME`, `MM_SERVER_VERSION`, `pr_number`다. 암호는 넘기지 않는다.
  워크플로는 암호를 저장소의 비밀 값 `MM_DESKTOP_E2E_USER_CREDENTIALS`에서 읽으므로, 봇의 설정과 저장소의 비밀 값에 같은 암호가 있어야 한다.
- 포크에서 온 PR에는 서버를 만들지 않고 안내 댓글만 남긴다.
- 기본 브랜치의 push에서는 같은 절차를 `run_type=MASTER`로 돌린다. 시험판 태그에서는 `CMT Provisioner`라는 이름의 워크플로가 시작되는 것을 보고 서버 버전마다 서버를 하나씩 만들어 `compatibility-matrix-testing.yml`을 호출한다.
- 프로비저너에 보내는 요청의 값이 소스에 고정되어 있다. 크기는 `miniSingleton`, 데이터베이스는 `aws-multitenant-rds-postgres-pgbouncer`, 파일 저장은 `bifrost`, 클러스터의 주석은 `multi-tenant`다.
  서버의 이미지는 보내지 않는다. 그래서 프로비저너의 기본값인 `mattermost/mattermost-enterprise-edition`으로 서버가 만들어진다.
- 서버 버전은 설정의 `E2EServerVersion`에서 읽는다. 값이 `latest`이면 `mattermost/mattermost` 저장소의 릴리스 목록을 조회한다. 호환성 시험의 버전도 설정(`CMTServerVersions`)이 비어 있으면 같은 저장소에서 계산한다.
- 15분마다 이름이 `desktop-`, `mobile-`, `oxide-`로 시작하는 설치를 프로비저너 전체에서 찾아 오래된 것을 지운다.
- 기본 설정 파일의 `CloudAuth`에는 Mattermost의 인증 주소가 들어 있다. 비우면 인증 없이 프로비저너를 부른다.

**서버를 만드는 체계(프로비저너, `mattermost-cloud`)**

- Go로 쓴 서비스이고 자체 PostgreSQL이 필요하다. 설치를 실제로 띄우는 것은 Kubernetes 클러스터의 Mattermost Operator다.
- 저장소의 문서(`docs/deploy-provisioner-new-infra.md`)는 이미 있는 EKS 클러스터를 가져와 쓰는 절차를 적고 있다. 전제는 EKS 클러스터, 프로비저너용 Aurora PostgreSQL, Secrets Manager, 태그를 붙인 VPC와 서브넷, 보안 그룹이다.
- 봇이 고정해서 보내는 데이터베이스 방식은 태그를 붙인 공유 Aurora PostgreSQL 클러스터와 PgBouncer, 비밀 값 두 개를 요구한다. 같은 문서의 8~10절과 13절에 절차가 있다.
- 설치 요청에는 이미지를 지정하는 항목(`Image`)이 있고, 이미지의 이름을 제한하는 코드는 찾지 못했다. Mattermost Operator의 사용자 정의 자원도 `spec.image`로 이미지를 받는다.
- API의 인증은 선택이다. 발급자와 대상을 설정하지 않으면 인증 없이 동작한다.
- AWS 없이 돌리는 방식은 문서에 없다. `bifrost` 방식에 게이트웨이를 따로 띄워야 하는지와 필요한 IAM 권한의 목록은 읽은 문서에 없었다. 확인 필요.

**결과 수집 서비스(TSIO, `mattermost-test-system-io`)**

- Go로 쓴 서버 하나에 웹 화면이 들어 있다. PostgreSQL 18과 S3 호환 저장소가 필요하다. 데이터베이스의 구조는 서버가 시작할 때 스스로 맞춘다. 라이선스는 Apache-2.0이다.
- 올리는 쪽은 GitHub Actions의 OIDC 토큰으로 인증한다. 어느 저장소의 토큰을 받을지는 데이터베이스의 정책에 있고, 환경 변수 `TSIO_BOOTSTRAP_OIDC_POLICIES`로 시작할 때 넣을 수 있다. 맞는 정책이 없으면 401로 거부한다.
- 보고서를 읽는 데에는 로그인이 필요 없다. 주소를 아는 사람은 누구나 결과를 볼 수 있다.
- 저장소에 든 올리기 액션(`test-system-io-report-upload`)에는 서버의 주소 두 개(운영과 시험)가 글자로 적혀 있고, 다른 주소를 받는 입력값이 없다. 실행되는 것은 함께 커밋된 `dist/index.js`다.
- 저장소의 AWS 배포 코드(`infra/`)에는 Mattermost의 도메인과 조직 이름이 적혀 있다.
- 올라온 결과를 자동으로 지우는 기능이 없다.

**이 저장소의 워크플로가 위의 것에 닿는 자리**

| 자리 | 내용 |
|---|---|
| `e2e-functional-template.yml` 271행, `e2e-policy.yml` 125행 | Mattermost의 올리기 액션을 부른다. 주소가 액션 안에 있어서 결과가 Mattermost의 서버로 간다 |
| `e2e/utils/tsio-report-status.js` 5~6행 | 보고서를 읽는 주소가 글자로 적혀 있다. 환경 변수로 바꿀 수 없다 |
| `e2e-functional.yml` 811행 | 알림의 링크에 쓰는 주소가 글자로 적혀 있다 |
| `.github/actions/e2e-triage/action.yml` | 실패를 분류하는 공개 액션을 부른다. 그 액션은 `tsio-base-url` 입력이 비어 있으면 Mattermost의 서버에서 보고서를 읽는다. 지금은 그 입력을 넘기지 않는다 |
| `compatibility-matrix-testing.yml` 136행 | 커밋 상태를 쓸 저장소가 `mattermost/desktop`으로 적혀 있다 |
| `e2e/utils/cmt-channel-notify.js` 964행 | 채널 알림의 아이콘이 `mattermost.com`의 주소다 |
| `e2e/utils/cmt-channel-notify.js` 342·381·655행, `e2e/utils/cmt-triage-verdict.js` 726행 | 보고서에 저장소 이름이 없을 때 쓰는 기본값이 `mattermost/desktop`이다. 알림의 링크와 분류 결과에 들어간다. 계획에서는 놓쳤고 구현에서 찾았다 |

`e2e-pr-trigger.yml`, `e2e-post-os-status.yml`, `e2e-label-cleanup.yml`, `e2e-tests-rerun.yml`, `cmt-provisioner.yml`, `e2e-install.yml`에는 Mattermost의 값이 없다.

### 보조 자동화가 요구하는 것

- `snyk-sbom.yml`은 Mattermost의 공개 재사용 워크플로를 부른다. 그 워크플로는 `snyk sbom`으로 구성 요소의 목록을 만들어 게시된 릴리스에 붙이고, 비밀 값은 `SNYK_TOKEN` 하나만 읽는다.
  Snyk의 문서는 `snyk sbom` 명령을 Enterprise 요금제에서만 쓸 수 있다고 적고 있다.
- `pr-test-analysis.yml`과 `pr-test-analysis-override.yml`은 실행 조건과 대상 저장소가 `mattermost/desktop`으로 적혀 있다(두 파일에 두 줄씩).
  분석은 `anthropics/claude-code-action`으로 하고 결과를 PR의 댓글과 커밋 상태 `Tests/analysis`로 남긴다. 저장소 변수 `PR_TEST_ANALYSIS_DRY_RUN`이 `true`이면 상태를 언제나 성공으로 두고 결과를 실행 요약에만 적는다.
  재정의 명령(`/test-analysis-override`)은 비밀 값 `GH_TOKEN`의 토큰으로 GitHub의 API를 부른다. 알림의 아이콘은 재사용 워크플로 안에 `mattermost.com`의 주소로 고정되어 있다.
- `docs-impact-review.yml`은 PR마다 `mattermost/docs`의 폴더 열한 개를 받아 오고, AI에 주는 지시문에 그 문서의 구조를 적어 두었다. 결과를 PR의 댓글로 남기고 `Docs/Needed` 라벨을 붙인다.
- `anthropics/claude-code-action`의 준비 문서는 첫 단계로 Claude GitHub 앱을 저장소에 설치하라고 적는다. 위의 워크플로들은 `github_token` 입력을 넘기지 않으므로 이 앱의 인증을 쓴다.
- `ANTHROPIC_API_KEY`라는 이름은 PR의 테스트 분석, 문서 영향 검토, 종단 테스트의 실패 분류가 함께 읽는다.
- 조직에 공개 저장소 `okrbest/okrbest-docs`가 있다. `source/` 아래의 폴더 이름(`about`, `collaborate`, `configure`, `deploy`, `manage` 등)이 지금의 `mattermost/docs`와 다르다.
  이 저장소가 O'talk의 사용자 문서의 정본인지는 담당자의 확인이 필요하다.

## 결정

### R1. 비밀 값은 원본이 읽는 이름으로 등록하고, 워크플로에는 줄을 더하는 변경만 한다

**Decision**: 워크플로가 읽는 이름(`MM_DESKTOP_MSI_INSTALLER_AZURE_CLIENT_ID` 등)을 그대로 두고, OKR Best의 값을 그 이름으로 등록한다.
원본의 워크플로 파일에는 (1) 사전 점검을 하는 포크 소유 워크플로의 호출, (2) 글자로 적힌 Mattermost의 값의 교체, (3) 포크 소유 스크립트의 호출, (4) 나이틀리에 필요한 권한의 명시만 넣는다.
로직은 포크 소유의 파일(`brand/src/ci/`, `.github/workflows/otalk-*.yml`)에 둔다.

**Rationale**: 리브랜딩에서 바꿔야 하는 것은 값이다. 이름은 워크플로 안에서만 쓰이는 표지이고 사용자나 산출물에 보이지 않는다.
비밀 값의 이름이 있는 줄은 원본이 자주 고친다. 그 줄을 포크가 고치면 원본을 받을 때마다 충돌한다. 이름을 그대로 쓰면 그 줄을 건드리지 않는다.
더하는 줄은 대부분 `runs-on:` 바로 아래의 한 줄이어서, 원본이 같은 자리를 고칠 때만 충돌한다. 담당자가 고른 방향(원본과 가깝게)과도 맞는다.

**Alternatives considered**:

- 비밀 값의 이름도 O'talk의 이름으로 바꾼다(예: `OTALK_DESKTOP_*`): 이름만 보고 누구의 값인지 알 수 있지만, 여섯 파일의 약 60줄을 고쳐야 한다. 원본이 그 줄을 자주 고쳐서 동기화 때마다 충돌한다.
- 원본의 워크플로를 쓰지 않고 포크 소유의 릴리스 워크플로를 새로 만든다: 충돌은 없지만 원본이 빌드 절차를 고칠 때(러너의 판, 의존 패키지, 패키징 명령) 그 변경을 손으로 옮겨야 한다. 원본과 멀어진다.

**남는 부담**: 이름만 보면 Mattermost의 값처럼 보인다. 이름과 용도의 대응표를 자동화 목록(R14)과 유지보수자용 문서(R15)에 둔다.

### R2. 비밀 값은 원본과 같이 저장소 수준에 두고, 보호는 저장소 설정으로 한다

**Decision**: 담당자가 2027-01-01에 정했다. 비밀 값을 저장소 수준에 등록하고, GitHub의 환경과 승인 단계는 쓰지 않는다. 원본의 워크플로에도 환경 설정이 없다.
보호는 아래의 저장소 설정과 클라우드의 조건으로 한다. 이름과 기대하는 상태는 [contracts/repository-settings.md](contracts/repository-settings.md)에 있다.

| 설정 | 내용 |
|---|---|
| 쓰기 권한 | 서명 자격을 맡길 수 있는 사람에게만 준다(FR-033) |
| 태그 규칙 `v*` | 만들기, 고치기, 지우기, 강제 push를 우회 권한이 있는 담당자만 할 수 있다 |
| 브랜치 규칙 `master`, `release-*` | 삭제와 강제 push를 막는다. `master`는 선형 이력을 요구한다 |
| 외부 PR의 실행 승인 | 모든 외부 기여자에게 승인을 요구한다 |
| 배포 저장소의 역할(AWS) | `sub` 조건을 `master` 브랜치와 `v*` 태그로 제한한다 |
| 워크플로의 기본 권한 | 읽기 |
| 푸시 보호(권장) | 저장소 단위로 켠다 |

**Rationale**: 원본과 같이 하면 워크플로에 `environment:` 줄을 넣지 않아도 되어서, 환경을 지정하는 줄 때문에 고쳐야 했던 워크플로 세 개(`update-latest-version.yml`, `run-release-script.yml`, `build-for-pr.yml`)를 고치지 않게 되고 릴리스의 절차가 원본과 같아진다.
2027-01-01에 읽은 GitHub의 문서를 근거로 위험과 보호를 나누면 다음과 같다.

- 포크에서 온 PR의 실행에는 기본 토큰(읽기 전용) 말고는 비밀 값이 전달되지 않는다. 비밀 값을 넘기는 설정은 비공개 저장소에만 있다. 외부 PR에 대해서는 원본의 방식으로도 FR-022를 지킨다.
- 저장소에 쓰기 권한을 가진 사용자는 그 저장소의 모든 비밀 값을 읽을 수 있다. 환경 없이는 이것을 막을 수 없으므로 쓰기 권한의 범위가 통제가 된다(FR-033).
- 규칙(ruleset)은 무료 요금제의 공개 저장소에서 쓸 수 있고, 태그에도 만들기·고치기·지우기의 제한을 걸 수 있다. 릴리스가 태그에서 시작하므로 태그 규칙이 승인 단계의 자리를 대신한다.
- OIDC의 `sub`는 브랜치에서 `repo:<조직>/<저장소>:ref:refs/heads/<브랜치>`, 태그에서 `...:ref:refs/tags/<태그>`, PR에서 `...:pull_request`다.
  AWS의 신뢰 정책에서 `master`와 `v*` 태그만 허용하면, 역할의 이름을 아는 쓰기 권한자도 작업 브랜치에서는 배포 저장소에 쓰지 못한다. 이 조건은 환경이 없어도 걸 수 있다.

근거로 읽은 문서:

- <https://docs.github.com/en/actions/reference/security/secure-use>
- <https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository>
- <https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets>
- <https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository>
- <https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets>
- <https://docs.github.com/en/actions/reference/security/oidc>
- <https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws>
- <https://docs.github.com/en/code-security/concepts/secret-security/push-protection>

**Alternatives considered**:

- 환경 두 개와 승인 단계(처음의 계획): 쓰기 권한자도 작업 브랜치에서 비밀 값을 읽지 못하고 잘못 올린 태그가 승인에서 멈춘다. 그 대신 원본의 워크플로 여덟 개에 약 15줄을 더하고, 릴리스마다 승인이 필요하다. 쓰기 권한자가 늘어나면 다시 검토한다.

**남는 위험**: 쓰기 권한자는 서명 값(Azure의 클라이언트 비밀, Apple의 인증서)을 읽을 수 있고, 읽은 값은 저장소 밖에서도 쓸 수 있다. 맞는 버전 태그를 잘못된 시점에 올리면 서명과 올리기가 그대로 진행된다.
이 경우에도 최신 버전 안내를 갱신하지 않으면 기존 사용자에게는 알려지지 않는다. 이 위험은 담당자가 받아들인 것이고 계약 문서의 "이 설정으로 막지 못하는 것"에 적어 둔다.

### R3. 릴리스의 맨 앞에서 포크 소유의 사전 점검을 한다

**Decision**: `.github/workflows/otalk-release-preflight.yml`을 새로 만든다(`workflow_call`). 작업은 하나이고 승인은 받지 않는다.
`brand/src/ci/preflight.js`를 실행해서 아래를 확인하고, 하나라도 어긋나면 무엇이 없는지 이름으로 알리고 실패한다. 값은 출력하지 않는다.

- 이 릴리스가 쓰는 비밀 값이 모두 등록되어 있다(이름의 목록은 자동화 목록에서 온다). 직접 배포용 릴리스와 스토어용 릴리스는 확인하는 목록이 다르고, 호출할 때 입력값으로 고른다.
- 브랜드 정의의 서명 값이 비어 있지 않다(R4).
- 태그의 이름이 `v` + `package.json`의 버전이다. 스토어 심사용 태그(`v<버전>-mas.<번호>`)는 `-mas.<번호>`를 뗀 이름으로 비교한다.
  원본의 릴리스 스크립트가 그 태그를 만들 때 `package.json`의 버전에는 접미사를 넣지 않기 때문이다. 이 접미사는 스토어용 호출에서만 받는다.
- 태그의 커밋이 origin의 `release-*` 브랜치에 있다.
- 배포 저장소에 그 버전의 폴더가 아직 없다. 직접 배포용 호출에서만 확인한다. 스토어용 릴리스는 배포 저장소에 올리지 않고,
  시험판 태그에서는 두 워크플로가 함께 시작해서 스토어용 실행을 다시 돌릴 때 폴더가 이미 있을 수 있다.

`release.yaml`과 `release-mas.yaml`은 맨 앞에 이 워크플로를 호출하는 작업을 두고, 첫 작업이 그 작업을 기다리게 한다. 호출하는 작업에는 `id-token: write`와 `contents: read`를 준다.

**Rationale**: 준비물이 빠졌을 때 무엇이 없는지 알리는 일(FR-024), 같은 버전을 다시 올리지 않는 일, 버전이 맞지 않는 태그나 릴리스 브랜치 밖의 커밋에 올린 태그를 멈추는 일(명세의 Edge Cases)을 한 곳에서 한다.
승인 단계가 없으므로 이 점검이 잘못 올린 태그를 멈추는 자동 장치다. 빌드를 시작하기 전에 멈추므로 절반만 올라간 릴리스가 생기지 않는다(FR-008).
로직이 포크 소유 파일에 있어서 원본의 워크플로에는 호출 블록과 `needs:` 한 줄만 들어간다.

**한계(구현 뒤의 리뷰에서 확인했다)**: GitHub는 태그가 가리키는 커밋에 있는 워크플로 파일을 실행한다. 그래서 이 점검은 이 기능이 반영된 뒤의 커밋에 올린 태그에만 동작한다.
원본의 태그나 이 기능보다 앞선 커밋에 올린 태그는 사전 점검이 없는 그 커밋의 `release.yaml`을 실행하고, 비밀 값의 이름이 원본과 같아서(R1) OKR Best의 값이 그대로 전달된다.
원본의 커밋에서는 패키징 설정이 Mattermost의 서명 계정을 가리켜서 Windows의 서명이 실패하고 올리기까지 가지 않지만, 이것은 우연히 그런 것이고 macOS의 빌드는 OKR Best의 인증서로 서명된다.
이 경우를 막는 것은 `v*` 태그의 규칙(R2)과 원본의 태그를 origin에 올리지 않는 절차(R8)다. 커밋과 관계없이 막으려면 올리는 부분을 포크 소유의 워크플로로 옮기고 역할의 조건을 그 워크플로로 좁혀야 한다. 담당자가 정할 일이다.
`release.yaml`의 작업이 모두 사전 점검을 기다리는지는 자동화 점검이 확인한다. 원본 동기화에서 `needs:` 한 줄이 빠지면 점검이 실패한다.

**Alternatives considered**:

- 사전 점검을 두지 않는다(원본과 완전히 같다): 워크플로에 넣는 줄이 더 줄지만, 비밀 값이 빠지면 원본의 설정이 서명하지 않은 파일을 그대로 올리고, 원본과 이름이 같은 태그가 올라오면 그대로 릴리스가 된다.
- 올리기 직전에 확인하는 단계를 원본의 작업 안에 넣는다: 넣는 자리가 늘고, 빌드가 끝난 뒤에야 실패를 안다.

### R4. 서명 값은 브랜드 정의에 두고, 패키징 설정의 서명 절이 덮어쓴다

**Decision**: `brand/brand.json`에 `distribution` 항목을 더한다. Windows 서명의 계정 이름, 인증서 프로파일 이름, 서비스 주소, 게시자 이름과 Apple의 팀 식별자를 담는다. 모두 비밀 값이 아니다.
`brand/src/packaging/builder.js`에 `signing` 절을 더해서 `win.azureSignOptions`와 스토어용 권한 파일의 경로(R6)를 덮어쓴다.
`electron-builder.ts`는 고치지 않는다. 원본이 그 파일에 적은 Mattermost의 서명 값은 어떤 경우에도 쓰이지 않는다.

값이 아직 없는 동안의 동작은 다음과 같다.

| 상황 | 동작 |
|---|---|
| 서명 환경 변수가 없는 빌드(개발자의 컴퓨터, PR의 검사) | 서명하지 않은 패키지를 만든다. 지금과 같다 |
| 서명 환경 변수는 있는데 브랜드 정의의 서명 값이 비어 있다 | 빌드가 실패하고 비어 있는 항목의 이름을 알린다 |
| 서명이 필요한 워크플로인데 서명 환경 변수가 없다 | 빌드가 실패한다(R5) |

**Rationale**: 계정 이름, 프로파일 이름, 게시자 이름, 팀 식별자는 서명된 파일과 실행 기록에 그대로 보이는 값이다. 브랜드 정의 한 곳에 두면 FR-025를 지킨다.
`electron-builder.ts`의 서명 값은 원본 소유의 줄이어서 고치면 충돌한다. 감싸는 함수에서 덮어쓰면 그 줄을 건드리지 않는다.

**Alternatives considered**:

- `electron-builder.ts`의 값을 직접 고친다: 이미 연결 지점인 파일이지만 고치는 줄이 늘고, 원본이 서명 설정을 고칠 때 충돌한다.
- 값을 저장소 변수나 비밀 값으로 둔다: 값이 저장소 밖에 있어서 FR-025(브랜드 정의 한 곳)에 어긋나고, 로컬에서 설정을 확인할 수 없다.

### R5. 서명이 필요한 워크플로에서 서명 값이 없으면 빌드를 멈춘다

**Decision**: `applyBrand`가 설정의 `beforePack`을 감싼다. 감싼 함수는 먼저 `brand/src/packaging/signingGuard.js`의 점검을 실행하고 원본의 `scripts/beforepack.js`를 이어서 호출한다.
점검은 `GITHUB_WORKFLOW`(실행 중인 워크플로의 이름)가 자동화 목록에서 "서명 필요"로 표시된 이름일 때만 동작한다. 대상은 `release`, `release-mas`, `nightly-builds`, `nightly-main`, `nightly-rainforest`다. PR의 시험 빌드(`build-for-pr`)는 원본의 동작을 그대로 두려고 대상에 넣지 않는다.
플랫폼마다 필요한 값은 다음과 같다. 하나라도 없으면 없는 항목의 이름을 알리고 실패한다.

| 대상 | 필요한 것 |
|---|---|
| `win32` | `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`, `AZURE_TENANT_ID`, 브랜드 정의의 Windows 서명 값 네 개 |
| `darwin` | `CSC_LINK`, `CSC_KEY_PASSWORD`, `APPLE_API_KEY_ID`, `APPLE_API_ISSUER`, 비어 있지 않은 키 파일과 `mac.provisionprofile` |
| `mas` | `CSC_LINK`, `CSC_KEY_PASSWORD`, 비어 있지 않은 `mas.provisionprofile`, 브랜드 정의의 팀 식별자와 스토어 주소 |
| `linux` | 없음 |

**Rationale**: 원본의 설정은 서명 값이 없으면 조용히 서명하지 않은 파일을 만든다(`process.env.AZURE_CLIENT_ID`가 없으면 서명 설정을 넣지 않는다).
그 파일이 그대로 올라가면 FR-004를 어긴다. 서명 값이 있는데 서명이 실패하는 경우에는 패키징 도구가 스스로 실패하므로, 막아야 하는 것은 "값이 없어서 건너뛰는" 경우뿐이다.
워크플로의 이름으로 판단하면 원본의 워크플로 파일에 줄을 더하지 않아도 된다. 이름이 바뀌면 자동화 점검(R14)이 실패한다.

**Alternatives considered**:

- 빌드 뒤에 서명을 확인하는 단계를 워크플로에 넣는다: 세 워크플로의 여러 작업에 단계를 넣어야 한다.
- 태그에서 도는 빌드만 막는다: 나이틀리는 브랜치에서 돌기 때문에 빠진다.
- 버전의 모양으로 판단한다: 릴리스 브랜치로 가는 PR의 검사가 같은 모양의 버전을 가져서 검사가 실패한다.

### R6. 스토어용 권한 파일은 빌드할 때 원본의 파일에서 만든다

**Decision**: `resources/mac/entitlements.mas.plist`는 고치지 않는다. 스토어용 빌드를 시작할 때 감싼 `beforePack`이 그 파일을 읽어서 원본의 팀 식별자와 앱 식별자를 브랜드 값으로 바꾼 파일을 `release/brand/entitlements.mas.plist`에 쓰고,
서명 절이 `mas.entitlements`를 그 경로로 돌린다. 바꾸는 항목은 `com.apple.security.application-groups`, `com.apple.application-identifier`, `com.apple.developer.team-identifier` 세 개다.
바꾼 결과에 원본의 팀 식별자나 `Mattermost`가 남아 있으면 실패한다.
스토어의 O'talk 페이지 주소(`urls.macAppStoreUpdate`)는 App Store Connect에 앱을 등록하면 나오는 번호로 채운다. 이 값과 팀 식별자가 비어 있으면 스토어용 빌드는 R5에 따라 실패한다.
`fastlane/Fastfile`과 `release-mas.yaml`의 절차는 그대로 쓴다.

권한 파일을 쓰는 자리는 산출 디렉터리(`release/`)다. `dist/`는 통째로 앱 안에 들어가므로 거기에 쓰면 이 파일이 앱에 실린다.

**Rationale**: 단계 1에서 `resources/`의 원본 파일을 고치지 않기로 했다. 복사본을 커밋하면 원본이 권한 항목을 더하거나 뺄 때 복사본이 낡는다.
빌드할 때 만들면 원본의 변경을 그대로 이어받고, 포크는 바꾸는 규칙 하나만 가진다. 바꾸는 함수는 순수 함수여서 단위 테스트로 FR-017(원본의 팀 식별자가 남지 않는다)을 확인할 수 있다.

**Alternatives considered**:

- `resources/mac/entitlements.mas.plist`를 직접 고친다: 세 줄이지만 단계 1의 결정과 어긋나고, 팀 식별자가 정해지기 전에는 넣을 값이 없다.
- 고친 복사본을 `brand/`에 커밋한다: 검토하기는 쉽지만 원본의 변경을 따라가려면 점검이 하나 더 필요하다.

**확인 필요**: Apple의 API 키를 담는 비밀 값의 형식. `release.yaml`은 `zsh`의 `echo`로, `fastlane/Fastfile`은 `\n` 두 글자를 기준으로 나눠서 키 파일을 쓴다. 원본의 형식은 줄바꿈을 `\n` 두 글자로 바꾼 한 줄로 보인다.
첫 실행에서 확인하고 유지보수자용 문서에 형식을 적는다.

### R7. 업데이트 알림은 브랜드 값 세 개로 켜고, 꺼짐을 단정한 테스트부터 바꾼다

**Decision**: `brand/brand.json`의 값을 바꾼다.

| 키 | 지금 | 바꿀 값 |
|---|---|---|
| `features.updateNotifications` | `false` | `true` |
| `urls.updateFeed` | 빈 값 | `https://releases.okrbest.com/desktop` |
| `urls.linuxRelease` | `https://okr.best` | `https://github.com/okrbest/okrbest-desktop/releases/tag` |
| `urls.macAppStoreUpdate` | 빈 값 | 앱을 등록한 뒤의 스토어 주소(R6) |

`urls.linuxUpdate`는 설치 안내의 전용 주소가 생길 때까지 `https://okr.best`로 둔다(명세의 Assumptions). `src/`의 코드는 고치지 않고 사본(`src/common/brandValues.ts`)만 다시 만든다.
먼저 바꾸는 테스트는 꺼짐을 단정한 세 곳이다: `brand/src/common/brand.test.ts`, `brand/src/contracts/urls.test.ts`, `brand/src/contracts/helpMenu.test.ts`.
새 테스트(`brand/src/contracts/updateFeed.test.ts`)는 기준 주소가 OKR Best의 주소인지, 앱이 만드는 설치 파일의 주소가 배포 구조의 계약([contracts/distribution-layout.md](contracts/distribution-layout.md))과 같은지 확인한다.

최신 버전 안내는 원본의 `update-latest-version.yml`로 갱신한다. 담당자가 `master`에서 실행하고 입력값으로 릴리스 브랜치를 준다.
워크플로는 그 브랜치의 `package.json`에서 버전을 읽어 `latest.txt`나 `<채널>.txt`를 올린다. 릴리스 워크플로는 이 파일을 바꾸지 않는다(FR-012).
절차의 순서는 초안 릴리스를 게시한 뒤에 안내를 갱신하는 것이다. Linux의 알림이 GitHub의 릴리스 페이지를 열기 때문이다.

**Rationale**: 연결은 단계 1에서 끝났고 값만 바꾸면 된다. 알림을 켜도 안내 파일이 없는 동안에는 앱이 아무것도 띄우지 않는다(배포 주소가 200이 아닌 응답을 주면 알림이 없다).
그래서 서명 준비가 끝나기 전에 값을 바꿔도 사용자에게 잘못된 알림이 가지 않는다.

**알아 둘 동작**(원본과 같다): 시험판 사용자는 `rc.txt`만 읽는다. 정식판이 나와도 `rc.txt`를 바꾸지 않으면 시험판 사용자는 알림을 받지 않는다.
나이틀리 사용자는 `nightly.txt`를 읽고, 이 파일은 나이틀리 워크플로가 스스로 갱신한다.

### R8. 릴리스는 원본과 같은 릴리스 브랜치와 태그로 한다

**Decision**: 원본의 절차를 그대로 쓴다. `master`에서 `release-X.Y` 브랜치를 만들고, `scripts/release.sh`(또는 그것을 실행하는 `run-release-script.yml`)가 그 브랜치에서 `package.json`의 버전을 올리고 태그를 만든다.
릴리스 브랜치는 origin에 올리고 `master`로 합치지 않는다. 버전 번호는 원본이 그 판에 쓰는 번호다(FR-009).

원본과 태그의 이름이 같아지는 문제는 다음과 같이 다룬다.

- O'talk의 `v*` 태그만 origin에 올린다. 원본의 태그는 origin에 올리지 않는다.
- 유지보수자의 로컬 저장소는 원본의 태그를 받지 않게 설정한다(`git config remote.upstream.tagOpt --no-tags`). 유지보수자용 문서에 적는다.
- 원본의 태그가 origin에 올라오면 사전 점검으로는 멈추지 못한다(R3의 한계). 그래서 올라오지 않게 한다.
  원본의 릴리스 스크립트는 `git push --follow-tags`를 안내하는데, 이 명령은 올리는 커밋에서 닿을 수 있는 주석 태그를 모두 올린다. 원본을 받아 온 로컬 저장소에는 원본의 태그가 남아 있으므로,
  로컬에서 태그를 올릴 때는 이미 받아 둔 원본의 태그를 먼저 지우고 브랜치와 태그를 이름으로 지정해서 올린다. 절차는 유지보수자용 문서에 적는다.
- 태그를 만드는 권장 경로는 `run-release-script.yml`이다. GitHub에서 돌기 때문에 로컬의 태그와 부딪치지 않는다.

`scripts/release.sh`는 한 줄을 고친다. 스크립트가 Mattermost의 원격을 찾는 패턴을 OKR Best의 것으로 바꿔서, 안내하는 push 명령이 origin을 가리키게 한다.
`run-release-script.yml`은 `MATTERMOST_BUILD_GH_TOKEN`이라는 이름의 토큰을 쓴다. 이 토큰으로 올린 태그만 릴리스 워크플로를 시작시키기 때문이다(기본 토큰으로 올린 태그는 워크플로를 시작시키지 않는다).
OKR Best의 토큰(이 저장소의 Contents 쓰기 권한만 가진 세분화된 개인 토큰)을 그 이름으로 저장소의 비밀 값에 등록한다. 토큰이 없으면 이 워크플로만 기다리고, 그동안은 담당자가 로컬에서 스크립트를 실행하고 태그를 올린다.

`release.yaml`의 초안 릴리스 작업은 개인 토큰 대신 실행의 기본 토큰을 쓰게 고친다(한 줄을 바꾸고 `permissions: contents: write`를 더한다).

**Rationale**: 최신 버전 안내를 갱신하는 워크플로와 릴리스 스크립트가 모두 릴리스 브랜치의 `package.json`을 전제로 한다. 브랜치 구조를 바꾸면 두 곳을 고쳐야 한다.
초안 릴리스를 만드는 데에는 기본 토큰으로 충분하다. 오래 쓰는 개인 토큰을 릴리스의 필수 준비물에서 빼면 만료로 릴리스가 막히는 일이 줄어든다.

**Alternatives considered**:

- 태그의 이름을 원본과 다르게 한다(예: 접두사): 릴리스 워크플로의 실행 조건과 스크립트를 고쳐야 하고 "원본과 같은 번호"라는 결정과 멀어진다.
- 초안 릴리스에도 개인 토큰을 쓴다(원본과 같다): 파일을 고치지 않아도 되지만, 토큰이 없거나 만료되면 파일을 올린 뒤에 실패한다.

**원칙과의 관계**: constitution I은 작업 브랜치를 `master`에 선형으로 반영하는 규칙만 정한다. `master`로 돌아오지 않는 릴리스 브랜치는 새 브랜치 유형이다.
운영 문서에 이 브랜치의 규칙을 적고, constitution의 개정이 필요한지는 담당자가 정한다([plan.md](plan.md)의 Complexity Tracking).

### R9. 릴리스 안내문과 알림 글은 포크 소유의 생성기가 만든다

**Decision**: `brand/src/ci/releaseNotes.js`와 `brand/src/ci/releasePost.js`를 만든다. `release.yaml`에서 원본의 스크립트를 부르는 두 줄을 이 스크립트를 부르게 바꾼다.
원본의 `scripts/generate_release_markdown.sh`와 `scripts/generate_release_post.sh`는 고치지 않고, 자동화 목록에 "대체됨"으로 적는다.

- 안내문: 기준 주소와 패키지 이름을 브랜드 정의에서 읽는다. 실제로 만들어진 파일의 목록에서 링크를 만들고, 체크섬은 내려받지 않고 올릴 파일에서 계산한다. 변경 기록의 주소는 `urls.changelog`다.
- 알림 글: 이전 태그가 없어도 실패하지 않는다. 릴리스 페이지의 링크는 이 저장소를 가리킨다. 커밋 제목의 PR 번호와 티켓 번호는 링크로 만들지 않고 글자로 둔다.
  제목의 `(#번호)`는 거의 모두 원본의 PR 번호여서, 이 저장소로 링크하면 다른 PR이 열리고 원본으로 링크하면 FR-010을 어긴다.
  변경 목록은 이전 태그부터의 커밋 제목 전체에서 만들고 40건에서 자른다. 글이 서버의 길이 제한을 넘으면 릴리스의 마지막 작업이 실패하기 때문이다.

**Rationale**: 원본의 안내문 스크립트는 주소와 파일 이름 스물다섯 줄이 글자로 적혀 있어서 제자리에서 고치면 거의 전체가 바뀐다.
원본의 알림 스크립트는 이전 버전의 태그가 없으면 실패하는데, O'talk의 첫 릴리스에는 이전 태그가 없다. Node.js 스크립트로 두면 Jest로 테스트할 수 있다(FR-010).

**Alternatives considered**: 원본의 두 스크립트를 제자리에서 고친다. 줄마다 충돌하고 셸 스크립트라 테스트하기 어렵다.

### R10. 알림은 O'talk 서버의 수신 웹훅으로 보낸다

**Decision**: 원본의 알림 액션과 비밀 값의 이름을 그대로 쓰고, 값만 O'talk 서버의 수신 웹훅 주소로 등록한다.

| 이름(저장소 수준) | 쓰는 곳 |
|---|---|
| `MM_DESKTOP_RELEASE_WEBHOOK_URL` | 릴리스의 시작과 끝 |
| `MM_DESKTOP_NIGHTLY_WEBHOOK_URL` | 나이틀리의 내려받기 링크 |
| `MM_DESKTOP_E2E_WEBHOOK_URL` | 종단 테스트와 호환성 시험의 결과(R12) |

`release.yaml`의 보낸 이 이름과 아이콘 네 줄을 O'talk의 것으로 바꾼다. 아이콘은 이 저장소의 공개 파일 주소(`brand/assets/linux/app_icon.png`)를 쓴다.
`nightly-main.yml`의 링크 세 줄은 `https://releases.okrbest.com/desktop`으로 바꾼다. 나이틀리의 보낸 이 이름(`NightBuilder`)과 아이콘은 Mattermost의 것이 아니어서 그대로 둔다.
`nightly-builds.yaml`이 태그를 만들 때 쓰는 작성자(`nightly-build@mattermost.com`)는 GitHub Actions 봇의 이름과 주소로 바꾼다.

**Rationale**: O'talk 서버가 같은 형식의 수신 웹훅을 받으므로 도구를 바꿀 필요가 없다(명세의 Assumptions). 릴리스의 웹훅이 없으면 시작 알림에서 실패하므로, 릴리스의 웹훅은 사전 점검이 확인하는 필수 준비물에 넣는다.

### R11. 나이틀리는 원본의 세 워크플로를 그대로 쓰고 권한과 글자로 적힌 값만 고친다

**Decision**:

| 파일 | 고치는 것 |
|---|---|
| `nightly-builds.yaml` | 맨 위의 권한을 읽기로 두고, 태그를 올리는 작업에 `contents: write`를, `nightly-main.yml`을 호출하는 작업에 `id-token: write`를 준다. 태그 작성자를 바꾼다(R10) |
| `nightly-main.yml` | 링크 세 줄을 바꾼다(R10). 맨 위의 권한을 읽기로 둔다 |
| `nightly-rainforest.yml` | 시험용 저장소의 이름을 저장소 변수 `OTALK_DAILY_BUILDS_BUCKET`으로 바꾸고 `--acl public-read`를 뺀다. 파일의 이름을 바꾸는 두 줄의 패턴을 O'talk의 패키지 이름에 맞춘다 |

준비물이 등록되기 전에는 GitHub에서 `nightly-builds.yaml`을 꺼 둔다. 준비물을 등록하고 손으로 한 번 실행해서 확인한 뒤에 켠다.
켜진 상태에서 서명 값이 빠지면 R5에 따라 빌드가 실패하고 없는 항목을 알린다.

**Rationale**: 원본의 나이틀리는 개발 중인 판을 서명해서 배포 저장소의 나이틀리 폴더에 올리고 `nightly.txt`를 갱신하며, 스토어용 빌드를 시험 배포로 올리고, 같은 빌드를 시험용 저장소에도 올린다.
OKR Best의 값으로 바꾸면 그대로 동작한다(FR-028). 권한을 파일에 명시하면 저장소의 기본 권한이 읽기여도 호출되는 워크플로가 필요한 권한을 받는다. 첫 실행에서 확인한다.
권한은 작업 단위로 준다. 맨 위에 쓰기 권한을 두면 의존 패키지의 코드가 도는 빌드 작업까지 배포 저장소의 역할을 받을 수 있는 토큰을 갖는다(구현 뒤의 리뷰에서 고쳤다).
시험용 파일의 이름을 바꾸는 패턴은 계획에서 놓쳤다. 원본의 패턴은 `mattermost`로 시작하는 파일만 바꾸므로 그대로 두면 아무 파일도 바뀌지 않는다.
`--acl public-read`는 새로 만든 버킷의 기본 설정(ACL 비활성)에서 실패한다. 시험용 빌드를 누구에게 공개할지는 버킷의 정책으로 담당자가 정하는 것이 맞다.

**Alternatives considered**:

- 버킷의 이름만 바꾸고 `--acl public-read`를 둔다: 원본과 한 글자라도 가깝지만, 담당자가 버킷의 ACL을 켜고 공개 차단을 풀어야 한다.
- 저장소의 워크플로 기본 권한을 읽기·쓰기로 바꾼다: 파일을 고치지 않아도 되지만 모든 워크플로의 권한이 넓어진다.

**알아 둘 것**: 나이틀리는 일주일에 여섯 번 Windows와 macOS를 두 번씩 서명한다. Azure 서명 서비스의 월 서명 횟수와 Apple의 시험 배포 올리기 횟수를 쓴다. 담당자가 요금제를 고를 때 참고한다.

### R12. 종단 테스트와 호환성 시험은 원본의 워크플로를 그대로 쓰고, Mattermost가 운영하던 세 가지를 OKR Best가 운영한다

**Decision**: 담당자가 2027-01-01에 원본의 절차를 골랐다(명세의 Clarifications). 원본의 종단 테스트 워크플로 열 개를 그대로 쓴다.
포크 소유의 실행 워크플로는 만들지 않는다.

절차는 원본과 같다.

```text
이 저장소의 브랜치에서 온 PR(초안이 아닌 것)에 e2e-pr-trigger.yml이 E2E/Run 라벨을 붙인다
  → 봇이 웹훅으로 라벨을 알고, 프로비저너에 시험 서버 세 대를 요청한다
  → 봇이 e2e-functional.yml을 호출한다
  → 세 운영체제에서 테스트가 돌고, 결과를 결과 수집 서비스에 올린다
  → 보고서로 커밋 상태(e2e/linux 등)가 정해지고, 실패는 AI가 분류하며, 요약이 O'talk의 채널로 온다
```

`master`의 push와 시험판 태그(호환성 시험)도 원본과 같이 봇이 시작한다.

OKR Best가 운영하는 것은 세 가지이고, 모두 저장소 밖에 있다. 준비하는 방법은 [종단 테스트 인프라 준비 안내](../../spec-docs/otalk-e2e-infra-setup.md)에 있다.

| 운영하는 것 | 원본의 소스 | 그대로 쓸 수 없는 부분 |
|---|---|---|
| 결과 수집 서비스 | `mattermost/mattermost-test-system-io` | 올리기 액션에 주소가 고정되어 있다. 조직에 공개 복제본을 두고 주소를 바꾼 액션을 쓴다 |
| 서버를 만드는 체계 | `mattermost/mattermost-cloud`, Mattermost Operator | 없음. 다만 봇이 고정해서 보내는 방식(공유 Aurora와 PgBouncer, bifrost)을 갖춰야 한다 |
| 봇 | `mattermost/matterwick` | 서버의 이미지를 지정하지 않는다. O'talk 서버로 시험하려면 복제본에서 이미지를 지정한다 |

이 저장소에서 고치는 것은 주소와 저장소 이름, 아이콘이 적힌 줄뿐이다.

| 파일 | 변경 |
|---|---|
| `.github/workflows/e2e-functional-template.yml`, `.github/workflows/e2e-policy.yml` | 올리기 액션의 `uses:`를 OKR Best의 복제본과 그 커밋으로 바꾼다(한 줄씩) |
| `e2e/utils/tsio-report-status.js` | 보고서를 읽는 주소 한 줄 |
| `.github/workflows/e2e-functional.yml` | 알림의 링크에 쓰는 주소 한 줄 |
| `.github/actions/e2e-triage/action.yml` | 분류 액션에 `tsio-base-url`을 넘기는 한 줄 |
| `.github/workflows/compatibility-matrix-testing.yml` | 커밋 상태를 쓸 저장소를 `${{ github.repository }}`로 바꾸는 한 줄 |
| `e2e/utils/cmt-channel-notify.js` | 알림의 아이콘 한 줄(FR-030), 기본 저장소 이름 세 곳 |
| `e2e/utils/cmt-triage-verdict.js` | 기본 저장소 이름 한 곳 |

- 결과 수집 서비스의 주소는 브랜드 정의(`distribution.e2e.reportsUrl`)에 두고, 위의 세 곳에 적힌 주소가 그 값과 같은지 자동화 점검이 확인한다. 알림의 아이콘도 같은 방식으로 확인한다.
- OIDC의 대상 이름(`mattermost-test-system-io`)은 바꾸지 않는다. 이름일 뿐이고, OKR Best의 서버가 같은 이름을 받게 설정하면 이 저장소의 파일을 더 고칠 필요가 없다.
- 계정은 원본과 같이 저장소 수준의 비밀 값 `MM_DESKTOP_E2E_USER_NAME`과 `MM_DESKTOP_E2E_USER_CREDENTIALS`에 둔다. 봇의 설정과 같은 값이어야 한다.
- 알림은 원본과 같이 세 채널(PR, `master`, 시험판)의 수신 웹훅으로 보낸다.
- 실패의 분류는 `ANTHROPIC_API_KEY`를 쓴다(R13).

**값이 정해지기 전과 준비가 끝나기 전의 상태**: 고치는 줄에는 결과 수집 서비스의 주소와 복제한 액션의 커밋이 들어간다. 이 두 값은 담당자가 정해서 알려 준다.
값을 받기 전에는 열 개의 워크플로를 "대기"로 분류하고 GitHub에서 꺼 둔다. 값을 받으면 위의 줄을 고쳐서 "고쳐서 동작"이나 "동작"으로 바꾼다. 인프라가 실제로 설 때까지는 계속 꺼 둔다(FR-031).
꺼 두지 않으면 `e2e-pr-trigger.yml`이 PR마다 라벨을 붙이고 오지 않는 실행을 기다리게 되며, `e2e-functional.yml`을 손으로 실행하면 결과가 Mattermost의 서버로 간다.

**준비의 순서**: 인프라를 두 단계로 나눠 확인할 수 있다.

1. 결과 수집 서비스만 먼저 세우고, 이미 있는 시험 서버의 주소를 넣어 `e2e-functional.yml`을 손으로 실행한다. 봇이 넘기는 것과 같은 입력값을 사람이 넣는 것이다. 워크플로와 보고, 상태, 분류, 알림이 원본과 같이 도는지 확인할 수 있다.
2. 서버를 만드는 체계와 봇을 세워서 라벨과 push, 시험판 태그에서 자동으로 돌게 한다.

**Rationale**: 담당자가 원본의 절차와 파일을 되도록 그대로 쓰는 쪽을 골랐다. 이 방식은 원본이 진행 부분(재실행, 분류, 상태)을 고칠 때 그 변경을 그대로 받는다.
고치는 줄은 값이 적힌 일곱 줄 안팎이고, 원본이 같은 줄을 고칠 때만 충돌한다.
주소를 저장소 변수로 읽게 하는 방식은 호출하는 자리마다 줄을 더해야 하고, 올리기 액션의 `uses:`는 변수로 가리킬 수 없어서 고르지 않았다.

**Alternatives considered**:

- 포크 소유의 실행 워크플로가 원본의 템플릿을 호출한다(처음의 계획): 저장소 밖에 운영할 것이 없고 원본 파일을 고치지 않는다. 담당자가 원본의 절차를 골라서 쓰지 않는다.
- Mattermost의 올리기 액션과 봇을 복제하지 않고 그대로 쓴다: 결과가 Mattermost의 서버로 가고(FR-020 위반), 시험 서버가 Mattermost의 서버 이미지로 만들어진다.

**저장소 밖에 생기는 유지 대상**: 복제본 두 개(결과 수집 서비스의 저장소, 봇)를 OKR Best가 유지한다. 이 저장소의 워크플로가 고정한 올리기 액션의 판이 바뀌면 복제본도 그 판으로 맞춘다.
원본 동기화에서 `uses:` 줄이 충돌하면 그때 복제본을 갱신한다는 절차를 유지보수자용 문서에 적는다.

**보안에서 달라지는 것**:

- 봇의 토큰은 이 저장소의 워크플로를 호출하고 라벨과 댓글을 쓸 수 있다. 봇을 돌리는 서버와 그 관리자가 FR-033의 범위(서명 자격을 맡길 수 있는 사람)에 들어온다.
- 봇은 PR의 브랜치에서 `e2e-functional.yml`을 호출한다. 그 실행은 저장소의 비밀 값을 읽는다. 쓰기 권한자가 작업 브랜치에서 할 수 있는 일과 같고, 포크에서 온 PR은 봇이 거부한다.
  배포 저장소의 역할은 `master`와 `v*` 태그에서만 받을 수 있으므로 이 실행은 배포 저장소에 쓰지 못한다(R2).
- 라벨을 붙일 수 있는 사람(Triage 이상)이 시험 서버의 생성을 시작할 수 있다. 봇은 라벨을 붙인 사람을 따로 확인하지 않는다.
- 결과 수집 서비스의 보고서는 누구나 읽을 수 있다. 테스트의 이름과 실패 화면이 공개된다. 시험 서버에는 실제 데이터를 두지 않는다.
- 시험 서버의 주소는 공개된 실행 기록에 보이고, 모든 시험 서버의 관리자 암호가 같다. 암호가 새면 시험 서버를 다른 사람이 쓸 수 있다.

**확인 필요**:

- O'talk 서버의 이미지가 Mattermost Operator와 봇의 초기 설정(API로 계정과 팀을 만든다)에서 그대로 동작하는지.
- `bifrost` 방식에 필요한 것과 프로비저너의 IAM 권한.
- `e2e/utils/`의 테스트는 `npm run test:ci-utils`로 돈다. 주소나 아이콘을 단정하는 테스트가 있으면 함께 고친다. 지금의 테스트는 주소를 입력값으로만 쓴다.
- 손으로 실행할 때 넣는 `instance_details`의 형식. 봇의 소스에서 읽은 항목 이름을 구현에서 워크플로와 대조한다.

**범위 밖**: O'talk 서버의 차이 때문에 실패하는 테스트를 고치는 일. 실패한 테스트를 서버의 차이와 앱의 문제로 나눠 `verification.md`에 적는 데까지 한다(명세의 Out of Scope).
봇과 프로비저너, 결과 수집 서비스를 세우고 운영하는 일은 담당자가 한다.

### R13. 보조 자동화는 원본의 절차로 켜고, 저장소 이름과 문서 저장소만 바꾼다

**Decision**: 담당자가 2027-01-01에 원본의 절차를 골랐다(명세의 Clarifications).

| 워크플로 | 원본의 절차 | 파일의 변경 | 담당자가 준비할 것 |
|---|---|---|---|
| `snyk-sbom.yml` | 릴리스를 게시하면 구성 요소의 목록을 만들어 그 릴리스에 붙인다 | 없음 | Snyk의 계정과 토큰(`SNYK_TOKEN`) |
| `pr-test-analysis.yml` | PR이 열리거나 바뀌면 AI가 테스트가 충분한지 분석해서 댓글과 커밋 상태 `Tests/analysis`를 남긴다 | 실행 조건과 대상 저장소 두 줄을 `github.repository`로 바꾼다 | Claude GitHub 앱의 설치, Anthropic의 키(`ANTHROPIC_API_KEY`) |
| `pr-test-analysis-override.yml` | PR에 `/test-analysis-override`로 시작하는 댓글을 달면 분석의 실패를 재정의한다 | 위와 같은 두 줄 | 토큰(`GH_TOKEN`) |
| `docs-impact-review.yml` | PR마다 문서 저장소를 받아 AI가 문서를 고쳐야 하는지 검토하고, 댓글과 `Docs/Needed` 라벨을 남긴다 | 받아 오는 저장소와 폴더, 지시문에서 문서의 구조를 설명하는 부분을 O'talk의 문서 저장소에 맞게 바꾼다 | O'talk 문서 저장소의 확정, 위의 앱과 키 |
| `build-for-pr.yml` | 이 저장소의 브랜치에서 온 PR에 라벨을 붙이면 서명된 시험 빌드를 만든다 | 없음 | 릴리스의 서명 값. 외부에서 온 PR에는 값이 전달되지 않는다 |
| `i18n.yml`, `codeql-analysis.yml`, `scorecards-analysis.yml`, `ci.yaml`, `workflow-check.yml` | 비밀 값 없이 동작한다 | 없음 | 없음 |

- 저장소 이름은 글자로 적지 않고 `github.repository`로 쓴다. 저장소의 이름이 바뀌어도 고칠 필요가 없다.
  `pr-test-analysis-override.yml`에서 `mattermost/desktop`에서만 돌게 하던 조건은 포크가 아닌 저장소에서만 도는 조건(`github.event.repository.fork == false`)으로 바꾼다.
- 문서 저장소의 이름은 브랜드 정의(`distribution.docs.repository`)에 두고, 워크플로에 적힌 이름이 그 값과 같은지 자동화 점검이 확인한다.
- PR의 테스트 분석이 보내는 채널 알림은 쓰지 않는다. 비밀 값 `WEBHOOK_URL_TEST_PR_ANALYSIS_HUB`를 등록하지 않으면 알림을 건너뛴다.
  알림의 아이콘이 Mattermost의 재사용 워크플로 안에 `mattermost.com`의 주소로 고정되어 있어서 FR-030과 맞지 않는다. 결과는 PR의 댓글과 커밋 상태로 본다.
- 준비물이 등록되기 전에는 네 워크플로를 "대기"로 분류하고 GitHub에서 꺼 둔다(FR-031).
  `ANTHROPIC_API_KEY`는 세 자동화가 함께 읽으므로, 키를 등록하기 전에 `docs-impact-review.yml`의 대상을 바꾸는 변경이 반영되어 있어야 한다. 그렇지 않으면 Mattermost의 문서를 대상으로 검토가 돈다.
- 처음 켤 때는 저장소 변수 `PR_TEST_ANALYSIS_DRY_RUN`을 `true`로 둔다. 원본이 둔 설정이고, 분석의 판정이 PR의 검사를 실패로 만들지 않는다. 판정을 믿을 만하면 변수를 지운다.

**Rationale**: 담당자가 원본의 절차를 골랐다. 취약점 검사는 파일을 고치지 않고, PR의 테스트 분석은 저장소 이름만 바꾸면 원본과 같이 돈다.
문서 영향 검토는 검토할 문서가 O'talk의 것이어야 결과가 쓸모 있다. 그래서 대상과 문서 구조의 설명만 바꾸고 나머지 절차는 그대로 둔다.

**Alternatives considered**:

- 대상이 준비될 때까지 꺼 둔다(처음의 계획): 담당자가 원본의 절차를 골라서 쓰지 않는다.
- 문서 영향 검토를 고치지 않고 켠다: Mattermost의 문서를 받아 와서 그 문서를 고쳐야 하는지를 판단한다. O'talk에는 쓸모없는 결과이고 FR-020과도 맞지 않는다.

**확인 필요**:

- O'talk의 사용자 문서의 정본이 어느 저장소인지. 조직의 공개 저장소 `okrbest/okrbest-docs`가 후보다.
- Snyk의 요금제. Snyk의 문서는 `snyk sbom`을 Enterprise 요금제의 기능으로 적고 있다. 계약하기 전에 확인한다.
- `GH_TOKEN`에 필요한 권한. 재사용 워크플로의 API 호출로 보면 커밋 상태의 쓰기, PR의 읽기, 이슈 댓글의 읽기와 반응 쓰기다. 첫 실행에서 확인한다.

### R14. 자동화 목록을 한 파일로 두고, 점검이 그 목록과 워크플로 파일을 비교한다

**Decision**: `brand/automation.json`에 자동화 목록을 둔다. 구조는 [data-model.md](data-model.md)에 있다. 점검은 두 가지다.

1. **저장소 안의 점검**(`brand/src/audit/automation.ts`, `npm run check`에 포함): 워크플로 파일을 줄 단위로 읽는다.
   - `.github/workflows/`의 모든 파일이 목록에 있다. 목록에 없는 파일이 있으면 실패한다(원본이 새 워크플로를 더한 경우).
   - 상태가 "동작"이나 "고쳐서 동작"인 파일에 금지한 값이 없다: `mattermost.com`의 주소, `mattermost-desktop-daily-builds`, `MattermostRelease`, `@mattermost.com`, 대상 저장소로 쓰인 `mattermost/desktop`, `mattermost.atlassian.net`.
   - `uses: mattermost/...`는 목록에 허용한 공개 액션이고 커밋 해시로 고정되어 있다.
   - 파일이 읽는 비밀 값과 변수의 이름이 모두 목록에 있다.
   - "대체됨"인 스크립트와 "대기"인 워크플로를 "동작"하는 워크플로가 호출하지 않는다.
   - 결과 수집 서비스의 주소와 알림의 아이콘, 문서 저장소의 이름이 적힌 줄이 브랜드 정의의 값과 같다(R12, R13).
   - `mattermost/mattermost-test-system-io`의 액션을 쓰는 줄이 없다. 그 액션은 결과를 Mattermost의 서버로 올린다.
   - "서명 필요"로 표시한 이름이 워크플로 파일의 `name:`과 같다.
   - 동작하는 워크플로와 `.github/actions/`의 액션이 실행하는 스크립트가 모두 목록에 있다. 목록에 있는 스크립트는 같은 규칙으로 읽는다.
   - 금지한 값의 목록에 없더라도, 주석이 아닌 줄에 소문자 `mattermost`가 있으면 사람이 보고 고치거나 이유와 함께 허용한다.
   - 동작하는 워크플로가 `pull_request_target`으로 시작하지 않는다.
   - `release.yaml`과 `release-mas.yaml`의 모든 작업이 사전 점검을 기다린다.
2. **저장소 설정의 점검**(`brand/src/ci/checkRepoSettings.js`, 손으로 실행): `gh`로 GitHub의 설정을 읽어 목록의 기대 상태와 비교한다.
   비밀 값의 이름, 저장소 변수, 라벨, 태그와 브랜치의 규칙, 외부 PR의 승인 설정, 워크플로의 켜짐과 꺼짐, 워크플로 기본 권한, 쓰기 권한자의 수, 자체 러너의 유무, 봇으로 가는 웹훅의 유무를 본다. 값은 읽지 않는다. 준비물 점검표로 쓴다.

연결 지점의 기록은 단계 1과 같은 네 곳에 한다(FR-026). 이 기능이 고치는 원본 파일은 열일곱 개다.
릴리스와 나이틀리의 워크플로 다섯 개(`release.yaml`, `release-mas.yaml`, `nightly-builds.yaml`, `nightly-main.yml`, `nightly-rainforest.yml`)와 `scripts/release.sh`,
종단 테스트의 여덟 개(R12의 표), 보조 자동화의 워크플로 세 개(`pr-test-analysis.yml`, `pr-test-analysis-override.yml`, `docs-impact-review.yml`)다.

**Rationale**: 원본을 받으면 자동화 파일이 자주 바뀐다. Mattermost의 주소가 다시 들어오거나 새 워크플로가 생기면 사람이 알아채기 어렵다. 점검이 품질 게이트 안에 있으면 동기화 브랜치에서 바로 드러난다(FR-020, FR-026, SC-011).
저장소 설정은 저장소 밖에 있어서 게이트에 넣을 수 없다. 대신 한 명령으로 준비 상태를 볼 수 있게 한다(FR-024, FR-031).
YAML을 해석하지 않고 줄 단위로 읽는 이유는 루트에 YAML 해석 의존성을 더하지 않기 위해서다(`package.json`을 고치지 않는다).

### R15. 저장소 밖의 준비물은 준비 안내 문서와 유지보수자용 문서에 둔다

**Decision**: 문서는 `spec-docs/`에 둔다.

- `spec-docs/otalk-distribution-setup.md`: 담당자가 저장소 밖에서 준비할 것을 순서대로 적은 안내. 계획과 함께 지금 쓴다. 준비에 시간이 걸리는 것(Azure의 회사 신원 확인)을 먼저 시작할 수 있게 한다.
- `spec-docs/otalk-e2e-infra-setup.md`: 종단 테스트를 원본의 절차로 돌리는 데 필요한 인프라(결과 수집 서비스, 서버를 만드는 체계, 봇)의 준비 안내. 규모가 커서 따로 둔다. 계획과 함께 지금 쓴다.
- `spec-docs/otalk-release-runbook.md`: 릴리스 절차, 비밀 값과 변수의 표(이름, 용도, 환경, 만드는 곳, 갱신 주기), 자동화의 상태와 켜는 방법, 갱신 달력. 구현에서 쓴다(FR-024, FR-027, FR-031).
  표의 이름이 자동화 목록과 같은지는 테스트가 확인한다.

준비물의 목록과 형식은 [contracts/repository-settings.md](contracts/repository-settings.md)에 있다.

**Rationale**: 사용자에게 설명하는 문서는 `spec-docs/`에 둔다는 프로젝트 규칙을 따른다. 준비와 운영은 읽는 때가 달라서 나눈다.

### R16. 준비물이 없어도 확인할 수 있는 것과 없는 것을 나눠서 검증한다

**Decision**: 검증을 세 층으로 나눈다. 절차는 [quickstart.md](quickstart.md)에 있다.

| 층 | 확인하는 것 | 필요한 것 |
|---|---|---|
| 저장소 안 | 브랜드 값, 서명 절과 서명 점검, 권한 파일 변환, 안내문 생성기, 사전 점검, 자동화 점검, 업데이트 주소의 계약, 품질 게이트 | 없음 |
| 저장소 설정 | 규칙, 비밀 값의 이름, 라벨, 워크플로의 상태 | 담당자의 저장소 설정 |
| 실제 실행 | 서명(SC-001, SC-002), 올리기(SC-004), 알림(SC-005), 스토어(SC-007), 외부 PR(SC-008), 나이틀리와 종단 테스트, 보조 자동화(SC-011) | 저장소 밖의 준비물 전부, 각 운영체제의 컴퓨터 |

워크플로 파일의 문법은 로컬에서 확인할 도구가 없다. PR에서 GitHub가 파일을 읽은 결과와 첫 시험판 태그의 실행으로 확인한다. 실제 실행으로 확인하지 못한 항목은 `verification.md`에 미검증으로 적는다.

**Rationale**: Azure의 신원 확인은 영업일로 1일에서 30일이 걸린다. 그동안 저장소 안의 작업을 끝내고 병합할 수 있어야 한다.
릴리스 워크플로는 태그에서만 돌고 나이틀리와 종단 테스트, 보조 자동화는 꺼 둔 상태이므로, 준비물이 없는 동안 병합해도 실행되는 것이 없다.
종단 테스트의 인프라는 준비에 가장 오래 걸린다. 릴리스와 업데이트 알림은 그 준비와 관계없이 먼저 끝낼 수 있다.

### R17. 이 기능에서 다루지 않는 것

- **`ci.yaml`의 Windows 캐시**: `node_modules`의 캐시 키가 `package-lock.json`의 해시뿐이어서, `patches/`만 바꾼 PR은 옛 패치로 만든 산출물을 낼 수 있다. 릴리스 워크플로는 이 캐시를 쓰지 않는다.
  배포에 영향이 없으므로 고치지 않고, 패치를 바꾼 PR에서는 캐시를 지운다는 주의 사항을 유지보수자용 문서에 적는다.
- **오류 보고**: `MM_DESKTOP_BUILD_SENTRYDSN`은 등록하지 않는다. 값이 없으면 앱에 보고 주소가 들어가지 않는다. 명세의 범위 밖이다.
- **이슈와 PR의 템플릿, `README.md`**: Mattermost의 안내 주소가 있지만 자동화가 아니다. 명세의 범위 밖이다.
