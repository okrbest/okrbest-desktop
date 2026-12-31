# Contract: 서버와의 약속 (유지 항목)

O'talk 데스크톱 앱이 서버와 주고받는 값 가운데, 서버가 그 값에 의존하므로 리브랜딩에서 바꾸지 않는 것들이다(FR-010~FR-013).
값의 기준은 `brand/brand.json`의 `retained`이고, 유지 항목 테스트가 아래 위치의 실제 값과 비교한다.

## 값

| 약속 | 값 | 앱의 위치 | 서버가 의존하는 방식 |
|---|---|---|---|
| User-Agent 토큰 | `Mattermost/<앱 버전>`과 `Electron/<버전>`이 모두 있다 | 서버 화면: `src/main/utils.ts:88`. 그 밖의 요청: `brand/src/main/bootstrap.ts` | 서버 웹앱의 `isDesktopApp()`이 두 낱말이 모두 있을 때만 데스크톱 앱으로 본다 |
| 딥링크 스킴 | `mattermost://<서버 호스트>/<경로>` | `electron-builder.ts`의 `protocols`, `src/common/constants.ts:22`, `src/main/app/initialize.ts:237` | 서버 웹앱의 "앱에서 열기" 화면이 현재 주소의 `http(s)`를 `mattermost`로 바꿔 링크를 만든다 |
| 개발용 스킴 | `mattermost-dev` | `src/main/app/initialize.ts:235`, `src/main/app/utils.ts:51` | 종단 테스트가 쓴다 |
| 쿠키 이름 | `MMUSERID`, `MMCSRF`, `MMAUTHTOKEN` | `src/common/constants.ts:48-50` | 서버가 이 이름으로 쿠키를 만든다 |
| HTTP 헤더 | `X-Mattermost-Preauth-Secret` | `src/main/security/preAuthManager.ts:80,82` | 서버가 이 헤더로 사전 인증 값을 받는다 |
| 플러그인 ID | `com.mattermost.calls`, `com.mattermost.calls_v2`, `com.mattermost.nps`, `com.mattermost.plugin-channel-export` | `src/common/utils/constants.ts:31-32`, `src/main/server/serverInfo.ts:117`, `src/common/utils/url.ts:120` | 서버의 플러그인 경로와 식별자다 |
| 공개 API | `window.desktopAPI`와 타입 패키지 `@mattermost/desktop-api` | `src/app/preload/externalAPI.ts`, `api-types/` | 서버 웹앱이 호출한다 |
| 서버 API 경로 | `/api/v4/…` | `src/main/server/serverInfo.ts:31-59` 등 | 서버의 REST API다 |

## 이번 기능이 더하는 것

| 항목 | 내용 | 약속과의 관계 |
|---|---|---|
| `otalk://` 스킴 | `mattermost://`와 같은 형식의 링크를 같은 방식으로 연다. 앱은 진입 지점(명령줄 인자, 운영체제가 넘기는 링크)에서 `otalk://`을 `mattermost://`로 바꿔 처리한다. 서버 화면 안에서 누른 `otalk://` 링크는 `mattermost://` 링크처럼 앱이 직접 새 탭으로 연다 | 서버는 아직 `otalk://` 링크를 만들지 않는다. 서버가 나중에 바꿔도 앱을 다시 배포하지 않아도 된다 |
| User-Agent 정리 | 앱이 시작할 때 기본 User-Agent(`app.userAgentFallback`)에서 앱 자신의 이름으로 된 토큰(`O'talk/…`, `Otalk/…`)을 `Mattermost/<앱 버전>`으로 바꾼다. Mattermost 공식 앱의 기본 User-Agent와 모양이 같아진다 | 서버 화면의 User-Agent는 원본 코드가 이 기본값에서 `Mattermost`로 시작하는 토큰을 지우고 끝에 `Mattermost/<앱 버전>`을 붙여 만든다. 메인 프로세스가 직접 보내는 요청(서버 정보 조회 등)과 팝업 창은 기본값을 그대로 쓴다. 두 경우 모두 위 약속을 충족한다 |
| 서버의 기본 사이트 이름 | `Mattermost`와 `O'talk`을 모두 기본값으로 보고, 그때는 서버 이름을 호스트 이름에서 만든다(FR-026) | OKR Best 서버의 기본 사이트 이름이 `O'talk`이다 |

## 검사

- 서버 화면의 User-Agent와 기본 User-Agent 모두에 `Mattermost/<앱 버전>`과 `Electron`이 있고, 앱 자신의 이름으로 시작하는 토큰이 없다.
- 패키징 설정의 스킴 목록에 `mattermost`와 `otalk`이 있다.
- 쿠키 이름, 헤더 이름, 플러그인 ID 상수가 `retained`의 값과 같다.
- `otalk://host/path`를 넣으면 `mattermost://host/path`를 넣었을 때와 같은 결과가 나온다.
- 서버 화면 안에서 누른 링크가 `otalk://`이든 `mattermost://`이든 앱의 스킴으로 판별되고, 다른 프로그램의 스킴(`zoommtg://` 등)은 그렇게 판별되지 않는다.
- 사이트 이름이 `Mattermost`이거나 `O'talk`이면 기본값으로 판별하고, 그 밖의 이름은 기본값이 아니라고 판별한다.

## 알려진 한계

Mattermost 공식 앱과 O'talk이 함께 설치된 컴퓨터에서는 마지막으로 시작한 앱이 `mattermost://` 링크를 연다. 두 앱 모두 시작할 때마다 이 스킴의 처리 프로그램으로 자신을 등록하기 때문이다([os-identity.md](os-identity.md)의 "URL 스킴").
O'talk을 제거하면 Mattermost 공식 앱을 다시 시작할 때까지 `mattermost://` 링크가 열리지 않을 수 있다.
서버·모바일·데스크톱을 함께 `otalk://`으로 옮기는 일은 이 기능의 범위 밖이다.
