# brand/

O'talk의 브랜드 값과 자산, 코드를 모아 둔 포크 소유의 디렉터리다. 원본(mattermost/desktop)에는 없다.
원본에서 온 파일에는 이 디렉터리의 값을 읽는 연결 지점만 있다. 설계의 근거는 `specs/002-otalk-rebrand/`와 `spec-docs/otalk-rebrand-strategy.md`에 있다.

## 1. 디렉터리 구조

| 경로 | 내용 |
|---|---|
| `brand.json` | 모든 브랜드 값의 유일한 정의다. 이름, 식별자, 주소, 유지 항목이 여기에 있다 |
| `messages/` | 제품명을 바꾸는 것만으로는 문법이 맞지 않는 문구를 로캘별로 통째로 적어 둔다 |
| `assets/` | `src/assets`와 같은 경로 구조의 아이콘이다. `source/`는 Figma에서 받은 원본, `manifest.json`은 생성 목록이다 |
| `policy/` | 관리자 정책 템플릿(Windows)과 관리 설정 예시(macOS)다 |
| `src/main/bootstrap.ts` | 메인 번들의 첫 모듈이다. 사용자 데이터 경로를 고정한 뒤 앱 이름을 표시 이름으로 바꾸고, 기본 User-Agent의 앱 이름 토큰을 `Mattermost/<버전>`으로 바꾼다 |
| `src/common/` | 값 읽기(`brand.ts`), 문구 처리, 딥링크와 앱의 스킴 판별, User-Agent 토큰, 기본 사이트 이름의 판별 |
| `src/renderer/` | 원본의 로고 컴포넌트 대신 번들에 들어가는 컴포넌트 |
| `src/packaging/` | 빌드 설정 세 개(`electron-builder.ts`, 웹팩 설정 두 개)를 감싸는 함수. 서명 절(`builder.js`), 서명 점검(`signingGuard.js`), 스토어용 권한 파일의 변환(`masEntitlements.js`)도 여기에 있다 |
| `src/ci/` | 워크플로가 `node`로 실행하는 스크립트. 릴리스의 사전 점검, 릴리스 안내문과 알림 글의 생성기, 저장소 설정의 점검. Node.js의 기본 모듈만 쓴다 |
| `src/audit/` | 브랜드 점검 네 가지와 자동화 점검(`automation.ts`), 그 테스트 |
| `src/contracts/` | 서버와의 약속, 운영체제 식별자, 정책 템플릿, 주소를 고정하는 테스트 |
| `tools/` | 아이콘 생성 도구와 값 사본을 만드는 스크립트. 자체 `package.json`을 가진다 |
| `automation.json` | 저장소의 워크플로와 그 준비물의 목록. 워크플로마다 Mattermost의 무엇에 의존했고 OKR Best의 무엇으로 대체했는지, 지금의 상태가 무엇인지 적는다(8절) |
| `connection-points.json` | 포크가 고친 원본 파일의 목록 |
| `UPSTREAM-CHANGES.md` | 같은 목록을 담은 변경 고지 파일. 배포물에 `LICENSE.txt`와 함께 들어간다 |
| `audit-allowlist.json` | 점검의 예외와 그 이유 |

`brand/src/` 아래의 테스트는 Jest의 탐색 조건(`**/src/**`)에 맞으므로 `npm run check`가 함께 실행한다. 브랜드 쪽만 실행하려면 `npm run test:unit -- brand/src`를 쓴다.

## 2. 값을 바꾸는 방법

1. `brand.json`을 고친다.
2. `node brand/tools/sync-brand-values.mjs`를 실행한다. `src/`의 파일이 읽는 사본 `src/common/brandValues.ts`가 다시 만들어진다.
3. `npm run test:unit -- brand/src`를 실행한다.

사본은 손으로 고치지 않는다. 손으로 고치거나 2번을 빠뜨리면 `brand/src/contracts/brandValuesSync.test.ts`가 실패한다.
사본이 필요한 이유는 `npm run check-build-config`가 `src/common/config/buildConfig.ts`를 단독으로 컴파일해서 `src/` 밖의 파일과 JSON을 가져올 수 없기 때문이다.
같은 이유로 `buildConfig.ts`와 `src/common/constants.ts`는 사본을 상대 경로로 가져온다.

값을 바꿀 때 함께 봐야 하는 곳은 다음과 같다.

| 값 | 함께 볼 곳 |
|---|---|
| `appId`, `fileName`, `packageName`, `windows.msiUpgradeCode` | 첫 배포 뒤에는 바꾸지 않는다. 바꾸면 기존 설치본과 다른 앱이 된다 |
| `displayName` | 첫 배포 뒤에는 바꾸지 않는다. Electron은 macOS의 키체인에 `<앱 이름> Safe Storage`라는 항목으로 암호화 키를 보관한다. 앱 이름이 바뀌면 저장해 둔 값(서버의 사전 인증 비밀값 등)을 읽지 못할 수 있다. 키체인 항목의 실제 이름은 macOS에서 아직 확인하지 못했다 |
| `appId`, `displayName`, `protocol.schemes` | `assets/linux/create_desktop_file.sh`와 `README.md`는 손으로 쓴 사본이다. 테스트가 어긋난 곳을 알려 준다 |
| `appId`, `windows.policyRegistryPath` | `policy/`의 템플릿과 안내문 |
| `displayName` | `messages/`의 문구와 `policy/`의 표시 문구 |
| `urls.*`, `features.updateNotifications` | 업데이트를 켤 때는 주소와 설정을 함께 바꾼다 |

앱 식별자는 소문자 `.desktop`으로 끝나면 안 된다. Flathub가 그런 식별자를 받지 않고, Electron이 끝의 `.desktop`을 떼어 낸다. 끝 마디는 원본처럼 대문자로 시작한다(`….Desktop`). `src/common/brand.test.ts`가 이 규칙을 검사한다.
Linux의 `desktopName`은 desktop 파일의 이름이며 앱 식별자에 `.desktop`을 붙인 값이다. Electron이 여기서 끝의 `.desktop`을 떼어 창의 클래스를 만든다.
앱 식별자를 바꾸면 패키징한 앱에서 `xprop WM_CLASS`로 값을 다시 재고 `linux.startupWMClass`를 맞춘다.

## 3. 아이콘을 다시 만드는 방법

아이콘의 원본은 `assets/source/`의 두 파일이고 출처는 그 폴더의 `SOURCE.md`에 있다. 나머지 아이콘은 스크립트가 만든 결과이며 커밋되어 있다. 빌드와 CI는 이 도구를 설치하지 않는다.

```bash
npm --prefix brand/tools ci
node brand/tools/generate-icons.mjs           # 다시 만든다
node brand/tools/generate-icons.mjs --check   # 저장된 파일이 원본에서 나온 결과와 같은지 본다
```

- 같은 원본에서는 바이트 단위로 같은 결과가 나온다. 결과는 `tools/package-lock.json`이 고정한 `sharp`의 판에만 달려 있다.
- 커밋된 파일은 Linux x64에서 만들었고 `--check`도 거기에서만 실행해 봤다. `sharp`는 운영체제마다 다른 이미지 라이브러리 빌드를 쓰므로, 다른 운영체제에서는 화소가 같은 PNG를 다르다고 보고할 수 있다. 다시 만들거나 점검할 때는 Linux x64를 쓴다.
- `--check`는 텍스트 형식의 결과(SVG)에서 줄 끝의 CRLF를 차이로 보지 않는다. Windows의 Git이 줄 끝을 바꿔서 체크아웃할 수 있기 때문이다.
- 모양과 크기의 규칙은 `generate-icons.mjs`의 위쪽에, 만들 파일의 목록은 `assets/manifest.json`에 있다.
- Figma의 도형이 바뀌면 `SOURCE.md`의 절차로 원본을 다시 받고 스크립트를 실행한다. 스크립트는 마크와 배경색으로 그린 그림이 Figma에서 받은 그림과 다르면 멈춘다.
- 손으로 쓴 파일(`assets/linux/`의 스크립트와 안내문)은 `manifest.json`에 `static`으로 적혀 있다.

실행 중에 읽는 아이콘은 웹팩이 `src/assets`를 복사한 뒤 `brand/assets`를 같은 경로에 덮어써서 바뀐다. 패키징이 읽는 아이콘은 `src/packaging/builder.js`가 경로를 지정한다.

## 4. 문구 처리

번역 파일(`i18n/*.json`)과 코드의 메시지 정의는 고치지 않는다. 번역 파일에는 Mattermost라고 적혀 있고 화면에는 O'talk으로 보인다.

앱이 번역 묶음을 읽는 한 지점(`i18n/i18n.ts`)에서 `src/common/brandMessages.ts`가 다음을 한다.

1. `brand.json`의 `messages.keys`에 있는 문구에서만 `Mattermost`를 표시 이름으로 바꾼다.
2. `messages/<로캘>.json`에 그 키의 문구가 있으면 그 문구로 통째로 바꾼다.
3. 로캘에 그 키가 없으면 영어 문구를 같은 방식으로 처리해서 채운다.

`messages/`에 문구를 두는 경우는 치환만으로 문법이 맞지 않을 때다. 영어(`en`, `en-AU`)는 관사 때문에(`an O'talk developer`) 한 문구씩, 헝가리어는 정관사 때문에(`az O'talk`) 아홉 문구, 한국어는 조사 때문에(`O'talk은`) 한 문구가 있다.
다른 언어에서 어색한 문구를 발견하면 `messages/<로캘>.json`을 만들고 `brandMessages.ts`의 `OVERRIDES`에 더한다. 영어로 보이게 하려면 그 파일에 영어 문구를 적는다.

`messages/`의 문구는 번역 파일의 문구를 통째로 옮겨 적은 것이어서, 원본이 그 문구를 고치면 낡는다. `src/common/brandMessages.test.ts`는 `messages/`의 문구가 번역 파일의 문구와 제품명이 든 낱말과 그 앞뒤 낱말에서만 다른지 검사한다. 이 검사가 실패하면 번역 파일의 새 문구를 옮겨 적고 관사나 조사만 다시 맞춘다.

## 5. 유지 항목

서버가 의존하는 값은 바꾸지 않는다. 기준값은 `brand.json`의 `retained`에 있고 `src/contracts/serverContracts.test.ts`가 실제 코드와 비교한다.

- User-Agent의 `Mattermost/<버전>` 토큰과 `Electron` 토큰. 서버 화면의 User-Agent는 원본 코드가 만들고, 메인 프로세스가 직접 보내는 요청과 팝업 창이 쓰는 기본 User-Agent는 `src/main/bootstrap.ts`가 맞춘다
- `mattermost://` 스킴과 개발용 `mattermost-dev` 스킴. `otalk://` 링크는 앱에 들어올 때 `mattermost://`로 바뀌고, 서버 화면 안에서 누른 `otalk://` 링크는 `mattermost://` 링크처럼 앱이 직접 연다
- 쿠키 이름, 사전 인증 헤더, 플러그인 ID, 공개 API(`window.desktopAPI`, `@mattermost/desktop-api`), 내부 화면의 `mattermost-desktop://` 프로토콜

이 테스트가 실패하면 앱이 서버와의 약속을 어긴 것이다. 테스트를 고치기 전에 서버 쪽과 함께 바꾸는 작업인지 확인한다.

## 6. 원본을 받은 뒤 점검이 실패했을 때

| 실패하는 테스트 | 뜻 | 할 일 |
|---|---|---|
| `src/audit/productName.test.ts` | 원본이 제품명을 직접 적은 문구를 더했다 | 키를 `brand.json`의 `messages.keys`에 더하고 사본을 다시 만든다. 이름을 남겨야 하는 문구면 `audit-allowlist.json`의 `retainedProductNameInMessages`에 이유와 함께 적는다 |
| `src/audit/iconShape.test.ts` | 앱 아이콘의 판이 모서리가 각진 사각형이다 | `tools/generate-icons.mjs`의 모양 규칙을 확인하고 아이콘을 다시 만든다. 앱 아이콘은 모든 운영체제에서 모서리가 둥근 판 위의 마크다 |
| `src/audit/assets.test.ts` | 원본이 `src/assets`에 파일을 더하거나 지웠다. 파일 목록은 Git이 추적하거나 무시하지 않는 파일로 만든다 | 브랜드가 드러나는 파일이면 `assets/manifest.json`에 더하고 아이콘을 다시 만든다. 아니면 `audit-allowlist.json`의 `assetExclusions`에 이유와 함께 적는다 |
| `src/audit/identifiers.test.ts` | 브랜드 값이 정의 밖에 직접 적혔다 | `common/brandValues`에서 읽게 고친다 |
| `src/audit/connectionPoints.test.ts` | 연결 지점의 표식이 사라졌다. 충돌을 해결하다가 원본 쪽을 택한 경우가 많다 | `connection-points.json`의 `summary`를 보고 연결을 다시 넣는다 |
| `src/audit/automation.test.ts` | 원본이 워크플로를 더했거나, 자동화 파일에 Mattermost의 주소나 저장소 이름이 다시 들어왔거나, 워크플로가 목록에 없는 비밀 값을 읽는다. 실패한 출력에 파일과 줄, 어긴 규칙이 있다 | 8절을 따른다 |
| `src/audit/upstreamChanges.test.ts` | 고친 원본 파일의 기록 네 곳이 서로 다르거나, 실제로 바뀐 파일과 다르다. 실제로 바뀐 파일은 작업 트리의 내용이 `upstream-master`에 있는 그 파일의 어느 판과도 같지 않은 파일이다(`src/audit/gitUpstream.ts`). `upstream-master`가 없는 체크아웃에서는 이 비교를 건너뛴다 | 아래 "원본 파일을 새로 고칠 때"를 따른다 |
| `src/packaging/noUpstreamName.test.js` | 원본이 빌드 설정에 제품명이 든 값을 더했다 | `src/packaging/`의 해당 함수에서 덮어쓴다 |
| `src/packaging/webpackRenderer.test.js` | 원본이 내부 화면을 더했거나 로고 컴포넌트를 옮겼다. 이때 `npm run build:renderer`도 `brand: <파일> was not bundled` 오류로 멈춘다 | 제목의 치환이나 `REPLACED_MODULES`의 경로를 고친다 |
| `src/contracts/autoLaunch.test.ts` | 실행 파일의 이름이 바뀌었거나, 원본이 자동 실행 항목의 이름을 정하는 방법을 바꿨다 | 자동 실행 항목의 이름에 아포스트로피가 없고 Mattermost의 항목과 다른지 확인한 뒤 기대값을 맞춘다 |
| `src/contracts/inAppLinks.test.ts` | 서버 화면 안에서 누른 링크의 스킴 판별이 원본 쪽으로 돌아갔다 | `src/app/views/webContentEventsCommon.ts`의 연결을 다시 넣는다 |
| `src/contracts/policyNamespace.test.ts` | 앱이 자기 정책 키 밖의 레지스트리 키를 읽는다 | `src/common/config/policyConfigLoader.ts`의 연결을 다시 넣는다 |
| `src/renderer/brandComponents.test.ts` | 원본이 로딩 화면의 구조를 바꿨다 | `src/renderer/LoadingIcon.tsx`에 같은 클래스 이름을 맞춘다 |
| `src/contracts/serverContracts.test.ts` | 유지 항목이 바뀌었다 | 5절을 따른다 |

### 원본 파일을 새로 고칠 때

원본 소유의 파일을 고치면 네 곳을 함께 고친다.

1. `connection-points.json`에 항목을 더한다. `marker`는 그 파일에 남아 있어야 하는 문자열이다.
2. `UPSTREAM-CHANGES.md`의 표에 같은 파일과 `summary`를 더한다.
3. `spec-docs/workflow.md`의 "수정한 원본 소유 파일" 표에 더한다.
4. `.specify/workflow.env`의 `UPSTREAM_PROTECTED_PATHS`가 그 경로를 포함하는지 본다.

## 7. 패키징 도구의 판이 올랐을 때

`patches/app-builder-lib+<판>.patch`는 Windows 설치 프로그램의 템플릿을 고친다. 원본이 패키징 도구의 판을 올리면 이 파일의 이름이 바뀐다. 그때 다음을 한다.

1. 원본의 새 패치를 받은 뒤 `npm ci`로 적용한다.
2. `node_modules/app-builder-lib`의 `templates/msi/template.xml`과 `out/targets/MsiTarget.js`에 포크의 변경을 다시 넣는다.
   제품 이름을 `productDisplayName`에서, 닫을 실행 파일의 이름을 `mainExecutableName`에서 받게 하고, Mattermost의 예전 설치본을 찾아 지우는 부분을 뺀다.
3. `npx patch-package app-builder-lib`로 패치를 다시 만든다.
4. `connection-points.json`, `UPSTREAM-CHANGES.md`, `spec-docs/workflow.md`의 파일 이름과 `src/contracts/osIdentity.test.ts`가 읽는 패치 경로를 새 이름으로 고친다.

`src/contracts/osIdentity.test.ts`는 패치한 템플릿을 패키징 도구와 같은 방법으로 렌더링해서 확인한다. WiX의 실제 빌드는 Windows나 CI에서만 확인할 수 있다.
`src/packaging/webpackRenderer.js`는 `html-webpack-plugin`의 `userOptions`와 웹팩의 `normalModuleFactory.afterResolve` 훅에 의존하고, `src/packaging/webpackMain.js`는 `copy-webpack-plugin`의 `filter` 옵션에 의존한다. 이 도구들의 판이 오르면 `npm run build`와 그 테스트로 확인한다.

## 8. 자동화 목록

`automation.json`은 `.github/workflows/`의 모든 워크플로와, 그 워크플로가 실행하는 스크립트 가운데 포크가 고치거나 대체한 것을 적는다. 설계의 근거는 `specs/003-otalk-distribution/`에 있다.

| 상태 | 뜻 |
|---|---|
| `active` | 고치지 않고 동작한다 |
| `adapted` | Mattermost의 값이 적힌 줄을 OKR Best의 값으로 바꿨다. `connection-points.json`에도 있어야 한다 |
| `replaced` | 포크 소유의 파일이 대신한다. 동작하는 워크플로가 호출하지 않는다 |
| `waiting` | 준비물이 갖춰지지 않았다. 스스로 시작할 수 있는 워크플로는 GitHub에서 꺼 둔다(`enabledOnGitHub: false`) |

자동화 점검은 이 목록과 실제 파일을 줄 단위로 비교한다. 읽는 파일은 모든 워크플로와 `.github/actions/`의 액션, `scripts`에 적힌 파일이다. `active`와 `adapted`인 파일에는 `forbiddenPatterns`의 값이 없어야 하고, 읽는 비밀 값과 변수의 이름이 목록에 있어야 하며,
Mattermost의 액션은 `allowedActions`에 있는 것을 커밋 해시로 고정해서 써야 한다. 규칙 전체는 `specs/003-otalk-distribution/contracts/automation-inventory.md`에 있다.

원본을 받은 뒤 이 점검이 실패하면 다음과 같이 한다.

| 규칙 | 할 일 |
|---|---|
| `unlisted-workflow` | 원본이 더한 워크플로다. 무엇에 의존하는지 읽고 상태와 함께 목록에 더한다. Mattermost의 인프라를 전제로 하면 `waiting`으로 두고 GitHub에서 끈다 |
| `forbidden-value` | 그 줄을 OKR Best의 값으로 바꾼다. 주석이어서 남겨도 되는 글자는 그 항목의 `allowedLiterals`에 이유와 함께 적는다 |
| `upstream-literal` | 주석이 아닌 줄에 소문자 `mattermost`가 있다. 목록의 금지하는 값에는 없지만 파일 이름의 패턴이나 다른 주소일 수 있다. 무엇인지 읽고 값을 바꾸거나 `allowedLiterals`에 이유와 함께 적는다 |
| `unlisted-script` | 동작하는 워크플로가 목록에 없는 스크립트를 실행한다. 그 스크립트를 읽고 `scripts`에 상태와 함께 더한다. 목록에 있어야 점검이 그 파일도 읽는다 |
| `untrusted-trigger` | 워크플로가 `pull_request_target`으로 시작한다. 이 이벤트는 저장소 밖에서 온 PR의 코드에 비밀 값을 준다. 원본이 왜 바꿨는지 읽고, 쓰지 않는 쪽으로 고치거나 `waiting`으로 돌려서 GitHub에서 끈다 |
| `preflight-not-gating` | `release.yaml`이나 `release-mas.yaml`의 작업이 사전 점검을 기다리지 않는다. 충돌을 해결하다가 `needs:`가 빠진 경우가 많다. 모든 작업이 `otalk-preflight`에 닿게 다시 넣는다 |
| `unknown-secret`, `unknown-variable` | 워크플로가 새 이름을 읽는다. 용도를 확인해서 `secrets`나 `variables`에 더하고, 유지보수자용 문서(`spec-docs/otalk-release-runbook.md`)의 표에도 더한다 |
| `action-not-allowed`, `action-not-pinned` | 액션이 Mattermost의 서버에 닿는지 소스에서 확인한 뒤 `allowedActions`에 더한다. 닿으면 쓰지 않는다 |
| `notification-mismatch`, `reports-url-mismatch`, `docs-repository-mismatch` | 파일에 적힌 값을 `brand.json`의 값과 같게 맞춘다 |
| `not-a-connection-point`, `changed-but-active` | 고친 파일의 상태와 6절의 기록 네 곳을 맞춘다 |

워크플로를 GitHub에서 켜거나 끄면 `enabledOnGitHub`를 같이 고친다. 실제 설정과 목록이 같은지는 `node brand/src/ci/checkRepoSettings.js`가 알려 준다.
서명이 필요한 워크플로(`requiresSigning`)의 이름은 `src/packaging/signingGuard.js`가 읽는다. 원본이 그 워크플로의 `name:`을 바꾸면 점검의 `name-mismatch`로 드러난다.

