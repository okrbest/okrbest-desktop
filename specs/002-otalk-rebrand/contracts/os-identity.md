# Contract: 운영체제에 보이는 이름과 식별자

설치한 O'talk이 운영체제와 관리자에게 내보이는 값이다. 사용자와 관리자가 관찰할 수 있고, 첫 배포 뒤에 바꾸면 기존 설치본과 어긋나므로 약속으로 다룬다.
값의 출처는 `brand/brand.json`이며 필드의 뜻은 [data-model.md](../data-model.md)에 있다.

## 이름이 보이는 곳

| 운영체제 | 표면 | 보이는 값 | 비고 |
|---|---|---|---|
| 공통 | 창 제목, 메뉴, 대화상자, 트레이 툴팁, 알림을 보낸 앱 이름, 문구의 제품명 | `O'talk` | 실행 중의 앱 이름 |
| Windows | 시작 메뉴와 바탕 화면의 바로 가기 | `O'talk` | |
| Windows | "앱 및 기능"의 프로그램 이름 | `O'talk` | 설치 프로그램 템플릿의 표시 이름. 빌드가 받아들이지 않으면 `Otalk` |
| Windows | 작업 관리자의 설명 | `Otalk` | 패키징 도구가 제품명에서 만든다 |
| macOS | Finder와 Launchpad의 표시 이름 | `O'talk` | `CFBundleDisplayName`. 실제 표시는 Mac에서 확인한다 |
| macOS | 메뉴 막대의 앱 이름 | `Otalk` | `CFBundleName` |
| Linux | 앱 목록의 이름 | `O'talk` | desktop 항목의 `Name` |
| Linux | 패키지 설명과 desktop 항목의 `Comment` | `O’talk Desktop` | 패키징 도구가 곧은 아포스트로피를 굽은 아포스트로피로 바꾼다 |

## 파일과 경로

경로에는 아포스트로피가 없다(FR-003).

| 운영체제 | 항목 | 값 |
|---|---|---|
| Windows | 실행 파일 | `Otalk.exe` |
| Windows | 설치 폴더 | `Program Files\Otalk` |
| Windows | 사용자 데이터 | `%APPDATA%\Otalk` |
| macOS | 앱 번들 | `Otalk.app` |
| macOS | 사용자 데이터 | `~/Library/Application Support/Otalk` |
| macOS | 로그 | `~/Library/Logs/Otalk` |
| Linux | 설치 폴더 | `/opt/Otalk` |
| Linux | 실행 파일과 desktop 파일 | `com.okrbest.otalk.Desktop`, `com.okrbest.otalk.Desktop.desktop` |
| Linux | 사용자 데이터 | `~/.config/Otalk` |
| Windows, macOS | 자동 실행 항목의 이름 | `Otalk` |
| Linux | 자동 실행 항목의 이름 | `com.okrbest.otalk.Desktop`(파일은 `~/.config/autostart/com.okrbest.otalk.Desktop.desktop`) |
| 공통 | 산출물 파일 이름 | `otalk-desktop-<버전>-<os>-<arch>.<확장자>` (deb는 `otalk-desktop_<버전>-1_<arch>.deb`) |

Mattermost 공식 앱의 대응 값은 `Mattermost.exe`, `%APPDATA%\Mattermost`, `Mattermost.app`, `/opt/Mattermost`, `com.Mattermost.Desktop`이다. 어느 것도 겹치지 않는다(FR-007).

자동 실행 항목의 이름은 앱이 정하지 않는다. `auto-launch` 라이브러리가 앱이 넘긴 이름을 버리고 실행 파일의 이름을 쓴다(`node_modules/auto-launch/dist/index.js`의 `fixOpts`).
그래서 이 이름은 실행 파일의 이름을 따라가고, 실행 파일의 이름에 아포스트로피가 없으면 항목에도 없다. `brand/src/contracts/autoLaunch.test.ts`가 원본의 `AutoLauncher`와 실제 라이브러리로 확인한다.

## 식별자

| 항목 | 값 | 쓰이는 곳 |
|---|---|---|
| 앱 식별자 | `com.okrbest.otalk.Desktop` | macOS bundle ID, Windows AppUserModelID(알림과 작업 표시줄의 묶음), Linux 앱 ID, Flatpak 앱 ID |
| Windows 설치 프로그램의 업그레이드 식별자 | `brand/brand.json`의 `windows.msiUpgradeCode` | 같은 값의 설치본만 서로를 업그레이드한다. Mattermost의 값과 다르다 |
| 패키지 이름 | `otalk-desktop` | deb·rpm 패키지 이름 |
| Linux 창의 클래스(`WM_CLASS`) | `com.okrbest.otalk.Desktop` | desktop 항목의 `StartupWMClass`와 같아야 작업 표시줄에서 아이콘이 묶인다. 패키징된 `package.json`의 `desktopName`은 이 값에 `.desktop`을 붙인 것이다. X11에서 인스턴스 이름은 소문자(`com.okrbest.otalk.desktop`)로 나온다 |

앱 식별자는 소문자 `.desktop`으로 끝나지 않는다. Flathub가 그런 식별자를 받지 않기 때문이다. 처음 정한 값은 `com.okrbest.otalk.desktop`이었고 담당자가 2027-01-01에 첫 배포 전의 값으로 지금의 값을 정했다.

Windows 설치 프로그램은 Mattermost의 예전 설치본을 찾거나 정리하지 않는다. 원본 템플릿에 있던 그 부분은 뺀다.

## URL 스킴

| 스킴 | 프로토콜 이름 |
|---|---|
| `otalk` | `O'talk` |
| `mattermost` | `O'talk` |

두 스킴이 등록되는 시점은 운영체제마다 다르다.

| 운영체제 | 설치할 때 | 앱을 실행할 때 |
|---|---|---|
| Windows | 등록하지 않는다. MSI 템플릿에 스킴을 등록하는 부분이 없다 | 앱이 시작할 때마다 두 스킴의 처리 프로그램으로 자신을 등록한다(`src/main/app/initialize.ts`의 `setAsDefaultProtocolClient`). 설치한 뒤 한 번도 실행하지 않았으면 링크가 열리지 않는다 |
| macOS | 앱 번들의 `Info.plist`(`CFBundleURLTypes`)에 두 스킴이 들어 있어서 운영체제가 앱을 알게 될 때 등록된다 | 위와 같이 자신을 기본 처리 프로그램으로 등록한다 |
| Linux | desktop 항목의 `MimeType`에 두 스킴이 들어 있다(deb, rpm) | 위와 같이 등록을 시도한다. desktop 파일이 설치되어 있지 않으면(tar.gz를 풀어서 실행) 등록되지 않는다 |

앱은 시작할 때마다 `mattermost` 스킴의 처리 프로그램으로 자신을 등록하고, Mattermost 공식 앱도 같은 일을 한다. 그래서 두 앱이 함께 설치된 컴퓨터에서는 마지막으로 시작한 앱이 `mattermost://` 링크를 연다.
O'talk을 제거한 뒤에는 Mattermost 공식 앱을 다시 시작할 때까지 `mattermost://` 링크의 처리 프로그램이 없는 상태일 수 있다. Windows와 macOS의 실제 동작은 확인하지 못했다(verification.md).

## 관리자 정책

| 운영체제 | 이름공간 | 정책 |
|---|---|---|
| Windows | `HKLM`와 `HKCU`의 `SOFTWARE\Policies\Otalk` | `DefaultServerList`, `EnableServerManagement`, `EnableAutoUpdater`, `TrustedEmbeddedMediaOrigins`. 이름과 값의 형식은 원본과 같다 |
| macOS | 관리 설정의 도메인 `com.okrbest.otalk.Desktop` | 같은 정책 |

- O'talk은 `SOFTWARE\Policies\Mattermost`를 읽지 않는다(FR-009).
- Windows의 정책 템플릿(`otalk.admx`, `en-US/otalk.adml`, `README.md`)은 설치 폴더의 `gpo`에, macOS의 예시는 앱 번들의 `Contents/Resources/mdm`에 싣는다.

## 검사

- 패키징 설정을 읽어서 위 표의 값이 나오는지, 값에 아포스트로피가 없는지 확인한다(자동).
- 자동 실행 항목의 이름이 실행 파일의 이름이고 아포스트로피가 없는지 확인한다(자동).
- 앱이 자기 정책 키 밖의 레지스트리 키를 읽지 않고, Mattermost의 정책 키에 둔 값이 적용되지 않는지 확인한다(자동).
- 패키징한 Linux 산출물의 내용 목록에서 경로와 desktop 항목을 확인한다(로컬).
- Windows와 macOS는 CI가 만든 산출물을 설치해서 표면 점검표로 확인한다([quickstart.md](../quickstart.md)).
