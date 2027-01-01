# Contract: 저장소 밖의 설정

**Date**: 2027-01-01 | **Spec**: [spec.md](../spec.md) FR-007, FR-021~FR-024, FR-029~FR-033 | **Research**: [research.md](../research.md) R1, R2, R12, R13, R15

자동화가 동작하려면 GitHub의 저장소 설정과 외부 서비스에 아래의 것이 있어야 한다. 이 문서는 이름과 형식, 놓는 자리를 정한다.
값은 어디에도 적지 않는다. 준비하는 순서와 방법은 [준비 안내](../../../spec-docs/otalk-distribution-setup.md)와 [종단 테스트 인프라 준비 안내](../../../spec-docs/otalk-e2e-infra-setup.md)에 있다.
실제 설정이 이 문서와 같은지는 `brand/src/ci/checkRepoSettings.js`가 확인한다(이름과 규칙만 읽고 값은 읽지 않는다).

비밀 값은 원본과 같이 저장소 수준에 둔다. GitHub의 환경과 승인 단계는 쓰지 않는다(명세의 Clarifications). 보호는 아래 "보호 설정"으로 한다.

## 비밀 값

이름은 원본의 워크플로가 읽는 이름이다(R1). 모두 저장소 수준(Settings → Secrets and variables → Actions → Repository secrets)에 등록한다.
"필요한 곳"은 사전 점검이 확인할 이름을 고르는 기준이다.

| 이름 | 용도 | 만드는 곳 | 형식 | 필요한 곳 | 갱신 |
|---|---|---|---|---|---|
| `MM_DESKTOP_MSI_INSTALLER_AZURE_TENANT_ID` | Azure 서명의 테넌트 | Azure 포털(Microsoft Entra ID) | 한 줄의 글자 | 릴리스, 나이틀리 | 바뀌지 않는다 |
| `MM_DESKTOP_MSI_INSTALLER_AZURE_CLIENT_ID` | 서명 권한을 가진 앱 등록의 식별자 | Azure 포털(앱 등록) | 한 줄의 글자 | 릴리스, 나이틀리 | 바뀌지 않는다 |
| `MM_DESKTOP_MSI_INSTALLER_AZURE_CLIENT_SECRET` | 그 앱 등록의 클라이언트 비밀 | Azure 포털(앱 등록) | 한 줄의 글자 | 릴리스, 나이틀리 | 만들 때 정한 만료일(최대 2년) |
| `MM_DESKTOP_MAC_INSTALLER_CSC_LINK` | Developer ID Application 인증서 | Apple 개발자 사이트, 키체인 | `.p12` 파일을 base64로 바꾼 한 줄 | 릴리스, 나이틀리 | 인증서의 만료일(5년) |
| `MM_DESKTOP_MAC_INSTALLER_CSC_KEY_PASSWORD` | 그 `.p12`의 암호 | 내보낼 때 정한다 | 한 줄의 글자 | 릴리스, 나이틀리 | 인증서와 함께 |
| `MM_DESKTOP_MAC_INSTALLER_DMG_PROFILE` | 직접 배포용 프로비저닝 프로파일(Developer ID) | Apple 개발자 사이트 | 프로파일 파일을 base64로 바꾼 한 줄 | 릴리스, 나이틀리 | 프로파일의 만료일 |
| `MM_DESKTOP_MAC_APP_STORE_MACOS_API_KEY_ID` | App Store Connect API 키의 식별자 | App Store Connect | 한 줄의 글자 | 릴리스(공증), 스토어, 나이틀리 | 키를 바꿀 때 |
| `MM_DESKTOP_MAC_APP_STORE_MACOS_API_ISSUER_ID` | 그 키의 발급자 식별자 | App Store Connect | 한 줄의 글자 | 릴리스(공증), 스토어, 나이틀리 | 바뀌지 않는다 |
| `MM_DESKTOP_MAC_APP_STORE_MACOS_API_KEY` | 그 키의 내용(`.p8`) | App Store Connect(한 번만 받을 수 있다) | 첫 실행에서 형식을 확인한다(R6) | 릴리스(공증), 스토어, 나이틀리 | 키를 바꿀 때 |
| `MM_DESKTOP_MAC_APP_STORE_CSC_LINK` | 스토어용 인증서(앱과 설치 파일의 두 인증서) | Apple 개발자 사이트, 키체인 | `.p12` 파일을 base64로 바꾼 한 줄 | 스토어, 나이틀리 | 인증서의 만료일(1년) |
| `MM_DESKTOP_MAC_APP_STORE_CSC_KEY_PASSWORD` | 그 `.p12`의 암호 | 내보낼 때 정한다 | 한 줄의 글자 | 스토어, 나이틀리 | 인증서와 함께 |
| `MM_DESKTOP_MAC_APP_STORE_MAS_PROFILE` | 스토어용 프로비저닝 프로파일 | Apple 개발자 사이트 | 프로파일 파일을 base64로 바꾼 한 줄 | 스토어, 나이틀리 | 프로파일의 만료일(1년) |
| `MM_DESKTOP_RELEASE_AWS_ROLE_TO_ASSUME` | 배포 저장소에 쓰는 역할 | AWS IAM | 역할의 ARN | 릴리스, 나이틀리, 안내 갱신 | 바뀌지 않는다 |
| `MM_DESKTOP_RELEASE_BUCKET` | 배포 저장소의 자리 | AWS S3 | `<버킷 이름>/desktop/`. `/`로 끝난다 | 릴리스, 나이틀리, 안내 갱신 | 바뀌지 않는다 |
| `MM_DESKTOP_DAILY_AWS_ACCESS_KEY_ID` | 시험용 저장소에 쓰는 키 | AWS IAM(그 버킷에만 쓸 수 있는 사용자) | 한 줄의 글자 | 나이틀리 | 회사의 키 교체 주기 |
| `MM_DESKTOP_DAILY_AWS_SECRET_ACCESS_KEY` | 그 키의 비밀 | AWS IAM | 한 줄의 글자 | 나이틀리 | 위와 같다 |
| `MM_DESKTOP_RELEASE_WEBHOOK_URL` | 릴리스의 시작과 끝을 알리는 채널의 수신 웹훅 | O'talk 서버 | 주소 한 줄 | 릴리스 | 웹훅을 다시 만들 때 |
| `MM_DESKTOP_NIGHTLY_WEBHOOK_URL` | 나이틀리의 링크를 알리는 채널의 수신 웹훅 | O'talk 서버 | 주소 한 줄 | 나이틀리 | 위와 같다 |
| `MM_DESKTOP_E2E_WEBHOOK_URL` | PR의 종단 테스트 결과를 알리는 채널의 수신 웹훅 | O'talk 서버 | 주소 한 줄 | 종단 테스트 | 위와 같다 |
| `MM_E2E_MASTER_HEALTH_WEBHOOK_URL` | `master`의 종단 테스트 결과를 알리는 채널의 수신 웹훅 | O'talk 서버 | 주소 한 줄 | 종단 테스트 | 위와 같다 |
| `MM_E2E_RELEASE_WEBHOOK_URL` | 호환성 시험의 결과를 알리는 채널의 수신 웹훅 | O'talk 서버 | 주소 한 줄 | 호환성 시험 | 위와 같다 |
| `MM_DESKTOP_E2E_USER_NAME` | 시험 서버의 관리자 계정 이름. 봇의 설정(`E2EUsername`)과 같은 값이다 | 담당자가 정한다 | 한 줄의 글자 | 종단 테스트 | 계정을 바꿀 때. 봇의 설정과 함께 바꾼다 |
| `MM_DESKTOP_E2E_USER_CREDENTIALS` | 그 계정의 암호. 봇의 설정(`E2EPassword`)과 같은 값이다 | 담당자가 정한다 | 한 줄의 글자 | 종단 테스트 | 회사의 암호 교체 주기. 봇의 설정과 함께 바꾼다 |
| `ANTHROPIC_API_KEY` | AI를 쓰는 세 자동화(PR의 테스트 분석, 문서 영향 검토, 종단 테스트의 실패 분류)의 키 | Anthropic Console | 한 줄의 글자 | 보조 자동화, 종단 테스트 | 회사의 키 교체 주기 |
| `GH_TOKEN` | PR의 테스트 분석을 재정의하는 댓글 명령이 쓰는 토큰 | GitHub(세분화된 개인 토큰. 이 저장소만) | 한 줄의 글자 | 보조 자동화(재정의 명령) | 토큰을 만들 때 정한 만료일 |
| `SNYK_TOKEN` | 구성 요소의 목록을 만드는 Snyk의 토큰 | Snyk | 한 줄의 글자 | 보조 자동화(취약점 검사) | Snyk의 토큰을 바꿀 때 |
| `MATTERMOST_BUILD_GH_TOKEN` | 릴리스 스크립트가 올린 태그가 릴리스를 시작시키게 하는 토큰. 등록하면 쓰기 권한자가 이 토큰으로 버전 태그를 만들 수 있다 | GitHub(세분화된 개인 토큰. 이 저장소의 Contents 쓰기만. 태그 규칙의 우회 권한이 있는 사람의 것이어야 한다) | 한 줄의 글자 | 릴리스 스크립트 실행(선택) | 토큰을 만들 때 정한 만료일 |

`ANTHROPIC_API_KEY`는 세 자동화가 함께 읽는다. `docs-impact-review.yml`의 대상을 O'talk의 문서 저장소로 바꾸는 변경이 반영되기 전에 이 키를 등록하면, 그 워크플로가 켜져 있는 한 Mattermost의 문서를 대상으로 검토가 돈다.
그래서 그 워크플로를 꺼 둔 상태에서 키를 등록한다.

### 등록하지 않는 것

워크플로가 읽지만 등록하지 않는 이름이다. 자동화 목록에는 `unregistered`로 적는다.

| 이름 | 이유 |
|---|---|
| `MM_DESKTOP_BUILD_SENTRYDSN` | 오류 보고는 범위 밖이다. 값이 없으면 보고 주소가 앱에 들어가지 않는다 |
| `WEBHOOK_URL_TEST_PR_ANALYSIS_HUB` | PR의 테스트 분석이 보내는 채널 알림이다. 알림의 아이콘이 Mattermost의 재사용 워크플로 안에 `mattermost.com`의 주소로 고정되어 있다(FR-030). 값이 없으면 알림을 건너뛴다 |
| `CURSOR_DESKTOP_CMT_AUTOFIX_WEBHOOK_URL`, `CURSOR_DESKTOP_CMT_AUTOFIX_WEBHOOK_KEY` | 호환성 시험의 실패를 외부의 자동 수정 서비스로 넘기는 값이다. 값이 없으면 실행 요약에만 적는다 |

이 문서에 없는 이름의 값은 어느 워크플로도 읽지 않는다.

## 저장소 변수

| 이름 | 용도 | 예 | 필요한 곳 |
|---|---|---|---|
| `OTALK_DAILY_BUILDS_BUCKET` | 시험용 저장소의 버킷 이름 | 버킷 이름 한 줄 | 나이틀리 |
| `UNIFIED_CI_USERNAME`, `UNIFIED_CI_EMAIL` | 릴리스 스크립트가 만드는 버전 커밋의 작성자 | 이름과 주소 | 릴리스 스크립트 실행(선택) |
| `PR_TEST_ANALYSIS_DRY_RUN` | `true`이면 PR의 테스트 분석이 커밋 상태를 언제나 성공으로 두고 결과를 실행 요약에만 적는다 | `true` | 보조 자동화(선택. 처음 켤 때 권한다) |
| `CLAUDE_MODEL` | PR의 테스트 분석이 쓰는 모델의 이름. 없으면 워크플로의 기본값을 쓴다 | 모델의 이름 | 보조 자동화(선택) |
| `E2E_TRIAGE_MODE` | 종단 테스트의 실패 분류가 커밋 상태를 바꾸는지. 없으면 `enforce`다 | `report-only` | 종단 테스트(선택) |

저장소 변수는 실행 기록에 그대로 보인다. 공개되어도 되는 값만 넣는다.

## 라벨

| 이름 | 쓰는 곳 | 필요한 곳 |
|---|---|---|
| `E2E/Run` | `e2e-pr-trigger.yml`이 붙이고, 봇이 이 라벨을 보고 종단 테스트를 시작한다 | 종단 테스트 |
| `E2E/Override` | 종단 테스트의 상태를 통과로 두는 재정의. 시험 인프라가 멈췄을 때 쓴다 | 종단 테스트 |
| `E2E/Reset-Servers` | 봇이 이 라벨을 보고 그 PR의 시험 서버를 지운다 | 종단 테스트 |
| `Docs/Needed` | 문서 영향 검토가 문서를 고쳐야 한다고 판단한 PR에 붙인다 | 보조 자동화 |
| `Build Apps for PR` | 이 라벨이 붙은 PR의 서명된 시험 빌드를 만든다 | PR의 시험 빌드 |

## 웹훅과 앱

| 항목 | 기대하는 상태 | 필요한 곳 |
|---|---|---|
| 봇으로 가는 저장소 웹훅 | 주소는 `https://<봇의 주소>/github_event`, 형식은 `application/json`, 비밀 값은 봇의 설정(`GitHubWebhookSecret`)과 같은 값. 이벤트는 Pull requests, Pushes, Workflow runs, Issue comments | 종단 테스트 |
| Claude GitHub 앱 | 이 저장소에 설치되어 있다. AI 액션이 이 앱의 인증으로 PR에 댓글을 쓴다 | 보조 자동화 |

## 보호 설정

비밀 값이 저장소 수준에 있을 때의 보호는 아래의 설정이 맡는다. 근거는 2027-01-01에 읽은 GitHub의 공식 문서다(문서의 주소는 research R2에 있다).

### 필수

| 항목 | 기대하는 상태 | 막는 것 | 문서가 말하는 것 |
|---|---|---|---|
| 쓰기 권한 | 서명 자격을 맡길 수 있는 사람에게만 준다(FR-033). 나머지는 Read나 Triage 역할로 둔다 | 쓰기 권한자가 작업 브랜치의 워크플로로 비밀 값을 꺼내는 일 | 저장소에 쓰기 권한을 가진 사용자는 그 저장소의 모든 비밀 값을 읽을 수 있다 |
| 태그 규칙 `v*` | 규칙 "Restrict creations", "Restrict updates", "Restrict deletions", "Block force pushes". 우회 목록에는 Repository admin만 넣는다 | 담당자가 아닌 사람이 버전 태그를 올려 릴리스를 시작하는 일, 게시된 태그를 옮기거나 지우는 일 | 이 규칙들은 우회 권한이 있는 사용자만 패턴에 맞는 태그를 만들고 고치고 지울 수 있게 한다. 규칙 기능은 무료 요금제의 공개 저장소에서 쓸 수 있다 |
| 브랜치 규칙 `master`, `release-*` | 규칙 "Restrict deletions", "Block force pushes". `master`에는 "Require linear history"도 켠다 | 공표 기준과 릴리스 브랜치의 이력을 바꾸거나 지우는 일 | "Restrict deletions"와 "Block force pushes"는 새 규칙에서 기본으로 켜져 있다 |
| 외부 PR의 실행 승인 | "Approval for running fork pull request workflows from contributors"를 "Require approval for all external contributors"로 둔다 | 외부에서 온 PR의 코드가 승인 없이 러너에서 도는 일 | 기본값은 처음 기여하는 사람에게만 승인을 요구한다. 한 번이라도 병합된 적이 있는 사용자는 승인 없이 실행된다 |
| 배포 저장소의 역할(AWS) | 신뢰 정책의 `sub` 조건을 `repo:okrbest/okrbest-desktop:ref:refs/heads/master`와 `repo:okrbest/okrbest-desktop:ref:refs/tags/v*`로 제한한다. `aud`는 `sts.amazonaws.com`이다 | 작업 브랜치나 PR에서 시작한 실행이 배포 저장소에 쓰는 일 | 브랜치는 `repo:<조직>/<저장소>:ref:refs/heads/<브랜치>`, 태그는 `...:ref:refs/tags/<태그>`, PR은 `...:pull_request`가 `sub`로 들어온다 |
| 워크플로의 기본 권한 | 읽기(`contents`와 `packages`의 읽기만 주는 제한 설정) | 워크플로의 기본 토큰이 저장소를 고치는 일 | 기본 토큰을 읽기 전용으로 두는 것이 좋은 보안 관행이다 |
| 러너 | GitHub가 제공하는 러너만 쓴다 | 외부의 코드가 회사의 컴퓨터에서 도는 일(FR-023) | 자체 러너는 공개 저장소에 거의 쓰지 말아야 한다 |
| 봇의 토큰과 서버 | 봇의 토큰은 이 저장소 하나로 범위를 좁히고, 봇을 돌리는 서버의 관리자를 쓰기 권한자와 같은 범위로 둔다(FR-033) | 봇의 토큰으로 워크플로를 호출해서 비밀 값을 읽는 일 | 봇의 토큰은 이 저장소의 워크플로를 호출하고 라벨과 댓글을 쓴다(R12) |
| 결과 수집 서비스의 올리기 정책 | 이 저장소의 OIDC 토큰만 받는다. 저장소를 확인하는 설정을 강제로 둔다 | 다른 저장소가 OKR Best의 보고서에 결과를 올리는 일 | 맞는 정책이 없는 토큰은 거부된다. 저장소의 확인은 기본값이 기록만 하는 방식이다(R12) |

### 권장

| 항목 | 기대하는 상태 | 이유 |
|---|---|---|
| 푸시 보호 | 저장소의 "Secret Protection"과 "Push protection"을 켠다 | 인증서나 키가 실수로 커밋에 섞여 공개 저장소에 올라가는 것을 막는다. 저장소 단위의 푸시 보호는 기본으로 꺼져 있고, 공개 저장소에서는 무료다 |
| `master`의 직접 push | `master`의 브랜치 규칙에 "Require a pull request before merging"을 켜거나, 직접 push할 수 있는 사람을 관리자로 제한한다 | `master`에서 시작한 실행은 배포 저장소의 역할을 받는다. 쓰기 권한자가 워크플로를 고쳐 바로 올리는 길을 막는다. 선형 반영(`--ff-only`)은 관리자의 우회 권한으로 계속 할 수 있다 |
| PR을 만들고 승인하는 권한 | "Allow GitHub Actions to create and approve pull requests"를 끈다 | 워크플로가 스스로 PR을 승인하지 못하게 한다 |
| 액션의 고정 | "Require actions to be pinned to a full-length commit SHA"를 켠다 | 원본의 워크플로는 액션을 모두 커밋 해시로 고정해 두었다. 재사용 워크플로는 이 설정에서도 태그로 부를 수 있다 |
| 종단 테스트의 필수 상태 검사 | 종단 테스트가 안정된 뒤에 `master`의 브랜치 규칙에 `e2e/linux`, `e2e/macos`, `e2e/windows` 등을 필수 상태 검사로 더한다 | 원본은 이 상태들을 필수로 두고 `E2E/Override` 라벨로 재정의한다. 인프라가 안정되기 전에 더하면 PR이 막힌다 |

### 이 설정으로 막지 못하는 것

- 쓰기 권한을 가진 사람은 비밀 값을 읽을 수 있다. 서명 값(Azure의 클라이언트 비밀, Apple의 인증서)은 읽은 사람이 저장소 밖에서도 쓸 수 있다. 쓰기 권한의 범위가 유일한 통제다.
- 버전 태그를 올리면 승인 없이 서명과 올리기가 진행된다. 태그와 버전이 맞지 않는 경우는 사전 점검이 멈추지만, 맞는 태그를 잘못된 시점에 올린 경우는 멈추지 않는다. 최신 버전 안내를 갱신하지 않으면 기존 사용자에게는 알려지지 않는다.
- 사전 점검은 태그가 가리키는 커밋에 들어 있어야 동작한다. 원본의 태그나 이 기능보다 앞선 커밋에 올린 태그는 그 커밋의 릴리스 워크플로를 사전 점검 없이 실행하고, OKR Best의 비밀 값이 전달된다.
  이것을 막는 것은 `v*` 태그의 규칙과 원본의 태그를 올리지 않는 절차뿐이다.
- `MATTERMOST_BUILD_GH_TOKEN`을 등록하면 쓰기 권한자는 누구나 버전 태그를 만들 수 있다. 이 토큰이 태그 규칙을 통과하려면 우회 권한을 가진 사람의 토큰이어야 하고,
  쓰기 권한자는 `run-release-script.yml`을 실행하거나 작업 브랜치의 워크플로에서 이 값을 읽을 수 있다. 태그를 관리자만 만들게 하려면 이 토큰을 등록하지 않고 로컬에서 태그를 올린다.
- 쓰기 권한자가 `master`에 직접 push할 수 있으면, 워크플로를 고친 커밋을 `master`에 올려서 배포 저장소의 역할을 받을 수 있다. 역할의 조건은 브랜치의 이름만 본다.
  `master`에 PR을 요구하거나 직접 push할 수 있는 사람을 관리자로 제한하면 막을 수 있다(권장 항목).
- 쓰기 권한자는 `nightly-main.yml`을 손으로 실행해서 임의의 ref를 서명할 수 있다. 이미 게시한 버전의 태그를 넣으면 그 버전의 폴더와 안내 파일을 덮어쓴다.
- 라벨을 붙일 수 있는 사람(Triage 이상)은 `E2E/Run`으로 시험 서버의 생성을 시작할 수 있다. 봇은 라벨을 붙인 사람을 따로 확인하지 않는다.
- 결과 수집 서비스의 보고서는 로그인 없이 읽을 수 있다. 테스트의 이름과 실패 화면이 공개된다.

쓰기 권한자가 늘어나면 비밀 값을 환경으로 옮기는 안(처음의 계획)을 다시 검토한다.

## OIDC 주체의 형식

이 저장소는 2026-07-15 이전에 만들어져서 예전 형식(`repo:okrbest/okrbest-desktop:...`)을 쓴다. 그 날짜 뒤에 만든 저장소는 소유자와 저장소의 ID가 들어간 새 형식을 쓴다.
저장소의 이름을 바꾸거나 소유자를 옮기면 이 저장소도 새 형식으로 바뀌므로, 그때 AWS의 신뢰 정책을 함께 고친다. 결과 수집 서비스의 올리기 정책은 저장소의 이름으로 맞추므로 그것도 함께 고친다.

## 꺼 두는 워크플로

| 파일 | 꺼 두는 기간 |
|---|---|
| `nightly-builds.yaml` | 나이틀리의 준비물을 등록하고 손으로 한 번 실행해서 확인할 때까지 |
| `e2e-pr-trigger.yml`, `e2e-functional.yml`, `e2e-functional-template.yml`, `e2e-label-cleanup.yml`, `e2e-tests-rerun.yml`, `cmt-provisioner.yml`, `compatibility-matrix-testing.yml` | 결과 수집 서비스의 주소와 올리기 액션을 바꾸는 변경이 반영되고, 종단 테스트의 준비물이 갖춰질 때까지. `e2e-pr-trigger.yml`과 `cmt-provisioner.yml`은 봇이 연결된 뒤에 켠다 |
| `pr-test-analysis.yml`, `pr-test-analysis-override.yml` | 저장소 이름을 바꾸는 변경이 반영되고, Claude GitHub 앱과 키가 준비될 때까지 |
| `docs-impact-review.yml` | 문서 저장소가 확정되어 대상을 바꾸는 변경이 반영되고, 앱과 키가 준비될 때까지 |
| `snyk-sbom.yml` | `SNYK_TOKEN`을 등록할 때까지 |

끄고 켜는 명령은 `gh workflow disable <파일>`과 `gh workflow enable <파일>`이다.

## 외부 서비스의 설정

| 서비스 | 필요한 것 |
|---|---|
| Azure | 서명 계정과 회사 신원 확인, 공개 신뢰용 인증서 프로파일, 서명 역할만 받은 앱 등록. 계정 이름, 프로파일 이름, 서비스 주소, 게시자 이름은 브랜드 정의에 넣는다 |
| Apple | 팀 식별자, 앱 식별자 `com.okrbest.otalk.Desktop`의 등록, 인증서 세 개(직접 배포용 하나, 스토어용 둘), 프로파일 두 개, App Store Connect의 API 키와 앱 등록 |
| AWS | 배포 저장소(버킷)와 공개 주소 `releases.okrbest.com`, GitHub의 신원을 받는 공급자(OIDC), 위의 조건을 가진 역할, 시험용 저장소와 그 버킷에만 쓸 수 있는 키. 배포 저장소에는 버전 관리를 켜기를 권한다 |
| O'talk 서버 | 알림 채널의 수신 웹훅 다섯 개(릴리스, 나이틀리, PR의 종단 테스트, `master`의 종단 테스트, 호환성 시험) |
| 결과 수집 서비스 | OKR Best가 운영하는 서버와 공개 주소, 이 저장소의 토큰을 받는 올리기 정책, 조직의 공개 복제본에 든 올리기 액션. 주소는 브랜드 정의에 넣는다 |
| 서버를 만드는 체계 | Kubernetes 클러스터와 프로비저너, 공유 데이터베이스, 시험 서버의 도메인과 인증서, O'talk 서버의 이미지 |
| 봇 | OKR Best가 운영하는 서버와 공개 주소, 이 저장소로 범위를 좁힌 토큰, 위의 웹훅 |
| Anthropic | API 키. Claude GitHub 앱을 이 저장소에 설치한다 |
| Snyk | 구성 요소의 목록을 만들 수 있는 요금제의 계정과 토큰 |
| 문서 저장소 | O'talk의 사용자 문서를 담은 저장소. 이름은 브랜드 정의에 넣는다 |

워크플로는 AWS의 지역을 `us-east-1`로 적어 두었다. 배포 저장소가 다른 지역에 있을 때도 올리기가 동작하는지는 첫 실행에서 확인한다.

## 실행별로 전달되는 것

| 상황 | 비밀 값 | 배포 저장소의 권한 | 근거 |
|---|---|---|---|
| 저장소 밖에서 온 PR의 검사 | 전달되지 않는다 | 받지 못한다 | GitHub는 포크에서 온 PR의 실행에 기본 토큰(읽기 전용) 말고는 비밀 값을 넘기지 않는다. 비밀 값을 넘기는 설정은 비공개 저장소에만 있다 |
| 저장소 밖에서 온 PR의 보조 자동화와 종단 테스트 | 전달되지 않는다. AI 분석은 키가 없어서 건너뛰고, 봇은 포크에서 온 PR에 서버를 만들지 않는다 | 받지 못한다 | 위와 같다. `e2e-pr-trigger.yml`은 이 저장소의 브랜치에서 온 PR에서만 돈다 |
| 이 저장소의 작업 브랜치에서 온 PR의 검사 | 워크플로가 읽는 값이 전달된다 | 받지 못한다(역할의 조건이 `master`와 `v*` 태그뿐이다) | 쓰기 권한자의 실행이다(FR-033) |
| 봇이 PR의 브랜치에서 호출한 종단 테스트 | 종단 테스트가 읽는 값이 전달된다 | 받지 못한다 | 위와 같다. 호출은 봇의 토큰으로 한다 |
| PR의 댓글로 시작하는 재정의 명령 | 전달된다. 기본 브랜치의 워크플로가 돈다 | 받지 못한다 | 댓글을 단 사람이 조직의 구성원이나 협력자일 때만 실행된다(원본의 조건) |
| `master`의 나이틀리, 안내 갱신 | 전달된다 | 받는다 | |
| 버전 태그의 릴리스 | 전달된다 | 받는다 | 태그는 규칙으로 제한한다 |

이 표는 SC-008의 확인 대상이다. 이 저장소의 워크플로에는 `pull_request_target`으로 시작하는 것이 없다. 그 이벤트는 승인 설정과 관계없이 비밀 값과 함께 실행되므로, 원본이 그런 워크플로를 더하면 자동화 점검에서 분류할 때 확인한다.
