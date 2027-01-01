# O'talk 리브랜딩 전략

- 상태: 승인됨(2026-12-31, 프로젝트 담당자). 같은 날 계획 단계의 조사 결과로 6절, 7절, 15절을 고쳤고 담당자가 승인했다(17절).
  단계 1의 명세와 계획, 과제는 `specs/002-otalk-rebrand/`에 있다
- 작성일: 2026-12-31
- 작업 브랜치: `002-otalk-rebrand`
- 기준 커밋: `f4d1245a` (`master`, 원본 `79e97729` 위에 워크플로 도입 커밋 1개)
- 읽는 사람: 이 설계로 명세와 계획을 쓸 개발자와 코딩 에이전트

## 1. 목적

이 저장소는 `mattermost/desktop`을 포크한 데스크톱 앱이다. 제품명을 모바일 앱과 같은 **O'talk**으로 바꾸고,
Mattermost 공식 데스크톱 앱과 완전히 별개인 앱으로 배포한다. 회사명은 **OKR Best Inc**, 웹사이트는 `https://okr.best`다.

모바일 저장소(`okrbest-mobile`)는 같은 작업을 `specs/001-otalk-rebrand`(사용자에게 보이는 부분)와
`specs/002-otalk-self-distribution`(식별자·서명·배포)의 두 단계로 진행했다. 이 전략은 그 구분과 판단 기준을 따르되,
데스크톱(Electron)에서 달라지는 부분을 반영한다.

## 2. 목표와 범위

### 목표

- G1. 사용자가 보는 모든 표면(창 제목, 메뉴, 대화상자, 트레이, 알림, 설치 프로그램, 아이콘)이 O'talk으로 보인다.
- G2. O'talk과 Mattermost 공식 앱을 한 컴퓨터에 함께 설치해도 설치 위치, 사용자 데이터, 알림 식별이 서로 섞이지 않는다.
- G3. OKR Best 서버가 O'talk 데스크톱 앱을 지금과 같이 데스크톱 앱으로 인식하고, "앱에서 열기" 링크가 동작한다.
- G4. 원본 커밋을 계속 받아 올 때 리브랜딩 때문에 생기는 충돌이 적다.
- G5. O'talk 앱이 Mattermost 소유의 서비스로 요청을 보내지 않는다.

### 하지 않는 것

- 기존 설치본(Mattermost 공식 앱, 이전 OKRBEST 빌드)의 설정과 로그인 상태를 옮겨 오는 일. O'talk은 새 앱으로 설치한다.
- 클래스 이름·내부 프로토콜·npm 패키지 이름 같은 내부 식별자의 변경.
- `otalk://` 스킴으로의 전면 전환과 User-Agent 토큰 변경. 서버와 함께 바꿔야 하므로 뒤 단계로 둔다(8절).
- Mac App Store 배포. 필요해지면 별도 기능으로 다룬다.

### 피해야 할 결과

- 서버 웹앱이 O'talk을 데스크톱 앱으로 인식하지 못하게 되는 변경.
- O'talk을 설치했더니 Mattermost 공식 앱이 제거되거나 그 데이터가 바뀌는 일.
- 원본을 받을 때마다 충돌하는 대량 치환(소스 전체의 저작권 헤더, 전체 로캘 카탈로그).
- 오픈소스 고지의 삭제.
- 설치 경로나 실행 파일 이름에 아포스트로피가 들어가는 일.

## 3. 확인한 사실

### 모바일 저장소

| 항목 | 모바일의 결정 |
|---|---|
| 표시 이름 | `O'talk` (`app.json`의 `displayName`, Android `app_name`은 `O\'talk`으로 이스케이프) |
| 앱 식별자 | `com.okrbest.otalk` (Android `applicationId`, iOS bundle ID) |
| 회사·웹사이트 | OKR Best Inc, `https://okr.best` |
| 유지한 것 | 오픈소스 고지 문구 3개, NOTICE 링크, URL 스킴(`mattermost://`, `mmauth://`), 내부 이름 |
| 로캘 | 영어 원문만 고치고, 한국어는 포크가 따로 관리한다 |
| 기록 방식 | 바꾼 자산 목록(`asset-change-inventory.md`), 남긴 항목과 이유(`retained-mattermost.md`), 스킴 호환성 분석(`url-scheme-compatibility.md`), 식별자 전수 점검 |
| 자산 | 저장소에 PNG만 있다. 스토어 아이콘은 파란 배경에 흰색 동심원, 인앱 로고는 투명 배경에 파란 동심원이다 |

### Figma

- 파일: `OKR Best App Icon Template (Community)`, 파일 키 `aPhgeZ1wi6CU0b5cTUqJBG`
- 페이지 `App Icon Template`(node `4:23254`)에 심벌 `App Icon`(node `19:13839`, 512×512)이 하나 있다.
- 구성: 배경 사각형(node `5:26973`, 색 `#0866FF`), 마크 벡터(node `602:1217`, 380×380, 흰색 동심원), 숨긴 안내선.
- 이 도형은 모바일의 스토어 아이콘과 같다. 벡터 원본은 이 Figma 파일에만 있다.
- Figma MCP의 `download_assets`로 전체 PNG와 마크 SVG를 받을 수 있음을 확인했다.
- 없는 것: 단색 트레이·메뉴바 아이콘, 읽지 않음·멘션 배지 변형, macOS용 둥근 사각형 변형, 워드마크, DMG 배경.

### 데스크톱의 현재 코드 (기준 커밋)

- 화면 문구 375개 중 27개가 제품명을 `{appName}`으로 받고, 그 값은 `app.name`이다. 제품명이 문구에 직접 적힌 키는 12개다.
- 개발 실행(`electron dist/`)의 `app.name`은 `Electron`이다. 제품명은 패키징한 빌드에서만 `package.json`의 `productName`으로 들어간다.
- 자산은 빌드가 `src/assets`를 `dist/assets`로 복사한 것을 실행 중에 경로로 읽는다(`webpack.config.main.js`의 복사 규칙).
- 앱 식별자 `Mattermost.Desktop`은 네 파일에 따로 적혀 있다. `electron-builder.ts`(appId), `src/main/app/initialize.ts`와
  `src/main/notifications/dnd-windows.ts`(Windows AppUserModelID), `src/main/utils.ts`(macOS 화면 기록 권한 초기화 명령의 bundle ID)다.
- `scripts/afterpack.js`는 실행 파일 이름 `Mattermost.exe`와 `Mattermost.app`을 직접 적어 두고 Electron fuses를 설정한다. 파일 이름이 바뀌면 이 스크립트가 실패한다.
- `webpack.config.renderer.js`는 내부 화면 16개의 HTML 제목을 `Mattermost Desktop …`으로 적는다.
- 빌드 대상은 Windows `zip`·`msi`, macOS `zip`·`dmg`, Linux `deb`·`rpm`·`tar.gz`·`appimage`·`flatpak`이다. Mac App Store용 `mas` 설정 블록도 있다.
- 원본의 최근 300개 커밋 중 `package.json`을 고친 커밋이 36개, `i18n/en.json`이 19개, `electron-builder.ts`가 7개, `src/assets`가 4개다.

### OKR Best 서버 (`okrbest` 저장소)

- 웹앱의 `isDesktopApp()`은 User-Agent에 `Mattermost`와 `Electron`이 모두 있을 때만 참이다.
- "앱에서 열기" 화면은 현재 주소의 `http(s)`를 `mattermost`로 바꿔 링크를 만든다.
- 앱 다운로드 링크의 기본값은 이미 `https://okr.best/`다.

### 이전 시도 (`master-backup` 브랜치)

- 제품명을 OKRBEST로 바꾸면서 소스 약 400개에 저작권 줄을 더하고, 전체 로캘 카탈로그에서 제품명을 치환했다.
  원본 위로 rebase할 때 충돌한 지점이 이 두 가지였고, 원본이 새로 추가한 파일은 헤더 규칙에 걸렸다.
- User-Agent 토큰을 `OKRBest/`로 바꿨다. 위의 서버 판별 조건과 맞지 않는다.

## 4. 구현 방식

세 방식을 검토했고 **방식 2**를 선택했다(2026-12-31, 프로젝트 담당자 결정).

| 방식 | 내용 | 판단 |
|---|---|---|
| 1. 원본 파일을 직접 고친다 | 모바일과 같다. `package.json`, 소스의 식별자, `src/assets`를 그 자리에서 바꾼다 | 단순하지만 값이 흩어지고, `package.json`의 이름 줄이 버전 줄과 붙어 있어 원본의 버전 올림마다 충돌한다 |
| 2. 브랜드 정의를 한 곳에 두고 빌드가 덮어쓴다 | 포크 소유 `brand/`에 값과 자산을 모으고, 원본 파일에는 연결 지점만 둔다 | **선택.** 원본 변경이 가장 적고 점검할 곳이 하나다. 연결 지점의 설계와 테스트가 필요하다 |
| 3. 값만 모으고 나머지는 직접 고친다 | 식별자는 한 곳에 모으고 `package.json`과 아이콘은 직접 바꾼다 | 식별자 불일치는 막지만 충돌 비용은 방식 1과 같다 |

## 5. 이름과 식별자

이름을 쓰임에 따라 나눈다. 아래 값은 `brand/`의 정의 파일 하나에만 적는다.

| 층 | 값 | 쓰이는 곳 |
|---|---|---|
| 표시 이름 | `O'talk` | 창 제목, 메뉴, 대화상자, 트레이 툴팁, 알림, 문구의 `{appName}`, 설치 프로그램에 보이는 이름 |
| 파일 이름 | `Otalk` | 실행 파일, 설치 폴더, 사용자 데이터 폴더, macOS 앱 번들 파일, Windows 정책 레지스트리 키 |
| 패키지 이름 | `otalk-desktop` | 산출물 파일명, deb·rpm 패키지 이름 |
| 앱 식별자 | `com.okrbest.otalk.Desktop` | macOS bundle ID와 MDM 도메인, Windows AppUserModelID, Linux desktop 파일 이름·`StartupWMClass`·실행 파일 이름, Flatpak 앱 ID |
| MSI upgradeCode | 새로 만든 GUID 하나 | Windows 설치 프로그램. 첫 배포 뒤에는 바꾸지 않는다 |
| 프로토콜 이름과 스킴 | `O'talk`, `otalk`과 `mattermost` | 운영체제에 등록하는 URL 스킴(8절) |
| 회사 | `OKR Best Inc` | 저작권 표기, 게시자, 패키지 작성자 |
| 웹사이트 | `https://okr.best` | 홈페이지, 도움말 링크의 기본 대상 |

- 앱 식별자를 모바일의 `com.okrbest.otalk`과 다르게 둔 이유: Apple에서는 iOS와 macOS가 bundle ID 공간을 함께 쓴다.
- 앱 식별자의 끝 마디를 대문자로 시작하는 이유: 처음에는 `com.okrbest.otalk.desktop`으로 정했다. Flathub가 소문자 `.desktop`으로 끝나는 식별자를 받지 않고, Electron이 끝의 `.desktop`을 떼어 창의 식별자를 만든다는 것을 구현 뒤에 확인했다.
  담당자가 2027-01-01에 첫 배포 전의 값으로 `com.okrbest.otalk.Desktop`을 정했다. 원본의 식별자(`Mattermost.Desktop`, Linux에서는 `com.Mattermost.Desktop`)와 같은 표기다.
- 표시 이름과 파일 이름을 나누는 요구사항은 두 가지다. 파일 시스템 경로에는 아포스트로피가 없어야 하고,
  `app.name`으로 제품명을 받는 문구와 창 제목에는 `O'talk`이 보여야 한다. 어떤 경로로 두 값을 넣을지는 계획 단계에서 정한다(11절).
- 운영체제가 파일 이름에서 직접 가져오는 표면(예: 일부 작업 관리자 표시)은 `Otalk`으로 보여도 된다. 그런 표면은 검증 기록에 남긴다.
- 빌드 대상은 원본이 정한 목록을 그대로 둔다. `mas` 설정 블록은 고치지 않고 빌드하지도 않는다.
- Windows 정책과 macOS MDM은 새 이름공간만 읽는다. Mattermost의 정책 키(`SOFTWARE\Policies\Mattermost`)를 함께 읽지 않는다.
  함께 읽으면 Mattermost 공식 앱에 건 정책이 O'talk에도 적용되어 두 앱이 다시 묶인다.
- 설치 프로그램의 제조사 표기는 패키지 작성자 값에서 나온다. 서명하지 않은 단계 1의 산출물에도 OKR Best Inc로 들어가야 한다.
  원본의 Azure 서명 설정은 환경 변수가 없으면 동작하지 않으므로 단계 1에서는 고치지 않고, 단계 2에서 OKR Best의 서명 설정으로 바꾼다.

## 6. 브랜드 오버레이 구조

```text
brand/
├── brand.json               이름, 식별자, URL, 유지할 서버 약속을 담는 유일한 정의
├── messages/                치환만으로 문법이 맞지 않는 문구를 통째로 바꿀 때 쓰는 문구(7절)
├── assets/
│   ├── source/              Figma에서 받은 원본(마크 SVG, 전체 PNG)과 받은 날짜·node 기록
│   └── ...                  src/assets와 같은 경로 구조로 둔 생성 결과
├── policy/                  Windows 정책 템플릿(otalk.admx, otalk.adml)과 macOS MDM 예시
├── UPSTREAM-CHANGES.md      고친 원본 파일의 목록과 변경 요지. 설치 패키지에 함께 넣는다(9절)
├── src/                     앱에 들어가는 코드(시작 시 이름 설정, 문구 처리, 빌드 설정을 감싸는 함수)와 브랜드 점검
├── tools/                   아이콘 생성 도구
└── README.md                값을 바꾸는 방법, 아이콘을 다시 만드는 방법
```

원본 파일에는 아래 연결 지점만 둔다. 계획 단계에서 전수 확인한 결과이며, 근거와 줄 번호는 `specs/002-otalk-rebrand/research.md`의 R9에 있다.
`src/`의 파일은 값을 `brand/brand.json`의 사본인 `src/common/brandValues.ts`로 읽는다. 빌드 설정 검사가 `src/` 밖의 파일을 가져올 수 없기 때문이다(같은 문서의 R13).

| 원본 파일 | 연결하는 내용 |
|---|---|
| `electron-builder.ts` | 내보내는 설정을 `brand/`의 함수로 감싼다. 그 함수가 `package.json` 값의 주입(`name`, `productName`, `description`, `author`, `desktopName`, `homepage`), 앱 식별자, 프로토콜, Linux 앱 ID와 실행 파일 이름, 표시 이름 항목, MSI upgradeCode, 아이콘 경로, 정책 템플릿과 변경 고지 파일의 경로를 정한다 |
| `webpack.config.main.js` | 내보내는 설정을 감싼다. 시작 시 이름을 설정하는 모듈을 진입점의 맨 앞에 두고, `src/assets`를 복사한 뒤 `brand/assets`를 같은 위치에 덮어쓴다 |
| `webpack.config.renderer.js` | 내보내는 설정을 감싼다. 내부 화면 16개의 HTML 제목을 바꾸고, 화면 안의 로고 컴포넌트를 바꿔 끼운다 |
| `scripts/afterpack.js` | Electron fuses를 설정할 실행 파일 이름 |
| `src/main/app/initialize.ts` | AppUserModelID, 두 URL 스킴의 등록 |
| `src/main/notifications/dnd-windows.ts` | AppUserModelID |
| `src/main/AutoLauncher.ts` | 자동 실행 항목의 이름(파일 이름을 쓴다) |
| `src/common/config/policyConfigLoader.ts` | Windows 정책 레지스트리 경로 |
| `src/main/utils.ts` | macOS 권한 초기화 명령의 bundle ID, User-Agent 조립(8절의 약속을 지키는 범위에서만 고친다) |
| `src/main/ParseArgs.ts`, `src/main/app/utils.ts` | 들어온 `otalk://` 링크를 `mattermost://`와 같은 방식으로 처리한다 |
| `src/common/config/buildConfig.ts`, `src/common/constants.ts` | 업데이트·도움말·문제 신고·연결 확인의 URL(16절) |
| `src/main/updateNotifier.ts` | 설치 파일 이름의 조립(`mattermost-desktop-` 접두사) |
| `src/app/serverHub.ts` | 서버의 기본 사이트 이름 판별에 `O'talk`을 더한다(15절) |
| `i18n/i18n.ts` | 번역이 앱으로 들어오는 지점에서 제품명을 바꾸는 처리(7절) |
| `patches/app-builder-lib+26.6.0.patch` | MSI 템플릿의 실행 파일 이름과 안내 문구, 표시 이름. Mattermost의 예전 설치본을 찾는 부분을 뺀다 |
| `.eslintrc.json` | `brand/`에만 적용하는 헤더 규칙(9절) |

`package.json`과 `src/assets`의 원본 파일, 번역 카탈로그(영어와 한국어를 포함한다), 코드의 메시지 정의는 고치지 않는다.
원본의 정책 템플릿(`resources/windows/gpo/mattermost.admx`, `en-US/mattermost.adml`, `resources/mac/mdm/`)도 그대로 두고,
이름과 키를 바꾼 사본을 `brand/policy`에 만들어 빌드가 그쪽을 싣게 한다.
`src/assets/linux/create_desktop_file.sh`와 `README.md`도 고치지 않고 브랜드용 사본을 `brand/assets/linux/`에 둔다. 개발용인 `scripts/linux_dev_setup.js`는 배포물에 들어가지 않으므로 고치지 않는다.
처음 설명할 때는 연결 지점을 6~8개 파일로, 설계를 쓸 때는 약 15개로 추정했다. 계획 단계의 전수 조사 결과는 위 표의 원본 파일 18개이며, 값이 바뀌어 함께 고치는 원본 테스트가 5개 더 있다.

## 7. 문구와 로캘

- 영어와 한국어를 포함한 모든 번역 카탈로그와 코드의 메시지 정의는 고치지 않는다. 번역이 앱으로 들어오는 한 지점(`i18n/i18n.ts`)에서 제품명을 바꾼다.
  처음에는 영어 문구 12개를 코드에서 `{appName}`으로 바꾸고 한국어 파일의 8개 키를 직접 고치기로 했지만, 계획 단계의 조사 결과로 방법을 바꿨고 담당자가 승인했다(2026-12-31).
  번역문이 있으면 코드의 영어 문구보다 번역문이 먼저 쓰이므로 코드만 고쳐서는 다른 로캘이 바뀌지 않고, 고쳐야 하는 원본 파일도 8개 늘어나기 때문이다.
- 방법은 키 허용 목록과 문자열 치환이다. 허용 목록의 키(제품명이 직접 적힌 12개)에서만 번역문 안의 `Mattermost`를 표시 이름으로 바꾸고, 다른 키는 건드리지 않는다.
  "Mattermost server"처럼 서버 제품을 가리키는 표현도 모바일의 기준(제품·서비스를 가리키면 O'talk)에 따라 바꾼다.
- 치환만으로 문법이 맞지 않는 문구는 `brand/messages/<로캘>.json`에 그 로캘의 문구를 두어 통째로 바꾼다. 영어의 "a Mattermost developer"가 그 예다("an O'talk developer").
  허용 목록의 키가 어떤 로캘에 없으면 영어 문구를 같은 방식으로 처리해서 채운다.
- 그 밖의 로캘(제품명이 들어간 항목 합계 331개)의 번역문은 제품명을 변형하지 않고 그대로 적고 있으므로 치환한 뒤의 문법이 원래 번역과 같다.
  접미사를 붙여 쓰는 언어에서 어색한 결과가 나오면 그 로캘의 문구를 `brand/messages/`에 두거나 영어 문구가 나오게 한다.
- 원본의 번역 파이프라인이 카탈로그를 다시 쓰더라도 충돌하지 않는다. 원본이 제품명을 직접 적은 문구를 새로 추가하면 브랜드 점검이 그 키를 알려 주고, 허용 목록에 키를 더하는 것으로 끝난다.
  번역 파일에는 Mattermost로 적혀 있고 화면에는 O'talk으로 보이게 되므로, 이 차이를 `brand/README.md`에 설명한다.
- "Mattermost Academy" 메뉴는 Mattermost의 교육 사이트로 가므로 숨긴다. 도움말·문제 신고·변경 기록 링크는 OKR Best의 전용 주소가 정해질 때까지 `https://okr.best`로 보낸다.
  지금 쓰는 주소와 구축할 주소는 16절에 정리했다.

## 8. 유지하는 것

| 항목 | 값 | 유지하는 이유 |
|---|---|---|
| User-Agent 토큰 | `Mattermost/<버전>` | 서버 웹앱이 이 토큰으로 데스크톱 앱을 판별한다 |
| URL 스킴 | `mattermost://` | 서버가 "앱에서 열기" 링크를 이 스킴으로 만든다 |
| 쿠키 이름, 플러그인 ID | `MMUSERID`, `MMCSRF`, `MMAUTHTOKEN`, `com.mattermost.calls` 등 | 서버와의 약속이다 |
| 공개 API | `window.desktopAPI`, `@mattermost/desktop-api` | 서버 웹앱이 호출한다 |
| 내부 식별자 | `mattermost-desktop://` 내부 프로토콜, 클래스·파일 이름, npm 패키지 이름 | 사용자에게 보이지 않고, 바꾸면 원본과의 차이만 커진다 |
| 라이선스와 고지 | `LICENSE.txt`, `NOTICE.txt`, 원본 소스의 저작권 헤더 | Apache-2.0의 귀속 조건이다 |

- `otalk://` 스킴은 지금 함께 등록해 둔다. 서버가 나중에 `otalk://` 링크를 만들도록 바뀌어도 앱을 다시 배포하지 않아도 된다.
- Mattermost 공식 앱과 O'talk이 함께 설치된 컴퓨터에서는 마지막으로 시작한 앱이 `mattermost://` 링크를 연다(두 앱이 모두 시작할 때마다 자신을 처리 프로그램으로 등록한다). 모바일과 같은 위험이며 받아들인다. 담당자가 2027-01-01에 이 동작을 알고 다시 확인했다.
  서버의 링크 생성, 모바일, 데스크톱을 함께 `otalk://`으로 옮기는 일은 서버 저장소의 작업과 묶어 뒤 단계에서 한다.
- 유지하는 값은 `brand/brand.json`에 "유지" 항목으로 적고 테스트로 고정한다. 원본을 받다가 실수로 바뀌면 테스트가 실패해야 한다.

## 9. 라이선스와 저작권 표기

- 원본 파일의 저작권 헤더와 `.eslintrc.json`의 기본 헤더 규칙은 바꾸지 않는다. 이전 시도처럼 모든 소스에 줄을 더하지 않는다.
- 포크가 새로 만든 파일(`brand/` 아래)에는 OKR Best Inc의 헤더를 쓰고, 그 디렉터리에만 적용하는 헤더 규칙을 `.eslintrc.json`에 더한다.
- 앱의 정보 화면과 설치 프로그램의 저작권 표기는 OKR Best Inc로 하고, 오픈소스 고지는 그대로 둔다.
- 포크가 고친 원본 파일의 변경 고지(Apache-2.0 4조 (b)항)는 포크 소유의 새 파일 하나에 모은다(2026-12-31, 담당자 결정).
  고친 원본 파일의 목록과 파일별 변경 요지를 적고 설치 패키지에 함께 넣는다. 원본 파일 안에는 고지 줄을 더하지 않는다.
  이 목록은 운영 문서의 "수정한 원본 소유 파일" 표와 같아야 하며, 브랜드 점검이 실제로 고친 파일과 비교한다.

## 10. 아이콘 자산

원본은 Figma의 `App Icon` 심벌 하나로 정한다. 직접 그린 이미지를 저장소에 넣지 않는다.

1. Figma MCP `download_assets`로 마크 SVG(node `602:1217`)와 전체 PNG(node `19:13839`)를 받아 `brand/assets/source/`에 둔다. 받은 날짜와 node를 함께 적는다.
2. `brand/tools/`의 생성 스크립트가 아래 파일을 만든다. 생성 결과도 커밋해서 빌드가 Figma에 접근하지 않게 한다.
3. Figma의 도형이 바뀌면 1~2를 다시 실행한다.

| 묶음 | 파일(원본 `src/assets` 기준 경로) | 만드는 규칙 |
|---|---|---|
| 앱 아이콘 | `icon.ico`, `icon.icns`, `linux/app_icon.png`, `appicon_48.png`, `appicon_with_spacing_32.png` | 모서리가 둥근 파란 판과 흰색 마크. Windows·Linux는 판이 그림을 여백 없이 채우고, macOS는 판 둘레에 여백을 둔다. 모서리의 반지름은 세 운영체제 모두 판의 한 변의 22.5%다 |
| Windows 트레이 | `windows/tray_{light,dark}{,_unread,_mention}.ico` 6개 | 배경 없는 단색 마크. 읽지 않음은 점, 멘션은 배지를 원본 아이콘과 같은 위치에 둔다 |
| macOS 메뉴바 | `osx/menuIcons/MenuIcon{,Unread}{16,20,24,32}Template{,@2x}.png` 16개 | 검정과 투명도만 쓰는 템플릿 이미지 |
| Linux 상단 바 | `linux/top_bar_{dark,light}{,_unread,_mention}_16{,@2x}.png` 12개 | Windows 트레이와 같은 규칙 |
| 설치 화면 | `osx/DMG_BG.png` | 파란 배경과 마크로 다시 만든다 |
| 앱 안의 로고 | `src/renderer/components/Images/Logo.tsx`, `LoadingAnimation/LoadingIcon.tsx`, `thumbnails/mattermost.svg` | 마크 SVG를 쓴다. 컴포넌트 파일을 고칠지 덮어쓸지는 계획 단계에서 정한다 |

Figma에 없는 변형(단색, 배지, 둥근 사각형, DMG 배경)은 위 규칙으로 스크립트가 만든다.
처음에는 Windows와 Linux의 앱 아이콘을 Figma의 원본과 같은 여백 없는 정사각형으로 만들었다. 작업 표시줄에서 다른 앱의 아이콘과 나란히 놓이면 모서리가 각져 보여서, 담당자가 2027-01-01에 모서리를 둥글게 하도록 정했다.
디자이너가 Figma에 전용 프레임을 추가하면 그 프레임을 원본으로 바꾼다. 워드마크가 필요한 화면은 마크와 텍스트 `O'talk`으로 구성한다.

## 11. 단계

| 단계 | 기능 | 내용 | 끝났다고 보는 기준 |
|---|---|---|---|
| 1 | `002-otalk-rebrand` | 오버레이 구조, 이름과 식별자, 문구, 아이콘, 유지 항목 테스트, 브랜드 점검, Mattermost 소유 엔드포인트 차단 | 서명하지 않은 패키지를 세 운영체제에서 만들 수 있고, Mattermost 공식 앱과 함께 설치해도 서로 영향이 없다 |
| 2 | `003-otalk-distribution` | 코드 서명(Windows 인증서, Apple Developer ID와 공증), 업데이트 알림의 피드와 다운로드 위치, 릴리스 CI, 정책 템플릿 배포 | CI가 서명한 산출물을 만들고, 사용자가 `okr.best`에서 받아 설치하고 업데이트 알림을 받는다 |
| 이후 | 서버와 함께 | `otalk://` 전환, User-Agent 토큰 전환 | 서버·모바일·데스크톱이 같은 시점에 바뀐다 |

- 단계 1에서는 업데이트 확인을 끈다. 지금의 주소(`releases.mattermost.com`)는 Mattermost의 업데이트를 안내하기 때문이다. 단계 2에서 OKR Best의 주소로 켠다.
- 오류 보고(Sentry)는 OKR Best의 프로젝트가 생길 때까지 비워 둔다. 연결 확인이 쓰는 `community.mattermost.com` 주소도 단계 1에서 바꾼다.
- 단계 2는 외부 계정(Windows 코드 서명 인증서, Apple Developer Program, 배포 저장소)이 먼저 있어야 한다. 계정 준비는 저장소 밖의 일이며 가장 오래 걸린다.
- `master-backup`의 `spec-docs/`에 서명·배포 환경을 조사한 문서가 있다. 단계 2의 명세를 쓸 때 참고 자료로 읽되, 그대로 옮기지 않는다.

### 구현자에게 남기는 것

- 표시 이름과 파일 이름을 넣는 경로. 후보는 패키징 설정으로 파일 이름을 주입하고 앱 시작 시 표시 이름과 사용자 데이터 경로를 고정하는 방법이다.
  macOS의 메뉴 막대 이름, Windows의 시작 메뉴 이름, 자동 실행 등록 이름, 로그 경로를 실제 산출물에서 확인하고 정한다.
- 자산을 덮어쓰는 방법(복사 순서 또는 경로 전환)과 아이콘 생성 도구.
- 로캘의 제품명 치환을 넣을 위치.
- 원본 파일의 연결 지점 전수 목록.
- 서명하지 않은 macOS 빌드를 실행해서 확인하는 방법. 임시 서명(ad-hoc)과 Gatekeeper 우회 절차를 문서로 남기거나, 실행할 수 없으면 macOS를 미검증으로 적는다.
  `scripts/afterpack.js`의 fuses 설정과 ASAR 무결성 검사가 서명 없는 빌드에서 어떻게 동작하는지 함께 확인한다.
- 단계 1에서 운영체제마다 직접 설치해 확인할 대상. 기본은 Windows `msi`, macOS `dmg`, Linux `deb`이며, 나머지 대상은 빌드가 성공하는지만 확인한다.

## 12. 검증

- 브랜드 점검 스크립트: `brand/` 밖에서 새 식별자 값이 직접 적힌 곳이 없는지, 사용자에게 보이는 영어·한국어 문구에 `Mattermost`가 남지 않았는지 확인한다.
  남겨 둔 항목은 허용 목록에 이유와 함께 적는다. 모바일의 `retained-mattermost.md`를 실행 가능한 검사로 옮긴 것이다.
  변경 고지 파일의 목록이 실제로 고친 원본 파일과 같은지도 함께 확인한다.
- 유지 항목 테스트: User-Agent에 `Mattermost/`와 `Electron`이 있는지, 등록하는 스킴에 `mattermost`가 있는지 확인한다.
- 패키징 산출물 검사: 실행 파일과 설치 경로에 아포스트로피가 없는지, 앱 식별자와 MSI upgradeCode가 정의와 같은지 확인한다.
- 기존 품질 게이트(`npm run check` 등 5종)를 기준선과 비교한다.
- 직접 확인: 세 운영체제에서 설치한 뒤 이름·아이콘·트레이·알림을 본다. Mattermost 공식 앱과 함께 설치하고 각자의 데이터와 알림을 확인한다.
  OKR Best 서버에 접속해 데스크톱 앱으로 인식되는지와 "앱에서 열기"가 동작하는지 본다. 확인하지 못한 운영체제는 미검증으로 적는다.

## 13. 원본 동기화에 미치는 영향

- 6절의 연결 지점 파일을 운영 문서의 "수정한 원본 소유 파일" 표에 적는다. `.specify/workflow.env`의 `UPSTREAM_PROTECTED_PATHS`는
  `electron-builder.ts`, `buildConfig.ts`, `scripts/afterpack.js`, `.eslintrc.json`, `i18n/`을 이미 포함한다. 빠져 있는 `webpack.config.*.js`, `patches/`,
  `src/main`과 `src/common`, `src/app`의 연결 지점 파일을 더한다.
- 원본이 제품명을 직접 적은 문구를 새로 추가하면 브랜드 점검이 실패한다. 동기화 세션의 품질 게이트에서 발견하고 그 키를 브랜드 문구의 허용 목록에 더한다.
- 원본이 `src/assets`에 새 아이콘 파일을 추가하면 `brand/assets`에 대응 파일이 없어 원본 그림이 그대로 나온다. 브랜드 점검이 두 디렉터리의 파일 목록을 비교한다.

## 14. 위험

| 위험 | 대응 |
|---|---|
| 표시 이름과 파일 이름의 분리가 운영체제마다 다르게 동작한다 | 단계 1의 초반에 세 운영체제의 산출물로 먼저 확인하고, 안 되는 표면은 `Otalk`으로 두고 기록한다 |
| 연결 지점이 조사한 것보다 많다 | 계획 단계에서 전수 조사하고, 12절의 브랜드 점검으로 누락을 찾는다 |
| 로캘 치환이 일부 언어에서 문법에 맞지 않는다 | 대상이 12개 키뿐이다. 맞지 않는 문구는 `brand/messages/`에 그 로캘의 문구를 두어 통째로 바꾼다. 영어의 관사 한 곳이 그 예이며, 한국어는 조사가 그대로 맞는다 |
| 두 앱이 `mattermost://`를 함께 등록한다 | 받아들이고 기록한다. 서버와 함께 `otalk://`으로 옮길 때 해결한다 |
| 외부 계정 준비가 늦어진다 | 단계 1은 계정 없이 끝낼 수 있게 범위를 나눴다 |

## 15. 내가 정한 것

담당자가 정한 것은 방식 2, 표시 이름과 파일 이름의 분리, 설치 식별자의 변경, Mattermost와 별개인 배포다.
명세를 쓰면서 담당자가 더 정한 것은 변경 고지를 포크 소유 파일 하나에 모으는 방식(9절), 연결 확인용 주소 `team.okrbest.com`(U7),
모바일 앱의 스토어 등록과 같은 연락 메일 주소 `team@okr.best`(U9)다.
계획을 쓴 뒤 담당자가 승인한 것은 문구를 번역 파일에서 고치지 않고 한 지점에서 처리하는 방식(4번)과, `O'talk`도 서버의 기본 사이트 이름으로 보는 것(12번)이다.
아래는 설계를 쓰면서 내가 정한 값이며, 승인할 때 함께 확인이 필요하다.

1. 앱 식별자 `com.okrbest.otalk.Desktop`, 패키지 이름 `otalk-desktop`, 정책 레지스트리 키 `Otalk`.
2. `otalk://`을 지금 함께 등록하고 `mattermost://`을 유지한다.
3. 원본 소스의 저작권 헤더를 바꾸지 않고, `brand/`의 새 파일에만 OKR Best Inc 헤더를 쓴다. 이전 시도의 결정(모든 소스에 줄 추가)과 다르다.
4. 영어와 한국어를 포함한 모든 로캘의 번역 파일을 고치지 않고, 읽을 때 제품명을 바꾼다. 처음에는 영어와 한국어를 직접 고치기로 했다가 계획 단계에서 바꿨다(7절).
5. Academy 메뉴를 숨기고, 도움말 계열 링크를 `https://okr.best`로 보낸다.
6. 단계 1에서 업데이트 확인과 오류 보고를 끈다.
7. Figma에 없는 아이콘 변형을 스크립트로 만든다.
8. 기능을 `002-otalk-rebrand`와 `003-otalk-distribution`으로 나누고, Mac App Store 배포를 범위에서 뺀다.
9. "Mattermost server"처럼 서버 제품을 가리키는 문구 12개를 모두 O'talk으로 바꾼다.
10. 빌드 대상을 원본의 목록 그대로 둔다. 단계 1에서 직접 설치해 확인하는 대상은 운영체제마다 하나다.
11. 정책은 새 이름공간(`SOFTWARE\Policies\Otalk`, 새 MDM 도메인)만 읽고 Mattermost의 정책 키는 읽지 않는다.
12. 서버가 알려 준 사이트 이름이 OKR Best 서버의 기본값 `O'talk`이면, 원본이 `Mattermost`를 다루는 것과 같이 서버 이름을 호스트 이름에서 만든다. 계획 단계의 조사에서 더한 항목이다.

## 16. 외부 주소 목록

이 저장소가 지금 쓰는 외부 주소를 정리한다. O'talk을 독립된 앱으로 배포하려면 Mattermost 소유의 주소를 대신할 OKR Best의 주소가 있어야 하고,
이 목록은 그 주소를 구축하기 위한 기준이다. 위치는 기준 커밋의 `파일:줄`이다. 새 주소의 값은 정해진 것만 적고, 나머지는 미정으로 둔다.

### 16.1 앱이 스스로 요청을 보내는 주소

| 현재 주소 | 위치 | 용도 | O'talk에서 필요한 것 |
|---|---|---|---|
| `https://releases.mattermost.com/desktop/latest.txt` (채널 판은 `<채널>.txt`) | `src/common/config/buildConfig.ts:38`, `src/main/updateNotifier.ts:135-147` | 업데이트 확인. 최신 버전 문자열이 적힌 텍스트 파일을 받는다. 버전에 `-develop.1` 같은 접미사가 있으면 `develop.txt`를 받는다 | 배포 기준 주소(U1). 단계 2에서 연결하고, 그때까지 확인을 끈다 |
| `https://community.mattermost.com/api/v4/system/ping` | `src/common/constants.ts:46`, `src/main/diagnostics/steps/internal/utils.ts` | 진단 기능의 인터넷 연결 확인 | 연결 확인용 주소(U7). 단계 1에서 바꾼다 |
| Sentry DSN(빌드 환경 변수 `MM_DESKTOP_BUILD_SENTRYDSN`) | `webpack.config.base.js:21`, `src/main/sentryHandler.ts:26` | 오류 보고 | OKR Best의 DSN(U8). 없으면 비워서 보고를 끈다 |

개발 실행에서는 업데이트 확인을 건너뛴다. 서버가 설정으로 도움말 주소를 내려 주면 아래 16.2의 기본값보다 그 값을 먼저 쓴다.

### 16.2 사용자가 눌렀을 때 브라우저로 여는 주소

| 현재 주소 | 위치 | 용도 | O'talk에서 필요한 것 |
|---|---|---|---|
| `https://releases.mattermost.com/desktop/<버전>/mattermost-desktop-<버전>-win-<arch>.msi` (macOS는 `-mac-<arch>.dmg`) | `src/main/updateNotifier.ts:194-203`, `:235-236` | 새 버전의 설치 파일 내려받기 | 배포 기준 주소(U1) 아래 같은 경로 규칙. 파일 이름은 패키지 이름 `otalk-desktop`을 따른다 |
| `https://github.com/mattermost/desktop/releases/tag/v<버전>` | `buildConfig.ts:42`, `updateNotifier.ts:223` | Linux의 새 버전 안내 | 릴리스 페이지(U1 또는 OKR Best 저장소의 릴리스) |
| `https://docs.mattermost.com/deployment-guide/desktop/linux-desktop-install.html` | `buildConfig.ts:41`, `updateNotifier.ts`의 `openUpdateGuide` | Linux 설치·업데이트 안내 | Linux 설치 안내(U6) |
| `https://docs.mattermost.com/guides/collaborate.html` | `constants.ts:52` → `buildConfig.ts:33` → `src/app/menus/appMenu/help.ts:34` | 도움말 메뉴의 사용자 안내서 | 사용자 안내서(U2) |
| `https://academy.mattermost.com/` | `constants.ts:53` → `buildConfig.ts:34` → `help.ts:45` | 도움말 메뉴의 Academy | 대응 주소 없음. 메뉴를 숨긴다 |
| `https://mattermost.com/pl/report-a-bug` | `constants.ts:54`, `help.ts` | 문제 신고(Team Edition용 기본값) | 문제 신고(U3) |
| `https://support.mattermost.com/hc/en-us/requests/new` | `constants.ts:55`, `help.ts` | 문제 신고(Enterprise용 기본값) | 지원 접수(U3) |
| `https://forum.mattermost.com/t/mattermost-desktop-app-5-11-important-compatibility-notice/22599` | `constants.ts:56` → `buildConfig.ts:35` → `src/app/views/webContentsManager.ts:238` | 서버와 앱의 버전이 맞지 않을 때의 안내 | 호환성 안내(U4) |
| `https://docs.mattermost.com/help/apps/desktop-changelog.html` | `constants.ts:57`, `webContentsManager.ts` | 변경 기록 | 변경 기록(U5) |

### 16.3 패키지와 설치 프로그램에 들어가는 값

| 현재 값 | 위치 | 용도 | O'talk에서 필요한 것 |
|---|---|---|---|
| `https://mattermost.com` | `package.json:10` | 패키지 홈페이지 | `https://okr.best`(정해짐) |
| `feedback@mattermost.com` | `package.json:7` | 패키지 작성자의 연락처 | OKR Best의 연락 메일 주소(U9) |
| `git://github.com/mattermost/desktop.git` | `package.json:16` | 저장소 주소 | `https://github.com/okrbest/okrbest-desktop` |
| `https://eus.codesigning.azure.net` | `electron-builder.ts:207` | Windows 코드 서명 서비스(원본 조직의 계정) | OKR Best의 서명 수단. 단계 2 |
| `https://community.mattermost.com`, `https://chat.example.com`, `https://meet.example.com` | `resources/windows/gpo/`, `resources/mac/mdm/`의 예시 | 정책 템플릿에 적힌 예시 서버 | `brand/policy` 사본에서 예시 주소를 바꾼다. 관리자용 배포 안내(U10)와 함께 쓴다 |
| `https://github.com/mattermost/desktop` | `api-types/package.json:8` | 공개 타입 패키지의 저장소 | 바꾸지 않는다(원본 패키지) |

### 16.4 릴리스 스크립트와 CI

| 현재 값 | 위치 | 용도 | O'talk에서 필요한 것 |
|---|---|---|---|
| `https://releases.mattermost.com/desktop/${VERSION}` | `scripts/generate_release_markdown.sh:15` | 릴리스 공지의 내려받기 링크 | 배포 기준 주소(U1) |
| `https://docs.mattermost.com/install/desktop-app-changelog.html` | `scripts/generate_release_markdown.sh:20` | 릴리스 공지의 변경 기록 링크 | 변경 기록(U5) |
| `https://github.com/mattermost/desktop/releases/tag/v$VERSION` | `scripts/generate_release_post.sh:14` | 릴리스 게시글 | OKR Best 저장소의 릴리스 |
| `https://github.com/mattermost` | `scripts/release.sh:42` | 릴리스 스크립트의 원격 확인 | OKR Best 조직 |
| 릴리스 버킷(`MM_DESKTOP_RELEASE_BUCKET`, AWS 역할), `s3://mattermost-desktop-daily-builds` | `.github/workflows/release.yaml`, `nightly-*.yml` | 산출물 올리기 | U1을 제공하는 저장소와 올리기 권한 |
| 알림 웹훅 7종(`MM_DESKTOP_RELEASE_WEBHOOK_URL` 등) | 릴리스·나이틀리·E2E 워크플로 | 결과 알림 | OKR Best의 알림 채널. 쓰지 않으면 해당 단계를 끈다 |
| 테스트 서버(`*.test.mattermost.com`, `*.test.mattermost.cloud`) | E2E·호환성 워크플로 | 종단 테스트의 대상 서버 | OKR Best의 테스트 서버. 없으면 해당 워크플로를 끈다 |
| `electronjs.org`, `flathub.org`, `download.opensuse.org` | 빌드 워크플로 | 빌드 도구 내려받기 | 바꾸지 않는다(제3자) |

### 16.5 바꾸지 않는 주소

- 코드 주석의 참고 링크(Electron 이슈, Stack Overflow, 원본 저장소의 이슈와 PR, `mattermost.atlassian.net`). 원본 코드의 설명이다.
- `README.md`와 원본 문서의 Mattermost 링크. 포크의 안내 문서를 쓸 때 따로 다룬다.
- `NOTICE.txt`와 `LICENSE.txt`의 링크.

### 16.6 구축할 주소 요약

| 번호 | 필요한 주소 | 쓰이는 곳 | 연결 단계 | 지켜야 할 형식 |
|---|---|---|---|---|
| U1 | 배포 기준 주소 | 업데이트 확인, 설치 파일 내려받기, 릴리스 공지 | 2 | `<기준>/latest.txt`와 `<기준>/<채널>.txt`(내용은 버전 문자열 한 줄), `<기준>/<버전>/otalk-desktop-<버전>-<os>-<arch>.<확장자>` |
| U2 | 사용자 안내서 | 도움말 메뉴 | 1 | 없으면 `https://okr.best` |
| U3 | 문제 신고와 지원 접수 | 도움말 메뉴 | 1 | 주소 하나로 합쳐도 된다. 없으면 `https://okr.best` |
| U4 | 호환성 안내 | 서버와 앱의 버전이 맞지 않을 때 | 1 | 없으면 `https://okr.best` |
| U5 | 변경 기록 | 앱 안의 링크, 릴리스 공지 | 1 | 없으면 `https://okr.best` |
| U6 | Linux 설치 안내 | Linux 업데이트 알림 | 2 | U1을 연결할 때 함께 필요하다 |
| U7 | 연결 확인용 주소 | 진단 기능 | 1 | 정해짐: `https://team.okrbest.com/api/v4/system/ping`. 2026-12-31에 HTTP 200과 `status: OK` 응답을 확인했다 |
| U8 | 오류 보고 DSN | 빌드 환경 변수 | 2 | 없으면 비운다 |
| U9 | 연락 메일 주소 | 패키지 작성자 | 1 | 정해짐: `team@okr.best`. 모바일 앱의 스토어 등록에 쓴 주소와 같다 |
| U10 | 관리자용 배포 안내 | 정책 템플릿의 안내문 | 2 | 미정 |

- 단계 1은 U2~U5가 없어도 `https://okr.best`로 끝낼 수 있다. U7과 U9의 값은 단계 1의 명세(`specs/002-otalk-rebrand/spec.md`)를 쓰면서 정했다.
- U1의 파일 이름 규칙은 `electron-builder.ts`의 `artifactName`(`${version}/${name}-${version}-${os}-${arch}.${ext}`)과 `updateNotifier.ts`의 조립 규칙이 같아야 한다.
  지금은 `updateNotifier.ts`가 `mattermost-desktop-`을 직접 적고 있으므로 연결 지점에 포함한다.
- 이전 시도는 배포 저장소로 `releases.okrbest.com`을 계획했다. 실제로 만들어졌는지는 저장소에서 확인할 수 없다.
- OKR Best 서버는 앱 다운로드 링크의 기본값으로 이미 `https://okr.best/`를 쓴다. 데스크톱 설치 파일의 안내도 그 페이지에서 시작한다.

## 17. 검토 기록

2026-12-31에 이 문서만 읽고 계획을 세우는 검토를 한 번 거쳤다. 검토에서 나온 지적 가운데 저장소에서 직접 확인한 것을 반영했다.
앱 식별자가 적힌 네 번째 파일(`src/main/utils.ts`), `scripts/afterpack.js`의 실행 파일 이름, `webpack.config.renderer.js`의 HTML 제목,
`package.json`에서 주입해야 하는 필드 목록, 원본 정책 템플릿의 경로, 이미 보호 경로에 들어 있는 파일이다.
`src/common/utils/`에 `mattermost.com` 참조가 있다는 지적은 확인되지 않았다. 그 디렉터리에는 서버와의 약속인 플러그인 ID만 있다.

같은 날 계획 단계(`specs/002-otalk-rebrand/research.md`)의 조사 결과로 다음을 고쳤고, 담당자가 승인했다.

- 6절: 브랜드 정의의 형식을 `brand.json`으로, 연결 지점의 표를 전수 조사 결과(원본 파일 18개)로 바꿨다. `src/`의 파일이 값을 읽는 사본과 빌드 설정을 감싸는 방식을 더했다.
- 7절과 15절 4번: 영어와 한국어의 번역 파일을 직접 고치는 방식에서, 모든 로캘을 한 지점에서 처리하는 방식으로 바꿨다.
- 15절 12번: 서버의 기본 사이트 이름에 `O'talk`을 더했다.
