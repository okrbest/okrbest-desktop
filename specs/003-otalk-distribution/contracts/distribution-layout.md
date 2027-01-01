# Contract: 배포 주소의 구조

**Date**: 2027-01-01 | **Spec**: [spec.md](../spec.md) FR-011~FR-016 | **Research**: [research.md](../research.md) R7, R9

배포 주소는 세 쪽이 함께 쓰는 약속이다. 릴리스 자동화가 파일을 올리고, 설치된 앱이 안내 파일을 읽어 설치 파일의 주소를 만들며, 릴리스 안내문이 같은 주소를 적는다.
구조는 원본의 배포 주소와 같고, 기준 주소와 패키지 이름만 다르다.

## 기준 주소

```text
https://releases.okrbest.com/desktop
```

브랜드 정의의 `urls.updateFeed`가 이 값이다. 끝에 `/`를 붙이지 않는다.

## 주소 아래의 구조

```text
<기준 주소>/
├── latest.txt                     # 최신 정식판의 버전 한 줄
├── rc.txt                         # 최신 시험판의 버전 한 줄
├── nightly.txt                    # 최신 나이틀리의 버전 한 줄
├── <버전>/                        # 예: 6.5.0, 6.5.0-rc.1, 6.5.0-nightly.20270101
│   └── 설치 파일
└── *.yml                          # 패키징 도구가 만든 목록 파일. 앱은 읽지 않는다
```

안내 파일의 이름은 버전의 모양으로 정해진다. 버전이 `<주>.<부>.<수>`면 `latest.txt`이고, `<주>.<부>.<수>-<채널>.<번호>`면 `<채널>.txt`다.
올리는 쪽(`scripts/generate_latest_version.sh`)과 읽는 쪽(`src/main/updateNotifier.ts`)이 같은 규칙을 쓴다.

## 설치 파일의 이름

패키지 이름은 브랜드 정의의 `packageName`(`otalk-desktop`)이다.

| 운영체제 | 형식 | 파일 이름 | 아키텍처 |
|---|---|---|---|
| Windows | 설치 파일 | `otalk-desktop-<버전>-win-<아키텍처>.msi` | `x64`, `arm64` |
| Windows | 압축 파일 | `otalk-desktop-<버전>-win-<아키텍처>.zip` | `x64`, `arm64` |
| macOS | 설치 이미지 | `otalk-desktop-<버전>-mac-<아키텍처>.dmg` | `x64`, `arm64`, `universal` |
| macOS | 압축 파일 | `otalk-desktop-<버전>-mac-<아키텍처>.zip` | `x64`, `arm64`, `universal` |
| Linux | `tar.gz` | `otalk-desktop-<버전>-linux-<아키텍처>.tar.gz` | `x64`, `arm64` |
| Linux | `deb` | `otalk-desktop_<버전>-1_<아키텍처>.deb` | `amd64`, `arm64` |
| Linux | `rpm` | `otalk-desktop-<버전>-linux-<아키텍처>.rpm` | `x86_64`, `aarch64` |
| Linux | AppImage | `otalk-desktop-<버전>-linux-<아키텍처>.AppImage` | `x86_64`, `arm64` |
| Linux | `flatpak` | `otalk-desktop-<버전>-linux-<아키텍처>.flatpak` | `x86_64`, `aarch64` |

Linux의 `tar.gz`, `deb`, `rpm`, AppImage(x64)와 Windows의 `msi`, `zip`, macOS의 `zip`은 단계 1에서 이 이름으로 만들어지는 것을 확인했다.
macOS의 `dmg`와 Linux의 `flatpak`, arm64의 `deb`·`rpm`·AppImage는 아직 만들어 보지 못했다. 이름은 원본의 규칙에서 옮긴 것이고 첫 시험판에서 확인한다.

## 앱이 보내는 요청과 여는 주소

| 상황 | 주소 | 비고 |
|---|---|---|
| 업데이트 확인(한 시간마다, 그리고 메뉴에서 직접) | `GET <기준 주소>/<latest\|채널>.txt` | 200이 아니거나 내용이 비어 있으면 알리지 않는다 |
| Windows의 내려받기 | `<기준 주소>/<새 버전>/otalk-desktop-<새 버전>-win-<x64\|arm64>.msi` | 아키텍처는 그 컴퓨터의 것이다 |
| macOS의 내려받기(직접 배포용 앱) | `<기준 주소>/<새 버전>/otalk-desktop-<새 버전>-mac-<x64\|arm64>.dmg` | |
| macOS의 업데이트(스토어용 앱) | 브랜드 정의의 `urls.macAppStoreUpdate` | 직접 배포용 파일로 보내지 않는다(FR-019) |
| Linux의 안내 | 브랜드 정의의 `urls.linuxUpdate` | |
| Linux의 릴리스 페이지 | `<urls.linuxRelease>/v<새 버전>` | GitHub의 릴리스가 게시되어 있어야 열린다 |

앱은 이 밖의 주소로 업데이트 요청을 보내지 않는다. Mattermost 소유의 주소는 어느 경우에도 쓰지 않는다(FR-016).

## 올리는 쪽의 규칙

- 배포 저장소의 자리를 담는 비밀 값 `MM_DESKTOP_RELEASE_BUCKET`은 `<버킷 이름>/desktop/` 모양이고 `/`로 끝난다.
  워크플로가 이 값 뒤에 안내 파일의 이름을 바로 붙이기 때문이다(`s3://${BUCKET}${FILENAME}`).
- 파일은 `--cache-control "no-cache"`로 올린다. 안내 파일을 바꾸면 앱의 다음 확인에서 바로 보여야 한다.
- 정식판과 시험판의 버전 폴더는 한 번만 올린다. 폴더가 이미 있으면 릴리스가 시작 단계에서 멈춘다(R3).
- `latest.txt`와 `rc.txt`는 릴리스 워크플로가 바꾸지 않는다. 담당자가 `update-latest-version.yml`로 바꾼다(FR-012).
- `nightly.txt`와 나이틀리의 버전 폴더는 나이틀리 워크플로가 바꾼다. 정식판과 시험판의 파일에는 닿지 않는다(FR-028).
- 배포 저장소의 공개 주소(`releases.okrbest.com`)는 읽기만 허용한다. 쓰기는 `master` 브랜치와 `v*` 태그에서 시작한 실행이 받는 역할만 할 수 있다.

## 릴리스 안내문

GitHub의 초안 릴리스에 붙는 안내문은 `brand/src/ci/releaseNotes.js`가 만든다(R9).

- 링크는 실제로 만들어진 파일마다 `<기준 주소>/<버전>/<파일 이름>`이다.
- 파일마다 SHA-256 체크섬을 적는다. 올릴 파일에서 계산한다.
- 변경 기록의 주소는 브랜드 정의의 `urls.changelog`다.
- 제목과 본문에 `Mattermost`의 주소가 없다(FR-010).

## 계약을 확인하는 테스트

| 테스트 | 확인하는 것 |
|---|---|
| `brand/src/contracts/updateFeed.test.ts` | 기준 주소의 모양과 소유, 앱이 만드는 설치 파일의 주소가 위의 표와 같다 |
| `brand/src/ci/releaseNotes.test.js` | 안내문의 링크와 파일 이름, 체크섬, Mattermost의 주소가 없음 |
| `brand/src/contracts/urls.test.ts`(기존) | 브랜드 정의의 주소에 Mattermost 소유의 주소가 없다 |
