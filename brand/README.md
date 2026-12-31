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
| `src/main/bootstrap.ts` | 메인 번들의 첫 모듈이다. 사용자 데이터 경로를 고정한 뒤 앱 이름을 표시 이름으로 바꾼다 |
| `src/common/` | 값 읽기(`brand.ts`), 문구 처리, 딥링크, User-Agent 토큰, 기본 사이트 이름의 판별 |
| `src/renderer/` | 원본의 로고 컴포넌트 대신 번들에 들어가는 컴포넌트 |
| `src/packaging/` | 빌드 설정 세 개(`electron-builder.ts`, 웹팩 설정 두 개)를 감싸는 함수 |
| `src/audit/` | 브랜드 점검 네 가지와 그 테스트 |
| `src/contracts/` | 서버와의 약속, 운영체제 식별자, 정책 템플릿, 주소를 고정하는 테스트 |
| `tools/` | 아이콘 생성 도구와 값 사본을 만드는 스크립트. 자체 `package.json`을 가진다 |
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
| `appId`, `displayName`, `protocol.schemes` | `assets/linux/create_desktop_file.sh`와 `README.md`는 손으로 쓴 사본이다. 테스트가 어긋난 곳을 알려 준다 |
| `appId`, `windows.policyRegistryPath` | `policy/`의 템플릿과 안내문 |
| `displayName` | `messages/`의 문구와 `policy/`의 표시 문구 |
| `urls.*`, `features.updateNotifications` | 업데이트를 켤 때는 주소와 설정을 함께 바꾼다 |

Linux의 `desktopName`은 앱 식별자에 `.desktop`을 붙인 값이다. Electron이 끝의 `.desktop`을 떼어 창의 클래스를 만들기 때문이다.
앱 식별자를 바꾸면 패키징한 앱에서 `xprop WM_CLASS`로 값을 다시 재고 `linux.startupWMClass`를 맞춘다.

## 3. 아이콘을 다시 만드는 방법

아이콘의 원본은 `assets/source/`의 두 파일이고 출처는 그 폴더의 `SOURCE.md`에 있다. 나머지 아이콘은 스크립트가 만든 결과이며 커밋되어 있다. 빌드와 CI는 이 도구를 설치하지 않는다.

```bash
npm --prefix brand/tools ci
node brand/tools/generate-icons.mjs           # 다시 만든다
node brand/tools/generate-icons.mjs --check   # 저장된 파일이 원본에서 나온 결과와 같은지 본다
```

- 같은 원본에서는 바이트 단위로 같은 결과가 나온다. 결과는 `tools/package-lock.json`이 고정한 `sharp`의 판에만 달려 있다.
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

`messages/`에 문구를 두는 경우는 치환만으로 문법이 맞지 않을 때다. 영어는 관사 때문에(`an O'talk developer`), 한국어는 조사 때문에(`O'talk은`) 한 문구씩 있다.
다른 언어에서 어색한 문구를 발견하면 `messages/<로캘>.json`을 만들고 `brandMessages.ts`의 `OVERRIDES`에 더한다. 영어로 보이게 하려면 그 파일에 영어 문구를 적는다.

## 5. 유지 항목

서버가 의존하는 값은 바꾸지 않는다. 기준값은 `brand.json`의 `retained`에 있고 `src/contracts/serverContracts.test.ts`가 실제 코드와 비교한다.

- User-Agent의 `Mattermost/<버전>` 토큰과 `Electron` 토큰
- `mattermost://` 스킴과 개발용 `mattermost-dev` 스킴. `otalk://` 링크는 앱에 들어올 때 `mattermost://`로 바뀐다
- 쿠키 이름, 사전 인증 헤더, 플러그인 ID, 공개 API(`window.desktopAPI`, `@mattermost/desktop-api`), 내부 화면의 `mattermost-desktop://` 프로토콜

이 테스트가 실패하면 앱이 서버와의 약속을 어긴 것이다. 테스트를 고치기 전에 서버 쪽과 함께 바꾸는 작업인지 확인한다.

## 6. 원본을 받은 뒤 점검이 실패했을 때

| 실패하는 테스트 | 뜻 | 할 일 |
|---|---|---|
| `src/audit/productName.test.ts` | 원본이 제품명을 직접 적은 문구를 더했다 | 키를 `brand.json`의 `messages.keys`에 더하고 사본을 다시 만든다. 이름을 남겨야 하는 문구면 `audit-allowlist.json`의 `retainedProductNameInMessages`에 이유와 함께 적는다 |
| `src/audit/assets.test.ts` | 원본이 `src/assets`에 파일을 더하거나 지웠다 | 브랜드가 드러나는 파일이면 `assets/manifest.json`에 더하고 아이콘을 다시 만든다. 아니면 `audit-allowlist.json`의 `assetExclusions`에 이유와 함께 적는다 |
| `src/audit/identifiers.test.ts` | 브랜드 값이 정의 밖에 직접 적혔다 | `common/brandValues`에서 읽게 고친다 |
| `src/audit/connectionPoints.test.ts` | 연결 지점의 표식이 사라졌다. 충돌을 해결하다가 원본 쪽을 택한 경우가 많다 | `connection-points.json`의 `summary`를 보고 연결을 다시 넣는다 |
| `src/audit/upstreamChanges.test.ts` | 고친 원본 파일의 기록 네 곳이 서로 다르거나, 실제로 바뀐 파일과 다르다 | 아래 "원본 파일을 새로 고칠 때"를 따른다 |
| `src/packaging/noUpstreamName.test.js` | 원본이 빌드 설정에 제품명이 든 값을 더했다 | `src/packaging/`의 해당 함수에서 덮어쓴다 |
| `src/packaging/webpackRenderer.test.js` | 원본이 내부 화면을 더했거나 로고 컴포넌트를 옮겼다 | 제목의 치환이나 `REPLACED_MODULES`의 경로를 고친다 |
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
`src/packaging/webpackRenderer.js`는 `html-webpack-plugin`의 `userOptions`와 웹팩의 `NormalModuleReplacementPlugin`에 의존한다. 두 도구의 판이 오르면 `npm run build`와 그 테스트로 확인한다.
