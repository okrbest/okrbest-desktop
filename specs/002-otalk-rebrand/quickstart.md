# Quickstart: O'talk 리브랜딩 (단계 1)의 검증

구현이 끝난 뒤 이 기능이 동작하는지 처음부터 끝까지 확인하는 절차다. 명령은 저장소 루트에서 실행한다.
결과는 [verification.md](verification.md)에 명령, 종료 코드, 결과, 미검증 항목으로 적는다. 값의 기준은 [contracts/](contracts/)의 두 문서다.

## 준비

- 작업 브랜치 `002-otalk-rebrand`와 `npm ci`를 마친 의존성
- 서버 확인에 쓸 OKR Best 서버(`https://team.okrbest.com`)와 계정
- 공존 확인에 쓸 Mattermost 공식 데스크톱 앱의 설치본
- Windows와 macOS의 패키지를 받을 CI 실행. 작업 브랜치에서 `master`로 PR을 열어야 하며, push와 PR 생성은 담당자가 정한다

## 1. 품질 게이트 (SC-008)

```bash
npm run check                 # 브랜드 점검과 유지 항목 테스트가 단위 테스트에 포함된다
npm run i18n-extract:check    # i18n/en.json이 바뀌지 않아야 한다
npm run i18n-check
npm run test:i18n-scripts
npm run test:ci-utils
node .specify/scripts/check-workflow-wiring.mjs
```

기대 결과: 모두 종료 코드 0이다. 기준선(커밋 `79e97729`에서 모두 통과, 단위 테스트 86개 스위트 2091건)과 비교해 새 실패가 없다.

브랜드 쪽 테스트만 볼 때는 다음을 실행한다.

```bash
npm run test:unit -- brand/src
```

기대 결과: 네 점검(직접 적힌 식별자, 남은 제품명, 자산 목록, 변경 고지)마다 위반을 넣은 입력에서 실패를 확인하는 테스트가 통과한다.

값의 사본이 정의와 같은지는 다음으로 확인한다.

```bash
node brand/tools/sync-brand-values.mjs
git status --porcelain src/common/brandValues.ts
```

기대 결과: 둘째 명령의 출력이 비어 있다.

## 2. 고치지 않기로 한 파일 (SC-007)

```bash
git diff --stat upstream-master...HEAD -- package.json src/assets resources ':(glob)i18n/*.json'
git diff --name-only upstream-master...HEAD
```

기대 결과: 첫 명령의 출력이 비어 있다. 둘째 명령의 목록에서 원본에 있던 파일을 추리면 `brand/connection-points.json`의 목록과 같다.

## 3. 아이콘을 다시 만들어도 같은 결과가 나온다 (FR-005)

```bash
npm --prefix brand/tools ci
node brand/tools/generate-icons.mjs
git status --porcelain brand/assets
```

기대 결과: 마지막 명령의 출력이 비어 있다. `brand/assets/source/SOURCE.md`에 Figma의 파일 키와 node, 받은 날짜가 적혀 있다.

## 4. Linux 패키지를 만들어 내용을 본다 (SC-003, SC-009)

```bash
npm run build-prod
npm run package:linux:arch-x64 -- deb tar.gz --x64 --publish=never
DEB=$(ls release/*/otalk-desktop_*_amd64.deb)
dpkg-deb -I "$DEB" | grep -E "Package|Maintainer|Homepage|Description"
dpkg-deb -c "$DEB" | grep -c "'"                       # 0이어야 한다
dpkg-deb --fsys-tarfile "$DEB" | tar -xO --wildcards './usr/share/applications/*.desktop'
```

기대 결과:

- 패키지 이름은 `otalk-desktop`, 관리자는 `OKR Best Inc <team@okr.best>`, 홈페이지는 `https://okr.best`다.
- 설치 경로는 `/opt/Otalk`이고 경로에 아포스트로피가 없다.
- desktop 항목의 `Name`은 `O'talk`, `Exec`는 `/opt/Otalk/com.okrbest.otalk.Desktop`이다.
- 배포물에 `LICENSE.txt`, `NOTICE.txt`, 변경 고지 파일이 들어 있다.

`rpm`, `appimage`, `flatpak`은 도구가 있는 환경에서 `npm run package:linux`로 만든다. 만들지 못한 대상은 미검증으로 적는다.

## 5. Linux에서 실행해 본다 (SC-002, SC-006)

```bash
release/linux-unpacked/com.okrbest.otalk.Desktop --log-net-log="$PWD/release/netlog.json"
```

샌드박스 권한을 줄 수 없는 환경(WSL 등)에서는 `--no-sandbox`를 더한다. 사용자의 실제 설정을 건드리지 않으려면 `XDG_CONFIG_HOME`과 `HOME`을 모두 임시 폴더로 바꿔서 실행한다.
`XDG_CONFIG_HOME`만 바꾸면 앱의 설정은 임시 폴더로 가지만, 자동 실행을 등록하는 라이브러리가 `~/.config/autostart/com.okrbest.otalk.Desktop.desktop`을 실제 홈에 만든다(자동 실행 설정의 기본값이 켜짐이다). 실제 홈에서 실행했다면 확인이 끝난 뒤 이 파일을 지운다.

앱이 뜬 상태에서 다음을 확인한다.

| 확인 | 기대 결과 |
|---|---|
| 창 제목과 메뉴, 종료 확인 대화상자 | `O'talk`으로 보인다 |
| 트레이 아이콘과 툴팁 | O'talk의 마크와 `O'talk` |
| 환영 화면과 서버 추가 화면(영어, 한국어) | 제품을 가리키는 말이 `O'talk`이고 `Mattermost`가 보이지 않는다 |
| 다른 언어 하나(예: 독일어) | 같은 문구에서 `O'talk`이 보인다 |
| 도움말 메뉴 | Academy와 업데이트 확인 항목이 없다. 사용자 안내서와 문제 신고는 `https://okr.best`를 연다 |
| `ls ~/.config` | `Otalk` 폴더가 생기고 `Mattermost` 폴더는 바뀌지 않는다 |
| `xprop WM_CLASS`로 창을 누른다 | 나온 값이 desktop 항목의 `StartupWMClass`와 같다 |

도움말의 진단을 한 번 실행하고 앱을 끈 뒤, 나간 요청을 확인한다.

```bash
grep -c -E "mattermost\.com" release/netlog.json        # 0이어야 한다
```

진단의 연결 확인(`https://team.okrbest.com/api/v4/system/ping`)은 Node의 `https`로 나가므로 이 기록에 남지 않는다.
진단 결과의 인터넷 연결 단계가 성공으로 나오는지로 확인한다. 로그 파일에서는 `Step-1 finished successfully`로 보인다.

`--log-net-log`가 동작하지 않으면 프록시로 요청을 잡아 같은 내용을 확인하고, 쓴 방법을 검증 기록에 적는다.

## 6. 서버와의 약속 (SC-005)

1. O'talk에 `https://team.okrbest.com`을 등록하고 로그인한다.
2. 서버 화면의 개발자 도구에서 `navigator.userAgent`를 본다. `Mattermost/<버전>`과 `Electron/`이 있고 `Otalk/`으로 시작하는 토큰이 없어야 한다.
3. 브라우저에서 같은 서버의 채널 주소를 열고 "앱에서 열기"를 누른다. O'talk이 열리고 그 채널을 보여 줘야 한다.
4. 같은 주소를 `otalk://`으로 바꿔서 연다(`xdg-open "otalk://team.okrbest.com/<팀>/channels/<채널>"`). 3과 같은 결과가 나와야 한다.
5. 알림 하나와 파일 내려받기 하나가 리브랜딩 전과 같이 동작하는지 본다.
6. 사이트 이름을 정하지 않은 OKR Best 서버(사이트 이름이 기본값 `O'talk`)가 있으면 그 서버를 등록한다. 서버 이름의 기본값이 `O'talk`이 아니라 호스트 이름의 첫 마디여야 한다(FR-026). 그런 서버가 없으면 단위 테스트의 결과로 대신하고 그 사실을 적는다.

## 7. Windows (SC-002, SC-003, SC-004)

CI 산출물 `build-windows`의 `msi`를 설치한다. Mattermost 공식 앱에 서버를 하나 등록해 둔 상태에서 시작한다.

| 확인 | 기대 결과 |
|---|---|
| 설치 프로그램, 시작 메뉴, "앱 및 기능" | `O'talk`. "앱 및 기능"이 `Otalk`이면 그 사실을 적는다 |
| 설치 폴더와 실행 파일 | `Program Files\Otalk\Otalk.exe` |
| `%APPDATA%` | `Otalk` 폴더가 생기고 `Mattermost` 폴더는 그대로다 |
| "앱 및 기능"의 목록 | Mattermost와 O'talk이 둘 다 있다 |
| O'talk의 첫 실행 | 서버가 없는 빈 상태다 |
| 두 앱의 알림 | 보낸 앱별로 따로 묶인다 |
| 작업 관리자 | 설명이 `Otalk`으로 보인다(알려진 한계) |
| O'talk 제거 뒤의 Mattermost 공식 앱 | 서버 목록과 로그인 상태가 그대로다 |

정책 이름공간은 PowerShell로 확인한다.

```powershell
New-Item -Path "HKCU:\SOFTWARE\Policies\Otalk\DefaultServerList" -Force
New-ItemProperty -Path "HKCU:\SOFTWARE\Policies\Otalk\DefaultServerList" -Name "Team" -Value "https://team.okrbest.com"
```

기대 결과: O'talk을 다시 실행하면 그 서버가 나온다. 같은 값을 `SOFTWARE\Policies\Mattermost`에만 넣었을 때는 O'talk에 나오지 않는다.
설치 폴더의 `gpo`에 `otalk.admx`와 `otalk.adml`이 있다.

설치 순서를 바꿔서(O'talk을 먼저, Mattermost 공식 앱을 나중에) 한 번 더 확인한다.

## 8. macOS (SC-002, SC-004)

`dmg`는 Mac에서 직접 만든다. CI의 macOS 작업은 `CI_MAC_ZIP_ONLY`를 켜서 `zip`만 만들기 때문에(`.github/workflows/ci.yaml`) 산출물 `build-macos`에는 `dmg`가 없다.

```bash
npm ci
npm run package:mac        # CI_MAC_ZIP_ONLY를 설정하지 않는다. zip과 dmg가 release/<버전>/에 생겨야 한다
```

이 명령은 CI가 `zip`만 만드는 설정으로 실행하는 것과 같은 명령이다. `dmg`까지 만드는 실행은 이 기능의 작업에서 해 보지 못했다.

`dmg`를 열어 설치 화면의 배경과 볼륨 이름을 본 뒤 앱을 응용 프로그램 폴더로 옮긴다. `dmg`를 만들 수 없으면 CI 산출물의 `zip`을 풀어서 앱만 확인하고, `dmg`는 미검증으로 적는다.
서명하지 않은 빌드이므로 응용 프로그램 폴더로 옮긴 뒤 격리 속성을 지운다.

```bash
xattr -dr com.apple.quarantine /Applications/Otalk.app
```

| 확인 | 기대 결과 |
|---|---|
| Finder와 Launchpad의 이름 | `O'talk` |
| 메뉴 막대의 앱 이름 | `Otalk`(알려진 한계) |
| 메뉴바 아이콘 | O'talk의 마크. 읽지 않은 메시지가 있으면 점이 붙는다 |
| `~/Library/Application Support` | `Otalk` 폴더가 생기고 `Mattermost` 폴더는 그대로다 |
| 두 앱의 공존 | 7절의 표와 같다 |

Mac이 없으면 이 절 전체를 미검증으로 적는다.

## 성공 기준과의 대응

| 성공 기준 | 확인하는 절 |
|---|---|
| SC-001 영어·한국어의 남은 제품명 0건 | 1(자동), 5 |
| SC-002 표면 점검표 | 5, 7, 8 |
| SC-003 경로의 아포스트로피 0건 | 1(자동), 4, 7 |
| SC-004 공존 | 7, 8 |
| SC-005 서버 인식과 "앱에서 열기" | 6 |
| SC-006 Mattermost 소유 주소로의 요청 0건 | 5 |
| SC-007 고치지 않기로 한 파일 | 2 |
| SC-008 품질 게이트와 점검 | 1 |
| SC-009 패키지 9종 | 4, CI 산출물 |
