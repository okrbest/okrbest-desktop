# O'talk 배포 준비 안내

이 문서는 O'talk 데스크톱 앱을 서명해서 배포하기 위해 담당자가 **저장소 밖에서** 준비할 것을 순서대로 적는다.
근거는 [003-otalk-distribution의 계획](../specs/003-otalk-distribution/plan.md)이고, 이름과 형식의 정본은 [저장소 밖의 설정 계약](../specs/003-otalk-distribution/contracts/repository-settings.md)이다.
계획 단계에서 쓴 문서이므로 구현하면서 달라지는 부분은 이 문서도 함께 고친다. 릴리스를 실제로 내는 절차는 구현에서 `spec-docs/otalk-release-runbook.md`에 따로 적는다.
종단 테스트를 원본의 절차로 돌리는 데 필요한 인프라는 규모가 커서 [종단 테스트 인프라 준비 안내](otalk-e2e-infra-setup.md)에 따로 적었다.

출발점은 지금의 원본 워크플로다. 준비물은 모두 새로 마련한다고 보고 적었다. 이미 가진 것이 있으면 그 절에서 확인만 하고 넘어간다.

## 먼저 알아 둘 것

- **원본의 자동화를 끄지 않고 OKR Best의 것으로 바꾼다.** 원본(Mattermost)의 워크플로는 Mattermost의 서명 계정, 저장소, 채널, 시험 서버를 쓴다. 같은 워크플로가 OKR Best의 계정과 저장소, O'talk 서버를 쓰게 한다.
- **비밀 값의 이름은 원본의 이름을 그대로 쓴다.** 예를 들어 Azure의 값은 `MM_DESKTOP_MSI_INSTALLER_AZURE_CLIENT_ID`라는 이름으로 등록한다. 이름에 `MM`이나 `MATTERMOST`가 있어도 값은 OKR Best의 것이다.
  이렇게 해야 원본의 워크플로 파일을 거의 고치지 않아서, 원본의 변경을 받아 올 때 충돌이 적다.
- **비밀 값은 원본과 같이 저장소 수준에 두고, 릴리스에 승인 단계를 두지 않는다.** 버전 태그를 올리면 바로 빌드와 서명, 올리기가 진행된다. 보호는 3절의 저장소 설정이 맡는다.
- **종단 테스트와 보조 자동화도 원본의 절차대로 돌린다.** 원본의 워크플로를 그대로 쓰고, 원본에서 Mattermost가 운영하던 것(시험 서버를 만드는 봇과 체계, 결과 수집 서비스)과 Mattermost가 계약한 것(AI의 키, 취약점 검사)을 OKR Best의 것으로 마련한다.
  이 부분은 사람이 직접 준비해야 하는 것이 많다. 10절과 11절, 그리고 [종단 테스트 인프라 준비 안내](otalk-e2e-infra-setup.md)에 자세히 적었다.
- **비밀 값은 GitHub에만 넣는다.** 문서, 커밋, 채팅에 적지 않는다. 이 저장소는 공개 저장소다.
- **비밀이 아닌 값은 저장소의 브랜드 정의에 넣는다.** Azure의 계정 이름과 게시자 이름, Apple의 팀 식별자가 여기에 든다. 서명된 파일에 그대로 보이는 값이다. [마지막 절](#알려-줄-값)에 목록이 있다.

## 자동화별로 무엇이 바뀌는가

| 자동화 | Mattermost의 무엇을 썼나 | OKR Best의 무엇으로 바꾸나 | 준비할 것 |
|---|---|---|---|
| 릴리스(태그를 올리면 빌드, 서명, 올리기) | 서명 계정, 배포 저장소, 알림 채널 | Azure와 Apple의 OKR Best 계정, `releases.okrbest.com`의 저장소, O'talk 서버의 채널 | 1~6절 |
| 최신 버전 안내의 갱신 | 배포 저장소 | 같은 OKR Best의 저장소 | 5절 |
| Mac App Store 올리기 | Apple의 Mattermost 팀 | OKR Best의 팀과 App Store Connect의 앱 | 4절, 8절 |
| 나이틀리 빌드 | 서명 계정, 배포 저장소, 시험용 저장소, 알림 채널 | 위와 같은 값, OKR Best의 시험용 저장소 | 9절 |
| 종단 테스트와 호환성 시험 | 서버를 만들어 주는 봇(matterwick)과 그 뒤의 체계, 결과 수집 서비스(TSIO), AI의 키, 알림 채널 | OKR Best가 운영하는 봇과 서버 생성 체계, 결과 수집 서비스, OKR Best의 키, O'talk 서버의 채널 | 10절과 [종단 테스트 인프라 준비 안내](otalk-e2e-infra-setup.md) |
| PR의 서명된 시험 빌드 | 서명 계정 | OKR Best의 서명 값 | 2절과 4절의 값이 있으면 동작한다 |
| PR의 테스트 분석, 문서 영향 검토(AI) | Mattermost의 저장소와 문서 저장소, Mattermost의 키 | 이 저장소와 O'talk의 문서 저장소, OKR Best의 키 | 11절 |
| 취약점 검사 | Mattermost가 계약한 Snyk | OKR Best가 계약한 Snyk | 11절 |

종단 테스트와 보조 자동화는 원본의 워크플로와 절차를 그대로 쓴다. 이 저장소에서 바뀌는 것은 워크플로에 글자로 적힌 Mattermost의 주소와 저장소 이름뿐이다.

## 한눈에 보는 순서

| 순서 | 할 일 | 걸리는 시간 | 이것이 없으면 |
|---|---|---|---|
| 1 | 준비물을 기다리는 워크플로 끄기 | 10분 | Mattermost를 전제로 한 자동화가 이 저장소에서 돈다 |
| 2 | Azure의 회사 신원 확인 신청 | 신청 30분, 확인에 영업일로 1~30일 | Windows의 릴리스를 만들 수 없다 |
| 3 | GitHub의 보호 설정과 비밀 값의 등록 | 30분 | 비밀 값과 릴리스가 보호되지 않는다 |
| 4 | Apple의 앱 식별자, 인증서, 프로파일, API 키 | 1~2시간 | macOS의 릴리스를 만들 수 없다 |
| 5 | AWS의 배포 저장소와 역할 | 1시간 | 파일을 올릴 수 없다 |
| 6 | O'talk 서버의 알림 채널 | 10분 | 릴리스가 시작 알림에서 멈춘다 |
| 7 | 값 등록의 확인과 첫 시험판 | 구현이 반영된 뒤 | |
| 8 | Mac App Store의 앱 등록 | 1시간, 심사는 따로 | 스토어용 빌드를 만들 수 없다 |
| 9 | 나이틀리 | 30분 | 나이틀리는 꺼진 채로 있는다 |
| 10 | 종단 테스트의 인프라(결과 수집 서비스, 서버를 만드는 체계, 봇) | 서비스 세 가지를 세우는 일이다. 맡는 사람과 환경에 달려 있다 | 종단 테스트는 기다린다. 릴리스에는 영향이 없다 |
| 11 | 보조 자동화(AI의 키와 앱, 문서 저장소의 확정, Snyk) | 계정이 있으면 1시간. Snyk은 계약에 달려 있다 | PR의 테스트 분석, 문서 영향 검토, 취약점 검사는 기다린다 |
| 12 | 선택 항목 | 필요할 때 | |

1절과 2절은 오늘 시작할 수 있다. 2절이 가장 오래 걸리므로 먼저 신청한다. 3~6절은 구현과 나란히 진행할 수 있다.
10절과 11절은 릴리스와 관계없이 따로 진행한다. 10절은 인프라를 맡을 사람이 정해지는 대로 시작하고, 그 전에 [알려 줄 값](#알려-줄-값)의 주소만 먼저 정해도 된다.

## 1. 준비물을 기다리는 워크플로를 끈다

원본의 워크플로는 따로 끄지 않으면 이 저장소에서도 각자의 조건에 따라 돈다. 아래의 워크플로는 Mattermost의 봇이나 저장소를 전제로 하거나, 준비물이 없어서 지금 돌면 실패한다. 파일은 그대로 두고 GitHub에서 끈다.
모두 준비가 끝나면 다시 켜는 것들이다.

```bash
gh workflow disable nightly-builds.yaml
gh workflow disable docs-impact-review.yml
gh workflow disable snyk-sbom.yml
gh workflow disable pr-test-analysis.yml
gh workflow disable pr-test-analysis-override.yml
gh workflow disable e2e-pr-trigger.yml
gh workflow disable e2e-functional.yml
gh workflow disable e2e-functional-template.yml
gh workflow disable e2e-label-cleanup.yml
gh workflow disable e2e-tests-rerun.yml
gh workflow disable cmt-provisioner.yml
gh workflow disable compatibility-matrix-testing.yml
```

| 워크플로 | 다시 켜는 때 |
|---|---|
| `nightly-builds.yaml` | 9절을 마친 뒤 |
| `docs-impact-review.yml`, `snyk-sbom.yml`, `pr-test-analysis.yml`, `pr-test-analysis-override.yml` | 11절의 준비가 끝난 뒤. 하나씩 켠다 |
| 종단 테스트의 일곱 개(`e2e-`와 `cmt-`, `compatibility-`로 시작하는 것) | 10절의 준비가 끝난 뒤. 켜는 순서는 [종단 테스트 인프라 준비 안내](otalk-e2e-infra-setup.md)에 있다 |

지금 끄지 않으면 생기는 일은 다음과 같다. `e2e-pr-trigger.yml`은 PR마다 라벨을 붙이고 오지 않는 실행을 기다린다. `docs-impact-review.yml`은 PR마다 Mattermost의 문서 저장소를 받아 온다. `snyk-sbom.yml`은 릴리스를 게시할 때 실패한다.
`e2e-functional-template.yml`은 다른 워크플로가 호출해서 쓰는 파일이지만 손으로도 실행할 수 있다. 지금 손으로 실행하면 결과를 Mattermost의 서버로 올리려 하므로 함께 끈다.

- 확인: `gh workflow list --all`에서 위의 항목이 `disabled_manually`로 보인다.

## 2. Azure: Windows 서명

원본과 같은 Azure의 서명 서비스를 쓴다. 서비스의 이름은 Artifact Signing이다(예전 이름은 Trusted Signing).
인증서 파일을 받아 보관하는 방식이 아니라, 빌드할 때 Azure에 서명을 요청하는 방식이다.

1. **구독 준비**: Azure 포털에 회사 계정으로 들어가서 구독에 리소스 공급자 `Microsoft.CodeSigning`을 등록한다.
2. **서명 계정 만들기**: Artifact Signing 계정을 만든다. 계정을 만들 때 고른 지역이 서비스 주소에 들어간다. 요금제는 월 서명 횟수가 다르다. 나이틀리를 켜면 날마다 서명하므로 요금 페이지에서 횟수를 확인한다.
3. **회사 신원 확인 신청**: 계정의 Identity validation에서 조직(Organization)으로 신청한다. 신청하는 사람에게 "Artifact Signing Identity Verifier" 역할이 있어야 한다.
   회사의 등록 서류를 요구할 수 있고, 발급한 지 12개월 안의 서류여야 한다. 확인에는 영업일로 1일에서 30일이 걸린다. **이 단계가 가장 오래 걸리므로 오늘 신청한다.**
4. **인증서 프로파일 만들기**: 신원 확인이 끝나면 Public Trust 유형의 인증서 프로파일을 만든다.
5. **앱 등록 만들기**: Microsoft Entra ID에서 앱 등록을 하나 만들고 클라이언트 비밀을 만든다. 만료일을 적어 둔다.
6. **역할 주기**: 서명 계정(또는 인증서 프로파일)에서 그 앱 등록에 "Artifact Signing Certificate Profile Signer" 역할을 준다.

끝나면 값이 일곱 개 생긴다.

| 값 | 놓는 자리 |
|---|---|
| 테넌트 ID | GitHub의 비밀 값 `MM_DESKTOP_MSI_INSTALLER_AZURE_TENANT_ID` |
| 앱 등록의 클라이언트 ID | GitHub의 비밀 값 `MM_DESKTOP_MSI_INSTALLER_AZURE_CLIENT_ID` |
| 클라이언트 비밀 | GitHub의 비밀 값 `MM_DESKTOP_MSI_INSTALLER_AZURE_CLIENT_SECRET` |
| 서명 계정의 이름 | 브랜드 정의([알려 줄 값](#알려-줄-값)) |
| 인증서 프로파일의 이름 | 브랜드 정의 |
| 서비스 주소(`https://<지역>.codesigning.azure.net`) | 브랜드 정의 |
| 인증서의 주체(게시자 이름) | 브랜드 정의 |

## 3. GitHub: 비밀 값과 보호 설정

비밀 값은 원본과 같이 저장소 수준에 둔다. 릴리스에 승인 단계는 없고, 버전 태그를 올리면 바로 빌드와 서명, 올리기가 진행된다.
그래서 보호는 저장소의 설정이 맡는다. 아래의 설정은 2027-01-01에 읽은 GitHub의 공식 문서를 기준으로 적었다. 화면의 이름은 영어 화면 기준이다.

### 왜 이 설정이 필요한가

GitHub의 문서는 두 가지를 분명히 적고 있다.

- 포크에서 온 PR의 실행에는 비밀 값이 전달되지 않는다. 바깥 사람이 PR을 열어도 서명 값과 배포 권한을 읽지 못한다. 이 부분은 설정하지 않아도 지켜진다.
- 저장소에 쓰기 권한을 가진 사용자는 그 저장소의 모든 비밀 값을 읽을 수 있다. 작업 브랜치에서 워크플로를 고치면 값을 꺼낼 수 있기 때문이다.

따라서 지켜야 할 것은 세 가지다. 누가 쓰기 권한을 가지는가, 누가 버전 태그를 올릴 수 있는가, 어디에서 시작한 실행이 배포 저장소에 쓸 수 있는가.

### 필수 1. 쓰기 권한을 가진 사람을 제한한다

- 자리: Settings → Collaborators and teams
- 할 일: Write, Maintain, Admin 역할을 가진 사람과 팀을 확인한다. 서명 자격을 맡길 수 있는 사람만 남기고, 나머지는 Read나 Triage로 낮춘다.
- 이유: 이 설정이 비밀 값에 대한 유일한 통제다. Azure의 클라이언트 비밀이나 Apple의 인증서는 읽은 사람이 저장소 밖에서도 쓸 수 있다.
- 10절의 봇을 세우면 봇의 토큰과, 봇을 돌리는 서버를 관리하는 사람도 이 범위에 넣는다. 봇의 토큰은 이 저장소의 워크플로를 호출할 수 있고, 호출된 실행은 비밀 값을 읽는다.

### 필수 2. 버전 태그를 만들 수 있는 사람을 제한한다

릴리스는 `v`로 시작하는 태그에서 시작한다. 규칙(ruleset)으로 그 태그를 담당자만 만들 수 있게 한다. 규칙은 무료 요금제의 공개 저장소에서 쓸 수 있다.

1. Settings → 왼쪽의 "Code, planning, and automation" 아래 Rules → Rulesets로 간다.
2. "New ruleset" → "New tag ruleset"을 누른다.
3. "Ruleset name"에 이름을 넣는다(예: `release-tags`).
4. "Enforcement status"를 "Active"로 바꾼다. 처음에는 "Disabled"로 되어 있다.
5. "Bypass list"에서 "Add bypass"를 누르고 "Repository admin"을 더한다. 여기에 든 사람만 아래의 제한을 넘을 수 있다.
6. "Target tags"에서 "Add a target"을 누르고 패턴 `v*`를 넣는다.
7. "Tag protections"에서 "Restrict creations", "Restrict updates", "Restrict deletions", "Block force pushes"를 켠다.
8. "Create"를 누른다.

- 확인: 관리자가 아닌 계정으로 `v`로 시작하는 태그를 올리면 거부된다.
- 참고: 나이틀리가 만드는 태그는 `v`로 시작하지 않아서 이 규칙에 걸리지 않는다.

### 필수 3. 공표 기준 브랜치와 릴리스 브랜치를 지킨다

같은 화면에서 "New branch ruleset"으로 규칙을 하나 더 만든다.

| 항목 | 값 |
|---|---|
| Enforcement status | Active |
| Target branches | `master`, `release-*` |
| Branch protections | "Restrict deletions", "Block force pushes"(둘 다 처음부터 켜져 있다) |

`master`에는 "Require linear history"도 켠다. 이 저장소는 `master`에 선형으로만 반영한다. 대상이 달라서 `master`만 넣은 규칙을 따로 만들어도 된다.

### 필수 4. 외부 PR의 실행에 승인을 요구한다

- 자리: Settings → Actions → General → "Approval for running fork pull request workflows from contributors"
- 값: "Require approval for all external contributors"
- 이유: 기본값은 처음 기여하는 사람에게만 승인을 요구한다. 문서에 따르면 한 번이라도 병합된 적이 있는 사용자는 승인 없이 실행되므로, 사소한 수정을 먼저 병합받은 뒤 악용할 수 있다.
- 승인하기 전에 PR이 `.github/workflows/`를 고쳤는지 본다.

### 필수 5. 배포 저장소의 역할을 `master`와 버전 태그로 제한한다

이 설정은 AWS에서 한다. 절차는 5절에 있다. 역할의 이름은 비밀 값이어도 쓰기 권한자는 읽을 수 있다. 역할을 받을 수 있는 실행을 `master` 브랜치와 `v*` 태그에서 시작한 것으로 제한하면, 작업 브랜치나 PR에서는 배포 저장소에 쓰지 못한다.

### 필수 6. 워크플로의 기본 권한과 러너

- 자리: Settings → Actions → General → "Workflow permissions"
- 값: 읽기만 주는 제한 설정을 고른다. 필요한 권한은 워크플로가 스스로 요구한다.
- 러너는 GitHub가 제공하는 것만 쓴다. 문서는 공개 저장소에 자체 러너를 거의 쓰지 말라고 적고 있다.

### 권장

| 설정 | 자리 | 이유 |
|---|---|---|
| 푸시 보호 | Settings → "Security and quality" 아래 Advanced Security → "Secret Protection"의 Enable → "Push protection"의 Enable | 인증서나 키를 실수로 커밋해서 공개 저장소에 올리는 것을 막는다. 저장소 단위로는 처음에 꺼져 있고, 공개 저장소에서는 무료다 |
| 워크플로가 PR을 만들고 승인하지 못하게 한다 | Settings → Actions → General → "Allow GitHub Actions to create and approve pull requests"를 끈다 | 워크플로가 스스로 PR을 승인하는 것을 막는다 |
| 액션을 커밋 해시로 고정하게 한다 | Settings → Actions → General → "Require actions to be pinned to a full-length commit SHA" | 원본의 워크플로는 이미 모두 그렇게 되어 있다. 원본이 고정하지 않은 액션을 더하면 그 워크플로가 실행되지 않으므로, 동기화 뒤에 실패가 보이면 이 설정을 먼저 본다 |

### 이 방식에서 받아들이는 것

- 쓰기 권한을 가진 사람은 비밀 값을 읽을 수 있다.
- 버전 태그를 올리면 승인 없이 서명과 올리기가 진행된다. 태그의 이름과 앱의 버전이 다르거나 커밋이 릴리스 브랜치에 없으면 사전 점검이 멈춘다.
- 사전 점검은 이 기능이 반영된 뒤의 커밋에 올린 태그에만 동작한다. 원본의 태그나 그보다 앞선 커밋의 태그가 올라가면, 사전 점검이 없는 그 커밋의 릴리스 워크플로가 등록해 둔 비밀 값으로 돈다.
  그래서 버전 태그를 만들 수 있는 사람을 제한하고(필수 2), 원본의 태그를 올리지 않는다(7절).
  그 점검을 통과한 잘못된 릴리스는 최신 버전 안내를 갱신하지 않는 한 기존 사용자에게 알려지지 않는다. 올라간 파일과 태그를 지워서 되돌린다.
- 쓰기 권한자가 늘어나면, 비밀 값을 GitHub의 환경으로 옮겨 승인 단계를 두는 방식을 다시 검토한다.

### 비밀 값을 등록하는 방법

값이 명령 기록에 남지 않게 넣는다. 한 줄의 글자는 명령을 실행한 뒤 나오는 입력 칸에 붙여 넣고, 파일은 base64로 바꿔서 바로 넘긴다.

```bash
# 한 줄의 글자: 실행하면 값을 붙여 넣는 칸이 나온다
gh secret set MM_DESKTOP_MSI_INSTALLER_AZURE_CLIENT_ID

# 파일(인증서, 프로파일)을 base64로 바꿔서
base64 -w0 <파일> | gh secret set MM_DESKTOP_MAC_INSTALLER_CSC_LINK
```

macOS에서는 `base64 -w0 <파일>` 대신 `base64 -i <파일> | tr -d '\n'`을 쓴다. 웹 화면(Settings → Secrets and variables → Actions → New repository secret)에서 넣어도 된다.
워크플로는 이 문서에 적힌 이름의 값만 읽는다. 다른 이름으로 등록한 값은 쓰이지 않는다.

## 4. Apple: macOS 서명과 공증

Apple Developer Program에 회사 계정으로 가입되어 있어야 한다. 인증서는 팀에 속하고, 프로파일은 앱 식별자 `com.okrbest.otalk.Desktop`에 속한다.

1. **팀 식별자 확인**: Apple 개발자 사이트의 Membership details에 있는 Team ID(글자와 숫자 10자)를 적어 둔다.
2. **앱 식별자 등록**: Certificates, Identifiers & Profiles → Identifiers에서 `com.okrbest.otalk.Desktop`을 등록한다(대문자 `D`까지 같아야 한다). 앱이 쓰는 기능(통신 알림)을 켠다.
3. **인증서 만들기**: 직접 배포용으로 "Developer ID Application" 인증서를 만든다. 키체인에서 개인 키와 함께 `.p12`로 내보내고 암호를 정한다.
4. **프로파일 만들기**: Profiles에서 Developer ID 유형의 프로파일을 위의 앱 식별자로 만들어 내려받는다.
5. **API 키 만들기**: App Store Connect의 Users and Access → Integrations에서 API 키를 만든다. 키 ID, 발급자 ID, `.p8` 파일이 생긴다. `.p8`은 한 번만 내려받을 수 있다. 공증과 스토어 올리기에 같은 키를 쓴다.

| 값 | 놓는 자리(저장소의 비밀 값) |
|---|---|
| `.p12`(base64) | `MM_DESKTOP_MAC_INSTALLER_CSC_LINK` |
| `.p12`의 암호 | `MM_DESKTOP_MAC_INSTALLER_CSC_KEY_PASSWORD` |
| 프로파일(base64) | `MM_DESKTOP_MAC_INSTALLER_DMG_PROFILE` |
| 키 ID | `MM_DESKTOP_MAC_APP_STORE_MACOS_API_KEY_ID` |
| 발급자 ID | `MM_DESKTOP_MAC_APP_STORE_MACOS_API_ISSUER_ID` |
| `.p8`의 내용 | `MM_DESKTOP_MAC_APP_STORE_MACOS_API_KEY` |
| 팀 식별자 | 브랜드 정의([알려 줄 값](#알려-줄-값)) |

`.p8`의 내용을 어떤 모양으로 넣어야 하는지(줄바꿈을 그대로 둘지, `\n` 두 글자로 바꿀지)는 첫 시험판에서 확인한다. 확인한 형식은 릴리스 절차 문서에 적는다.

## 5. AWS: 배포 저장소

설치 파일을 담는 저장소(S3 버킷)와, 사용자가 파일을 받는 공개 주소 `https://releases.okrbest.com/desktop`을 준비한다. 할 일은 다섯 가지다.

1. **배포 저장소를 만든다.** 버킷을 하나 만들고 버전 관리를 켠다. 버전 관리를 켜 두면 잘못 덮어쓴 파일을 되돌릴 수 있다. 파일은 버킷의 `desktop/` 아래에 올라간다.
2. **공개 주소를 연결한다.** CloudFront 배포를 만들어 그 버킷을 원본으로 두고, `releases.okrbest.com`을 대체 도메인으로 연결한다(인증서와 DNS 레코드가 필요하다). 공개 주소는 읽기만 허용한다.
3. **GitHub의 신원을 받는 공급자를 등록한다.** IAM의 Identity providers에 `token.actions.githubusercontent.com`(OpenID Connect)을 더한다. 대상(Audience)은 `sts.amazonaws.com`이다.
4. **역할을 만든다.** 워크플로는 키 없이 GitHub의 신원으로 역할을 받는다(OIDC). 역할의 신뢰 정책에서 이 저장소의 `master` 브랜치와 `v`로 시작하는 태그에서 시작한 실행만 허용한다.

   ```json
   {
     "Effect": "Allow",
     "Principal": {"Federated": "arn:aws:iam::<계정 번호>:oidc-provider/token.actions.githubusercontent.com"},
     "Action": "sts:AssumeRoleWithWebIdentity",
     "Condition": {
       "StringEquals": {
         "token.actions.githubusercontent.com:aud": "sts.amazonaws.com"
       },
       "StringLike": {
         "token.actions.githubusercontent.com:sub": [
           "repo:okrbest/okrbest-desktop:ref:refs/heads/master",
           "repo:okrbest/okrbest-desktop:ref:refs/tags/v*"
         ]
       }
     }
   }
   ```

   조건의 형식은 GitHub의 문서에 있는 것이다. 브랜치에서 시작한 실행은 `repo:<조직>/<저장소>:ref:refs/heads/<브랜치>`, 태그는 `...:ref:refs/tags/<태그>`, PR은 `...:pull_request`로 들어온다.
   이 저장소는 2026-07-15 이전에 만들어져서 이 형식을 쓴다. 저장소의 이름을 바꾸거나 소유자를 옮기면 ID가 들어간 새 형식으로 바뀌므로 그때 이 조건도 고친다.
   최신 버전 안내를 갱신하는 워크플로는 `master`에서 실행하고 입력값으로 릴리스 브랜치를 준다. 릴리스 브랜치에서 직접 실행하면 역할을 받지 못한다.

5. **역할에 권한을 준다.** 배포 저장소의 `desktop/` 아래에 파일을 올리는 권한(`s3:PutObject`)과 목록을 보는 권한(`s3:ListBucket`)이 필요하다. 목록은 같은 버전을 다시 올리지 않으려고 본다.

| 값 | 놓는 자리(저장소의 비밀 값) | 형식 |
|---|---|---|
| 역할의 ARN | `MM_DESKTOP_RELEASE_AWS_ROLE_TO_ASSUME` | `arn:aws:iam::<계정 번호>:role/<역할 이름>` |
| 배포 저장소의 자리 | `MM_DESKTOP_RELEASE_BUCKET` | `<버킷 이름>/desktop/`. 반드시 `/`로 끝난다 |

배포 주소의 구조는 [배포 주소의 계약](../specs/003-otalk-distribution/contracts/distribution-layout.md)에 있다. 워크플로는 AWS의 지역을 `us-east-1`로 적어 두었다. 버킷이 다른 지역에 있어도 올리기가 되는지는 첫 시험판에서 확인한다.

## 6. O'talk 서버: 알림 채널

릴리스가 시작할 때와 끝날 때 O'talk 서버의 채널에 글이 온다. 원본의 알림 도구가 O'talk 서버의 수신 웹훅과 같은 형식을 쓰므로 도구를 바꾸지 않는다.

1. O'talk 서버에서 알림을 받을 채널을 정한다(릴리스용 하나. 나이틀리용은 9절에서, 종단 테스트용 세 개는 10절에서).
2. 통합(Integrations) → 수신 웹훅(Incoming Webhooks)에서 그 채널의 웹훅을 만들고 주소를 복사한다.
3. 저장소 수준의 비밀 값 `MM_DESKTOP_RELEASE_WEBHOOK_URL`로 등록한다.

웹훅 주소를 아는 사람은 그 채널에 글을 쓸 수 있다. 비밀 값으로 다룬다.

## 7. 확인과 첫 시험판

이 절은 구현이 `master`에 반영된 뒤에 한다.

1. [알려 줄 값](#알려-줄-값)을 전달한다. 값이 브랜드 정의에 들어간 커밋이 반영되어야 한다.
2. 준비물을 점검한다. 값이 아니라 이름과 설정만 읽는다.

   ```bash
   node brand/src/ci/checkRepoSettings.js
   ```

3. 릴리스 브랜치를 만들고 첫 시험판 태그를 올린다. 절차는 [검증 절차](../specs/003-otalk-distribution/quickstart.md)의 4절에 있다.
4. 태그를 올리면 바로 실행이 시작된다. 시험판 태그는 실행 두 개(직접 배포용과 스토어용)를 시작한다. 8절을 마치기 전에는 스토어용 실행이 사전 점검에서 멈추며, 이것은 정상이다.
5. 끝나면 초안 릴리스를 확인하고 게시한 뒤, 최신 버전 안내를 갱신한다. 이때 기존 사용자에게 알림이 간다.

원본과 같은 버전 번호를 쓰므로 태그의 이름이 원본과 같아진다. 원본의 태그가 origin에 올라가면 원본의 릴리스 워크플로가 이 저장소의 비밀 값으로 돈다.
로컬 저장소가 원본의 태그를 받지 않게 설정하고, 이미 받아 둔 원본의 태그를 지운다. 자세한 절차는 [릴리스 절차와 자동화 운영](otalk-release-runbook.md)의 "원본의 태그"에 있다.

```bash
git config remote.upstream.tagOpt --no-tags
git tag -l 'v*' | xargs -r git tag -d
git fetch origin --tags
```

## 8. Mac App Store

1. **인증서**: 스토어용 인증서 두 개가 필요하다. 앱을 서명하는 것(Apple Distribution 또는 Mac App Distribution)과 설치 파일을 서명하는 것(Mac Installer Distribution)이다. 둘을 개인 키와 함께 하나의 `.p12`로 내보낸다.
2. **프로파일**: Mac App Store 유형의 프로파일을 4절의 앱 식별자로 만든다.
3. **앱 등록**: App Store Connect의 Apps에서 새 앱을 만든다. 플랫폼은 macOS, 번들 ID는 `com.okrbest.otalk.Desktop`이다. 등록하면 앱의 번호(Apple ID)가 생긴다.

| 값 | 놓는 자리 |
|---|---|
| 스토어용 `.p12`(base64) | 비밀 값 `MM_DESKTOP_MAC_APP_STORE_CSC_LINK` |
| 그 암호 | `MM_DESKTOP_MAC_APP_STORE_CSC_KEY_PASSWORD` |
| 스토어용 프로파일(base64) | `MM_DESKTOP_MAC_APP_STORE_MAS_PROFILE` |
| 앱의 번호 | 브랜드 정의([알려 줄 값](#알려-줄-값)) |

심사에 내고 통과하는 일은 App Store Connect에서 담당자가 한다. 자동화는 빌드를 올려서 심사에 낼 수 있는 상태로 만드는 데까지 한다.

## 9. 나이틀리

나이틀리는 일요일부터 금요일까지 날마다 `master`의 개발 중인 판을 서명해서 올린다. 배포 저장소의 나이틀리 폴더와 시험용 저장소 두 곳에 올리고, 스토어용 빌드를 시험 배포(TestFlight)로 올린다.
그래서 2절, 4절, 5절, 8절의 값이 모두 있어야 한다.

1. **시험용 저장소**: 시험용 빌드를 담을 버킷을 정한다. 누구에게 공개할지는 버킷의 정책으로 정한다. 그 버킷에만 올릴 수 있는 사용자를 만들고 키를 만든다.
2. **알림 채널**: 나이틀리의 내려받기 링크를 받을 채널의 수신 웹훅을 만든다.

| 값 | 놓는 자리 |
|---|---|
| 키 ID | 비밀 값 `MM_DESKTOP_DAILY_AWS_ACCESS_KEY_ID` |
| 키의 비밀 | 비밀 값 `MM_DESKTOP_DAILY_AWS_SECRET_ACCESS_KEY` |
| 버킷의 이름 | 저장소 변수 `OTALK_DAILY_BUILDS_BUCKET` |
| 웹훅 주소 | 저장소 수준의 비밀 값 `MM_DESKTOP_NIGHTLY_WEBHOOK_URL` |

3. 준비가 끝나면 나이틀리를 켜고 손으로 한 번 실행해서 확인한다.

   ```bash
   gh workflow enable nightly-builds.yaml
   gh workflow run nightly-builds.yaml
   ```

## 10. 종단 테스트와 호환성 시험

종단 테스트는 앱을 실제로 실행해서 실제 서버에 접속하고 동작을 확인하는 자동 테스트다. 원본과 같은 절차로 돌린다.

```text
PR에 라벨 → 봇이 시험 서버 세 대를 만든다 → 봇이 워크플로를 호출한다
→ 세 운영체제에서 테스트 실행 → 결과를 결과 수집 서비스에 올린다 → 그 보고서로 PR의 상태를 정한다
```

원본에서는 봇과 서버를 만드는 체계, 결과 수집 서비스를 Mattermost가 운영한다. O'talk에서는 이 세 가지를 OKR Best가 운영해야 한다.
준비할 것이 많아서 [종단 테스트 인프라 준비 안내](otalk-e2e-infra-setup.md)에 따로 적었다. 여기에는 요약만 둔다.

| 준비할 것 | 내용 | 단계 |
|---|---|---|
| 결과 수집 서비스 | Mattermost의 공개 저장소를 조직에 복제해서 올리기 액션의 주소를 바꾸고, 서버(컨테이너 하나, PostgreSQL, S3)를 세운다 | 1 |
| GitHub의 설정 | 라벨 세 개, 비밀 값 여섯 개(시험 계정 둘, AI의 키, 알림 웹훅 셋) | 1 |
| 서버를 만드는 체계 | Kubernetes 클러스터(EKS)와 프로비저너, 공유 데이터베이스, 시험 서버의 도메인, O'talk 서버의 이미지 | 2 |
| 봇 | Mattermost의 공개 저장소를 복제해서 서버의 이미지를 지정하고, 서버를 세워 이 저장소의 웹훅을 연결한다 | 2 |

알아 둘 점:

- **AWS와 Kubernetes를 다뤄 본 사람이 맡아야 한다.** 2단계는 클러스터와 데이터베이스를 세워서 계속 운영하는 일이고, 달마다 고정 비용이 든다.
- **두 단계로 나눌 수 있다.** 1단계만 끝나도 이미 있는 시험 서버의 주소를 넣어 원본의 워크플로를 손으로 실행할 수 있다. 2단계가 끝나면 원본과 같이 PR과 `master`, 시험판 태그에서 자동으로 돈다.
- **릴리스는 이 준비를 기다리지 않는다.** 그동안 종단 테스트의 워크플로는 꺼 둔다.
- **이 저장소의 브랜치에서 온 PR에서만 돈다.** 봇은 포크에서 온 PR에 서버를 만들지 않는다.
- 원본의 테스트는 Mattermost 서버를 기준으로 쓰였으므로 O'talk 서버에서 실패하는 테스트가 있을 수 있다. 실패한 테스트는 서버의 차이 때문인지 앱의 문제인지 나눠서 기록하고, 테스트를 고치는 일은 이 작업의 범위 밖이다.

먼저 정해서 알려 주면 좋은 것은 결과 수집 서비스의 공개 주소다. 주소만 정해져도 이 저장소의 연결 작업을 시작할 수 있다.

## 11. 보조 자동화

원본에는 PR과 릴리스를 돕는 자동화가 세 가지 있다. 원본의 절차대로 켠다.

| 자동화 | 하는 일 | 준비할 것 |
|---|---|---|
| PR의 테스트 분석 | PR이 열리거나 바뀌면 AI가 테스트가 충분한지 분석해서 댓글과 커밋 상태 `Tests/analysis`를 남긴다 | 11-1, 11-2 |
| 문서 영향 검토 | PR마다 AI가 사용자 문서를 고쳐야 하는지 검토해서 댓글을 남기고 `Docs/Needed` 라벨을 붙인다 | 11-1, 11-3 |
| 취약점 검사 | 릴리스를 게시하면 앱에 든 구성 요소의 목록 파일을 만들어 그 릴리스에 붙인다 | 11-4 |

### 11-1. AI의 키와 Claude GitHub 앱

PR의 테스트 분석과 문서 영향 검토, 그리고 10절의 종단 테스트가 실패를 분류할 때 같은 키를 쓴다.

1. **키를 만든다.** Anthropic Console에 회사 계정으로 들어가 API 키를 만든다. PR마다 사용료가 나가므로 Console에서 지출 한도를 정해 둔다.
2. **Claude GitHub 앱을 이 저장소에 설치한다.** 주소는 `https://github.com/apps/claude`다. 조직의 소유자나 저장소의 관리자가 설치하고, 대상은 이 저장소 하나로 고른다.
   AI 액션의 준비 문서가 첫 단계로 요구하는 것이다. AI가 PR에 댓글을 쓸 때 이 앱의 인증을 쓴다.
3. **키를 등록한다.** 저장소 수준의 비밀 값 `ANTHROPIC_API_KEY`로 등록한다.

**순서에 주의한다.** 이 키는 세 자동화가 함께 읽는다. 문서 영향 검토의 대상을 O'talk의 문서 저장소로 바꾸는 변경이 반영되기 전에는 `docs-impact-review.yml`을 꺼 둔 채로 둔다(1절). 켜져 있으면 Mattermost의 문서를 대상으로 검토가 돈다.

### 11-2. PR의 테스트 분석

1. 저장소 변수 `PR_TEST_ANALYSIS_DRY_RUN`을 `true`로 만든다(Settings → Secrets and variables → Actions → Variables). 원본이 둔 시험 운영용 설정이다. 이 값이 `true`이면 분석의 결과를 실행 요약에만 적고 커밋 상태는 언제나 성공으로 둔다.
2. 워크플로의 저장소 이름을 바꾸는 변경이 반영된 뒤에 켠다.

   ```bash
   gh workflow enable pr-test-analysis.yml
   gh workflow enable pr-test-analysis-override.yml
   ```

3. PR 몇 개에서 실행 요약의 판정을 읽어 본다. 판정을 믿을 만하면 변수를 지운다. 그 뒤로는 테스트가 부족하다고 판정된 PR의 검사가 실패로 표시되고 PR에 댓글이 달린다.
4. **재정의 명령을 쓰려면 토큰을 등록한다.** 판정이 틀렸을 때 PR에 `/test-analysis-override <이유>`라고 댓글을 달면 상태를 바꿀 수 있다. 조직의 구성원과 협력자만 쓸 수 있다.
   이 명령은 비밀 값 `GH_TOKEN`의 토큰을 쓴다. 이 저장소 하나에만 쓸 수 있는 세분화된 개인 토큰을 만들어 등록한다. 필요한 권한은 Commit statuses의 쓰기, Pull requests의 읽기, Issues의 쓰기다(첫 실행에서 확인한다).
   등록하지 않으면 분석은 돌고 재정의 명령만 실패한다.

채널 알림은 쓰지 않는다. 알림의 아이콘이 Mattermost의 것으로 고정되어 있어서다. 결과는 PR의 댓글과 커밋 상태로 본다.

### 11-3. 문서 영향 검토

이 자동화는 PR마다 문서 저장소를 받아 와서 "이 변경 때문에 사용자 문서를 고쳐야 하는가"를 AI에 묻는다. 원본은 Mattermost의 문서 저장소를 받아 온다. O'talk에서는 O'talk의 문서 저장소를 받아 와야 결과가 쓸모 있다.

1. **문서 저장소를 확정한다.** O'talk의 사용자 문서의 정본이 어느 저장소인지 정해서 알려 준다. 조직의 공개 저장소 `okrbest/okrbest-docs`가 후보다.
   함께 알려 줄 것은 기본 브랜치의 이름과, 문서가 어느 폴더에 어떤 내용으로 나뉘어 있는지다(관리자용, 사용자용, 배포 안내 등). 이 내용으로 워크플로가 받아 오는 폴더와 AI에 주는 설명을 바꾼다.
   문서 저장소가 비공개이면 워크플로가 받아 올 수 있도록 토큰이 하나 더 필요하다. 공개 저장소이면 필요 없다.
2. **라벨을 만든다.** Issues → Labels에서 `Docs/Needed`를 만든다.
3. 대상을 바꾸는 변경이 반영된 뒤에 켠다.

   ```bash
   gh workflow enable docs-impact-review.yml
   ```

문서 저장소가 정해지지 않는 동안에는 이 자동화만 꺼 둔 채로 두고, 나머지 둘은 먼저 켤 수 있다.

### 11-4. 취약점 검사(Snyk)

릴리스를 게시하면 `snyk sbom` 명령으로 구성 요소의 목록(CycloneDX 형식)을 만들어 그 릴리스에 `sbom-okrbest-desktop-<태그>.json`으로 붙인다.

1. **Snyk의 계정과 요금제를 확인한다.** Snyk의 문서는 `snyk sbom` 명령을 Enterprise 요금제에서만 쓸 수 있다고 적고 있다. 계약하기 전에 Snyk에 확인한다.
2. **토큰을 만든다.** Snyk에서 자동화용 토큰(서비스 계정의 토큰)을 만든다.
3. **등록하고 켠다.** 저장소 수준의 비밀 값 `SNYK_TOKEN`으로 등록한 뒤 켠다.

   ```bash
   gh workflow enable snyk-sbom.yml
   ```

4. 이미 게시한 릴리스에는 손으로 실행한다.

   ```bash
   gh workflow run snyk-sbom.yml -f tag_name=<태그>
   ```

Snyk을 계약하지 않으면 이 자동화는 꺼 둔 채로 둔다. 릴리스에는 영향이 없다.

## 12. 선택 항목

| 항목 | 준비할 것 | 켜는 방법 |
|---|---|---|
| 릴리스 스크립트를 GitHub에서 실행 | 이 저장소의 Contents 쓰기 권한만 가진 세분화된 개인 토큰을 `MATTERMOST_BUILD_GH_TOKEN`으로 저장소의 비밀 값에 등록한다. 저장소 변수 `UNIFIED_CI_USERNAME`, `UNIFIED_CI_EMAIL`에 버전 커밋의 작성자를 넣는다 | 없어도 된다. 로컬에서 `scripts/release.sh`를 실행하고 브랜치와 태그를 올리면 된다. 이 토큰은 태그 규칙의 우회 권한이 있는 사람의 것이어야 태그를 올릴 수 있다. 그리고 등록하면 쓰기 권한을 가진 사람은 누구나 이 워크플로로 버전 태그를 만들어 릴리스를 시작할 수 있다. 태그를 관리자만 만들게 하려면 등록하지 않는다 |
| PR의 서명된 시험 빌드 | 따로 준비할 것이 없다. 2절과 4절의 값을 읽는다 | 이 저장소의 브랜치에서 온 PR에 `Build Apps for PR` 라벨을 붙인다. PR의 코드가 회사의 이름으로 서명되므로 코드를 확인한 뒤에 붙인다. 외부에서 온 PR에는 값이 전달되지 않는다 |

## 갱신해야 하는 것

| 대상 | 주기 | 만료되면 |
|---|---|---|
| Azure 앱 등록의 클라이언트 비밀 | 만들 때 정한 만료일 | Windows의 서명이 실패한다 |
| 스토어용 인증서와 프로파일 | 1년 | 스토어용 빌드가 실패한다 |
| Developer ID Application 인증서 | 5년 | macOS의 서명이 실패한다 |
| App Store Connect의 API 키 | 키를 바꿀 때 | 공증과 스토어 올리기가 실패한다 |
| 개인 토큰(선택) | 만들 때 정한 만료일 | 릴리스 스크립트의 GitHub 실행만 실패한다 |
| 시험용 저장소의 키 | 회사의 교체 주기 | 나이틀리의 올리기가 실패한다 |
| Anthropic의 키 | 회사의 교체 주기 | PR의 테스트 분석과 문서 영향 검토가 건너뛰고, 종단 테스트의 실패 분류가 돌지 않는다 |
| 재정의 명령의 토큰(`GH_TOKEN`) | 만들 때 정한 만료일 | 재정의 명령만 실패한다 |
| Snyk의 토큰 | Snyk의 토큰을 바꿀 때 | 취약점 검사가 실패한다. 릴리스에는 영향이 없다 |
| 종단 테스트의 인프라(봇의 토큰, 시험 계정의 암호, 복제본) | [종단 테스트 인프라 준비 안내](otalk-e2e-infra-setup.md)의 "운영하면서 챙길 것" | 종단 테스트가 시작되지 않거나 실패한다 |

만료일을 달력에 적어 둔다. 릴리스는 시작할 때 준비물을 점검하고, 빠진 것이 있으면 이름을 알리며 멈춘다.

## 알려 줄 값

아래의 값은 비밀이 아니다. 서명된 파일이나 스토어의 주소에 그대로 보인다. 준비되는 대로 알려 주면 브랜드 정의(`brand/brand.json`)에 넣는다.

| 값 | 어디서 보나 | 예시의 모양 |
|---|---|---|
| Azure 서명 계정의 이름 | Azure 포털의 Artifact Signing 계정 | 영문 이름 |
| 인증서 프로파일의 이름 | 그 계정의 Certificate profiles | 영문 이름 |
| 서비스 주소 | 계정의 개요(Account URI) | `https://<지역>.codesigning.azure.net` |
| 게시자 이름 | 인증서 프로파일의 주체(Subject) | `CN=..., O=..., L=..., S=..., C=KR` |
| Apple의 팀 식별자 | 개발자 사이트의 Membership details | 글자와 숫자 10자 |
| 스토어의 앱 번호 | App Store Connect의 App Information | 숫자 |
| 결과 수집 서비스의 공개 주소 | 10절에서 정한다 | `https://<호스트>` |
| 복제한 결과 수집 서비스 저장소의 이름과 커밋 | [종단 테스트 인프라 준비 안내](otalk-e2e-infra-setup.md)의 A-2 | `<조직>/<저장소>`와 40자의 커밋 해시 |
| O'talk의 문서 저장소와 폴더의 구성 | 11-3에서 확정한다 | `<조직>/<저장소>`, 기본 브랜치, 폴더별 내용 |

**비밀 값(클라이언트 비밀, 인증서, 암호, 키, 토큰, 웹훅 주소, 계정의 암호)은 알려 주지 않고 GitHub에 직접 등록한다.**
