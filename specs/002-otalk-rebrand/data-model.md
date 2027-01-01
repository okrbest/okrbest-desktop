# Data Model: O'talk 리브랜딩 (단계 1)

이 기능에는 사용자 데이터가 없다. 여기서 정하는 것은 브랜드 값을 담는 파일들의 구조와 서로의 관계, 지켜야 할 규칙이다.
근거가 된 결정은 [research.md](research.md)에 있다.

## 1. 브랜드 정의 (`brand/brand.json`)

모든 브랜드 값의 유일한 출처다(FR-020). 다른 파일은 이 값을 읽기만 한다.

| 필드 | 값 | 쓰이는 곳 | 규칙 |
|---|---|---|---|
| `displayName` | `O'talk` | 실행 중의 `app.name`, macOS 표시 이름, Linux desktop 항목의 이름, Windows 바로 가기 이름, HTML 제목, 문구의 제품명 | 사람이 읽는 이름이다. 경로에 쓰지 않는다 |
| `fileName` | `Otalk` | 패키징의 제품명. 실행 파일(Windows, macOS), 설치 폴더, 사용자 데이터 폴더의 이름이 여기서 나온다. 자동 실행 항목의 이름은 실행 파일의 이름을 따라가므로 Windows와 macOS에서는 이 값이고 Linux에서는 `appId`다 | `^[-_+0-9a-zA-Z .]+$`를 만족해야 한다. MSI가 이 조건일 때만 설치 폴더 이름으로 쓴다 |
| `packageName` | `otalk-desktop` | 산출물 파일 이름, deb·rpm 패키지 이름, 업데이트 파일 이름의 접두사 | 소문자와 숫자, 하이픈만 쓴다 |
| `appId` | `com.okrbest.otalk.Desktop` | macOS bundle ID와 MDM 도메인, Windows AppUserModelID, Linux 앱 ID·실행 파일 이름·`desktopName`, Flatpak 앱 ID | 역방향 도메인 형식이다. 소문자 `.desktop`으로 끝나지 않는다(Flathub가 받지 않고 Electron이 떼어 낸다). 모바일 앱의 `com.okrbest.otalk`과 다르다. 첫 배포 뒤에는 바꾸지 않는다 |
| `description` | `O'talk Desktop` | 패키지 설명 | |
| `company.name` | `OKR Best Inc` | 저작권 표기, 설치 프로그램의 제조사, 패키지 작성자 | |
| `company.email` | `team@okr.best` | deb·rpm의 관리자 연락처 | 패키징 설정에는 `{name, email}` 객체로 넘긴다. 문자열로 넘기면 제조사가 비고 deb·rpm 빌드가 실패한다 |
| `homepage` | `https://okr.best` | 패키지 홈페이지 | |
| `repository` | `https://github.com/okrbest/okrbest-desktop` | 패키지 저장소 | |
| `protocol.name` | `O'talk` | 운영체제에 보이는 프로토콜 이름 | |
| `protocol.schemes` | `["otalk", "mattermost"]` | 운영체제에 등록하는 스킴 | `retained.schemes`의 값을 모두 포함해야 한다 |
| `windows.policyRegistryPath` | `SOFTWARE\Policies\Otalk` | 관리자 정책을 읽는 레지스트리 경로 | `Mattermost`가 들어가면 안 된다(FR-009) |
| `windows.msiUpgradeCode` | 구현할 때 한 번 만드는 GUID | Windows 설치 프로그램 | 원본의 값(`{8523DAF0-…}`)과 달라야 한다. 첫 배포 뒤에는 바꾸지 않는다 |
| `linux.startupWMClass` | 패키징한 앱에서 잰 `WM_CLASS` 값 | desktop 항목 | 재기 전의 초기값은 `appId`다 |
| `mac.usageDescriptions` | 권한 안내문 3개 | macOS의 권한 요청 창 | 제품을 가리키는 말은 표시 이름을 쓴다 |
| `urls.help`, `urls.reportProblem`, `urls.upgrade`, `urls.changelog`, `urls.linuxUpdate`, `urls.linuxRelease` | `https://okr.best` | 도움말 메뉴와 안내 링크 | Mattermost 소유의 호스트면 안 된다(FR-017) |
| `urls.onlineCheck` | `https://team.okrbest.com/api/v4/system/ping` | 진단의 인터넷 연결 확인 | 응답이 JSON이고 `status`가 `OK`여야 한다 |
| `urls.academy`, `urls.updateFeed`, `urls.macAppStoreUpdate`, `urls.windowsStoreUpdate` | 빈 문자열 | Academy 메뉴와 업데이트 | 비어 있으면 해당 메뉴와 동작이 나오지 않는다 |
| `features.updateNotifications` | `false` | 업데이트 확인과 업데이트 메뉴 | 단계 2에서 주소와 함께 켠다 |
| `server.defaultSiteNames` | `["Mattermost", "O'talk"]` | 서버의 사이트 이름이 기본값인지 판별 | |
| `messages.productToken` | `Mattermost` | 번역문에서 찾아 바꿀 말 | |
| `messages.keys` | 제품명이 직접 적힌 키 12개 | 브랜드 문구 처리의 허용 목록 | 목록에 없는 키는 건드리지 않는다(FR-015) |
| `retained.*` | 아래 3절 | 유지 항목 테스트의 기준값 | 값을 바꾸면 테스트가 실패해야 한다(FR-013) |

파생 값은 정의에 따로 적지 않는다. AppUserModelID와 Linux의 실행 파일 이름은 `appId`를 그대로 쓴다.
패키징된 `package.json`의 `desktopName`은 `appId`에 `.desktop`을 붙인 값이다. Electron이 끝의 `.desktop`을 떼어 창의 클래스를 만들기 때문이다(research R10).

### 값의 사본 (`src/common/brandValues.ts`)

`src/`의 파일이 값을 읽는 통로다(research R13). `brand/tools/sync-brand-values.mjs`가 `brand/brand.json`에서 만든다.

| 규칙 | 내용 |
|---|---|
| 내용 | `brand/brand.json`과 필드와 값이 모두 같다. 다르면 사본 일치 테스트가 실패한다 |
| 고치는 방법 | 손으로 고치지 않는다. `brand.json`을 고친 뒤 스크립트를 다시 실행한다 |
| 읽는 쪽 | `src/`의 연결 지점만 읽는다. `brand/src/`의 코드와 빌드 설정은 `brand.json`을 직접 읽는다 |
| 가져올 수 있는 것 | 다른 파일을 가져오지 않는다. `buildConfig.ts`의 단독 컴파일에 함께 들어가기 때문이다 |

## 2. 브랜드 문구 (`brand/messages/<로캘>.json`)

치환만으로 문법이 맞지 않는 문구를 통째로 바꿀 때 쓴다. 파일이 없는 로캘은 치환만 적용한다.

| 필드 | 내용 | 규칙 |
|---|---|---|
| 키 | 메시지 ID | `messages.keys`에 있는 키만 쓸 수 있다 |
| 값 | 그 로캘의 문구 | 제품명은 `{appName}`이 아니라 표시 이름을 직접 적는다. `Mattermost`가 들어가면 안 된다 |

두는 파일은 둘이다. `en.json`의 항목은 `renderer.components.developerModeIndicator.tooltip`이고(관사 때문이다), `ko.json`의 항목은 `renderer.components.welcomeScreen.slides.welcome.subtitle`이다(조사 때문이다).

문구가 정해지는 순서는 다음과 같다.

```text
카탈로그의 번역문 → (허용 목록의 키면) 제품명 치환 → (brand/messages에 있으면) 통째로 교체
카탈로그에 키가 없음 → (허용 목록의 키면) 영어 문구를 같은 순서로 처리해서 채움
```

## 3. 유지 항목 (`brand/brand.json`의 `retained`)

서버와의 약속이다. 값을 적어 두고 테스트가 실제 코드의 값과 비교한다. 상세한 근거는 [contracts/server-contracts.md](contracts/server-contracts.md)에 있다.

| 필드 | 값 |
|---|---|
| `userAgentToken` | `Mattermost` |
| `schemes` | `["mattermost"]` |
| `devScheme` | `mattermost-dev` |
| `cookies` | `["MMUSERID", "MMCSRF", "MMAUTHTOKEN"]` |
| `headers` | `["X-Mattermost-Preauth-Secret"]` |
| `pluginIds` | `["com.mattermost.calls", "com.mattermost.calls_v2", "com.mattermost.nps", "com.mattermost.plugin-channel-export"]` |
| `apiPackage` | `@mattermost/desktop-api` |
| `internalProtocol` | `mattermost-desktop` |

## 4. 아이콘 원본과 생성 결과 (`brand/assets/`)

| 파일 | 내용 | 규칙 |
|---|---|---|
| `source/mark.svg` | Figma node `602:1217`에서 받은 마크 벡터 | 손으로 고치지 않는다 |
| `source/app-icon.png` | Figma node `19:13839`에서 받은 전체 아이콘 | |
| `source/SOURCE.md` | 파일 키, node, 받은 날짜, 배경색 `#0866FF`, 받을 때 쓴 설정 | 원본을 다시 받으면 함께 고친다 |
| `manifest.json` | 생성하는 파일의 목록. 파일마다 경로, 크기, 만드는 규칙(전체 아이콘, 단색 마크, 배지 변형, macOS용 형태)을 적는다. 손으로 쓴 파일(`linux/create_desktop_file.sh`, `linux/README.md`)은 `static` 규칙으로 적는다 | 생성 스크립트와 자산 목록 점검이 같은 목록을 쓴다 |
| 그 밖의 파일 | `src/assets`와 같은 경로 구조의 생성 결과 | 스크립트가 만든다. 같은 원본으로 다시 만들면 바이트 단위로 같아야 한다(FR-005) |

`manifest.json`의 항목과 `src/assets`의 관계는 다음과 같다.

- `src/assets`의 브랜드 대상 파일(아이콘 묶음, `thumbnails/mattermost.svg`, `linux/create_desktop_file.sh`, `linux/README.md`)마다 `brand/assets`에 같은 경로의 파일이 있어야 한다.
- 브랜드와 무관한 파일(`fonts/`, `sounds/`, 나머지 `thumbnails/`, `linux/ICONS.md`)은 제외 목록에 이유와 함께 둔다.
- 원본이 `src/assets`에 파일을 추가했는데 두 목록 어디에도 없으면 자산 목록 점검이 실패한다.

## 5. 연결 지점 목록 (`brand/connection-points.json`)

포크가 고친 원본 소유 파일의 목록이다. 세 문서가 이 목록과 같아야 한다. 브랜드 때문에 고친 파일과 함께, 워크플로를 도입하면서 고친 `AGENTS.md`와 `.gitignore`도 넣는다. 원본과 실제로 다른 원본 파일 전부를 고지해야 하기 때문이다(FR-024).

| 필드 | 내용 | 규칙 |
|---|---|---|
| `file` | 저장소 기준 경로 | 원본 저장소에 있는 파일이어야 한다 |
| `summary` | 고친 내용의 요지 | 변경 고지 파일에 그대로 쓴다 |
| `marker` | 그 파일에 있어야 하는 문자열 | 연결이 실수로 사라졌는지 확인하는 데 쓴다. 예: `brand/brand.json`을 읽는 줄의 일부 |
| `kind` | `config`, `code`, `test`, `patch` 중 하나 | |

```text
brand/connection-points.json
   ├─ 같아야 함 → brand/UPSTREAM-CHANGES.md      (변경 고지 파일, 설치 패키지에 들어간다. FR-024)
   ├─ 같아야 함 → spec-docs/workflow.md의 "수정한 원본 소유 파일" 표   (FR-023)
   └─ 포함되어야 함 → .specify/workflow.env의 UPSTREAM_PROTECTED_PATHS   (FR-023)
```

## 6. 점검 허용 목록 (`brand/audit-allowlist.json`)

점검이 예외로 보는 항목이다. 항목마다 이유를 적어야 한다.

| 필드 | 내용 |
|---|---|
| `retainedProductNameInMessages` | 영어·한국어 문구에 의도해서 남기는 `Mattermost` 표기의 키와 이유. 처음에는 비어 있다 |
| `identifierLiteralExceptions` | 브랜드 값이 정의 밖에 직접 적혀도 되는 파일과 이유. 예: 정책 템플릿(`brand/policy/`는 점검 범위 밖이므로 해당 없음), 패치 파일에서 변수로 바꿀 수 없었던 값 |
| `assetExclusions` | 브랜드와 무관해서 대응 파일이 필요 없는 `src/assets`의 경로와 이유 |
| `unbrandedUpstreamFiles` | 원본의 이름이 남아 있지만 단계 1에서 고치지 않는 파일과 이유. 예: 릴리스 스크립트, 개발용 설정 스크립트, `mas` 설정 |

## 7. 정책 템플릿 (`brand/policy/`)

| 파일 | 내용 | 규칙 |
|---|---|---|
| `otalk.admx`, `en-US/otalk.adml` | Windows 그룹 정책 정의와 표시 문구 | 키는 `windows.policyRegistryPath`와 같아야 한다. 정책의 이름과 값의 형식은 원본 템플릿과 같게 둔다 |
| `mdm/example-managed-preferences.plist`, `mdm/README.md` | macOS 관리 설정의 예시 | 도메인은 `appId`다. 예시 서버 주소에 Mattermost 소유의 호스트를 쓰지 않는다 |
| `README.md` | 관리자용 안내 | |

원본의 `resources/windows/gpo/`와 `resources/mac/mdm/`는 고치지 않고, 패키징 설정이 `brand/policy`를 싣게 한다.

## 관계 요약

```text
brand/brand.json ──읽음──▶ brand/src/packaging/*.js ◀──감쌈── electron-builder.ts, webpack.config.*.js
        │         ──읽음──▶ brand/src/**                                    (bootstrap, 문구 처리, 점검)
        │                        ▲
        │                        └──가져옴── src/의 연결 지점 (로직이 필요할 때, 상대 경로 import)
        ├─ 사본 ──▶ src/common/brandValues.ts ◀──읽음── src/의 연결 지점 (값)
        ├─ messages.keys ──▶ brand/messages/*.json의 키를 제한
        └─ retained ──▶ 유지 항목 테스트의 기준값

brand/assets/manifest.json ──▶ 생성 스크립트(brand/tools), 자산 목록 점검
brand/connection-points.json ──▶ 변경 고지 파일, 운영 문서의 표, 보호 경로
```
