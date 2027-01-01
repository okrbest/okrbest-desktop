# Data Model: O'talk 서명과 배포 (단계 2)

**Date**: 2027-01-01 | **Spec**: [spec.md](spec.md) | **Research**: [research.md](research.md)

이 기능은 사용자 데이터의 형식을 바꾸지 않는다. 여기서 다루는 것은 저장소의 정의 파일 두 개와, 저장소 밖에 있는 것(릴리스, 배포 저장소, 저장소 설정, OKR Best가 운영하는 시험 인프라)의 구조다.

## 1. 브랜드 정의에 더하는 항목 (`brand/brand.json`)

단계 1의 브랜드 정의에 `distribution`을 더하고 `features`와 `urls`의 값을 바꾼다. 비밀 값은 넣지 않는다(FR-025).

### distribution (새 항목)

| 필드 | 형식 | 규칙 | 쓰는 곳 |
|---|---|---|---|
| `distribution.windows.signing.accountName` | 문자열 | Azure 서명 계정의 이름. 비어 있을 수 있다(준비 전) | `win.azureSignOptions.codeSigningAccountName` |
| `distribution.windows.signing.certificateProfileName` | 문자열 | 인증서 프로파일의 이름. 비어 있을 수 있다 | `win.azureSignOptions.certificateProfileName` |
| `distribution.windows.signing.endpoint` | 문자열 | `https://<지역>.codesigning.azure.net` 모양. 비어 있을 수 있다 | `win.azureSignOptions.endpoint` |
| `distribution.windows.signing.publisherName` | 문자열 | 인증서의 주체와 같은 글자. 비어 있을 수 있다 | `win.azureSignOptions.publisherName` |
| `distribution.apple.teamId` | 문자열 | 대문자와 숫자 10자. 비어 있을 수 있다 | 스토어용 권한 파일의 변환(R6) |
| `distribution.notifications.username` | 문자열 | 비어 있으면 안 된다. `Mattermost`를 담으면 안 된다 | `release.yaml`의 보낸 이 이름과 같아야 한다 |
| `distribution.notifications.iconUrl` | 문자열 | `https://`로 시작하고 OKR Best 소유의 주소다 | `release.yaml`과 `e2e/utils/cmt-channel-notify.js`의 아이콘 주소와 같아야 한다 |
| `distribution.e2e.reportsUrl` | 문자열 | OKR Best가 운영하는 결과 수집 서비스의 기준 주소. `https://`로 시작하고 끝에 `/`가 없다. `mattermost`를 담지 않는다. 비어 있을 수 있다(담당자가 정하기 전) | `e2e-functional.yml`의 `TSIO_BASE_URL`, `e2e/utils/tsio-report-status.js`의 주소, `.github/actions/e2e-triage/action.yml`의 `tsio-base-url`과 같아야 한다(R12) |
| `distribution.docs.repository` | 문자열 | 문서 영향 검토가 받아 오는 O'talk의 문서 저장소. `<조직>/<저장소>` 모양이고 `mattermost/`로 시작하지 않는다. 비어 있을 수 있다(담당자가 확정하기 전) | `docs-impact-review.yml`이 받아 오는 저장소와 같아야 한다(R13) |

검증 규칙:

- Windows 서명 값 네 개는 모두 비어 있거나 모두 채워져 있다. 일부만 채운 상태는 오류다.
- 서명 환경 변수(`AZURE_CLIENT_ID`)가 있는데 Windows 서명 값이 비어 있으면 패키징 설정을 읽는 시점에 실패한다(R4).
- `teamId`가 채워져 있으면 원본의 팀 식별자와 달라야 한다.
- `e2e.reportsUrl`이 비어 있으면 종단 테스트의 워크플로는 자동화 목록에서 `waiting`이어야 한다. `docs.repository`가 비어 있으면 `docs-impact-review.yml`이 `waiting`이어야 한다.
  값이 없는데 상태가 `adapted`나 `active`이면 자동화 점검이 실패한다.

### 값이 바뀌는 항목

| 필드 | 단계 1의 값 | 이 기능의 값 | 규칙 |
|---|---|---|---|
| `features.updateNotifications` | `false` | `true` | |
| `urls.updateFeed` | 빈 값 | `https://releases.okrbest.com/desktop` | `https://`로 시작한다. 끝에 `/`가 없다. `mattermost`를 담지 않는다 |
| `urls.linuxRelease` | `https://okr.best` | `https://github.com/okrbest/okrbest-desktop/releases/tag` | 끝에 `/`가 없다. 앱이 `/v<버전>`을 붙인다 |
| `urls.macAppStoreUpdate` | 빈 값 | `macappstore://apps.apple.com/app/id<번호>` | 앱을 등록하기 전에는 빈 값이다. 비어 있으면 스토어용 빌드가 실패한다(R5) |

`src/common/brandValues.ts`는 이 정의에서 만든 사본이다. 값을 바꾼 뒤 `node brand/tools/sync-brand-values.mjs`로 다시 만든다.

## 2. 자동화 목록 (`brand/automation.json`)

원본에서 온 자동화와 포크가 더한 자동화를 한 파일에 적는다(FR-020, SC-011). 점검(R14)과 서명 점검(R5), 사전 점검(R3), 유지보수자용 문서가 이 파일을 읽는다.

### workflows[]

| 필드 | 형식 | 규칙 |
|---|---|---|
| `file` | 문자열 | `.github/workflows/` 아래의 파일 이름. 목록 안에서 하나뿐이다 |
| `name` | 문자열 | 워크플로 파일의 `name:`과 같다 |
| `owner` | `upstream` \| `fork` | 포크 소유는 `otalk-`로 시작하는 파일과 `workflow-check.yml`이다 |
| `state` | `active` \| `adapted` \| `replaced` \| `waiting` | 아래의 상태 표 참조 |
| `stateWhenReady` | `active` \| `adapted` | `waiting`일 때만 쓴다. 준비가 끝난 뒤의 상태다 |
| `purpose` | 문자열 | 무엇을 하는 자동화인지 한 문장 |
| `dependedOn` | 문자열 배열 | Mattermost의 무엇에 의존했는지. 없으면 빈 배열 |
| `replacement` | 문자열 | OKR Best의 무엇으로 대체했는지. `replaced`면 대신하는 파일의 이름. 저장소 밖의 서비스로 대체했으면 `externalServices[]`의 이름 |
| `prerequisites` | 문자열 배열 | 필요한 준비물의 이름(비밀 값, 변수, 라벨, 저장소 설정, 브랜드 값, 저장소 밖의 서비스) |
| `enabledOnGitHub` | 불리언 | GitHub에서 켜져 있어야 하는지. `waiting` 가운데 스스로 시작하는 실행 조건(push, PR, 예약, 수동 실행, 다른 실행의 완료)이 있는 것은 `false`다. 호출로만 시작하는 것(`workflow_call`)은 끌 필요가 없다 |
| `requiresSigning` | 불리언 | 이 워크플로에서 도는 Windows와 macOS의 패키징이 서명 값을 요구하는지(R5) |
| `allowedLiterals` | 객체 배열(`literal`, `reason`) | 금지한 값이지만 이 파일에서 허용하는 줄의 글자와 그 이유. 주석의 글자 등. 없으면 쓰지 않는다 |

상태의 뜻:

| 상태 | 뜻 | 점검이 보는 것 |
|---|---|---|
| `active` | 고치지 않고 동작한다 | 금지한 값이 없다 |
| `adapted` | 고쳐서 OKR Best의 인프라로 동작한다. 연결 지점으로 기록한다 | 금지한 값이 없다. 연결 지점 목록에 있다 |
| `replaced` | 포크 소유의 자동화가 대신한다. 파일은 그대로 두고 GitHub에서 끈다. 지금은 이 상태의 워크플로가 없고 스크립트 두 개만 이 상태다 | 동작하는 워크플로가 호출하지 않는다 |
| `waiting` | 준비물이 갖춰지지 않았다. GitHub에서 꺼 두고, 준비물과 켜는 방법을 문서에 적는다. 파일을 고쳐야 하는 것은 값을 받기 전까지 원본 그대로다 | `prerequisites`가 비어 있지 않다. 동작하는 워크플로가 호출하지 않는다 |

상태의 전이: `waiting` → `adapted`(값을 받아 파일을 고쳤다) 또는 `waiting` → `active`(파일을 고치지 않는 것. 준비물이 등록되었다).
`enabledOnGitHub`는 따로 움직인다. 파일을 고쳐서 상태를 바꾼 뒤에도, 준비물을 등록하고 한 번 실행해서 확인할 때까지는 `false`로 둔다(R11, R12).
종단 테스트의 열 개는 함께 움직인다. 호출로만 시작하는 네 개도 호출하는 쪽과 같은 상태로 둔다. `active`와 `adapted`는 원본의 동기화로 파일이 바뀌었을 때 다시 분류한다.
목록에 없는 파일이 생기면 점검이 실패하고, 담당자가 분류해서 목록에 더한다.

### scripts[]

워크플로가 실행하는 스크립트와 저장소 안의 액션이다. 동작하는 워크플로가 실행하는 스크립트(`scripts/`, `brand/src/ci/`, `fastlane/Fastfile`)는 고치지 않은 것도 모두 여기에 둔다. 목록에 있어야 자동화 점검이 그 파일을 읽는다.
`e2e/utils/`의 보조 스크립트 가운데 이 기능이 고치는 것과 `.github/actions/e2e-triage/action.yml`도 여기에 든다. 목록에 없는 액션은 고치지 않은 원본의 것으로 보고 점검이 읽는다.
필드는 `file`(저장소 루트에서의 경로), `state`(`active` \| `adapted` \| `replaced` \| `waiting`), `stateWhenReady`(`waiting`일 때만), `replacement`, `allowedLiterals`다.
상태의 뜻과 점검은 워크플로와 같다.

### secrets[]

| 필드 | 형식 | 규칙 |
|---|---|---|
| `name` | 문자열 | 워크플로가 읽는 이름. 원본의 이름이다 |
| `scope` | `repository` | 값을 등록하는 자리. 원본과 같이 모두 저장소 수준이다(R2) |
| `purpose` | 문자열 | 용도 |
| `source` | 문자열 | 값을 만드는 곳(Azure 포털, Apple 개발자 사이트 등) |
| `format` | 문자열 | 값의 형식(base64로 바꾼 파일, 한 줄의 글자 등) |
| `rotation` | 문자열 | 갱신 주기나 만료 기준 |
| `requiredBy` | 문자열 배열 | `release`, `mas`, `nightly`, `e2e`, `aux`, `release-script`, `optional`, `unregistered` 가운데 해당하는 것. 사전 점검이 이 값으로 확인할 이름을 고른다. `unregistered`는 워크플로가 읽지만 등록하지 않기로 한 이름이고, 이유를 `purpose`에 적는다 |

규칙: 상태가 `active`나 `adapted`인 워크플로가 읽는 이름은 모두 이 배열에 있다. 이 배열에 값은 없다.

### variables[]

저장소 변수. 필드는 `name`, `purpose`, `example`, `requiredBy`다. 비밀이 아닌 설정(시험용 저장소의 이름, 릴리스 스크립트의 커밋 작성자, 분류와 분석의 동작 방식)을 담는다.

### protections[]

저장소의 보호 설정(쓰기 권한, 태그와 브랜치의 규칙, 외부 PR의 승인, 역할의 조건 등). 필드는 `name`, `expected`(기대하는 상태), `level`(`required` \| `recommended`)이다. 저장소 설정의 점검이 실제 설정과 비교한다.

### labels[]

워크플로와 봇이 쓰는 라벨. 필드는 `name`, `purpose`, `requiredBy`다. 저장소 설정의 점검이 라벨이 있는지 본다.

### externalServices[]

OKR Best가 저장소 밖에서 운영하는 것(7절). 필드는 `name`, `purpose`, `source`(원본의 공개 저장소), `forkRequired`(복제본을 유지해야 하는지와 이유), `connectedBy`(이 저장소와 이어지는 자리: 브랜드 값, `uses:`, 웹훅, 비밀 값의 이름)다.
주소와 설정의 값은 적지 않는다. 브랜드 정의에 있는 공개 값은 그 항목의 이름으로 가리킨다.

### allowedActions[]와 forbiddenPatterns[]

- `allowedActions[]`: `uses:`로 쓰는 것이 허용된 Mattermost의 공개 액션과 재사용 워크플로, OKR Best가 복제한 액션의 저장소 경로. 커밋 해시로 고정되어 있어야 한다.
- `forbiddenPatterns[]`: 동작하는 자동화에 있으면 안 되는 값의 패턴과 설명(R14).

## 3. 릴리스

태그 하나가 릴리스 하나다. 저장소에 파일로 두지 않고, 태그와 실행 기록, 배포 저장소, GitHub의 릴리스가 상태를 가진다.

| 속성 | 값 |
|---|---|
| 버전 | `<주>.<부>.<수>` 또는 `<주>.<부>.<수>-rc.<번호>`. 원본이 그 판에 쓰는 번호다(FR-009) |
| 채널 | 정식판(`latest`), 시험판(`rc`), 나이틀리(`nightly`). 버전의 모양으로 정해진다 |
| 브랜치 | `release-<주>.<부>`. 태그의 커밋이 이 브랜치에 있다 |
| 태그 | `v<버전>`. 스토어 심사용은 `v<버전>-mas.<번호>` |

상태의 전이:

```text
태그를 올림 → 사전 점검 → 빌드와 서명 → 배포 저장소에 올림 → 초안 릴리스
     │            │              │
     │            │              └ 한 운영체제라도 실패(아무것도 올리지 않는다)
     │            └ 준비물이 없거나 태그가 맞지 않음(아무것도 만들지 않는다)
     └ 태그를 만들 권한이 없음(저장소가 거부한다)

초안 릴리스 → (담당자가 확인) 게시 → (담당자가 실행) 최신 버전 안내 갱신 → 사용자에게 알림
```

규칙:

- 태그의 이름은 `v` + 그 커밋의 `package.json`의 버전이다. 다르면 사전 점검에서 멈춘다. 스토어 심사용 태그는 `-mas.<번호>`를 뗀 이름으로 비교한다(R3).
- 배포 저장소에 그 버전의 폴더가 이미 있으면 직접 배포용 릴리스의 사전 점검에서 멈춘다. 다시 올리려면 담당자가 폴더를 지운다.
- 올리기는 세 운영체제의 빌드가 모두 끝난 뒤에 한 번 한다. 하나라도 실패하면 올리는 작업이 시작되지 않는다(FR-008).

## 4. 배포 저장소와 최신 버전 안내

구조와 파일 이름은 [contracts/distribution-layout.md](contracts/distribution-layout.md)에 있다.

| 개체 | 내용 | 바꾸는 주체 |
|---|---|---|
| 버전 폴더 `<버전>/` | 그 버전의 설치 파일 | 릴리스 워크플로(정식판, 시험판), 나이틀리 워크플로(나이틀리) |
| `latest.txt` | 최신 정식판의 버전 한 줄 | 담당자가 `update-latest-version.yml`로 |
| `rc.txt` | 최신 시험판의 버전 한 줄 | 담당자가 `update-latest-version.yml`로 |
| `nightly.txt` | 최신 나이틀리의 버전 한 줄 | 나이틀리 워크플로가 스스로 |

규칙:

- 안내 파일의 버전은 그 폴더가 배포 저장소에 있는 버전이어야 한다. 절차의 순서로 지킨다(게시한 뒤에 갱신한다).
- 앱은 설치된 버전보다 높은 버전일 때만 알린다. 안내가 없거나 비어 있거나 낮은 버전이면 알리지 않는다(명세의 Edge Cases).

## 5. 저장소 설정

GitHub의 비밀 값, 변수, 라벨, 규칙, 쓰기 권한, 웹훅, 설치한 앱, 워크플로의 켜짐과 꺼짐은 저장소 밖에 있다. 기대하는 상태는 자동화 목록(2절)에 적고, 이름과 형식은 [contracts/repository-settings.md](contracts/repository-settings.md)에 적는다.
실제 상태는 `brand/src/ci/checkRepoSettings.js`가 읽어서 비교한다.

## 6. 서명 점검의 입력과 결과

`brand/src/packaging/signingGuard.js`의 점검은 순수 함수다.

| 입력 | 내용 |
|---|---|
| 대상 | `win32`, `darwin`, `mas`, `linux` |
| 워크플로의 이름 | `GITHUB_WORKFLOW`. 없으면 로컬 빌드다 |
| 환경 변수 | 서명 값이 들어오는 변수의 유무(값은 보지 않는다) |
| 파일 | 키 파일과 프로파일 파일이 있고 비어 있지 않은지 |
| 브랜드 정의 | `distribution`의 값, `urls.macAppStoreUpdate` |
| 자동화 목록 | `requiresSigning`이 `true`인 워크플로의 이름 |

결과는 없는 항목의 이름 목록이다. 목록이 비어 있으면 통과한다. 워크플로의 이름이 "서명 필요"가 아니면 언제나 통과한다.

## 7. OKR Best가 저장소 밖에서 운영하는 것

종단 테스트와 호환성 시험을 원본의 절차로 돌리는 데 필요한 것이다(R12). 이 저장소에는 이어지는 자리만 있고, 서비스의 설정과 상태는 저장소 밖에 있다.
준비하는 방법은 [종단 테스트 인프라 준비 안내](../../spec-docs/otalk-e2e-infra-setup.md)에 있다.

| 개체 | 하는 일 | 이 저장소와 이어지는 자리 | 상태를 가진 곳 |
|---|---|---|---|
| 결과 수집 서비스 | 테스트의 결과를 받아 보고서를 만들고, 상태 작업이 그 보고서를 읽는다 | 브랜드 값 `distribution.e2e.reportsUrl`, 올리기 액션의 `uses:`(OKR Best의 복제본) | 서비스의 데이터베이스와 저장소. 올리기를 허용할 저장소의 정책도 여기에 있다 |
| 서버를 만드는 체계 | 요청을 받아 시험 서버를 만들고 지운다 | 없음. 봇만 이 체계를 부른다 | 프로비저너의 데이터베이스, 클러스터 |
| 봇 | 라벨과 push, 시험판 태그를 보고 서버를 요청한 뒤 워크플로를 호출한다 | 저장소의 웹훅, 봇의 토큰, 라벨 `E2E/Run`·`E2E/Reset-Servers`, 비밀 값 `MM_DESKTOP_E2E_USER_NAME`·`MM_DESKTOP_E2E_USER_CREDENTIALS`(봇의 설정과 같은 값) | 봇의 설정 파일. 추적 상태는 메모리에 있어서 다시 시작하면 프로비저너에서 다시 읽는다 |
| 시험 서버 | 테스트가 접속하는 O'talk 서버. 실행마다 새로 만든다 | 봇이 넘기는 입력값 `instance_details` | 프로비저너 |

종단 테스트의 실행은 다음과 같이 이어진다.

```text
라벨 E2E/Run → (웹훅) 봇 → 프로비저너: 서버 세 대 → 봇: 계정과 팀 → e2e-functional.yml 호출
  → 조각마다 결과를 결과 수집 서비스에 올림 → 보고서 → 커밋 상태 e2e/<운영체제> → 분류와 알림
PR을 닫음, E2E/Reset-Servers 라벨, 한 시간 동안 실행 없음 → 봇이 서버를 지움
```

규칙:

- 봇은 포크에서 온 PR에 서버를 만들지 않는다. 종단 테스트는 이 저장소의 브랜치에서 온 PR에서만 돈다.
- 봇의 설정에 있는 관리자 계정의 이름과 암호는 저장소의 비밀 값과 같아야 한다. 다르면 테스트가 로그인하지 못한다.
- 결과 수집 서비스는 이 저장소의 OIDC 토큰만 받게 정책을 둔다.
- `E2E/Override` 라벨은 종단 테스트의 상태를 통과로 두는 재정의다. 시험 인프라가 멈췄을 때 PR을 반영하는 수단이다(명세의 Edge Cases).
