# Phase 0 Research: O'talk 리브랜딩 (단계 1)

- 작성일: 2026-12-31
- 기준 커밋: `3726686d` (`002-otalk-rebrand`)
- 조사 방법: 저장소와 `node_modules`의 설치된 판(electron-builder 26.6.0, copy-webpack-plugin 10.2.4)을 읽었다. 빌드와 패키징은 실행하지 않았다.
  세 갈래(패키징 도구의 이름 처리, 연결 지점 전수 조사, 번역·아이콘 경로)를 병렬로 조사하고, 결정의 근거가 되는 줄은 직접 다시 확인했다.
  과제를 쓰면서 `check-build-config`의 단독 컴파일을 임시 디렉터리에서 재현했고, 그 결과로 R13과 R14를 더했다.
- 승인: R5의 문구 처리 방식과 R9의 14번(서버의 기본 사이트 이름)은 담당자가 2026-12-31에 승인했다.
- 구현 반영: 2027-01-01에 구현하면서 확인한 내용으로 R1, R3, R4, R5, R8, R9, R10, R14와 미결 사항 표를 고쳤다. 고친 곳에는 "구현에서 확인"이라고 적었다.
- 표기: 근거는 `파일:줄`이다. `app-builder-lib/…`은 `node_modules/app-builder-lib/out/…`을 줄인 것이다. "미검증"은 이 환경(WSL2)에서 확인할 수 없어 구현 중에 확인해야 하는 항목이다.

## R1. 표시 이름과 파일 이름을 넣는 경로

**Decision**: 패키징 설정의 제품명에는 파일 이름 `Otalk`을 넣는다. 표시 이름 `O'talk`은 운영체제별 표시 전용 항목과, 앱 시작 직후의 이름 설정으로 넣는다.

| 대상 | 넣는 값 | 넣는 곳 |
|---|---|---|
| 패키징 제품명(`productName`) | `Otalk` | `electron-builder.ts`의 최상위 `productName`과 `extraMetadata.productName` |
| 패키지 이름 | `otalk-desktop` | `extraMetadata.name` |
| 작성자, 홈페이지, 설명, `desktopName` | 브랜드 정의의 값 | `extraMetadata`. 작성자는 `{name, email}` 객체로 넣는다 |
| macOS 표시 이름 | `O'talk` | `mac.extendInfo.CFBundleDisplayName`. `CFBundleName`은 `Otalk`으로 둔다 |
| Linux desktop 항목의 이름 | `O'talk` | `linux.desktop.entry.Name` |
| Windows 바로 가기 이름 | `O'talk` | `msi.shortcutName` |
| Windows "앱 및 기능"의 이름 | `O'talk` | MSI 템플릿 패치에 표시 이름용 변수를 더한다(R8) |
| 실행 중의 `app.name` | `O'talk` | 메인 번들의 첫 모듈(bootstrap)이 경로를 고정한 뒤 `app.setName`을 부른다 |

bootstrap은 `webpack.config.main.js`의 `entry`를 배열로 바꿔 `src/main/app/index.ts`보다 먼저 실행한다. 순서는 다음과 같다.

1. `app.getPath('userData')`의 현재 값을 읽어 `app.setPath`로 그대로 고정한다. 이 시점의 이름은 `Otalk`이므로 경로에 아포스트로피가 없다.
2. macOS에서는 `app.getPath('logs')`의 값도 `app.setAppLogsPath`로 고정한다. macOS의 로그 폴더는 `~/Library/Logs/<앱 이름>`이어서 이름에서 직접 나온다.
3. `electron-log`에 이름을 바꾸기 전의 앱 이름을 알려 준다(`log.transports.file.setAppName`).
4. `app.setName("O'talk")`을 부른다.

**구현에서 확인**: 처음의 계획은 `userData`, `sessionData`, `logs`, `crashDumps`를 모두 고정하는 것이었다. 임시 Electron 앱으로 실험한 결과(Electron 45.8.0, Linux)에 따라 위와 같이 고쳤다.

- `userData`를 고정하면 이름을 바꾼 뒤에도 `sessionData`(`userData`와 같다), `crashDumps`(`userData/Crashpad`), `logs`(`userData/logs`)가 `userData`를 따라간다.
- 넷을 모두 고정하면 `--data-dir` 옵션(`src/main/app/initialize.ts:148`)으로 `userData`를 옮겨도 `sessionData`와 `crashDumps`가 기본 위치에 남는다. `userData`만 고정하면 원본과 같이 함께 옮겨진다.
- `electron-log`는 Electron의 `logs` 경로를 쓰지 않고 macOS의 로그 폴더를 `~/Library/Logs/<앱 이름>`으로 스스로 만든다(`node_modules/electron-log/src/node/NodeExternalApi.js:15-21`, `src/main/ElectronExternalApi.js:21-31`).
  이름을 바꾼 뒤에 처음 로그를 쓰면 그 폴더에 아포스트로피가 들어가므로 3번이 필요하다. Windows와 Linux에서는 `userData/logs`를 쓴다.
- 패키징한 Linux 앱에서 사용자 데이터 폴더가 `Otalk`으로 만들어지고 그 안에 `logs`와 `Crashpad`가 생기는 것을 확인했다. macOS는 확인하지 못했다.

이 순서는 패키징 여부와 무관하게 같다. 개발 실행에서는 경로가 지금의 값(`Electron`)으로 고정되고 표시 이름만 바뀐다.

**Rationale**:

- `productName`은 설정 값이 `package.json`보다 우선한다(`app-builder-lib/appInfo.js:54`). `extraMetadata`는 앱 정보 계산 전에 메타데이터에 합쳐지고, 패키징한 앱의 `package.json`에도 들어간다.
  실행 중의 `app.name`은 패키징한 `package.json`의 `productName`에서 나오므로(`node_modules/electron/electron.d.ts:1442-1449`), 최상위 설정과 `extraMetadata` 두 곳에 모두 넣어야 한다.
- 실행 파일, macOS 앱 번들, 설치 폴더, Linux의 `/opt/<이름>`은 모두 제품명에서 만든 파일 이름을 쓴다(`appInfo.js:55-57`, `electron/electronMac.js:229`, `targets/FpmTarget.js:190`).
  파일 이름 정리 함수는 아포스트로피를 지우지 않는다.
- 제품명에 `O'talk`을 넣으면 Linux의 deb·rpm 설치 스크립트가 깨진다. 템플릿이 경로를 작은따옴표 문자열에 넣기 때문이다(`app-builder-lib/templates/linux/after-install.tpl:8,16,40`, `apparmor-profile.tpl:4`).
- `mac.extendInfo`는 `CFBundleName`과 `CFBundleDisplayName`을 정한 뒤에 덮어쓴다(`macPackager.js:437-438`, `:474-476`). `linux.desktop.entry`도 기본값 뒤에 펼쳐진다(`targets/LinuxTargetHelper.js:108-121`).
- `app.setName`은 Electron 내부의 이름만 바꾸고 운영체제가 쓰는 이름은 바꾸지 않는다(`electron.d.ts:1964-1973`). `userData`의 기본 경로가 이름에서 나오므로, 이름을 바꾸기 전에 경로를 고정해야 한다.
- 화면 문구의 `{appName}`과 창 제목, 트레이 툴팁은 모두 `app.name`을 쓴다(`src/app/mainWindow/mainWindow.ts:86`, `src/app/system/tray/tray.ts:26,42,165`, `src/app/menus/appMenu/file.ts:19` 등). 한 번의 `setName`으로 모두 바뀐다.
- `src/main/constants.ts:27`은 모듈을 읽는 시점에 `app.getPath('userData')`를 부른다. 그래서 bootstrap은 다른 모듈보다 먼저 실행되어야 하고, 번들 진입점의 첫 항목으로 두는 방법이 원본 파일을 가장 적게 고친다.

**Alternatives considered**:

- 제품명에 `O'talk`을 넣고 파일 이름만 `executableName`으로 바꾸는 방법: Linux 설치 스크립트가 깨지고, macOS 보조 앱 이름과 산출물 이름에 아포스트로피가 들어간다. 채택하지 않았다.
- `app.setName`을 쓰지 않고 `app.name`을 쓰는 곳마다 표시 이름으로 바꾸는 방법: 원본 파일 15곳 이상을 고쳐야 한다. 채택하지 않았다.
- macOS의 `CFBundleName`까지 `O'talk`으로 덮어쓰는 방법: Electron이 보조 앱을 찾을 때 이 이름을 쓴다는 주석이 있고(`electron/electronMac.js:44-46`), macOS 없이는 확인할 수 없다. 단계 1에서는 하지 않는다.

**`Otalk`으로 보이게 되는 표면**(FR-002에 따라 검증 기록에 남긴다):

| 운영체제 | 표면 | 이유 |
|---|---|---|
| Windows | 실행 파일과 설치 폴더, 작업 관리자의 설명(FileDescription), 산출물 파일 이름 | 패키징 도구가 제품명에서 만든다. 작업 관리자의 설명은 따로 바꾸는 설정이 없다(`winPackager.js:132-135`) |
| macOS | 앱 번들 파일 이름, 메뉴 막대의 앱 이름(`CFBundleName`), DMG의 볼륨 이름과 파일 이름 | 위의 `CFBundleName` 판단 |
| Linux | `/opt/Otalk`, 패키지 파일 이름 | 제품명에서 만든다 |

**미검증**: macOS 메뉴 막대와 Finder, Dock이 실제로 어떤 이름을 보여 주는지. macOS에서 `crashDumps`가 `userData`를 따라가는지. Windows의 MSI 빌드가 아포스트로피가 든 바로 가기 이름과 제품 표시 이름을 받아들이는지. 모두 CI가 만든 산출물로 확인한다(R10).

**구현에서 확인**: 패키징 도구는 패키지 설명과 desktop 항목의 `Comment`에 있는 곧은 아포스트로피를 굽은 아포스트로피(`’`)로 바꾼다(`app-builder-lib/appInfo.js:12,28`, `targets/FpmTarget.js:133,149`). desktop 항목의 `Name`과 실행 중의 이름은 곧은 아포스트로피 그대로다.

## R2. 실행 중의 이름이 파일이나 식별자로 쓰이는 곳

**Decision**: `app.name`이 표시가 아닌 용도로 쓰이는 곳은 기본 User-Agent 하나다. bootstrap이 앱 이름을 바꾼 직후에 기본 User-Agent(`app.userAgentFallback`)의 앱 이름 토큰을 `Mattermost/<버전>`으로 바꾼다. 자동 실행 등록 이름은 고치지 않는다.

| 위치 | 지금의 동작 | 바꾸는 내용 |
|---|---|---|
| `src/main/AutoLauncher.ts:18,28` | 자동 실행 항목의 이름으로 `app.name`을 넘긴다 | 고치지 않는다. `auto-launch`는 넘겨받은 이름을 버리고 실행 파일의 이름을 쓴다(`node_modules/auto-launch/dist/index.js`의 `fixOpts`). 항목의 이름은 Windows와 macOS에서 `Otalk`, Linux에서 `com.okrbest.otalk.Desktop`이다 |
| 기본 User-Agent | Electron이 `<앱 이름>/<버전>` 토큰을 넣는다. 원본에서는 이 토큰이 `Mattermost/<버전>`이다 | `brand/src/main/bootstrap.ts`가 `O'talk/…`이나 `Otalk/…`으로 시작하는 토큰을 `Mattermost/<버전>`으로 바꾼다 |
| `src/main/utils.ts:82,88` | 기본 User-Agent에서 `Mattermost`로 시작하는 토큰을 지우고 끝에 `Mattermost/<버전>`을 붙인다 | 고치지 않는다. 기본 User-Agent가 원본과 같은 모양이므로 원본 코드가 그대로 동작한다 |
| `src/main/utils.ts:132` | `tccutil reset ScreenCapture Mattermost.Desktop` | 앱 식별자를 브랜드 정의에서 읽는다 |

**Rationale**: Electron의 기본 User-Agent에는 `<앱 이름>/<버전>` 토큰이 들어간다. 이름이 바뀌면 원본의 필터가 그 토큰을 지우지 못해서, 서버로 가는 User-Agent에 아포스트로피가 든 `O'talk/…` 토큰이 남는다.
처음에는 서버 화면의 User-Agent를 만드는 `src/main/utils.ts`의 필터만 고쳤다. 코드 리뷰에서 그 필터를 거치지 않는 요청이 드러났다. 메인 프로세스가 직접 보내는 요청(서버 정보 조회, 사전 인증 확인)과 팝업 창, 내부 화면은 기본 User-Agent를 그대로 쓰므로 `O'talk/…` 토큰이 있고 `Mattermost/…` 토큰이 없었다. 원본에서는 이 요청들에 `Mattermost/<버전>`이 있다.
그래서 기본 User-Agent 자체를 원본과 같은 모양으로 맞추고 `src/main/utils.ts`의 필터는 원본으로 되돌렸다. 테스트용 빌드에서 메인 프로세스의 요청이 로컬 서버에 이 User-Agent로 도착하는 것을 확인했다.

자동 실행 항목은 처음에 `AutoLauncher.ts`가 파일 이름을 넘기게 고쳤으나, 라이브러리가 그 이름을 쓰지 않아서 효과가 없는 변경이었다. 코드 리뷰 뒤에 원본으로 되돌리고, 실제 라이브러리로 항목의 이름을 확인하는 테스트(`brand/src/contracts/autoLaunch.test.ts`)로 바꿨다.

**Alternatives considered**: User-Agent에 `Otalk/…` 토큰을 남기는 방법. 서버나 중간 장비가 토큰을 해석하는 방식에 따라 문제가 생길 수 있고 얻는 것이 없다.

## R3. 자산을 덮어쓰는 방법

**Decision**: 세 경로로 나눈다. `src/assets`의 파일은 고치지 않는다.

| 대상 | 방법 | 연결 지점 |
|---|---|---|
| 실행 중에 경로로 읽는 아이콘(트레이, 메뉴바, 상단 바, 알림, Linux 창 아이콘) | `brand/assets`를 같은 경로 구조로 두고, 복사 규칙을 하나 더해 `src/assets` 복사 뒤에 덮어쓴다(`force: true`, `priority: 10`) | `webpack.config.main.js` |
| 패키징이 읽는 아이콘과 배경 | `mac.icon`, `win.icon`, `linux.icon`, `dmg.background`, `linux.extraFiles`의 경로를 `brand/assets`로 지정한다. `directories.buildResources`는 그대로 둔다 | `electron-builder.ts` |
| 화면 안의 로고(React 컴포넌트)와 내려받기 썸네일 | 빌드할 때 `Logo`와 `LoadingIcon` 모듈, `thumbnails/mattermost.svg`를 `brand/src/renderer`의 대응 파일로 바꿔 끼운다 | `webpack.config.renderer.js` |

**Rationale**:

- 실행 중의 아이콘은 모두 `path.resolve(app.getAppPath(), 'assets')` 아래의 파일 경로로 읽는다(`src/app/system/tray/tray.ts:15,57-90`, `src/main/notifications/Mention.ts:15`, `src/app/windows/baseWindow.ts:63`).
  같은 이름의 파일을 덮어쓰면 코드를 고칠 필요가 없다.
- copy-webpack-plugin은 우선순위가 높은 규칙을 나중에 복사하고, `force`가 켜져 있을 때만 덮어쓴다(`node_modules/copy-webpack-plugin/README.md:487-555`).
- `electron-builder.ts`에는 아이콘 경로 지정이 없어서 `src/assets/icon.icns`와 `icon.ico`를 기본으로 찾는다(`electron-builder.ts:25`). 경로를 명시하면 다른 기본 자원의 탐색에 영향을 주지 않는다.
- 로고가 그려진 컴포넌트는 `src/renderer/components/Images/Logo.tsx`(마크와 "Mattermost" 글자)와 `LoadingAnimation/LoadingIcon.tsx`(움직이는 마크) 둘뿐이다. 나머지 그림은 제품명이 없는 삽화다.
  두 컴포넌트는 `renderer/components/…` 경로로 가져오므로 빌드 설정에서 바꿔 끼울 수 있다. Jest는 이 설정을 쓰지 않으므로 기존 테스트는 원본을 그대로 가져온다.
- **구현에서 확인**: 바꿔 끼우는 데는 웹팩의 `NormalModuleReplacementPlugin`을 쓴다. 풀린 파일의 절대 경로로 비교하므로 별칭으로 가져오든 상대 경로로 가져오든 바뀐다.
  이 플러그인에 경로만 주면 파일만 바뀌고 모듈의 기준 폴더(`context`)가 원본 위치로 남아서, 대체 파일 안의 상대 경로 import가 원본 폴더 기준으로 풀려 빌드가 실패한다.
  그래서 함수 형태로 주고 `resource`, `context`, `request`, `userRequest`를 함께 옮긴다(`brand/src/packaging/webpackRenderer.js`).
- `LoadingIcon`을 대체하는 파일은 `LoadingAnimation__compass-shrink` 같은 클래스 이름을 유지해야 한다. 애니메이션 코드가 이 이름에 의존한다(`src/renderer/components/LoadingAnimation/LoadingAnimation.tsx:66`).

**Alternatives considered**:

- `directories.buildResources`를 `brand/assets`로 바꾸는 방법: 아이콘 외의 기본 자원 탐색까지 옮겨져 영향 범위를 확인하기 어렵다.
- `Logo.tsx`와 `LoadingIcon.tsx`를 직접 고치는 방법: 원본 파일 수정이 늘고, 14KB짜리 경로 데이터가 원본과 충돌한다.

**함께 옮기는 파일**: `src/assets/linux/create_desktop_file.sh`와 `README.md`는 식별자와 안내문에 원본의 이름이 들어 있고 Linux 배포물에 실린다(`electron-builder.ts:111-115`).
브랜드용 사본을 `brand/assets/linux/`에 두고 `linux.extraFiles`가 그쪽을 싣게 한다. 원본 스크립트와 그 테스트(`src/assets/linux/create_desktop_file.test.js`)는 그대로 둔다.

## R4. 아이콘을 만드는 도구

**Decision**: `brand/tools/`에 도구 전용 패키지(자체 `package.json`과 lock 파일)를 두고, 판을 고정한 `sharp`(0.35.6)으로 그림을 만든다.
`.icns`와 `.ico`는 생성 스크립트가 직접 쓴다. 생성 결과를 커밋하므로 빌드와 CI는 이 도구를 설치하지 않는다.

**구현에서 확인**: 처음의 계획은 `.icns`와 `.ico`를 `node_modules/app-builder-bin`의 `icon` 명령으로 묶는 것이었다. 다음 이유로 바꿨다.

- 그 명령은 트레이 아이콘의 크기 구성(16·24·32·48·64)을 지정할 수 없다.
- 원본이 패키징 도구의 판을 올리면 출력이 달라질 수 있어서, 같은 원본에서 같은 결과가 나온다는 조건(FR-005)이 루트 의존성에 묶인다.
- 두 형식은 구조가 단순하다. `.ico`는 256 크기를 PNG로, 그보다 작은 크기를 32비트 비트맵으로 담고(원본 아이콘과 같다), `.icns`는 PNG 항목(`ic07`~`ic14`)을 담는다.
  16·32 크기의 ARGB 항목(`ic04`, `ic05`)은 넣지 않았다. 만든 `.icns`를 `app-builder icon --format set`이 읽는 것을 확인했다. macOS에서의 표시는 확인하지 못했다.
- 그림은 Figma의 PNG를 줄여 쓰지 않고 마크의 벡터 경로와 배경색으로 크기마다 다시 그린다. Figma의 PNG는 대조용이며, 512 크기로 그린 그림이 그 PNG와 다르면 스크립트가 멈춘다.
- Linux의 패키지 아이콘은 `.icns`가 아니라 `linux/app_icon.png`(512×512) 하나를 쓴다. deb의 `hicolor`에는 512 크기 하나만 들어간다.
- 앱 아이콘의 판은 모든 운영체제에서 모서리가 둥글다. 반지름은 Apple의 아이콘 격자(1024 가운데 824의 판, 185.4의 반지름)에서 가져온 비율로, 판의 한 변의 22.5%다.
  macOS는 그 격자대로 판 둘레에 여백을 두고, Windows와 Linux는 판이 그림을 채운다. 처음에는 Windows와 Linux를 여백 없는 정사각형으로 만들었다가 담당자의 결정(2027-01-01)으로 바꿨다.
  Figma에서 받은 정사각형 그림은 마크와 배경색이 서로 맞는지 대조하는 데에만 쓴다.

**Rationale**:

- 이 환경과 루트 의존성에는 SVG를 그림으로 바꿀 도구가 없다. `sharp`, `jimp`, `@resvg/resvg-js`가 `node_modules`에 없고, ImageMagick, `rsvg-convert`, Inkscape, Python의 PIL도 없다.
- `package.json`을 고칠 수 없으므로(FR-020) 루트 의존성으로 더할 수 없다.
- `app-builder`는 PNG 묶음에서 ICNS와 ICO를 만드는 `icon` 명령을 갖고 있고, 패키징 도구가 쓰는 것과 같은 실행 파일이다.

**Alternatives considered**:

- 시스템 도구를 설치해서 쓰는 방법: 개발자마다 판이 달라 같은 결과가 보장되지 않는다(FR-005).
- 설치된 Electron으로 SVG를 그려서 저장하는 방법: 의존성이 늘지 않지만 화면 없는 환경에서의 동작을 확인하지 못했다.
- Figma에서 모든 크기를 직접 내보내는 방법: Figma에는 단색 변형과 배지 변형이 없어서 합성 도구가 여전히 필요하다.

**만들 파일의 규격**(현재 파일을 읽어 확인했다):

| 묶음 | 파일 | 현재 규격 |
|---|---|---|
| 앱 아이콘 | `icon.icns`, `icon.ico` | ICNS는 1024까지의 크기 묶음, ICO는 256·128·64·48·32·16 |
| 알림·창 | `appicon_48.png`, `appicon_with_spacing_32.png`, `linux/app_icon.png` | 48×48, 32×32, 512×525 |
| Windows 트레이 | `windows/tray_{light,dark}{,_unread,_mention}.ico` | 16·24·32·48·64 크기의 32비트 항목 |
| macOS 메뉴바 | `osx/menuIcons/MenuIcon{,Unread}{16,20,24,32}Template{,@2x}.png` | 검정과 투명도만 쓴다. 읽지 않음은 오른쪽 아래에 점을 둔다 |
| Linux 상단 바 | `linux/top_bar_{dark,light}{,_unread,_mention}_16{,@2x}.png` | 16×16과 32×32. 배지는 오른쪽 아래 6×6 점이며 멘션은 `rgb(255,59,48)`, 읽지 않음은 `rgb(87,158,255)` |
| 설치 화면 | `osx/DMG_BG.png` | 542×353 |

`linux/app_icon.png`는 정사각형이 아니다. 대체 파일은 512×512로 만들고, 창 아이콘과 desktop 항목에서 제대로 보이는지 확인한다.

## R5. 문구의 제품명을 바꾸는 위치

**Decision**: 번역 카탈로그가 앱으로 들어오는 한 지점(`i18n/i18n.ts`의 `toMessages`)에 브랜드 문구 처리를 연결한다. 영어와 한국어를 포함한 모든 카탈로그 파일과 코드의 메시지 정의는 고치지 않는다.

브랜드 문구 처리는 로캘마다 다음을 한다.

1. 허용 목록의 키(제품명이 직접 적힌 12개)에서 번역문 안의 `Mattermost`를 표시 이름으로 바꾼다.
2. `brand/messages/<로캘>.json`에 그 키의 문구가 있으면 그 문구로 통째로 바꾼다. 치환만으로 문법이 맞지 않는 경우에 쓴다.
3. 허용 목록의 키가 그 로캘에 없으면 영어 문구를 같은 방식으로 처리해서 채운다.

**Rationale**:

- 모든 카탈로그는 `toMessages`를 거쳐 문자열 묶음이 되고(`i18n/i18n.ts:45-51`, `:85-87`), 메인 프로세스는 이 묶음을 직접 쓰며 화면은 IPC로 같은 묶음을 받는다(`src/main/i18nManager.ts:13-19,30,62`, `src/renderer/intl_provider.tsx:42-44`).
  이 한 곳에서 처리하면 메인과 화면, 모든 로캘에 적용된다.
- 번역문이 있으면 코드의 기본 문구보다 번역문이 먼저 쓰인다. 그래서 코드의 영어 문구만 `{appName}`으로 고쳐도 한국어를 포함한 다른 로캘은 바뀌지 않는다.
- 12개 키 가운데 6곳(`ConfigureServer.tsx`의 4개, `DeveloperModeIndicator.tsx`, `WelcomeScreen.tsx`)은 앱 이름 값이 그 파일에 없다. `{appName}`으로 바꾸려면 값을 전달하는 코드까지 고쳐야 한다.
- 원본이 제품명을 직접 적은 문구를 새로 추가해도, 허용 목록에 키를 더하는 것으로 끝난다. 원본 파일을 고치지 않는다.
- 키가 없는 로캘에서는 코드의 기본 문구가 그대로 나온다(`src/main/i18nManager.ts:14`). 기본 문구에는 `Mattermost`가 남아 있으므로 3번 단계가 필요하다. 예를 들어 `lt.json`에는 12개 중 1개가 없다.

**이 결정은 처음 승인된 전략 문서와 달랐다.** 전략 문서 7절과 15절 4번은 영어 문구 12개를 코드에서 `{appName}`으로 바꾸고 한국어 파일의 8개 키를 직접 고친다고 적었다.
담당자가 2026-12-31에 이 결정을 승인했고, 전략 문서의 6절, 7절, 15절을 같은 내용으로 고쳤다. 아래 표는 승인의 근거가 된 비교다.

| 비교 | 처음의 방식 | 이 결정 |
|---|---|---|
| 고치는 원본 파일 | 소스 6개, `i18n/en.json`, `i18n/ko.json`, 그리고 `i18n/i18n.ts` | `i18n/i18n.ts` 1개 |
| 원본이 새 문구를 추가했을 때 | 소스와 `en.json`, `ko.json`을 다시 고친다 | `brand/`의 허용 목록에 키를 더한다 |
| 파일과 화면의 차이 | 영어·한국어는 파일과 화면이 같다 | `en.json`에는 Mattermost로 적혀 있고 화면에는 O'talk으로 보인다. `brand/README.md`에 설명을 둔다 |

**Alternatives considered**: 처음의 방식(위 표). 원본 파일 수정이 8개 더 늘고, 원본의 번역 갱신과 충돌한다.

**주의할 문구**: 영어의 `renderer.components.developerModeIndicator.tooltip`은 "a Mattermost developer"여서 치환하면 "a O'talk developer"가 된다. `brand/messages/en.json`에 "an O'talk developer"로 된 문구를 둔다.
**구현에서 확인**: 한국어는 조사가 그대로 맞지 않는 문구가 하나 있었다. 환영 화면의 번역문이 `Mattermost는`이어서 치환하면 `O'talk는`이 된다.
`O'talk`은 받침으로 끝나므로 `brand/messages/ko.json`에 `O'talk은`으로 된 문구를 두었다. 한국어의 나머지 문구에는 제품명 뒤에 조사가 붙지 않는다.
다른 언어에서 제품명에 어미나 하이픈이 붙은 형태(독일어 `Mattermost-Server`, 핀란드어 `Mattermostin`, 크로아티아어 `Mattermosta`)는 치환만 한다.
로캘 28개의 12개 키 가운데 번역문에 `Mattermost`가 없는 것은 한국어의 4개(제품명을 옮기지 않은 번역)이고, 키 자체가 없는 것은 리투아니아어의 1개다.
표시 이름의 아포스트로피는 ICU 문구 형식에서 글자 그대로 나온다(`intl-messageformat` 10.5.11로 확인했다. 아포스트로피는 중괄호 앞에서만 인용의 시작이 된다).

**함께 바뀌는 메뉴**: "Mattermost Academy" 항목은 Academy 주소가 비어 있으면 메뉴에 나오지 않는다(`src/app/menus/appMenu/help.ts:45-53`). 주소를 비우는 것으로 숨기고 코드는 고치지 않는다.

## R6. 주소와 업데이트 설정

**Decision**: `src/common/config/buildConfig.ts`와 `src/common/constants.ts`의 값을 브랜드 정의에서 읽는다.

| 값 | 위치 | 단계 1의 값 |
|---|---|---|
| 업데이트 확인 여부 | `buildConfig.ts:37` | 끈다. 꺼져 있으면 자동 확인을 하지 않고 업데이트 메뉴도 나오지 않는다(`src/common/config/index.ts:224-225`, `src/app/menus/appMenu/help.ts:21`) |
| 업데이트 주소, Mac App Store 주소, Microsoft Store 주소 | `buildConfig.ts:38-40` | 비운다. 두 스토어 주소는 Mattermost의 등록 항목을 가리킨다 |
| Linux 안내 주소, 릴리스 주소 | `buildConfig.ts:41-42` | `https://okr.best` |
| 사용자 안내서, 호환성 안내 | `constants.ts:52,56` → `buildConfig.ts:33,35` | `https://okr.best` |
| Academy | `constants.ts:53` → `buildConfig.ts:34` | 비운다 |
| 문제 신고(두 종류), 변경 기록 | `constants.ts:54,55,57` | `https://okr.best` |
| 연결 확인 | `constants.ts:46` | `https://team.okrbest.com/api/v4/system/ping` |
| 자동으로 허용하는 스킴 | `buildConfig.ts:44-45` | `otalk`을 더한다 |
| 설치 파일 이름의 접두사 | `src/main/updateNotifier.ts:236` | 패키지 이름을 읽는다. 단계 1에서는 쓰이지 않지만 산출물 이름과 어긋나지 않게 한다 |

**Rationale**: 연결 확인은 응답이 JSON이고 `status`가 `OK`인지 본다(`src/main/diagnostics/steps/internal/utils.ts:63-79`). 지정한 서버 주소가 같은 형식으로 응답하는 것을 2026-12-31에 확인했다.
오류 보고는 빌드 환경 변수가 없으면 꺼져 있다(`webpack.config.base.js:21`). 단계 1에서는 변수를 주지 않는다.

**확인한 것**: `npm run check-build-config`의 검사 스크립트(`scripts/check_build_config.js`)는 서버 관리가 꺼져 있는데 기본 서버가 없는 경우만 실패로 본다. 빈 주소는 문제가 되지 않는다.
다만 이 명령은 `buildConfig.ts`를 단독으로 컴파일하므로, 이 파일과 `src/common/constants.ts`가 값을 읽는 방법에 제약이 있다(R13).

## R7. URL 스킴

**Decision**: `mattermost`를 그대로 두고 `otalk`을 더한다. 들어온 `otalk://` 링크는 진입 지점에서 `mattermost://`로 바꿔서 뒤의 처리를 그대로 쓴다.

| 위치 | 바꾸는 내용 |
|---|---|
| `electron-builder.ts:60-66` | 프로토콜 이름을 표시 이름으로, 스킴을 `otalk`과 `mattermost`로 한다 |
| `src/main/app/initialize.ts:237` | 실행 중에 두 스킴을 모두 등록한다 |
| `src/main/ParseArgs.ts:18`, `src/main/app/utils.ts:51` | 명령줄 인자에서 두 스킴을 모두 찾고, `otalk://`을 `mattermost://`로 바꾼다 |

**Rationale**: 스킴을 비교하는 코드는 `MATTERMOST_PROTOCOL` 상수 하나에 묶여 있다(`src/common/constants.ts:22`, `src/app/views/webContentEventsCommon.ts:53,86`). 진입 지점에서 한 번 바꾸면 이 코드들을 고치지 않아도 된다.
개발용 스킴 `mattermost-dev`는 종단 테스트가 쓰므로 그대로 둔다.

**Alternatives considered**: 상수를 목록으로 바꿔 모든 비교를 고치는 방법. 고치는 파일이 늘어난다.

## R8. Windows 설치 프로그램의 템플릿 패치

**Decision**: `patches/app-builder-lib+26.6.0.patch`를 고쳐서 값이 아니라 변수를 쓰게 한다.

| 줄 | 지금의 내용 | 바꾸는 내용 |
|---|---|---|
| `:73` | `Target="Mattermost.exe"` | 파일 이름에서 만든 실행 파일 이름 |
| `:72` | "Mattermost is still running…" | 표시 이름을 쓰는 문장 |
| `:35` | `<Product … Name="${productName}">` | 표시 이름용 변수. 값은 `extraMetadata`로 전달한다 |
| `:43`, `:55-61` | Mattermost의 예전 설치본을 찾아 정리하는 부분 | 뺀다. O'talk은 별개의 제품이므로 Mattermost의 설치본을 건드리면 안 된다(FR-007) |

**Rationale**: 이 패치는 MSI 템플릿과 생성 코드를 함께 고치고 있다. 값을 직접 적으면 브랜드 값이 정의 밖에 생기므로(FR-020), 패키징 설정이 넘겨주는 값을 읽게 한다.
`:43`의 업그레이드 식별자와 `:55`의 `Programs\mattermost-desktop` 탐색은 Mattermost의 예전 설치 프로그램에서 넘어오는 사용자를 위한 것이다.

**구현에서 확인**: 템플릿이 받는 변수는 `MsiTarget.js`가 돌려주는 객체의 항목이다(공통 설치 옵션, `productName`, `upgradeCode`, `manufacturer` 등). `msi` 설정에는 정해진 항목만 쓸 수 있어서 표시 이름은 패키징된 `package.json`의 `productDisplayName`으로 넘긴다.
패치의 `MsiTarget.js`에 템플릿 변수 두 개를 더했다: `productDisplayName`(없으면 `productName`)과 `mainExecutableName`(`<파일 이름>.exe`).
Mattermost의 예전 설치본을 찾는 `<Upgrade>`를 뺐으므로 바로 가기 조건의 `PREVMSIINSTALLER`도 뺐다. `MajorUpgrade AllowDowngrades`와 그 밖의 변경은 그대로 두었다.
패치한 템플릿을 패키징 도구와 같은 방법(ejs)으로 렌더링한 결과는 올바른 XML이고, 제품 이름은 `O&#39;talk`으로 들어간다(`brand/src/contracts/osIdentity.test.ts`).

**미검증**: 아포스트로피가 든 값으로 WiX가 끝까지 빌드되는지. 실패하면 "앱 및 기능"의 이름을 `Otalk`으로 두고 검증 기록에 적는다.

**유지 비용**: 이 패치 파일은 원본이 패키징 도구의 판을 올릴 때마다 이름이 바뀐다. 그때마다 위 변경을 다시 적용해야 하며, 원본 동기화의 보호 경로에 `patches/`를 넣는다.

## R9. 원본 파일의 연결 지점 전수 목록

조사에서 확인한, 단계 1에서 고치는 원본 파일이다. 처음의 추정(약 15개)보다 늘었다. 아래 표의 17개 행에 원본 파일 18개가 있다(9번 행이 파일 2개다).
1~3번은 내보내는 설정을 감싸는 줄만 고친다(R14). 5~14번 가운데 값만 필요한 곳은 `common/brandValues`에서 읽고(R13),
로직이 필요한 곳(8번과 9번의 딥링크, 14번의 사이트 이름 판별, 15번의 문구 처리)은 `brand/src/`의 함수를 부른다.

| 번호 | 파일 | 연결하는 내용 | 근거 |
|---|---|---|---|
| 1 | `electron-builder.ts` | 제품명과 메타데이터의 주입, 앱 식별자, 프로토콜, Linux 실행 파일 이름, 표시 이름 항목, upgradeCode, 아이콘·정책·고지 파일의 경로, 권한 안내문 | R1, R3, R7 |
| 2 | `webpack.config.main.js` | 진입점 앞에 bootstrap, 자산 덮어쓰기 복사 규칙 | R1, R3 |
| 3 | `webpack.config.renderer.js` | 내부 화면 16개의 HTML 제목, 로고 모듈과 썸네일 바꿔 끼우기 | R3 |
| 4 | `scripts/afterpack.js` | fuses를 설정할 실행 파일 이름을 패키징 정보에서 읽는다(`:27,30`) | R10 |
| 5 | `src/main/app/initialize.ts` | AppUserModelID(`:334`), 두 스킴 등록(`:237`) | R7 |
| 6 | `src/main/notifications/dnd-windows.ts` | AppUserModelID(`:23`) | |
| 7 | `src/main/utils.ts` | 권한 초기화 명령의 식별자(`:132`) | R2 |
| 8 | `src/app/views/webContentEventsCommon.ts` | 서버 화면 안에서 누른 링크의 스킴 판별(`:53,86`) | R7 |
| 9 | `src/main/ParseArgs.ts`, `src/main/app/utils.ts` | 딥링크 스킴 판별(`:18`, `:51`) | R7 |
| 10 | `src/main/updateNotifier.ts` | 설치 파일 이름의 접두사(`:236`) | R6 |
| 11 | `src/common/config/policyConfigLoader.ts` | 정책 레지스트리 경로(`:14`) | |
| 12 | `src/common/config/buildConfig.ts` | 주소와 업데이트 설정, 허용 스킴 | R6 |
| 13 | `src/common/constants.ts` | 연결 확인 주소와 기본 링크(`:46,52-57`) | R6 |
| 14 | `src/app/serverHub.ts` | 서버의 기본 사이트 이름 비교(`:401`) | 아래 |
| 15 | `i18n/i18n.ts` | 브랜드 문구 처리 | R5 |
| 16 | `patches/app-builder-lib+26.6.0.patch` | MSI 템플릿 | R8 |
| 17 | `.eslintrc.json` | `brand/`의 헤더 규칙과 테스트 환경 | |

11번의 macOS 쪽은 고칠 곳이 없다. `policyConfigLoader.ts`는 `cf-prefs`의 `getPreferenceValue`를 도메인 없이 부르고, 그 모듈은 도메인이 없으면 `kCFPreferencesCurrentApplication`을 쓴다(`node_modules/cf-prefs/preferences.mm:180-196`). 그래서 정책 도메인은 앱의 bundle ID(`com.okrbest.otalk.Desktop`)가 된다.

**구현에서 확인**: 원본과 다른 원본 파일은 위 18개와 아래 테스트 5개, 그리고 워크플로 도입 때 고친 `AGENTS.md`와 `.gitignore`를 더해 25개다. 연결 지점 목록과 변경 고지 파일에는 25개를 모두 적었다(FR-024).
`src/main/ParseArgs.ts`, `src/main/app/initialize.ts`, `src/app/views/webContentEventsCommon.ts`에서는 쓰이지 않게 된 `MATTERMOST_PROTOCOL` import를 함께 지웠다.
코드 리뷰 뒤에 8번이 `src/main/AutoLauncher.ts`에서 `src/app/views/webContentEventsCommon.ts`로 바뀌었다. 개수는 그대로 25개다.

값이 바뀌어서 함께 고쳐야 하는 원본 테스트는 다음과 같다.

| 파일 | 단정하는 값 |
|---|---|
| `src/common/config/policyConfigLoader.test.js:28,48,123,134,137` | `SOFTWARE\Policies\Mattermost` |
| `src/app/menus/appMenu/help.test.js:294,310` | 문제 신고 주소 |
| `e2e/specs/server_management/popout_windows.test.ts:145-146` | HTML 제목의 `Mattermost` |
| `e2e/specs/menu_bar/help_menu.test.ts:147` | `docs.mattermost.com` |
| `e2e/specs/policy/policy.test.ts:18-19` | 정책 레지스트리 경로 |

`app.name`을 `'Mattermost'`로 흉내 내는 단위 테스트(`sentryHandler.test.js`, `permissionsManager.test.js` 등)는 스스로 값을 정하므로 영향이 없다.

**14번의 이유**: 앱은 서버의 사이트 이름이 기본값 `Mattermost`이면 서버 이름을 호스트 이름에서 만든다(`src/app/serverHub.ts:401`). OKR Best 서버의 기본 사이트 이름은 `O'talk`이다(서버 저장소의 `TeamSettingsDefaultSiteName`).
이 비교가 `O'talk`도 기본값으로 보게 해야, 사이트 이름을 정하지 않은 OKR Best 서버를 여러 개 등록했을 때 모두 같은 이름이 되지 않는다.

**고치지 않기로 한 곳**:

| 파일 | 이유 |
|---|---|
| `package.json`, `src/assets/**`, `i18n/*.json`, `resources/**`, 코드의 메시지 정의 | 명세의 제약(FR-020)과 R5 |
| `scripts/linux_dev_setup.js` | 개발자의 컴퓨터에서만 쓰는 개발용 desktop 항목이다. 전략 문서는 연결 지점으로 적었지만 배포물에 들어가지 않으므로 뺀다 |
| `scripts/release.sh`, `scripts/generate_release_*.sh`, `scripts/generate_latest_version.sh`, `.github/workflows/**`, `fastlane/**` | 릴리스와 배포는 `003-otalk-distribution`에서 다룬다 |
| `electron-builder.ts`의 `mas` 블록과 `azureSignOptions`, `resources/mac/entitlements.mas.plist` | Mac App Store는 범위 밖이고, 서명 설정은 환경 변수가 없으면 동작하지 않는다 |
| `src/main/sessionAttributes/collector/macSessionAttributeCollector.ts:149,220`의 `'mattermost-desktop'`, `src/renderer/utils.ts:51`의 클래스 이름 | 사용자에게 보이지 않는 내부 식별자다 |

## R10. 빌드와 직접 확인

**Decision**: 세 운영체제의 패키지는 포크 저장소의 CI로 만들고, Linux는 로컬에서도 만든다. 직접 설치해 확인하는 대상은 운영체제마다 하나다.

| 운영체제 | 패키지를 만드는 곳 | 직접 확인할 대상 | 확인하는 사람의 환경 |
|---|---|---|---|
| Linux | 로컬(WSL2)과 CI | `deb` | WSL2 |
| Windows | CI | `msi` | WSL2를 돌리는 Windows |
| macOS | CI | `dmg` | Mac이 있으면 확인하고, 없으면 미검증으로 적는다 |

**Rationale**:

- `.github/workflows/ci.yaml`은 PR이 열리면 시크릿 없이 Linux(`package:linux-tar`), Windows(`package:windows`), macOS(`package:mac`) 패키지를 만들고 산출물로 올린다(`ci.yaml:37,124,170`).
  포크 저장소에서 Actions가 동작하는 것을 실행 이력으로 확인했다.
- 패키징 도구는 서명 정보가 없으면 Apple Silicon용과 유니버설 빌드에 임시 서명을 적용한다(`app-builder-lib/macPackager.js:215,249-251`).
  내려받은 앱은 격리 속성을 지우면(`xattr -dr com.apple.quarantine`) 실행할 수 있다.
- `scripts/afterpack.js`는 fuses를 바꿀 실행 파일을 이름으로 찾는데, Windows와 macOS는 이름이 직접 적혀 있다(`:27,30`). 패키징 정보의 파일 이름(`context.packager.appInfo.productFilename`)을 읽게 한다.
  Linux는 이미 패키징 정보에서 읽는다(`:32`). macOS의 ASAR 무결성 검사는 켜진 채로 둔다.

**미검증**: CI의 `package:linux-tar`는 `tar.gz`만 만든다. `rpm`과 `flatpak`은 로컬에 도구가 있어야 만들 수 있다. 만들지 못한 대상은 검증 기록에 미검증으로 적는다(SC-009).

**코드 리뷰 뒤에 확인**: 위 표의 "macOS, CI, `dmg`"는 틀렸다. CI의 macOS 작업은 `CI_MAC_ZIP_ONLY`를 켜고(`.github/workflows/ci.yaml:143`), 그때 `electron-builder.ts`가 macOS의 대상을 `zip`으로 줄인다. CI가 만드는 것은 Linux의 `tar.gz`, Windows의 `zip`과 `msi`, macOS의 `zip`이다.
`dmg`는 Mac에서 직접 만들어야 하고, `flatpak`은 도구가 있는 Linux에서 만들어야 한다. 두 대상을 만드는 과제는 tasks.md의 Convergence 단계에 있다.

**Linux의 창 식별자**: desktop 항목의 `StartupWMClass`는 실행 중인 창의 `WM_CLASS`와 같아야 작업 표시줄에서 아이콘이 묶인다.
계획을 쓸 때는 Electron이 `WM_CLASS`를 어떻게 정하는지 설치된 코드에서 확인하지 못했다(구현에서 재서 확인했다. 아래에 있다). 원본은 실행 파일 이름, `desktopName`, `StartupWMClass`를 모두 같은 값으로 둔다(`electron-builder.ts:96-101`).
같은 방식을 따르되, 로컬에서 패키징한 앱의 `WM_CLASS`를 `xprop`으로 재서 `StartupWMClass`를 그 값에 맞춘다.

**구현에서 확인(예전 식별자 `com.okrbest.otalk.desktop`으로 잰 기록이다. 지금의 값은 이 절의 끝에 있다)**: Electron 45.8.0은 패키징된 `package.json`의 `desktopName`에서 끝의 `.desktop`을 떼어 창의 클래스를 만든다(X11에서 `xwininfo`로 쟀다).

| `desktopName` | 창의 `WM_CLASS` |
|---|---|
| `com.okrbest.otalk.desktop` | `com.okrbest.otalk` |
| `com.okrbest.otalk.desktop.desktop` | `com.okrbest.otalk.desktop` |
| `com.Mattermost.Desktop`(원본) | `com.Mattermost.Desktop` |

앱 식별자가 `.desktop`으로 끝나기 때문에 원본처럼 `desktopName`에 식별자를 그대로 넣으면 마지막 마디가 떨어져 나간다. 원본의 값은 대문자 `D`여서 떼어지지 않는다.
그래서 `desktopName`은 `com.okrbest.otalk.desktop.desktop`으로 하고, `StartupWMClass`는 잰 값인 `com.okrbest.otalk.desktop`으로 둔다. 이 값은 desktop 파일의 이름과도 같다. Wayland의 앱 ID는 재지 못했다.

**앱 식별자를 바꾼 뒤의 측정(2027-01-01)**: 담당자가 앱 식별자를 `com.okrbest.otalk.Desktop`으로 정했다(spec.md의 Clarifications). 위의 표와 설명은 예전 식별자로 잰 기록이다.
새 식별자로 패키징한 앱에서 다시 쟀다(Electron 45.8.0, X11, `xwininfo`).

| `desktopName` | 창의 `WM_CLASS`(인스턴스 이름, 클래스) | desktop 파일 |
|---|---|---|
| `com.okrbest.otalk.Desktop.desktop` | `com.okrbest.otalk.desktop`, `com.okrbest.otalk.Desktop` | `com.okrbest.otalk.Desktop.desktop` |

- `desktopName`은 여전히 desktop 파일의 이름(앱 식별자에 `.desktop`을 붙인 값)이다. Electron이 확장자를 떼어 클래스를 만들므로 클래스가 앱 식별자와 같아진다.
- 인스턴스 이름은 소문자로 바뀌고 클래스는 대소문자가 그대로다. 원본도 같은 모양이었다(`com.mattermost.desktop`, `com.Mattermost.Desktop`).
- `StartupWMClass`는 클래스와 같은 `com.okrbest.otalk.Desktop`으로 둔다. `brand/src/contracts/osIdentity.test.ts`가 기록한 클래스와 `desktopName`의 관계를 검사한다.
- Wayland의 앱 ID는 여전히 재지 못했다.

## R11. 브랜드 점검과 유지 항목 테스트

**Decision**: 점검과 테스트를 Jest 테스트로 쓰고 `brand/src/` 아래에 둔다. `npm run check`가 실행하는 단위 테스트에 포함된다.

**Rationale**: Jest는 경로에 `src` 디렉터리가 있는 `*.test.ts`를 모두 실행한다(`package.json`의 `jest.testMatch`가 `**/src/**/*.test.ts`). `brand/src/…`도 여기에 맞으므로 `package.json`을 고치지 않고 품질 게이트에 들어간다.
CI의 테스트 단계(`.github/actions/test/action.yaml`)도 같은 명령을 실행한다.

| 점검 | 내용 | 대응하는 요구사항 |
|---|---|---|
| 직접 적힌 식별자 | `brand/`, `specs/`, `spec-docs/` 밖의 추적 파일에 브랜드 정의의 값(앱 식별자, 파일 이름, 패키지 이름, 연락처 등)이 직접 적혀 있으면 실패한다 | FR-021 |
| 남은 제품명 | 브랜드 문구 처리를 거친 영어와 한국어 문구에 허용 목록 밖의 `Mattermost`가 있으면 실패한다 | FR-014, FR-021 |
| 자산 목록 | `src/assets`의 브랜드 대상 경로에 있는 파일마다 `brand/assets`에 대응 파일이 있는지 본다. 브랜드와 무관한 파일(글꼴, 소리, 일반 썸네일)은 제외 목록에 둔다 | FR-021 |
| 변경 고지 | 연결 지점 목록, 변경 고지 파일, 운영 문서의 표가 같은 파일을 가리키는지와, 목록의 파일마다 연결한 흔적이 있는지 본다. Git 이력을 쓸 수 있으면 원본과의 차이로도 비교한다 | FR-023, FR-024 |
| 유지 항목 | User-Agent에 `Mattermost/`와 `Electron`이 있는지, 패키징 설정의 스킴에 `mattermost`와 `otalk`이 있는지, 쿠키 이름과 플러그인 ID가 브랜드 정의의 유지 값과 같은지 본다 | FR-010~FR-013 |
| 경로 | bootstrap이 고정한 경로와 패키징 설정에서 나오는 파일 이름에 아포스트로피가 없는지 본다 | FR-003 |

네 점검에는 일부러 위반을 넣은 입력으로 실패를 확인하는 테스트를 함께 둔다(SC-008).

**Alternatives considered**: `scripts/*.test.mjs`에 두고 `npm run test:i18n-scripts`가 실행하게 하는 방법. 동작하지만 번역 도구 검사라는 이름의 명령에 얹히게 되고, 원본이 그 명령의 범위를 바꾸면 빠진다.

**한계**: `npm run check-types`는 `src/` 아래만 본다(`tsconfig.json`의 `include`). `brand/src`의 파일은 `src/`에서 가져오는 것만 타입 검사를 받는다. 테스트 파일은 Jest가 실행할 때만 검사된다.
CI는 얕은 체크아웃이어서 Git 이력 비교는 로컬에서만 동작한다.

## R12. 브랜드 정의의 형식

**Decision**: 값은 `brand/brand.json` 한 파일에 둔다. 코드는 `brand/src/`에 둔다.

**Rationale**: 값을 읽는 쪽이 여러 종류다. `electron-builder.ts`와 웹팩 설정은 `require`로, `brand/src/`의 코드는 상대 경로 import로(`tsconfig.json`의 `resolveJsonModule`이 켜져 있다), 도구 스크립트는 파일 읽기로 같은 JSON을 읽을 수 있다.
웹팩은 `node_modules` 밖의 모든 `.ts`를 변환하므로(`webpack.config.base.js:36-40`) `brand/src`도 번들에 들어간다.
`src/`에서 `brand/src/`의 코드를 가져올 때는 경로 별칭을 쓰지 않고 상대 경로를 쓴다. 별칭은 웹팩, 타입 설정, Jest 설정(`package.json`)에 각각 더해야 하는데 뒤의 둘은 고칠 수 없거나 고치지 않는 편이 낫다.
`src/`의 파일이 **값**을 읽을 때는 `brand.json`을 직접 가져오지 않고 R13의 사본을 쓴다.

**Alternatives considered**: TypeScript 파일로 정의하는 방법. 주석을 달 수 있지만 `.mjs` 도구 스크립트와 `electron-builder.ts`가 읽기 번거롭다. 값의 설명은 `brand/README.md`와 `data-model.md`에 둔다.

## R13. `src/`의 파일이 브랜드 값을 읽는 방법

**Decision**: `brand/brand.json`의 내용을 그대로 옮긴 사본 `src/common/brandValues.ts`를 스크립트(`brand/tools/sync-brand-values.mjs`)로 만들어 커밋한다.
`src/`의 연결 지점은 값을 `common/brandValues`로만 읽는다. `brand/src/`의 코드와 빌드 설정은 `brand.json`을 직접 읽는다. 사본이 정의와 다르면 테스트가 실패한다.

**Rationale**:

- `npm run check-build-config`는 `tsc ./src/common/config/buildConfig.ts --outDir dist --baseUrl src --skipLibCheck`를 실행한 뒤 `dist/common/config/buildConfig`를 읽는다(`package.json:24`, `scripts/check_build_config.js:4`).
  이 컴파일은 `tsconfig.json`을 쓰지 않으므로 JSON 가져오기가 꺼져 있고, 출력 경로는 입력 파일들의 공통 상위 디렉터리를 기준으로 정해진다.
- 임시 디렉터리에서 같은 명령으로 재현했다. `buildConfig.ts`가 `constants.ts`를 거쳐 `brand/`의 파일을 가져오면 두 가지가 실패한다.
  JSON을 가져오는 경우에는 `TS2732` 오류로 종료 코드 2가 나온다. JSON 없이 `.ts`만 가져오는 경우에도 출력이 `dist/src/common/config/buildConfig.js`로 옮겨져서 검사 스크립트가 파일을 찾지 못한다.
- `npm run check`와 `npm run build-prod`가 모두 이 명령을 실행하므로, 실패하면 품질 게이트와 패키징이 함께 막힌다. `package.json`은 고칠 수 없다(FR-020).
- 이 컴파일에 걸리는 파일은 `buildConfig.ts`와 그것이 가져오는 `src/common/constants.ts`뿐이다. 그래도 `src/`의 모든 연결 지점이 같은 방법으로 값을 읽게 하면 규칙이 하나가 되고,
  `npm run check-types`가 값의 사용을 검사한다(`brand/src`는 이 검사의 범위 밖이다. R11의 한계).
- 사본을 `src/common/`에 두고 다른 파일을 가져오지 않게 하면 같은 명령이 끝까지 통과한다(재현함). 출력 위치는 지금과 같은 `dist/common/config/buildConfig.js`다.
- 사본을 가져오는 경로에도 조건이 있다. `buildConfig.ts`와 `constants.ts`는 상대 경로(`../brandValues`, `./brandValues`)로 가져와야 한다.
  이 컴파일은 별칭을 실행할 수 있는 경로로 바꾸지 않아서, `common/brandValues`로 가져오면 검사 스크립트가 모듈을 찾지 못한다(재현함).
  원본의 `buildConfig.ts`가 `'../../common/constants'`라는 상대 경로를 쓰는 것도 같은 이유다. 그 밖의 연결 지점은 기존 별칭 `common/brandValues`로 가져오며, 웹팩, 타입 설정, Jest 설정을 고치지 않는다.

**Alternatives considered**:

- `buildConfig.ts`와 `constants.ts`에 값을 직접 적고 테스트로 정의와 비교하는 방법: 주소를 바꿀 때 세 곳을 고쳐야 한다. 도움말 계열의 전용 주소(전략 문서 16절의 U2~U5)를 나중에 구축할 계획이므로 고치는 곳이 하나여야 한다.
- 빌드할 때 `buildConfig` 모듈을 바꿔 끼우는 방법: `constants.ts`의 주소는 여러 모듈이 직접 쓰므로 해결되지 않는다.
- 컴파일 시점 상수(`DefinePlugin`)로 넣는 방법: Jest의 전역 목록이 `package.json`에 있어서 더할 수 없고, 검사 스크립트가 컴파일 결과를 Node로 읽을 때 상수가 없어서 실패한다.

**규칙**: 사본은 손으로 고치지 않는다. `brand.json`을 고친 뒤 스크립트를 다시 실행한다. 사본은 `src/` 안에 있지만 포크가 소유하는 파일이며, OKR Best Inc의 헤더를 쓰도록 `.eslintrc.json`의 재정의에 넣는다.

## R14. 빌드 설정을 연결하는 방식

**Decision**: `electron-builder.ts`, `webpack.config.main.js`, `webpack.config.renderer.js`는 내보내는 설정을 `brand/src/packaging/`의 함수로 감싸는 줄만 고친다.
브랜드에 관한 설정 값은 모두 그 함수들(`builder.js`, `webpackMain.js`, `webpackRenderer.js`) 안에서 덮어쓴다.

**Rationale**:

- 원본의 최근 300개 커밋에서 `electron-builder.ts`는 7번 바뀌었다. 이 파일의 여러 블록을 직접 고치면 충돌 범위가 넓어진다. 감싸는 방식에서는 원본의 변경이 그대로 들어오고 브랜드 값은 그 위에 다시 적용된다.
- 패키징 도구는 `.ts` 설정 파일을 jiti로 읽으므로(`app-builder-lib/util/config/load.js:14-38`) 설정 파일 안의 `require`로 `brand/`의 CommonJS 모듈과 JSON을 읽을 수 있다.
- 최종 설정이 함수의 반환값이 되므로 Jest로 검사할 수 있다. 이름, 식별자, 스킴, 아이콘 경로, 정책 파일의 경로를 단정하고, 허용한 블록(`mas`, 서명 설정) 밖에 `Mattermost`라는 문자열이 남아 있지 않은지도 본다.
  원본이 새 내부 화면이나 새 설정 값을 추가했을 때 이 테스트가 알려 준다(US6).
- 여러 사용자 시나리오가 패키징 설정을 고치지만, 원본 파일은 기반 단계에서 한 번만 고치고 그 뒤에는 포크 소유의 파일만 고친다.

**Alternatives considered**: 원본 설정 파일의 값을 자리마다 직접 고치는 방법. 단순하지만 `electron-builder.ts`의 10여 곳과 `webpack.config.renderer.js`의 제목 16줄이 원본과의 차이로 남는다.

**구현에서 확인**: `webpackRenderer.js`는 `HtmlWebpackPlugin` 인스턴스의 `userOptions`를 읽어 같은 옵션과 바꾼 제목으로 인스턴스를 새로 만든다. 설치된 판(5.5.0)에서 동작했고, 빌드한 HTML 16개의 제목이 모두 바뀌었다. 제목 16줄을 직접 고치지 않았다.
웹팩 설정 두 개는 원본의 줄을 고치지 않고 파일 끝에 `module.exports = applyBrand(module.exports);` 한 줄을 더하는 방식으로 감쌌다. `electron-builder.ts`는 마지막 내보내기 줄을 바꿨다.
패키징 설정을 감싸는 함수는 받은 설정을 바꾸지 않고 새 객체를 돌려주며, 이름·자산·식별자·스킴·권한 안내문·정책 템플릿·변경 고지 파일을 차례로 덮어쓴다.
`brand/src/packaging/`의 파일은 설정 파일에 맞춰 CommonJS로 쓰므로 `.eslintrc.json`의 재정의에서 `import/no-commonjs`를 끈다.

## 미결 사항과 확인이 필요한 결정

| 항목 | 상태 |
|---|---|
| R5의 문구 처리 방식이 처음 승인된 전략 문서와 달랐다 | 담당자가 2026-12-31에 승인했다. 전략 문서를 고쳤다 |
| R9의 14번(서버의 기본 사이트 이름에 `O'talk`을 더한다) | 담당자가 2026-12-31에 승인했다. 명세에 FR-026으로 넣었다 |
| R13의 사본 파일, R14의 감싸는 방식 | 과제를 쓰면서 정한 구현 방법이다. 승인된 방식(브랜드 오버레이)의 범위 안이다 |
| macOS의 메뉴 막대 이름이 `Otalk`으로 보인다(R1) | 받아들이는 한계로 적었다. Mac에서 확인할 수 있으면 `CFBundleName`을 바꾸는 방법을 시험한다 |
| Windows 작업 관리자의 설명이 `Otalk`으로 보인다(R1) | 받아들이는 한계다. 바꾸려면 패키징 도구의 패치를 더 넓혀야 한다 |
| WiX가 아포스트로피를 받아들이는지(R8) | 확인하지 못했다. Windows 패키지를 만들 CI 실행이 필요하다 |
| Linux의 `WM_CLASS`(R10) | X11에서 쟀다. `desktopName`에 `.desktop`을 붙여야 한다는 것을 확인했다. Wayland는 재지 못했다 |
| bootstrap이 고정할 경로(R1)와 `electron-log`의 로그 폴더 | Linux에서 실험으로 확인하고 계획을 고쳤다. macOS는 확인하지 못했다 |
