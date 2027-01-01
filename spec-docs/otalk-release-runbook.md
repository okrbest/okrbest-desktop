# O'talk 데스크톱 앱의 릴리스 절차와 자동화 운영

이 문서는 O'talk 데스크톱 앱을 릴리스하고 저장소의 자동화를 운영하는 유지보수자가 읽는다.
릴리스하는 순서, 자동화가 읽는 비밀 값과 설정, 자동화마다의 상태와 켜는 방법, 저장소의 보호 설정을 한곳에 모았다.

처음 준비하는 방법은 [준비 안내](otalk-distribution-setup.md)와 [종단 테스트 인프라 준비 안내](otalk-e2e-infra-setup.md)에 있다.
설계의 근거는 [명세](../specs/003-otalk-distribution/spec.md)와 [조사 문서](../specs/003-otalk-distribution/research.md)에 있다.

이 저장소는 공개되어 있다. 이 문서에는 이름과 절차만 적고, 비밀 값과 계정, 버킷의 실제 이름, 시험 서버의 주소는 적지 않는다.

## 먼저 알아 둘 것

- 릴리스는 버전 태그(`v<버전>`)를 올리면 시작한다. 승인하는 단계가 따로 없으므로, 태그를 올리는 일이 곧 릴리스를 시작하는 일이다.
- 비밀 값의 이름은 원본(mattermost/desktop)의 워크플로가 읽는 이름 그대로다(`MM_DESKTOP_*` 등). 값은 모두 OKR Best의 것이다.
- 서명에 쓰는 공개 값(계정 이름, 게시자 이름, 팀 식별자)과 배포 주소는 `brand/brand.json`에 있다. 비밀 값은 GitHub에만 있다.
- 자동화의 목록과 상태는 `brand/automation.json`이 정본이다. 이 문서의 표는 그 파일과 같아야 하고, `brand/src/contracts/releaseRunbook.test.ts`가 이름을 대조한다.
- 기존 사용자에게 새 버전이 알려지는 시점은 최신 버전 안내를 갱신하는 때다. 릴리스 워크플로는 이 안내를 바꾸지 않는다.

## 릴리스 절차

### 1. 준비를 확인한다

```bash
node brand/src/ci/checkRepoSettings.js
```

GitHub의 설정을 읽어서 항목마다 "맞음", "없음", "다름", "확인하지 못함", "직접 확인"을 출력한다. 마지막 줄이 "릴리스에 필수인 항목: 모두 맞다"이면 다음으로 간다.
이 명령은 이름과 규칙만 읽고 비밀 값은 읽지 않는다. 저장소의 관리 권한이 없으면 일부 항목이 "확인하지 못함"으로 나온다.

### 2. 릴리스 브랜치를 만든다

릴리스마다 `master`에서 `release-<주>.<부>` 브랜치를 만들어 origin에 올린다. 같은 판의 시험판과 정식판, 수정판은 같은 브랜치에서 낸다.
이 브랜치는 `master`로 합치지 않는다. 버전을 올리는 커밋은 이 브랜치에만 있다([운영 문서](workflow.md)의 "릴리스 브랜치").

### 3. 태그를 만든다

태그를 만드는 방법은 두 가지다. 어느 쪽이든 원본의 릴리스 스크립트(`scripts/release.sh`)가 릴리스 브랜치에서 버전을 올리고 태그를 만든다.

| 방법 | 좋은 점 | 주의할 점 |
|---|---|---|
| 관리자가 로컬에서 스크립트를 실행하고 태그를 올린다 | 태그 규칙의 우회 권한이 있는 관리자만 릴리스를 시작할 수 있다 | 로컬 저장소에 원본의 태그가 남아 있으면 함께 올라간다. 아래 "원본의 태그"를 먼저 따른다 |
| GitHub에서 `Run Release Script` 워크플로(`run-release-script.yml`)를 실행한다 | origin만 받은 깨끗한 저장소에서 돌기 때문에 원본의 태그가 섞이지 않는다 | 토큰 `MATTERMOST_BUILD_GH_TOKEN`을 등록해야 한다. 등록하면 쓰기 권한을 가진 사람은 누구나 이 워크플로로 버전 태그를 만들 수 있다 |

로컬에서 할 때는 릴리스 브랜치를 체크아웃하고 `./scripts/release.sh <명령>`을 실행한다. 스크립트는 `git push --follow-tags`를 안내하는데, 그 명령 대신 브랜치와 태그를 이름으로 지정해서 올린다.

```bash
git push origin release-<주>.<부>
git push origin v<버전>
```

GitHub에서 할 때는 입력값으로 명령과 릴리스 브랜치를 준다. 명령은 두 방법에서 같다.

| 명령 | 하는 일 |
|---|---|
| `start` | 그 판의 첫 시험판(`-rc.1`)을 만든다 |
| `rc` | 다음 시험판을 만든다 |
| `pre-final` | Mac App Store 심사용 태그(`v<버전>-mas.<번호>`)를 만든다 |
| `final` | 정식판을 만든다 |
| `patch` | 수정판의 첫 시험판을 만든다 |

`run-release-script.yml`은 토큰 `MATTERMOST_BUILD_GH_TOKEN`으로 브랜치와 태그를 올린다. 실행의 기본 토큰으로 올린 태그는 릴리스 워크플로를 시작시키지 않기 때문이다.
이 토큰은 태그 규칙을 통과해야 하므로 우회 권한이 있는 사람의 것이어야 한다.

버전 번호는 원본이 그 판에 쓰는 번호다. O'talk만의 번호를 따로 만들지 않는다.

### 4. 자동화가 하는 일을 지켜본다

태그가 올라가면 `release`가 시작한다. 시험판 태그와 스토어 심사용 태그에서는 `release-mas`도 시작한다.

1. 사전 점검(`otalk-release-preflight.yml`)이 태그와 버전, 릴리스 브랜치, 비밀 값의 등록 여부, 브랜드 정의의 서명 값, 같은 버전이 이미 올라가 있는지를 확인한다.
   어긋나는 것이 있으면 이름을 알리고 멈춘다. 이때는 만들어지거나 올라간 파일이 없다.
2. 세 운영체제의 설치 파일을 만들고 Windows와 macOS의 파일을 서명한다. 서명 값이 빠지면 서명하지 않은 파일을 만들지 않고 멈춘다.
3. 세 빌드가 모두 끝나면 배포 저장소의 그 버전 폴더에 올리고, GitHub에 초안 릴리스를 만든다. 하나라도 실패하면 올리지 않는다.
4. 시작과 끝을 O'talk의 릴리스 채널에 알린다.

태그를 올린 때부터 초안 릴리스까지는 60분 안에 끝나야 한다.

### 5. 확인하고 게시한다

- 초안 릴리스의 파일 목록이 [배포 주소의 구조](../specs/003-otalk-distribution/contracts/distribution-layout.md)의 표와 같은지 본다.
- 안내문의 링크가 열리는지 본다. Windows와 macOS의 파일은 서명을 확인한다([검증 절차](../specs/003-otalk-distribution/quickstart.md) 5절).
- 문제가 없으면 초안 릴리스를 게시한다. 게시는 사람이 GitHub의 화면에서 한다.

### 6. 최신 버전 안내를 갱신한다

게시한 뒤에 `Update Latest Version` 워크플로(`update-latest-version.yml`)를 `master`에서 실행하고, 입력값으로 릴리스 브랜치를 준다.
워크플로는 그 브랜치의 `package.json`에서 버전을 읽어 정식판이면 `latest.txt`를, 시험판이면 `rc.txt`를 올린다.
이 순서를 지키는 이유는 Linux의 알림이 GitHub의 릴리스 페이지를 열기 때문이다. 게시하기 전에 갱신하면 그 페이지가 열리지 않는다.

알아 둘 동작은 다음과 같다.

- 시험판을 쓰는 사용자는 `rc.txt`만 읽는다. 정식판을 낸 뒤에 `rc.txt`를 바꾸지 않으면 시험판 사용자는 정식판의 알림을 받지 않는다.
- 나이틀리를 쓰는 사용자는 `nightly.txt`를 읽고, 이 파일은 나이틀리 워크플로가 스스로 갱신한다.
- 안내를 갱신하지 않은 릴리스는 기존 사용자에게 알려지지 않는다. 잘못 낸 릴리스는 안내를 갱신하지 않고 되돌린다.

### 7. Mac App Store

`release-mas`는 스토어용 빌드를 만들어 App Store Connect에 올린다. 처리 완료 상태가 되면 시험 배포로 확인하고, 심사에 내는 일은 App Store Connect에서 사람이 한다.
스토어용 빌드는 `brand/brand.json`의 팀 식별자(`distribution.apple.teamId`)와 스토어 주소(`urls.macAppStoreUpdate`)가 비어 있으면 사전 점검에서 멈춘다.

### 릴리스가 멈췄을 때

| 상황 | 하는 일 |
|---|---|
| 사전 점검이 비밀 값의 이름을 알리며 멈췄다 | 그 값을 등록한 뒤에 실행을 다시 돌린다. 올라간 파일이 없으므로 태그를 다시 만들 필요가 없다 |
| 사전 점검이 브랜드 값의 이름(`distribution.…`, `urls.…`)을 알리며 멈췄다 | 다시 돌려도 같은 결과다. 브랜드 값은 태그가 가리키는 커밋의 `brand/brand.json`에서 읽기 때문이다. 값을 넣은 커밋을 릴리스 브랜치에 반영한 뒤, 태그를 지우고 그 커밋에서 다시 만든다 |
| 사전 점검이 태그와 버전이 다르다고 알렸다 | 잘못 올린 태그다. 태그를 지우고 릴리스 스크립트로 다시 만든다 |
| 사전 점검이 태그의 커밋이 릴리스 브랜치에 없다고 알렸다 | 릴리스 브랜치를 올리지 않았거나 릴리스 브랜치 밖의 커밋에 태그를 올렸다. 브랜치를 올리고 다시 돌리거나, 태그를 지우고 다시 만든다 |
| 사전 점검 없이 릴리스가 시작했다(실행에 `otalk-preflight` 작업이 없다) | 이 기능보다 앞선 커밋이나 원본의 태그가 올라갔다. 실행을 바로 취소하고 태그를 지운다. 아래 "원본의 태그"를 본다 |
| 사전 점검이 이미 올라간 버전이라고 알렸다 | 같은 버전을 다시 올리려면 배포 저장소에서 그 버전의 폴더를 지운 뒤에 다시 돌린다. 이미 게시한 버전은 다시 올리지 않고 다음 버전을 낸다 |
| 빌드나 서명이 실패했다 | 올라간 파일이 없다. 원인을 고친 뒤에 실패한 작업을 다시 돌린다 |
| 잘못된 릴리스가 끝까지 갔다 | 최신 버전 안내를 갱신하지 않는다. 초안 릴리스와 배포 저장소의 폴더, 태그를 지운다 |

### 원본의 태그

버전 번호가 원본과 같아서 O'talk의 버전 태그는 원본의 태그와 이름이 같다. 원본을 받아 오는 로컬 저장소에는 원본의 태그가 함께 들어온다.

원본의 태그는 origin에 올리면 안 된다. GitHub는 태그가 가리키는 커밋에 있는 워크플로 파일을 실행한다.
원본의 태그가 올라가면 사전 점검이 없는 원본의 `release.yaml`이 이 저장소의 비밀 값으로 돈다. 비밀 값의 이름이 원본과 같기 때문이다.
사전 점검은 이 경우를 멈추지 못한다. 막는 것은 `v*` 태그의 규칙과 아래의 절차다.

로컬에서 태그를 올리는 사람은 먼저 한 번 다음을 해 둔다.

```bash
git config remote.upstream.tagOpt --no-tags   # 앞으로 원본의 태그를 받지 않는다
git tag -l 'v*' | xargs -r git tag -d         # 이미 받아 둔 버전 태그를 로컬에서 지운다
git fetch origin --tags                       # origin에 있는 O'talk의 태그만 다시 받는다
```

그리고 태그를 올릴 때마다 다음을 지킨다.

- `git push --tags`와 `git push --follow-tags`를 쓰지 않는다. `--follow-tags`는 올리는 커밋에서 닿을 수 있는 주석 태그를 모두 올리므로, 로컬에 남은 원본의 태그가 함께 올라간다.
- 브랜치와 태그를 이름으로 지정해서 올린다. 올리기 전에 `git push --dry-run origin v<버전>`으로 올라가는 것이 그 태그 하나인지 본다.
- 한 번에 태그를 네 개 이상 올리면 GitHub는 태그의 이벤트를 만들지 않는다. 이때는 릴리스도 시작하지 않는다.

원본의 태그가 올라간 것을 알았으면 시작한 실행을 취소하고 origin에서 그 태그를 지운다(`git push origin :refs/tags/<태그>`).

## 비밀 값

모두 저장소 수준(Settings → Secrets and variables → Actions → Repository secrets)에 등록한다. "필요한 곳"이 릴리스인 값은 사전 점검이 등록 여부를 확인한다.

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

아래는 워크플로가 읽지만 등록하지 않는 이름이다.

| 이름 | 이유 |
|---|---|
| `MM_DESKTOP_BUILD_SENTRYDSN` | 오류 보고는 범위 밖이다. 값이 없으면 보고 주소가 앱에 들어가지 않는다 |
| `WEBHOOK_URL_TEST_PR_ANALYSIS_HUB` | PR의 테스트 분석이 보내는 채널 알림이다. 알림의 아이콘이 Mattermost의 재사용 워크플로 안에 `mattermost.com`의 주소로 고정되어 있다(FR-030). 값이 없으면 알림을 건너뛴다 |
| `CURSOR_DESKTOP_CMT_AUTOFIX_WEBHOOK_URL`, `CURSOR_DESKTOP_CMT_AUTOFIX_WEBHOOK_KEY` | 호환성 시험의 실패를 외부의 자동 수정 서비스로 넘기는 값이다. 값이 없으면 실행 요약에만 적는다 |

`ANTHROPIC_API_KEY`는 세 자동화가 함께 읽는다. `docs-impact-review.yml`이 켜져 있고 대상이 아직 Mattermost의 문서 저장소인 상태에서는 이 키를 등록하지 않는다.
시험 서버의 관리자 계정(`MM_DESKTOP_E2E_USER_NAME`, `MM_DESKTOP_E2E_USER_CREDENTIALS`)은 봇의 설정과 같은 값이어야 하므로 두 곳을 함께 바꾼다.

## 저장소 변수

저장소 변수는 실행 기록에 그대로 보인다. 공개되어도 되는 값만 넣는다.

| 이름 | 용도 | 예 | 필요한 곳 |
|---|---|---|---|
| `OTALK_DAILY_BUILDS_BUCKET` | 시험용 저장소의 버킷 이름 | 버킷 이름 한 줄 | 나이틀리 |
| `UNIFIED_CI_USERNAME`, `UNIFIED_CI_EMAIL` | 릴리스 스크립트가 만드는 버전 커밋의 작성자 | 이름과 주소 | 릴리스 스크립트 실행(선택) |
| `PR_TEST_ANALYSIS_DRY_RUN` | `true`이면 PR의 테스트 분석이 커밋 상태를 언제나 성공으로 두고 결과를 실행 요약에만 적는다 | `true` | 보조 자동화(선택. 처음 켤 때 권한다) |
| `CLAUDE_MODEL` | PR의 테스트 분석이 쓰는 모델의 이름. 없으면 워크플로의 기본값을 쓴다 | 모델의 이름 | 보조 자동화(선택) |
| `E2E_TRIAGE_MODE` | 종단 테스트의 실패 분류가 커밋 상태를 바꾸는지. 없으면 `enforce`다 | `report-only` | 종단 테스트(선택) |

## 라벨

| 이름 | 쓰는 곳 | 필요한 곳 |
|---|---|---|
| `E2E/Run` | `e2e-pr-trigger.yml`이 붙이고, 봇이 이 라벨을 보고 종단 테스트를 시작한다 | 종단 테스트 |
| `E2E/Override` | 종단 테스트의 상태를 통과로 두는 재정의. 시험 인프라가 멈췄을 때 쓴다 | 종단 테스트 |
| `E2E/Reset-Servers` | 봇이 이 라벨을 보고 그 PR의 시험 서버를 지운다 | 종단 테스트 |
| `Docs/Needed` | 문서 영향 검토가 문서를 고쳐야 한다고 판단한 PR에 붙인다 | 보조 자동화 |
| `Build Apps for PR` | 이 라벨이 붙은 PR의 서명된 시험 빌드를 만든다 | PR의 시험 빌드 |

## 자동화의 상태와 켜는 방법

상태의 뜻은 다음과 같다. "동작"은 고치지 않고 쓰는 것, "고쳐서 동작"은 Mattermost의 값이 적힌 줄을 OKR Best의 값으로 바꾼 것, "대기"는 준비물이 갖춰지지 않아서 기다리는 것이다.
대기인 워크플로 가운데 스스로 시작할 수 있는 것은 GitHub에서 꺼 둔다. 끄는 명령은 `gh workflow disable <파일>`이다.

| 워크플로 | 하는 일 | 상태 | 켜는 방법 |
|---|---|---|---|
| `release.yaml` | 버전 태그에서 세 운영체제를 빌드하고 서명해서 올리고 초안 릴리스를 만든다 | 고쳐서 동작 | 켜져 있다 |
| `release-mas.yaml` | 시험판과 스토어 심사용 태그에서 스토어용 빌드를 올린다 | 고쳐서 동작 | 켜져 있다 |
| `update-latest-version.yml` | 최신 버전 안내 파일을 올린다. 담당자가 손으로 실행한다 | 동작 | 켜져 있다 |
| `run-release-script.yml` | 릴리스 스크립트를 실행하고 브랜치와 태그를 올린다 | 동작 | 켜져 있다 |
| `otalk-release-preflight.yml` | 릴리스의 사전 점검(포크 소유). 위의 두 워크플로가 호출한다 | 동작 | 켜져 있다 |
| `nightly-builds.yaml` | 날마다 나이틀리 태그를 만들고 아래 두 워크플로를 부른다 | 고쳐서 동작, 꺼 둔다 | 나이틀리의 준비물(준비 안내 9절)을 등록한 뒤 `gh workflow enable nightly-builds.yaml`. 손으로 한 번 실행해서 확인한다 |
| `nightly-main.yml` | 서명한 나이틀리를 올리고 `nightly.txt`를 갱신한다 | 고쳐서 동작 | 켜져 있다 |
| `nightly-rainforest.yml` | 같은 빌드를 시험용 저장소에 올린다 | 고쳐서 동작 | 켜져 있다 |
| `e2e-pr-trigger.yml` | PR에 `E2E/Run` 라벨을 붙인다 | 대기(준비된 뒤 동작), 꺼 둔다 | 종단 테스트의 준비([종단 테스트 인프라 준비 안내](otalk-e2e-infra-setup.md))가 끝난 뒤 `gh workflow enable e2e-pr-trigger.yml`. 봇이 연결된 뒤에 켠다 |
| `e2e-functional.yml` | 봇의 호출을 받아 종단 테스트를 돌리고 상태와 알림을 만든다 | 대기(준비된 뒤 고쳐서 동작), 꺼 둔다 | 종단 테스트의 준비([종단 테스트 인프라 준비 안내](otalk-e2e-infra-setup.md))가 끝난 뒤 `gh workflow enable e2e-functional.yml` |
| `e2e-functional-template.yml` | 한 운영체제에서 종단 테스트를 실행하고 결과를 올린다 | 대기(준비된 뒤 고쳐서 동작), 꺼 둔다 | 종단 테스트의 준비([종단 테스트 인프라 준비 안내](otalk-e2e-infra-setup.md))가 끝난 뒤 `gh workflow enable e2e-functional-template.yml` |
| `e2e-policy.yml` | 정책 테스트를 실행하고 결과를 올린다 | 대기(준비된 뒤 고쳐서 동작) | 호출로만 시작하므로 따로 켜지 않는다 |
| `e2e-install.yml` | 종단 테스트의 의존성을 설치한다 | 대기(준비된 뒤 동작) | 호출로만 시작하므로 따로 켜지 않는다 |
| `e2e-post-os-status.yml` | 보고서로 운영체제별 커밋 상태를 정한다 | 대기(준비된 뒤 동작) | 호출로만 시작하므로 따로 켜지 않는다 |
| `e2e-label-cleanup.yml` | 실행이 끝나면 라벨을 정리한다 | 대기(준비된 뒤 동작), 꺼 둔다 | 종단 테스트의 준비([종단 테스트 인프라 준비 안내](otalk-e2e-infra-setup.md))가 끝난 뒤 `gh workflow enable e2e-label-cleanup.yml` |
| `e2e-tests-rerun.yml` | 분류 결과에 따라 실패한 부분을 다시 돌린다 | 대기(준비된 뒤 동작), 꺼 둔다 | 종단 테스트의 준비([종단 테스트 인프라 준비 안내](otalk-e2e-infra-setup.md))가 끝난 뒤 `gh workflow enable e2e-tests-rerun.yml` |
| `cmt-provisioner.yml` | 시험판 태그에서 봇에 신호를 준다 | 대기(준비된 뒤 동작), 꺼 둔다 | 종단 테스트의 준비([종단 테스트 인프라 준비 안내](otalk-e2e-infra-setup.md))가 끝난 뒤 `gh workflow enable cmt-provisioner.yml`. 봇이 연결된 뒤에 켠다 |
| `compatibility-matrix-testing.yml` | 서버 버전마다 종단 테스트를 돌린다 | 대기(준비된 뒤 고쳐서 동작), 꺼 둔다 | 종단 테스트의 준비([종단 테스트 인프라 준비 안내](otalk-e2e-infra-setup.md))가 끝난 뒤 `gh workflow enable compatibility-matrix-testing.yml` |
| `ci.yaml` | PR에서 세 운영체제를 빌드하고 검사한다 | 동작 | 켜져 있다 |
| `workflow-check.yml` | 워크플로 구성의 검사(포크 소유) | 동작 | 켜져 있다 |
| `i18n.yml` | 번역 파일의 검사 | 동작 | 켜져 있다 |
| `codeql-analysis.yml` | 코드의 보안 분석 | 동작 | 켜져 있다 |
| `scorecards-analysis.yml` | 공급망의 보안 분석 | 동작 | 켜져 있다 |
| `build-for-pr.yml` | `Build Apps for PR` 라벨을 붙인 PR의 서명된 시험 빌드를 만든다 | 동작 | 켜져 있다 |
| `pr-test-analysis.yml` | PR의 테스트가 충분한지 AI로 분석한다 | 대기(준비된 뒤 고쳐서 동작), 꺼 둔다 | Claude GitHub 앱과 `ANTHROPIC_API_KEY`(준비 안내 11-1, 11-2)가 준비된 뒤 `gh workflow enable pr-test-analysis.yml` |
| `pr-test-analysis-override.yml` | 댓글 명령으로 분석의 실패를 재정의한다 | 대기(준비된 뒤 고쳐서 동작), 꺼 둔다 | `GH_TOKEN`을 등록한 뒤 `gh workflow enable pr-test-analysis-override.yml` |
| `docs-impact-review.yml` | PR이 문서에 주는 영향을 AI로 검토한다 | 대기(준비된 뒤 고쳐서 동작), 꺼 둔다 | 문서 저장소가 확정되어 대상을 바꾸는 변경이 반영된 뒤 `gh workflow enable docs-impact-review.yml` |
| `snyk-sbom.yml` | 게시된 릴리스에 구성 요소의 목록을 붙인다 | 대기(준비된 뒤 동작), 꺼 둔다 | `SNYK_TOKEN`을 등록한 뒤 `gh workflow enable snyk-sbom.yml` |

워크플로를 켜거나 끈 뒤에는 `brand/automation.json`의 `enabledOnGitHub`와 이 표를 같이 고친다. 대기에서 벗어난 워크플로는 `state`도 고친다.
준비물이 빠진 채로 켜진 자동화는 다음과 같이 동작한다.

- 서명이 필요한 워크플로(`release`, `release-mas`, `nightly-builds`, `nightly-main`, `nightly-rainforest`)는 서명 값이 없으면 패키징 전에 멈추고 없는 항목의 이름을 알린다.
- AI를 쓰는 자동화는 키가 없으면 분석을 건너뛴다.
- 종단 테스트는 봇이 호출해야 시작한다. 봇이 연결되지 않은 동안에는 라벨이 붙어도 실행이 오지 않는다.

## 보호 설정과 쓰기 권한의 범위

비밀 값이 저장소 수준에 있어서, 저장소에 쓰기 권한을 가진 사람은 작업 브랜치의 워크플로로 그 값을 읽을 수 있다. 서명 값은 읽은 사람이 저장소 밖에서도 쓸 수 있다.
그래서 쓰기 권한의 범위가 서명 자격의 범위다.

- 쓰기 권한(Write 이상)은 서명 자격을 맡길 수 있는 사람에게만 준다. 나머지 협력자는 Read나 Triage 역할로 둔다.
- 쓰기 권한자의 목록은 저장소의 Settings → Collaborators and teams가 정본이다. 사람을 더하거나 뺄 때는 이 기준으로 판단하고, 바꾼 날을 릴리스 채널에 알린다.
- 종단 테스트의 봇은 이 저장소의 워크플로를 호출할 수 있는 토큰을 가진다. 봇의 서버를 관리하는 사람도 같은 범위에 든다.
- 쓰기 권한자가 늘어나면 비밀 값을 환경(environment)으로 옮기고 승인 단계를 두는 방식을 다시 검토한다.

기대하는 설정은 [저장소 밖의 설정](../specs/003-otalk-distribution/contracts/repository-settings.md)의 "보호 설정"에 있고, `node brand/src/ci/checkRepoSettings.js`가 GitHub에서 읽을 수 있는 항목을 대조한다.

| 설정 | 기대하는 상태 |
|---|---|
| `v*` 태그의 규칙 | 만들기, 고치기, 지우기, 강제 push를 우회 권한이 있는 관리자만 할 수 있다 |
| `master`와 `release-*` 브랜치의 규칙 | 삭제와 강제 push를 막는다. `master`는 선형 이력을 요구한다 |
| 외부 PR의 실행 승인 | 모든 외부 기여자에게 승인을 요구한다 |
| 배포 저장소의 역할(AWS) | `master` 브랜치와 `v*` 태그에서 시작한 실행만 받을 수 있다 |
| 워크플로의 기본 권한 | 읽기 |
| 러너 | GitHub가 제공하는 러너만 쓴다. 자체 러너를 붙이지 않는다 |
| `master`의 직접 push(권장) | PR을 요구하거나 관리자만 직접 push할 수 있게 한다 |
| 푸시 보호(권장) | 켠다 |

이 설정으로 막지 못하는 것은 다음과 같다.

- 쓰기 권한을 가진 사람은 비밀 값을 읽을 수 있다.
- 맞는 버전 태그를 잘못된 시점에 올리면 서명과 올리기가 그대로 진행된다. 최신 버전 안내를 갱신하지 않으면 기존 사용자에게는 알려지지 않는다.
- 사전 점검은 태그가 가리키는 커밋에 들어 있어야 동작한다. 원본의 태그나 이 기능보다 앞선 커밋에 올린 태그는 사전 점검 없이 그 커밋의 릴리스 워크플로를 실행한다.
- `MATTERMOST_BUILD_GH_TOKEN`을 등록하면 쓰기 권한자는 누구나 `run-release-script.yml`로 버전 태그를 만들 수 있다.
- 쓰기 권한자가 `master`에 직접 push할 수 있으면, 워크플로를 고친 커밋을 `master`에 올려서 배포 저장소의 역할을 받을 수 있다. `master`에 PR을 요구하거나 직접 push를 관리자로 제한하면 막을 수 있다.
- 쓰기 권한자는 `nightly-main.yml`을 손으로 실행해서 임의의 ref를 서명할 수 있다. 이미 게시한 버전의 태그를 넣으면 그 버전의 폴더와 안내 파일을 덮어쓴다.
- 라벨을 붙일 수 있는 사람(Triage 이상)은 `E2E/Run`으로 시험 서버의 생성을 시작할 수 있다.
- 결과 수집 서비스의 보고서는 로그인 없이 읽을 수 있다. 시험 서버에는 실제 데이터를 두지 않는다.

저장소의 이름을 바꾸거나 소유자를 옮기면 OIDC 주체의 형식이 바뀐다. 그때 AWS의 신뢰 정책과 결과 수집 서비스의 올리기 정책을 함께 고친다.

## 갱신 달력

만료되는 값은 만료 전에 새로 만들어 같은 이름으로 다시 등록한다. 만료일은 값을 만든 사람이 자기 달력에 적어 둔다.

| 값 | 주기 |
|---|---|
| Azure의 클라이언트 비밀(`MM_DESKTOP_MSI_INSTALLER_AZURE_CLIENT_SECRET`) | 만들 때 정한 만료일. 길어야 2년이다 |
| Azure의 회사 신원 확인과 인증서 프로파일 | Azure가 정한 갱신 주기. 포털의 알림을 따른다 |
| Developer ID Application 인증서(`MM_DESKTOP_MAC_INSTALLER_CSC_LINK`) | 5년 |
| 스토어용 인증서와 프로파일(`MM_DESKTOP_MAC_APP_STORE_CSC_LINK`, `MM_DESKTOP_MAC_APP_STORE_MAS_PROFILE`) | 1년 |
| 직접 배포용 프로파일(`MM_DESKTOP_MAC_INSTALLER_DMG_PROFILE`) | 프로파일의 만료일 |
| Apple 개발자 프로그램의 가입 | 1년. 끊기면 공증과 스토어 올리기가 모두 멈춘다 |
| 세분화된 개인 토큰(`MATTERMOST_BUILD_GH_TOKEN`, `GH_TOKEN`) | 만들 때 정한 만료일 |
| 시험용 저장소의 키, AI의 키, 시험 서버의 암호 | 회사의 교체 주기 |

## 원본을 받았을 때

원본 동기화의 절차는 [운영 문서](workflow.md)와 [브랜드 디렉터리의 안내](../brand/README.md)를 따른다. 자동화에 관해서는 아래를 더 본다.

- 원본이 워크플로를 더하면 자동화 점검(`brand/src/audit/automation.test.ts`)이 목록에 없는 파일을 지목하며 실패한다. 그 워크플로가 무엇에 의존하는지 읽고 `brand/automation.json`에 상태와 함께 더한다.
  `pull_request_target`으로 시작하는 워크플로는 외부 PR에서도 비밀 값과 함께 돌기 때문에 특히 주의해서 분류한다.
- 원본이 고친 줄에 Mattermost의 주소나 저장소 이름이 다시 들어오면 같은 점검이 파일과 줄을 지목한다. 그 줄을 OKR Best의 값으로 다시 맞춘다.
- 종단 테스트의 워크플로에서 결과를 올리는 액션의 `uses:` 줄이 충돌하면, 원본이 그 액션의 판을 올린 것이다.
  OKR Best의 복제본을 원본의 새 커밋에 맞추고(주소 두 줄을 다시 바꾸고 다시 빌드한다), 이 저장소의 `uses:` 줄에는 복제본의 새 커밋을 적는다.
- `ci.yaml`의 Windows 작업은 `node_modules`를 `package-lock.json`의 해시로만 캐시한다. `patches/`만 바꾼 PR은 옛 패치로 만든 산출물을 낼 수 있으므로, 그런 PR에서는 캐시를 지우고 다시 돌린다. 릴리스 워크플로는 이 캐시를 쓰지 않는다.

## 저장소 밖에서 운영하는 것

종단 테스트와 호환성 시험은 OKR Best가 운영하는 세 가지 위에서 돈다. 세우는 방법과 운영하면서 챙길 것은 [종단 테스트 인프라 준비 안내](otalk-e2e-infra-setup.md)에 있다.

| 운영하는 것 | 이 저장소와 이어지는 자리 | 멈췄을 때 |
|---|---|---|
| 결과 수집 서비스 | `brand/brand.json`의 `distribution.e2e.reportsUrl`, 결과를 올리는 액션의 `uses:` | 종단 테스트의 상태가 정해지지 않는다 |
| 서버를 만드는 체계 | 없다. 봇만 부른다 | 시험 서버가 만들어지지 않는다 |
| 봇 | 저장소의 웹훅, 라벨 `E2E/Run`과 `E2E/Reset-Servers`, 시험 서버의 관리자 계정 | 라벨이 붙어도 실행이 시작하지 않는다 |

시험 인프라가 멈춘 동안 PR을 반영해야 하면 `E2E/Override` 라벨로 종단 테스트의 상태를 통과로 둔다. 원본이 둔 재정의 수단이다.
