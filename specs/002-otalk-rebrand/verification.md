# 002. 검증 기록

- 대상: 브랜치 `002-otalk-rebrand-impl`(시작 커밋 `519b7093`, `002-otalk-rebrand`에서 갈라졌다), 원본 기준 커밋 `79e97729`
- 실행일: 2027-01-01부터
- 실행 환경: WSL2(Linux 5.15), Node.js 24.16.0, npm 11.13.0

## 요청 분류

- 분류: 기존 작업 재개(전체 결합 흐름의 구현 단계)
- 근거: `specs/002-otalk-rebrand/`의 spec.md, plan.md, tasks.md가 요청을 모두 포함하고 미완료 단계가 구현이다
- 절차: `speckit-implement` → `using-git-worktrees` → `executing-plans` → `test-driven-development` → 리뷰 → 완료 전 검증 → `speckit-converge`

## 실행 방식과 격리

| 항목 | 내용 |
|---|---|
| 격리 | `using-git-worktrees`로 `.worktrees/002-otalk-rebrand-impl`에 worktree를 만들었다. 브랜치는 `002-otalk-rebrand-impl`이고 시작 커밋은 `519b7093`이다. `.worktrees/`는 `.gitignore:40`으로 무시된다 |
| worktree를 만든 방법 | 도구의 기본 생성은 `origin/master`에서 갈라지므로 명세 커밋이 없다. 그래서 `git worktree add`로 현재 커밋에서 만들고 세션을 그 경로로 옮겼다 |
| 기능 경로 | `.specify/feature.json`은 로컬 상태여서 worktree에 복사했다(`specs/002-otalk-rebrand`) |
| 실행 스킬 | `executing-plans`. 과제를 이 세션에서 순차로 실행한다. 서브에이전트에 과제를 나눠 맡기지 않았다 |
| 순차 실행을 고른 이유 | 담당자가 위임을 따로 요청하지 않았고, 과제 다수가 `brand/src/packaging/builder.js`와 `brand/connection-points.json`을 차례로 고친다 |
| 보조 스크립트 | `executing-plans`의 `task-start`, `task-done`은 `### Task N:` 형식을 전제하므로 쓰지 않았다. 완료 상태는 tasks.md, 증거와 결정은 이 파일에 적는다 |
| 커밋 | 과제별 커밋을 만들지 않았다. tasks.md의 T001과 Notes가 커밋을 담당자의 요청에 따르도록 정했기 때문이다. 구현(T001~T089)이 끝난 뒤 담당자의 요청으로 세 커밋으로 나눠 커밋했다: `c7412d29`(브랜드 정의와 자산, 점검), `19509527`(원본 파일의 연결), `58befe7e`(구현과 검증 기록). 리뷰 반영분(T090)도 담당자가 요청할 때 커밋한다 |

## 기준선

### 품질 게이트 (T003)

worktree에서 `npm ci`(종료 코드 0)를 실행한 뒤 시작 커밋 `519b7093`에서 실행했다. 이 커밋의 제품 코드는 원본 `79e97729`와 같다.

| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `npm run check` | 0 | lint, 빌드 설정 검사, 타입 검사 통과. 단위 테스트 86개 스위트 2091건 통과 |
| `npm run i18n-extract:check` | 0 | `i18n/en.json` 변화 없음 |
| `npm run i18n-check` | 0 | 카탈로그 29개 통과 |
| `npm run test:i18n-scripts` | 0 | 9건 통과 |
| `npm run test:ci-utils` | 0 | 228건 통과 |
| `node .specify/scripts/check-workflow-wiring.mjs` | 0 | `Workflow wiring OK` |

도입 시점의 기준선(`specs/001-adopt-workflow/verification.md`)과 같다.

### 종단 테스트 (T004)

`npm --prefix e2e ci`(종료 코드 0)와 `npm run build-test`(종료 코드 0) 뒤에 `e2e/`에서 다음을 실행했다.

```text
npx playwright test specs/server_management/popout_windows.test.ts specs/menu_bar/help_menu.test.ts specs/policy/policy.test.ts --project=linux --reporter=list --workers=1
# 종료 코드 0. 3건 통과, 6건 건너뜀
```

| spec | 시작 커밋의 결과 | 이 기능이 고치는 단정 |
|---|---|---|
| `e2e/specs/menu_bar/help_menu.test.ts` | `@all` 3건(MM-T6150, MM-T4804, MM-T6151) 통과 | `:147`의 MM-T828은 `@darwin` 전용이어서 Linux에서 선택되지 않는다. **미측정** |
| `e2e/specs/server_management/popout_windows.test.ts` | 6건 모두 건너뜀 | `MM_TEST_SERVER_URL`과 로그인할 계정이 있어야 한다. 로컬에 테스트 서버가 없다. **미측정** |
| `e2e/specs/policy/policy.test.ts` | 선택되지 않음 | Windows나 macOS에서 `RUN_POLICY_E2E=true`일 때만 실행된다. **미측정** |

이 환경(WSLg)에서 Electron이 뜨고 Playwright가 붙는 것은 확인되었다. 고치는 단정 세 곳은 모두 이 환경에서 실행되지 않는다.

## 과제별 실패·통과 증거

동작을 바꾸는 과제는 구현 전의 실패와 구현 후의 통과를 한 줄에 적는다. 설정·문서·자산만 바꾸는 과제는 실행한 검사를 적는다.

| 과제 | 구현 전(실패) | 구현 후(통과) |
|---|---|---|
| T005 헤더 규칙 | 해당 없음(설정) | 임시 파일로 확인했다. OKR Best 헤더는 `brand/src/`에서 통과하고 `src/`에서 `header/header` 오류가 난다. Mattermost 헤더는 그 반대다. `npm run lint:js-quiet` 종료 코드 0 |
| T006 → T007 브랜드 정의 | `brand/src/common/brand.test.ts`: `Cannot find module './brand'` | 31건 통과 |
| T008 → T009 값의 사본 | `brand/src/contracts/brandValuesSync.test.ts`: `Cannot find module 'common/brandValues'` | 3건 통과. 스크립트를 두 번 실행해도 `sha256sum`이 같다. 사본에 한 줄을 더하면 `--check`가 종료 코드 1이다. `npm run check-types`, `npm run check-build-config` 종료 코드 0 |
| T010 목록 파일의 뼈대 | 해당 없음(문서) | 파일 네 개를 만들었다 |
| T011 → T012 연결 지점 점검 | `brand/src/audit/connectionPoints.test.ts`: `Cannot find module './connectionPoints'` | 9건 통과 |
| T013 → T014 패키징 설정의 연결 | `builder.js`가 없어서 실패했다. 받은 설정을 그대로 돌려주는 함수만 만든 뒤에는 연결 단정 2건이 `Expected number of calls: 1, Received: 0`으로 실패했다 | `electron-builder.ts`를 감싼 뒤 4건 통과. jiti로 설정 파일을 읽어 설정 객체가 나오는 것을 확인했다 |
| Phase 2 확인 | | `npm run check` 종료 코드 0. 90개 스위트 2138건(기준선보다 4개 스위트 47건 늘었다) |
| T015 → T021 bootstrap | `brand/src/main/bootstrap.test.ts`: `Cannot find module './bootstrap'`(19건 실패) | 19건 통과 |
| T016 → T022 이름 항목 | `builder.test.js`의 이름·경로 단정 8건 실패(`productName`이 `undefined` 등) | 15건 통과 |
| T017 → T023 메인 번들 | `webpackMain.test.js` 4건 실패(`entry.index`가 배열이 아니다, 브랜드 복사 규칙이 없다) | 5건 통과. `npm run build:main` 종료 코드 0(`brand/assets`가 없는 상태) |
| T018 → T024 HTML 제목 | `webpackRenderer.test.js` 2건 실패(제목에 `Mattermost`가 있다) | 3건 통과. `npm run build:renderer` 종료 코드 0. `dist/renderer/*.html` 16개의 제목이 모두 `O'talk Desktop …`이고 `Mattermost`가 든 파일은 0개다 |
| T019 → T025 afterpack | `afterpack.test.js` 4건 실패(`Expected: "/out/Otalk.exe"`, `Received: "/out/Mattermost.exe"`) | 6건 통과 |
| T020 → T026 자동 실행 이름 | `autoLaunch.test.ts` 2건 실패(등록 이름이 `O'talk`) | 2건 통과. 기존 `src/main/AutoLauncher.test.js` 1건 통과. 리뷰 뒤에 이 변경을 원본으로 되돌리고 테스트를 바꿨다("리뷰 기록"의 M1) |
| T027 팝아웃 종단 테스트 | 해당 없음(테스트 수정) | spec이 읽히고 6건이 건너뛰어진다(기준선과 같다). 단정은 **미검증**이다 |
| T028 Linux 패키지로 이름 확인 | 해당 없음(확인) | 아래 "Linux 패키지와 실행 확인"의 1차 결과 |
| T029 CI 산출물로 Windows·macOS 확인 | | 하지 않았다. 작업 브랜치의 push와 PR이 필요하고 담당자의 승인을 받지 않았다. **미검증** |
| T030 Figma 원본 | 해당 없음(자산) | Figma MCP의 `download_assets`로 node `602:1217`과 `19:13839`를 받아 `brand/assets/source/`에 두었다. 출처와 SHA-256은 `SOURCE.md`에 있다 |
| T031 도구 패키지와 생성 목록 | 해당 없음(설정) | `npm --prefix brand/tools ci` 종료 코드 0. `brand/tools/node_modules`는 `.gitignore:5`로 무시된다. 루트의 `package.json`과 lock 파일은 `git diff`가 비어 있다 |
| T032 → T033 아이콘 생성 | `brand/src/audit/assets.test.ts`: 목록의 40개 파일이 모두 `missing` | 10건 통과. 스크립트를 두 번 실행한 결과의 `sha256sum`이 같고 `--check`가 종료 코드 0이다. 생성한 아이콘을 모음 그림으로 열어 단색 마크, 읽지 않음(파랑)과 멘션(빨강) 배지, macOS용 형태, 설치 화면 배경을 확인했다 |
| T034 → T036 자산 경로와 Linux 도우미 파일 | `builder.test.js`의 자산 단정 3건 실패, `linuxHelperFiles.test.ts`: 파일이 없어서 `ENOENT` | `builder.test.js` 19건, `linuxHelperFiles.test.ts` 11건 통과. 원본 스크립트의 테스트(`src/assets/linux/create_desktop_file.test.js`)도 통과하고 `git status src/assets`가 비어 있다 |
| T035 → T037 로고 바꿔 끼우기 | `webpackRenderer.test.js` 3건 실패(교체 규칙이 없다), `brandComponents.test.ts`: `Cannot find module './LoadingIcon'` | `webpackRenderer.test.js` 11건, `brandComponents.test.ts` 8건 통과. `npm run build` 종료 코드 0. 번들에 원본 워드마크와 나침반 바늘의 경로가 없고 브랜드 마크의 경로가 있다. `npm run test:unit -- src/renderer` 23건 통과 |
| T037 교체한 모듈의 기준 폴더 | 첫 구현에서 `npm run build:renderer`가 `Can't resolve '../common/brand' in 'src/renderer/components/Images'`로 실패했다. 이 동작을 재현하는 단정 3건을 더해 실패를 확인했다 | 교체할 때 `context`와 `request`도 함께 옮기게 고친 뒤 통과했다 |
| T038 아이콘의 화면 확인 | 해당 없음(확인) | 아래 "Linux 패키지와 실행 확인"의 2차 결과 |
| T039 → T040, T041 식별자 | `brand/src/contracts/osIdentity.test.ts` 12건 실패(패키징 설정의 식별자 5건, 설정에 남은 원본 식별자 1건, 소스 세 곳, 패치 세 곳) | 패키징 설정과 소스에 관한 단정이 통과했다. 기존 테스트(`initialize.test.js`, `src/main/notifications`, `utils.test.js`, `utils.test.ts`)도 통과했다 |
| T039 → T042 MSI 템플릿 패치 | 위 12건 가운데 패치에 관한 3건과, 새로 더한 3건(표시 이름 값이 `undefined`, 렌더링 결과에 `O&#39;talk`이 없다) | 19건 통과. `npx patch-package app-builder-lib`로 패치를 다시 만들었고 `npx patch-package`가 종료 코드 0으로 다시 적용했다. 패치한 템플릿을 패키징 도구와 같은 방법(ejs)으로 렌더링한 결과가 올바른 XML이고 `Mattermost`가 없다. WiX 빌드는 **미검증**이다 |
| T043 창 식별자 측정 | 해당 없음(측정) | 아래 "Linux 패키지와 실행 확인"의 3차 결과. `brand/brand.json`의 `linux.startupWMClass`는 초기값 그대로다 |
| T044 기존 설치본의 데이터 | bootstrap 테스트에 단정 1건을 더했다(코드 변경 없이 통과하는 보호 단정이다) | 아래 3차 결과. `brand/src/main` 20건 통과 |
| T045 → T049 User-Agent | `userAgent.test.ts`: `Cannot find module './userAgent'`. `serverContracts.test.ts`의 User-Agent 단정 3건 실패(`O'talk/6.5.0` 토큰이 남는다) | `userAgent.test.ts` 17건, `serverContracts.test.ts` 19건 통과. 기존 `src/main/utils.test.js`, `utils.test.ts` 통과. 리뷰 뒤에 방법을 바꿨다("리뷰 기록"의 I1) |
| T046 → T050 딥링크 | `deepLink.test.ts`: `Cannot find module './deepLink'`. `deepLinkEntryPoints.test.ts` 4건 실패 | `deepLink.test.ts` 17건, `deepLinkEntryPoints.test.ts` 7건 통과. 기존 `ParseArgs.test.js`, `src/main/app/utils.test.js` 통과 |
| T048 → T051 스킴 등록 | `serverContracts.test.ts`의 스킴 단정 3건 실패(패키징 설정의 스킴이 `mattermost` 하나다, 시작할 때 한 스킴만 등록한다) | 통과. 기존 `initialize.test.js` 통과 |
| T048 → T052 허용 스킴 | `serverContracts.test.ts`: `allowedProtocols`에 `otalk`이 없다 | 통과. `npm run check-build-config` 종료 코드 0이고 출력이 `dist/common/config/buildConfig.js`에 만들어진다 |
| T047 → T053 기본 사이트 이름 | `serverName.test.ts`: `Cannot find module './serverName'` | 9건 통과. 기존 `src/app/serverHub.test.js` 통과 |
| T054 유지 값 변경 확인 | 해당 없음(확인) | `src/main/utils.ts`의 `Mattermost/`를 `Otalk/`으로, `COOKIE_NAME_CSRF`를 `OTCSRF`로 바꾸면 `serverContracts.test.ts`의 4건이 실패한다: `should carry the token the server web app looks for, with the app version`, `should not carry a token named after the app itself`, `should look like the User-Agent of the upstream app`, `should keep the names the server sets`. 되돌린 뒤 19건 통과하고 두 파일이 저장해 둔 사본과 같다 |
| T055 → T057 문구 처리 | `brandMessages.test.ts`: `Cannot find module './brandMessages'` | 77건 통과(로캘 29개의 12개 키). `npm run i18n-extract:check`, `npm run i18n-check` 종료 코드 0. `git status --porcelain i18n`에는 `i18n/i18n.ts`만 나온다 |
| T056 → T058, T059, T060 주소와 업데이트 설정 | `urls.test.ts` 13건 실패 | 통과. `npm run check-build-config` 종료 코드 0. 기존 `updateNotifier.test.ts` 통과 |
| T061 원본 테스트 수정 | 해당 없음(테스트 수정) | `npm run test:unit -- src/app/menus` 통과. `e2e/specs/menu_bar/help_menu.test.ts`는 `@all` 3건이 통과하지만, 고친 단정(MM-T828)은 `@darwin` 전용이어서 **미검증**이다 |
| T062 메뉴와 요청 | `helpMenu.test.ts` 8건은 코드 변경 없이 통과했다. `brand.json`의 Academy 주소와 업데이트 설정을 임시로 바꾸면 2건이 실패하는 것을 확인하고 되돌렸다 | `npm run build-prod` 뒤 `dist/index.js`에 `sentry.io`가 0건이고 DSN 모양의 문자열이 없다. `dist/`의 `.js`, `.html`, `.css`에 남은 Mattermost 주소는 `dist/common/config/buildConfig.js`의 주석 한 줄(`docs.mattermost.com/deployment/…`)뿐이다 |
| T063 화면의 문구 | 해당 없음(확인) | 아래 "Linux 패키지와 실행 확인"의 4차 결과 |
| T064 → T066 정책 경로 | `policyConfigLoader.test.js` 4건 실패(브랜드 경로에 둔 값을 읽지 못한다, `Policies\Mattermost`를 읽는다) | `npm run test:unit -- src/common/config` 42건 통과 |
| T065 → T067 정책 템플릿 | `policy.test.ts`: 템플릿 파일이 없어서 `ENOENT` | 17건 통과 |
| T068 정책 종단 테스트 | 해당 없음(테스트 수정) | lint 통과. Windows나 macOS에서만 실행되므로 **미검증**이다 |
| T069 → T074 직접 적힌 식별자 | `identifiers.test.ts`: `Cannot find module './identifiers'` | 21건 통과. 저장소의 추적 파일과 새 파일(`brand/`, `specs/`, `spec-docs/`, 사본 제외)에서 위반 0건, 예외 0건 |
| T070 → T074 남은 제품명 | `productName.test.ts`: `Cannot find module './productName'` | 7건 통과. 문구 처리를 거친 영어와 한국어 문구에서 위반 0건, 남기기로 한 표기 0건 |
| T071 → T074 자산 목록 | `assets.test.ts`의 새 단정 5건 실패(`auditAssetCoverage`가 없다) | 16건 통과. `src/assets`의 파일이 모두 생성 목록(43개)이나 제외 목록(16개)에 있다 |
| T072 → T077 변경 고지 | `upstreamChanges.test.ts`: `Cannot find module './upstreamChanges'`. 함수를 구현한 뒤에는 운영 문서의 표에 23개 파일이 없어서 2건 실패 | 11건 통과. 목록·고지 파일·운영 문서의 표가 25개 파일로 같고 모두 보호 경로에 걸린다. `git diff --name-status`로 원본과 실제로 다른 원본 파일 25개와도 같다. `check-workflow-wiring.mjs`, `workflow-env.test.mjs`, `upstream-sync.test.mjs` 종료 코드 0 |
| T073, T075 설정에 남은 원본 이름 | `noUpstreamName.test.js` 4건은 코드 변경 없이 통과했다. 최종 설정에 남은 것은 유지하는 스킴 `mattermost` 하나뿐이어서 T075에서 고칠 값이 없었다 | 권한 안내문을 넣는 부분을 임시로 빼면 2건이 실패하는 것을 확인하고 되돌렸다 |
| T076 변경 고지 파일을 배포물에 | `builder.test.js`: `should ship the notice of the changed upstream files next to them` 실패 | 20건 통과 |
| T078 `brand/README.md` | 해당 없음(문서) | 일곱 절을 채웠다 |
| T079 위반 넣기 | 해당 없음(확인) | 아래 "점검이 위반을 잡는지" |
| T080 품질 게이트 | 해당 없음(확인) | 아래 "최종 품질 게이트" |
| T081 고치지 않기로 한 파일과 아이콘의 재현 | 해당 없음(확인) | `git diff --stat <원본과의 공통 조상> -- package.json package-lock.json src/assets resources ':(glob)i18n/*.json'`의 출력이 비어 있다. `node brand/tools/generate-icons.mjs --check`가 `Checked 41 files`로 끝난다(종료 코드 0) |
| T082 Linux 패키지 | 해당 없음(확인) | 아래 "Linux 패키지와 실행 확인"의 5차 결과 |
| T083 표면과 나가는 요청 | 해당 없음(확인) | 아래 5차 결과 |
| T084 서버와의 약속 | | 하지 않았다. OKR Best 서버의 계정이 필요하다. **미검증** |
| T085 CI 산출물 | | 하지 않았다. 작업 브랜치의 push와 PR 생성에 담당자의 승인이 필요하다. **미검증** |
| T086 Windows | | 하지 않았다. T085의 산출물이 필요하다. **미검증** |
| T087 macOS | | 하지 않았다. T085의 산출물과 Mac이 필요하다. **미검증** |
| T089 조사 문서 갱신 | 해당 없음(문서) | research.md의 R1, R3, R4, R5, R8, R9, R10, R14와 미결 사항 표, plan.md, data-model.md, contracts/os-identity.md, quickstart.md, 전략 문서 10절을 구현에 맞게 고쳤다 |

## 결정 기록

계획과 다르게 하거나 계획이 정하지 않은 것을 정했을 때 적는다. 표의 열은 결정, 이유, 틀렸을 때의 비용이다.

| 과제 | 결정 | 이유 | 틀렸을 때의 비용 |
|---|---|---|---|
| T001 | 과제별 커밋을 만들지 않는다 | tasks.md가 커밋을 담당자의 요청에 따르도록 정했다 | 변경을 단계별로 나눠 커밋하려면 마지막에 파일 단위로 나눠야 한다. 실제로 담당자의 요청을 받아 파일 단위로 세 커밋으로 나눴다 |
| T005 | `.mjs` 파일은 `npm run lint:js`의 대상이 아니다. 헤더는 파일을 직접 지정해 확인한다 | lint 명령이 `--ext .js,.jsx,.tsx,.ts`를 주기 때문에 재정의의 `files` 패턴이 대상 파일을 늘리지 않는 것을 실행해서 확인했다. JSON 파일도 대상이 되지 않는다 | `brand/tools/*.mjs`의 헤더가 빠져도 품질 게이트가 알려 주지 않는다 |
| T008 | 사본 일치 테스트에 "생성 스크립트의 출력과 같은지"를 더했다(`--check`) | 값은 같지만 손으로 고친 사본을 잡기 위해서다 | 테스트가 Node 프로세스를 하나 더 띄운다(약 0.1초) |
| T015, T021 | bootstrap은 `userData`만 고정하고, macOS에서만 `logs`를 고정한다. `sessionData`와 `crashDumps`는 고정하지 않는다 | 임시 Electron 앱으로 실험했다(Electron 45.8.0, Linux). `userData`를 고정하면 이름을 바꾼 뒤에도 `sessionData`, `crashDumps`, `logs`가 `userData`를 따라간다. 계획(R1)대로 넷을 모두 고정하면 `--data-dir`(`src/main/app/initialize.ts:148`)로 `userData`를 옮겨도 `sessionData`와 `crashDumps`가 기본 위치에 남는다 | macOS에서 `crashDumps`가 앱 이름에서 직접 계산된다면 그 경로에 아포스트로피가 들어간다. macOS는 확인하지 못했다 |
| T015, T021 | bootstrap이 `electron-log`도 가져와서 로그 파일의 앱 이름을 이름을 바꾸기 전의 값으로 정한다 | `electron-log`는 macOS의 로그 폴더를 `~/Library/Logs/<앱 이름>`으로 스스로 만든다(`node_modules/electron-log/src/node/NodeExternalApi.js:15-21`). 이름을 바꾼 뒤에는 그 폴더에 아포스트로피가 들어간다(FR-003). 과제는 "Electron과 브랜드 정의만 가져온다"고 적었다 | `electron-log`를 가져오는 것만으로 경로를 읽지 않는다는 판단이 틀리면 bootstrap보다 먼저 경로가 정해진다. T028의 실행 결과(`~/.config/Otalk`)로 확인한다 |
| T016 | `extraMetadata.desktopName`의 단정을 이름 테스트에서 빼고 식별자 테스트(T039)로 옮겼다 | 값이 식별자이고, 이름 단계에서는 "문자열이다"밖에 단정할 수 없다 | 없다 |
| T023, T024 | 웹팩 설정 두 개는 파일 끝에 `module.exports = applyBrand(module.exports);`를 더하는 방식으로 감쌌다 | 원본의 줄을 고치지 않고 줄을 더하기만 하므로 원본과의 충돌이 가장 적다 | 없다 |
| T033 | `.ico`와 `.icns`는 `app-builder`의 `icon` 명령을 쓰지 않고 생성 스크립트가 직접 쓴다 | 계획(R4)은 `app-builder`로 묶는다고 적었다. 그 도구는 트레이 아이콘의 크기(16·24·32·48·64)를 지정할 수 없고, 원본이 패키징 도구의 판을 올리면 출력이 달라져 "같은 원본에서 같은 결과"(FR-005)가 루트 의존성에 묶인다. 직접 쓰면 결과가 고정한 `sharp`의 판에만 달려 있다. 만든 `.icns`를 `app-builder icon --format set`이 읽는 것을 확인했다 | macOS가 이 `.icns`를 제대로 읽지 못하면 앱 아이콘이 기본 그림으로 보인다. macOS에서는 확인하지 못했다. 16·32 크기의 ARGB 항목(`ic04`, `ic05`)은 넣지 않았다 |
| T033 | 아이콘은 Figma의 PNG를 줄여 쓰지 않고, 마크의 벡터 경로와 배경색으로 크기마다 다시 그린다. Figma의 PNG는 대조용으로 쓴다 | 작은 크기와 단색·배지 변형을 같은 방법으로 만들 수 있다. 생성 스크립트는 512 크기로 그린 그림이 Figma의 PNG와 다르면 멈춘다 | Figma 심벌에 벡터 경로와 배경 말고 다른 요소가 더해지면 그 요소가 빠진다. 대조에서 걸린다 |
| T034 | Linux의 패키지 아이콘은 `brand/assets/linux/app_icon.png`(512×512) 하나를 쓴다 | 전략 문서 10절이 Windows와 Linux는 여백 없는 정사각형을 쓰도록 정했다(이 규칙은 T103에서 모서리가 둥근 판으로 바뀌었다). `.icns`는 macOS용 형태다 | deb의 `hicolor`에 512 크기 하나만 들어간다. 원본은 `.icns`에서 여러 크기를 만든다. 작은 크기에서 흐리게 보이면 크기별 PNG 묶음을 더한다 |
| T103 | Windows와 Linux의 앱 아이콘은 여백 없이 그림을 채우는 판으로 두고 모서리만 둥글게 한다. 반지름은 판의 한 변의 22.5%다 | macOS의 판이 쓰는 비율(Apple의 아이콘 격자)과 같아서 세 운영체제의 모서리 모양이 같아진다. 16%, 20%, 22.5%, 25%와 여백을 둔 안을 작업 표시줄 크기로 그려서 비교했다. 여백을 두면 작은 크기에서 마크가 더 작아진다 | 디자이너가 다른 반지름이나 여백을 원하면 `generate-icons.mjs`의 상수 하나를 바꾸고 다시 만든다 |
| T102 | 아이콘의 모양은 그림을 풀어서 검사한다. 판(투명하지 않은 화소)을 감싸는 사각형의 네 모서리 화소가 완전히 투명하면 둥근 판으로 본다 | 파일의 머리만 읽는 기존 점검은 모양을 알 수 없다. PNG, ICO, ICNS를 Node의 `zlib`만으로 읽어서 도구 패키지(`sharp`) 없이 품질 게이트에서 실행된다 | 16 화소보다 작은 크기에서는 올바른 아이콘도 걸린다. 생성 목록의 가장 작은 크기가 16이다. 저장소 검사가 2~4초 걸린다 |
| T036 | `brand/assets/linux/`의 스크립트와 안내문은 손으로 쓴 사본이며, 브랜드 정의와 같은지는 `brand/src/contracts/linuxHelperFiles.test.ts`가 스크립트를 실제로 실행해서 확인한다 | 과제는 "브랜드 정의의 값을 쓴다"고만 적었다. 값이 바뀌면 테스트가 알려 준다 | 없다 |
| T037 | 내려받기 목록의 썸네일(`thumbnails/mattermost.svg`)도 생성 스크립트가 만든다 | 손으로 그린 그림을 저장소에 넣지 않는다는 규칙(전략 문서 10절)에 맞춘다 | 없다 |
| T037 | 로딩 화면의 대체 컴포넌트는 원본의 바늘 그림자용 마스크 두 개(`…needle-behind-mask`, `…needle-front-mask`)를 두지 않고, 가운데 점의 회전 기준점을 인라인 스타일로 점의 중심에 둔다 | 마크에는 바늘이 없다. 원본 스타일은 바늘을 (54, 46)을 기준으로 돌리는데, 점을 그 기준으로 돌리면 점이 궤도를 그린다 | 원본이 스타일의 클래스를 더하면 `brandComponents.test.ts`가 실패해서 알려 준다 |
| T040, T043 | 패키징된 `package.json`의 `desktopName`은 앱 식별자에 `.desktop`을 붙인 값(`com.okrbest.otalk.desktop.desktop`)이다. 예전 식별자 기준의 기록이다. 식별자를 바꾼 뒤의 값은 T098의 결정에 있다 | Electron 45.8.0은 `desktopName`에서 끝의 `.desktop`을 떼어 창의 클래스를 만든다. 임시 앱으로 쟀다. `com.okrbest.otalk.desktop`을 주면 `WM_CLASS`가 `com.okrbest.otalk`이 되어 desktop 파일(`com.okrbest.otalk.desktop.desktop`)과 어긋난다. 원본의 값(`com.Mattermost.Desktop`)은 대문자 `D` 때문에 떼어지지 않는다 | Electron이 이 처리를 바꾸면 창과 desktop 항목이 다시 어긋난다. T043의 측정을 다시 하면 드러난다 |
| T098 | 앱 식별자를 `com.okrbest.otalk.Desktop`으로 바꾼 뒤에도 `desktopName`은 앱 식별자에 `.desktop`을 붙인 값(`com.okrbest.otalk.Desktop.desktop`)으로 둔다 | `desktopName`은 desktop 파일의 이름이고 Electron은 거기서 확장자를 떼어 창의 클래스를 만든다. 원본처럼 식별자를 그대로 넣어도 클래스는 같지만, 파일 이름을 적는 쪽이 Electron이 기대하는 값이고 식별자의 끝 마디가 무엇이든 맞는다 | Electron이 확장자를 떼는 처리를 바꾸면 창의 클래스가 달라진다. 패키징한 앱에서 다시 재면 드러난다 |
| T098, T100 | 식별자 점검(`brand/src/audit/identifiers.ts`)이 앱 식별자를 대소문자를 가리지 않고 찾게 했다 | 식별자를 바꾸면 점검의 대상도 새 값으로 바뀌어서, 소스에 남은 예전 값(`…otalk.desktop`)을 잡지 못한다. 대소문자만 다른 값은 예전 값이 남은 것이다 | 없다 |
| T042 | MSI의 제품 이름은 패키징된 `package.json`의 `productDisplayName`으로 넘기고, 닫을 실행 파일의 이름은 패키징 정보의 파일 이름에서 만든다. 패치의 `MsiTarget.js`에 템플릿 변수 두 개(`productDisplayName`, `mainExecutableName`)를 더했다 | `msi` 설정에는 정해진 항목만 쓸 수 있다. `package.json`의 메타데이터에는 임의의 항목을 둘 수 있다 | 패키징된 `package.json`에 쓰이지 않는 항목이 하나 생긴다 |
| T042 | Mattermost의 예전 설치본을 찾는 부분(다른 `UpgradeCode`의 `<Upgrade>`, `Programs\mattermost-desktop` 탐색, `removeExeInstaller`)을 빼면서 바로 가기 조건의 `PREVMSIINSTALLER`도 뺐다 | 그 속성을 만드는 `<Upgrade>`가 없어졌다 | 없다 |
| T050 | 명령줄 인자에서 링크를 찾는 방법은 원본과 같이 "인자에 `<스킴>:`이 들어 있는가"다 | 원본의 동작을 바꾸지 않는다 | `otalk:`이 들어간 다른 인자가 링크로 취급된다. 원본에도 `mattermost:`에 같은 성질이 있다 |
| T057 | 한국어의 환영 화면 문구에 통째로 바꾸는 문구(`brand/messages/ko.json`)를 더했다 | 번역문이 `Mattermost는`이어서 치환하면 `O'talk는`이 된다. `O'talk`은 받침으로 끝나므로 `O'talk은`이 맞다. 조사 결과 R5의 "한국어는 조사가 그대로 맞는다"는 이 문구에서 틀렸다 | 없다 |
| T057 | 다른 언어에서 제품명에 어미가 붙은 형태(핀란드어 `Mattermostin`, 크로아티아어 `Mattermosta`)는 치환만 한다 | 이름에 어미를 붙인 형태로 읽을 수 있다. 문법이 맞지 않는 문구가 발견되면 `brand/messages/<로캘>.json`에 문구를 더한다 | 일부 언어에서 어색한 문구가 보일 수 있다. 해당 키는 Academy 메뉴(숨김)와 인증서 오류 문구다 |
| T058 | 팀용과 기업용의 문제 신고 주소는 같은 값(`urls.reportProblem`)을 쓴다 | 브랜드 정의에 주소가 하나다 | 없다 |
| T067 | macOS의 MDM 예시는 앱 번들의 `Contents/Resources/mdm`에 싣는다. Windows의 `gpo` 폴더에는 `otalk.admx`, `en-US/otalk.adml`, `README.md`를 싣는다 | 원본은 macOS 예시를 배포물에 싣지 않는다. 명세(FR-009)는 템플릿과 예시를 배포물에 넣으라고 한다 | macOS 서명을 붙이는 단계(003)에서 번들 안의 추가 파일이 문제가 되면 위치를 옮긴다 |
| T067 | 정책 템플릿의 `supportedOn`은 원본의 두 정의(4.3 이상, 5.1 이상) 대신 정의 하나(`O'talk Desktop`)를 쓴다 | O'talk에는 그 판 구분이 없다. 정책의 이름, 종류, 값의 형식은 원본과 같고 테스트가 비교한다 | 없다 |
| T069 | 식별자 점검은 `git ls-files --cached --others --exclude-standard`의 파일을 본다 | 커밋하기 전의 새 파일도 점검한다. 무시되는 파일(`node_modules`, `dist`, `release`)은 보지 않는다 | Git이 없는 곳에서는 이 테스트가 실패한다 |
| T071 | 썸네일은 파일마다 제외 목록에 적고, 글꼴과 소리는 폴더로 적는다 | 원본이 로고가 든 썸네일을 더하면 점검이 알려 주어야 한다 | 원본이 썸네일을 더할 때마다 목록을 고쳐야 한다 |
| T072, T076 | 연결 지점 목록과 변경 고지 파일에 워크플로 도입 때 고친 `AGENTS.md`와 `.gitignore`도 넣었다 | 명세(FR-024)는 고지 파일의 목록이 실제로 고친 원본 파일과 일치해야 한다고 정한다. 원본과 다른 원본 파일은 25개다 | 없다 |
| T072 | 원본과의 비교는 커밋이 아니라 작업 트리로 한다(`git diff --name-status <merge-base>`) | 커밋하기 전에도 어긋난 곳이 드러난다 | 없다 |
| T090(M2) | 헝가리어의 아홉 문구는 영어로 돌리지 않고 정관사만 고친 헝가리어 문구로 둔다(`brand/messages/hu.json`) | 명세의 Edge Cases는 제품명을 바꾼 결과가 문법에 맞지 않으면 영어로 보이게 하라고 정했다. 아홉 문구를 영어로 돌리면 헝가리어 화면의 서버 추가 화면과 환영 화면 대부분이 영어가 된다. 바뀌는 낱말은 정관사 하나이고 규칙이 단순하다(모음으로 시작하는 낱말 앞에서 `a`가 `az`가 된다) | 헝가리어 사용자가 검토하지 않았다. 틀렸으면 그 파일에 영어 문구를 적어 명세의 방법으로 돌린다(T095) |
| T090(I1) | User-Agent는 `src/main/utils.ts`의 필터가 아니라 bootstrap에서 기본값을 고쳐서 맞춘다 | 필터는 서버 화면에만 적용된다. 기본값을 원본과 같은 모양으로 맞추면 원본 코드를 고치지 않아도 모든 요청이 약속을 지킨다 | Electron이 기본 User-Agent의 토큰 모양을 바꾸면 토큰을 찾지 못한다. `serverContracts.test.ts`는 Electron을 흉내 내므로 이 변화를 잡지 못하고, 패키징한 앱의 확인(6차)으로만 드러난다 |
| T090(M3) | 서버 화면 안에서 누른 링크의 판별은 원본 파일(`webContentEventsCommon.ts`)에 연결 지점을 하나 더해서 고쳤다 | 링크가 앱에 들어오는 지점에서 `otalk://`을 바꾸는 방법(T050)은 운영체제가 넘기는 링크에만 닿는다. 화면 안의 링크는 이 판별 함수를 바로 거친다 | 고친 원본 파일이 하나 는다. 원본이 이 파일을 고치면 충돌할 수 있다 |
| T010 | `brand/UPSTREAM-CHANGES.md`와 연결 지점 목록의 `summary`는 영어로 쓴다 | 설치 패키지에 `LICENSE.txt`, `NOTICE.txt`와 함께 실려 사용자에게 가는 법적 고지 파일이다. 그 밖의 문서(`brand/README.md`)는 한국어로 쓴다 | 한국어가 필요하면 고지 파일을 번역해 함께 싣는다 |

## 최종 품질 게이트 (T080)

모든 과제의 변경을 반영한 작업 트리에서 실행했다.

| 명령 | 종료 코드 | 결과 | 기준선과의 차이 |
|---|---|---|---|
| `npm run check` | 0 | lint, 빌드 설정 검사, 타입 검사 통과. 단위 테스트 112개 스위트 2475건 통과 | 스위트 26개, 테스트 384건이 늘었다. 새 실패 0개 |
| `npm run i18n-extract:check` | 0 | `i18n/en.json` 변화 없음 | 같다 |
| `npm run i18n-check` | 0 | 카탈로그 29개 통과 | 같다 |
| `npm run test:i18n-scripts` | 0 | 9건 통과 | 같다 |
| `npm run test:ci-utils` | 0 | 228건 통과 | 같다 |
| `node .specify/scripts/check-workflow-wiring.mjs` | 0 | `Workflow wiring OK` | 같다 |
| `node brand/tools/sync-brand-values.mjs --check` | 0 | 사본이 정의와 같다 | 새 검사 |
| `node brand/tools/generate-icons.mjs --check` | 0 | 저장된 아이콘 41개가 원본에서 나온 결과와 같다 | 새 검사 |

`npm run check-types`는 `src/`에서 가져오는 파일만 본다. `brand/src`의 나머지 파일(테스트 포함)은 임시 설정으로 `tsc`를 따로 실행해서 오류 0건을 확인했다.

종단 테스트는 `npm run build-test`로 테스트용 빌드를 다시 만든 뒤 진단 실행 확인(아래 5차)에 썼다. 고친 단정 세 곳은 기준선과 같은 이유로 실행되지 않는다(**미검증**).

### 리뷰 반영 뒤의 재실행 (T090)

리뷰의 지적을 반영한 작업 트리에서 같은 명령을 다시 실행했다.

| 명령 | 종료 코드 | 결과 | 리뷰 전과의 차이 |
|---|---|---|---|
| `npm run check` | 0 | lint, 빌드 설정 검사, 타입 검사 통과. 단위 테스트 115개 스위트 2527건 통과 | 스위트 3개, 테스트 52건이 늘었다. 새 실패 0개 |
| `npm run i18n-extract:check` | 0 | `i18n/en.json` 변화 없음 | 같다 |
| `npm run i18n-check` | 0 | 카탈로그 29개 통과 | 같다 |
| `npm run test:i18n-scripts` | 0 | 9건 통과 | 같다 |
| `npm run test:ci-utils` | 0 | 228건 통과 | 같다 |
| `node .specify/scripts/check-workflow-wiring.mjs` | 0 | `Workflow wiring OK` | 같다 |
| `node .specify/scripts/tests/workflow-env.test.mjs` | 0 | 6건 통과 | 같다 |
| `node .specify/scripts/tests/upstream-sync.test.mjs` | 0 | 34건 통과 | 같다 |
| `node brand/tools/sync-brand-values.mjs --check` | 0 | 사본이 정의와 같다 | 같다 |
| `node brand/tools/generate-icons.mjs --check` | 0 | 저장된 아이콘 41개가 원본에서 나온 결과와 같다 | 같다 |

`brand/src`의 모든 파일(테스트 포함)에 임시 설정으로 `tsc`를 따로 실행해서 오류 0건을 확인했다. `brand/tools/*.mjs` 두 개는 파일을 직접 지정한 `eslint`가 통과한다.
`package.json`, lock 파일, `src/assets`, `resources`, `i18n/*.json`에는 변경이 없다(`git status --short`가 비어 있다).

## 점검이 위반을 잡는지 (T079, SC-008)

위반을 하나씩 넣고 `npm run test:unit -- brand/src`를 실행한 뒤 되돌렸다.

| 넣은 위반 | 실패한 테스트 |
|---|---|
| `src/main/utils.ts`에 앱 식별자를 직접 적었다 | `brand/src/audit/identifiers.test.ts` › `the repository › should write the brand identifiers nowhere but in the brand definition` |
| `i18n/en.json`에 `Mattermost`가 든 새 키를 더했다 | `brand/src/audit/productName.test.ts` › `the en messages the app shows › should not name the upstream product`. 번역 파일이 바뀌었으므로 `upstreamChanges.test.ts` › `should record exactly the upstream files that differ from upstream`도 실패했다 |
| `src/assets`에 PNG를 하나 두었다 | `brand/src/audit/assets.test.ts` › `src/assets › should be covered file by file by the brand assets or the exclusion list` |
| `brand/UPSTREAM-CHANGES.md`에서 `src/main/AutoLauncher.ts`의 줄을 지웠다(당시의 목록 기준이다. 리뷰 뒤에 이 파일은 목록에서 빠졌다) | `brand/src/audit/upstreamChanges.test.ts` › `should record the same files in the list, the notice and the operating guide, all protected`와 `should record exactly the upstream files that differ from upstream` |
| `brand/src/packaging/builder.js`에서 권한 안내문을 넣는 부분을 뺐다 | `brand/src/packaging/noUpstreamName.test.js` › `should not name the upstream product outside the allowed blocks`와 `brand/src/contracts/urls.test.ts`의 2건 |

되돌린 뒤 `git status --short`, 추적 파일의 `git diff`, 새 파일의 체크섬이 넣기 전과 같고 `npm run test:unit -- brand/src`가 종료 코드 0이다.

## Linux 패키지와 실행 확인

`npm run build-prod` 뒤에 `npm run package:linux:arch-x64 -- deb tar.gz --x64 --publish=never`로 만들었다(둘 다 종료 코드 0).
실행 확인은 `XDG_CONFIG_HOME`을 임시 폴더로 바꾸고, `release/linux-unpacked`의 실행 파일을
`--no-sandbox --remote-debugging-port=<포트> --ozone-platform=x11`로 띄워서 했다.
1차부터 5차까지는 `HOME`을 바꾸지 않았다. 그래서 앱의 설정은 임시 폴더에 생겼지만, 자동 실행을 등록하는 라이브러리가 실제 홈에 `~/.config/autostart/com.okrbest.otalk.desktop.desktop`을 만들었다("리뷰 기록"의 I4). 이 파일은 지웠고, 6차부터는 `HOME`도 임시 폴더로 바꿨다. 내부 화면의 값은 DevTools 프로토콜로 읽고, 창의 제목과 `WM_CLASS`는 `xwininfo -root -tree`로 읽었다.
1차부터 6차까지는 예전 앱 식별자(`com.okrbest.otalk.desktop`)로 만든 패키지의 기록이다. 그 표에 적힌 실행 파일, desktop 파일, `WM_CLASS`, 자동 시작 파일의 이름은 당시의 값이다. 식별자를 바꾼 뒤의 결과는 7차에 있다.

### 1차: 이름 (T028, 이름 과제만 반영한 상태)

| 확인 | 결과 |
|---|---|
| 산출물 파일 이름 | `otalk-desktop-6.5.0-develop.1-linux-x64.tar.gz`, `otalk-desktop_6.5.0-develop.1-1_amd64.deb` |
| `dpkg-deb -I` | `Package: otalk-desktop`, `Maintainer: OKR Best Inc <team@okr.best>`, `Vendor: OKR Best Inc <team@okr.best>`, `Homepage: https://okr.best` |
| `dpkg-deb -c \| grep -c "'"` | 0 |
| 설치 경로 | `/opt/Otalk/` |
| desktop 항목 | `Name=O'talk`, `Comment=O’talk Desktop` |
| 패키징된 `package.json` | `name: otalk-desktop`, `productName: Otalk`, `author: {name, email}`, `homepage`, `repository`가 브랜드 값이다 |
| 실행 중의 앱 이름(`window.desktop.getVersion()`) | `O'talk` |
| 창 제목(`xwininfo`) | `O'talk Desktop App` |
| 사용자 데이터 폴더 | `$XDG_CONFIG_HOME/Otalk`. 그 안에 `config.json`, `logs`, `Crashpad`가 생겼다. 아포스트로피가 든 폴더는 생기지 않았다 |
| 트레이 툴팁 | **미검증**. 이 환경에는 D-Bus 세션 버스가 없어서 트레이가 만들어지지 않는다. 툴팁은 `app.name`을 쓴다(`src/app/system/tray/tray.ts:42`) |

알게 된 것:

- 패키징 도구가 패키지 설명과 desktop 항목의 `Comment`에 있는 곧은 아포스트로피를 굽은 아포스트로피(`’`)로 바꾼다(`node_modules/app-builder-lib/out/appInfo.js:12,28`, `targets/FpmTarget.js:133,149`). `Name`은 그대로다.
- 내부 화면의 기본 User-Agent에 `O'talk/6.5.0-develop.1` 토큰이 들어 있다. 서버 화면의 User-Agent에서는 T049가 이 토큰을 지운다. 리뷰 뒤에는 기본 User-Agent에서 이 토큰이 `Mattermost/<버전>`으로 바뀐다(6차).
- 이 시점의 `WM_CLASS`는 `("com.mattermost.desktop" "com.Mattermost.Desktop")`이다. Electron 45는 창의 클래스를 `desktopName`에서 만든다.

### 2차: 아이콘 (T038, 아이콘 과제까지 반영한 상태)

| 확인 | 결과 |
|---|---|
| 환영 화면의 로고 | 화면을 캡처해서 확인했다. 파란 바탕의 마크와 `O'talk` 글자가 보인다 |
| 로딩 화면 | 응답하지 않는 서버를 등록한 설정으로 띄워서 캡처했다. 처음에는 O'talk의 마크(고리와 점)가 보이고, 이어서 원본과 같은 회전 표시로 바뀐다 |
| 패키지 안의 자산 | `app.asar`의 `assets/appicon_48.png`, `assets/linux/app_icon.png`, `assets/windows/tray_light_unread.ico`, `assets/linux/top_bar_dark_16.png`, `assets/osx/menuIcons/MenuIcon16Template.png`, `renderer/mattermost.svg`가 `brand/assets`의 파일과 바이트 단위로 같다 |
| 패키지 안의 번들 | 원본 워드마크와 나침반 바늘의 경로가 없고 브랜드 마크의 경로가 있다 |
| 실행 파일 옆의 파일 | `app_icon.png`, `create_desktop_file.sh`가 `brand/assets/linux`의 파일과 같다. `LICENSE.txt`, `NOTICE.txt`가 `/opt/Otalk/`에 있다 |
| `app.asar`의 내용 | 533개 항목. `brand/`와 `specs/`는 들어 있지 않다 |
| 트레이 아이콘, 읽지 않음과 멘션 상태, 알림의 아이콘 | **미검증**. 트레이가 만들어지지 않는 환경이고 서버에 로그인하지 않았다. 파일이 브랜드의 것으로 바뀐 것만 확인했다 |

### 3차: 식별자 (T043, T044, 식별자 과제까지 반영한 상태)

| 확인 | 결과 |
|---|---|
| 실행 파일과 desktop 파일 | `/opt/Otalk/com.okrbest.otalk.desktop`, `/usr/share/applications/com.okrbest.otalk.desktop.desktop` |
| desktop 항목 | `Name=O'talk`, `Exec=/opt/Otalk/com.okrbest.otalk.desktop %U`, `Icon=com.okrbest.otalk.desktop`, `StartupWMClass=com.okrbest.otalk.desktop` |
| 실행 중인 창의 `WM_CLASS`(X11, `xwininfo`) | `("com.okrbest.otalk.desktop" "com.okrbest.otalk.desktop")`. desktop 항목의 `StartupWMClass`와 같다 |
| `desktopName`별 측정(임시 Electron 앱) | `com.okrbest.otalk.desktop` → `com.okrbest.otalk`, `com.okrbest.otalk.desktop.desktop` → `com.okrbest.otalk.desktop`, `com.Mattermost.Desktop` → `com.Mattermost.Desktop` |
| Mattermost의 설정이 있는 상태에서 첫 실행 | `$XDG_CONFIG_HOME/Mattermost/config.json`(서버 1개, 어두운 테마)을 둔 채 실행했다. O'talk은 `Otalk/config.json`을 `servers: []`로 새로 만들고 환영 화면을 띄웠다. 내부 화면이 받은 설정에 서버가 없고 `darkMode`는 `false`다. Mattermost 폴더의 두 파일은 `sha256sum -c`가 `OK`다 |
| Wayland의 앱 ID | **미검증**. 측정 도구가 X11용이다. Electron은 같은 값에서 Wayland의 앱 ID를 만든다 |

### 4차: 문구와 주소 (T062, T063, 문구와 주소 과제까지 반영한 상태)

설정 파일의 `appLanguage`를 바꿔 세 언어로 실행하고, 환영 화면이 받은 번역 묶음(`window.desktop.getLanguageInformation()`)을 읽었다.

| 언어 | 인증서 오류 문구 | 서버 주소 안내 | 개발자 모드 툴팁 | 환영 화면 |
|---|---|---|---|---|
| 영어 | `…contact your O'talk admin…` | `The URL of your O'talk server` | `…if an O'talk developer has instructed you to.` | `O'talk is a sovereign collaboration platform…` |
| 한국어 | `…O'talk 관리자 또는 IT 부서에…` | `O'talk 서버 URL` | `…O'talk 개발자가 사용하도록 지시한 경우에만…` | `O'talk은 운영 환경과 타협 없는 보안을 위해…` |
| 독일어 | (`Mattermost` 없음) | `Die URL deines O'talk-Servers` | `…wenn ein O'talk-Entwickler dich dazu angewiesen hat.` | `O'talk ist eine eigenständige Kollaborationsplattform…` |

- 세 언어 모두 앱 이름은 `O'talk`, `canUpgrade`는 `false`다. 아포스트로피가 깨지거나 이스케이프 문자로 보이는 곳은 없었다.
- 한국어 환영 화면을 캡처해서 로고와 글자가 제대로 나오는 것을 확인했다.
- 도움말 메뉴는 화면으로 확인하지 못했다(메인 프로세스의 메뉴다). 메뉴 구성은 `helpMenu.test.ts`가 확인한다. **화면 확인은 미검증**이다.

### 5차: 최종 코드의 패키지와 나가는 요청 (T082, T083)

`npm run build-prod` 뒤에 대상마다 `npm run package:linux:arch-x64 -- <대상> --x64 --publish=never`를 따로 실행했다.

| 대상 | 종료 코드 | 산출물 | 확인 |
|---|---|---|---|
| `deb`, `tar.gz` | 0 | `otalk-desktop_6.5.0-develop.1-1_amd64.deb`, `otalk-desktop-6.5.0-develop.1-linux-x64.tar.gz` | 아래 표 |
| `rpm` | 0 | `otalk-desktop-6.5.0-develop.1-linux-x86_64.rpm` | `Name: otalk-desktop`, `Vendor`와 `Packager`가 `OKR Best Inc <team@okr.best>`, `URL: https://okr.best` |
| `appimage` | 0 | `otalk-desktop-6.5.0-develop.1-linux-x86_64.AppImage` | 만들어진 것만 확인했다. 실행하지 않았다 |
| `flatpak` | 1 | 없음 | `spawn flatpak ENOENT`. 이 환경에 `flatpak`이 없다. **미검증** |

arm64 대상은 만들지 않았다(**미검증**).

| 확인(quickstart.md 4절) | 결과 |
|---|---|
| 패키지 이름, 관리자, 홈페이지 | `otalk-desktop`, `OKR Best Inc <team@okr.best>`, `https://okr.best` |
| 설치 경로와 경로의 아포스트로피 | `/opt/Otalk/`. deb, rpm, tar.gz의 경로 목록에서 아포스트로피 0건 |
| desktop 항목 | `Name=O'talk`, `Exec=/opt/Otalk/com.okrbest.otalk.desktop %U`, `StartupWMClass=com.okrbest.otalk.desktop`, `MimeType=x-scheme-handler/otalk;x-scheme-handler/mattermost;` |
| 고지 파일 | deb, rpm, tar.gz에 `LICENSE.txt`, `NOTICE.txt`, `UPSTREAM-CHANGES.md`가 실행 파일과 같은 폴더에 있다 |

나가는 요청은 두 가지 방법으로 확인했다.

| 방법 | 나간 요청의 호스트 | `mattermost.com`이 든 기록 |
|---|---|---|
| 패키징한 앱을 `--log-net-log`와 함께 20초 넘게 띄워 둠(서버 없음) | `redirector.gvt1.com`과 그 CDN(Chromium의 맞춤법 사전) | 0건 |
| 테스트용 빌드에서 도움말의 진단을 메인 프로세스의 메뉴 항목으로 실행함 | 위와 같은 호스트, `clients2.google.com`과 `clients2.googleusercontent.com`(개발·테스트 빌드가 받는 개발자 도구 확장) | 0건 |

- 진단의 인터넷 연결 단계는 `Step-1 finished successfully`로 끝났다. 이 단계는 Node의 `https`로 `IS_ONLINE_ENDPOINT`(`https://team.okrbest.com/api/v4/system/ping`)에 요청하고, 응답의 `status`가 `OK`일 때만 성공한다.
  Node의 요청은 Chromium의 네트워크 기록에 남지 않으므로 대상 주소는 기록이 아니라 코드와 단계의 성공으로 확인했다.
- 소스(`src/`, 테스트 제외)에 남은 Mattermost 호스트는 주석 다섯 줄뿐이다. 앱이 스스로 요청을 보내는 코드는 진단, 서버 API, 업데이트 확인(꺼져 있고 주소가 비어 있다)이다.
- 도움말 메뉴를 눌러 여는 링크와 서버에 접속한 뒤의 요청은 확인하지 못했다(**미검증**). 링크의 값은 `helpMenu.test.ts`와 `urls.test.ts`가 확인한다.

### 6차: 리뷰 반영 뒤의 패키지 (T090)

`npm run build-prod`(종료 코드 0) 뒤에 `npm run package:linux:arch-x64 -- deb tar.gz --x64 --publish=never`(종료 코드 0)로 다시 만들었다.
이번에는 `XDG_CONFIG_HOME`과 `HOME`을 모두 임시 폴더로 바꿔서 실행했다.

| 확인 | 결과 |
|---|---|
| 실행 중의 앱 이름, 창 제목, `WM_CLASS` | `O'talk`, `O'talk Desktop App`, `("com.okrbest.otalk.desktop" "com.okrbest.otalk.desktop")`. 5차까지와 같다 |
| 내부 화면의 제목(`document.title`) | `O'talk Desktop App`, `O'talk Desktop Settings` |
| 내부 화면의 User-Agent | `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Mattermost/6.5.0-develop.1 Chrome/156.0.8078.149 Electron/45.8.0 Safari/537.36`. `O'talk/…` 토큰이 없다(1차에서는 있었다) |
| 메인 프로세스가 보내는 요청의 User-Agent | 테스트용 빌드에서 메인 프로세스의 `net.request`가 로컬 서버에 위와 같은 모양의 User-Agent로 도착했다. 기본 세션은 루프백 주소를 막으므로(`ERR_BLOCKED_BY_CLIENT`) 별도의 세션으로 보냈다 |
| 자동 시작 파일 | 임시 `HOME`의 `.config/autostart/com.okrbest.otalk.desktop.desktop`에 생겼다. `Name=com.okrbest.otalk.desktop`이고 아포스트로피가 없다. 실제 홈의 `~/.config/autostart`는 비어 있다 |
| 패키지 안의 자산 | `app.asar`의 `assets/appicon_48.png`, `assets/linux/app_icon.png`, `assets/windows/tray_light_unread.ico`, `assets/osx/menuIcons/MenuIcon16Template.png`가 `brand/assets`의 파일과 같다. `brand/assets`의 파일 가운데 빠진 것이 없고 `source/`와 `manifest.json`은 들어 있지 않다. 파일을 꺼내지 않고 `@electron/asar`로 메모리에서 읽었다 |
| 사용자 데이터 폴더 | `$XDG_CONFIG_HOME/Otalk` |

서버 화면 안에서 `otalk://` 링크를 누르는 것은 서버에 접속해야 하므로 화면으로 확인하지 못했다(**미검증**). 판별 함수는 `inAppLinks.test.ts`가 확인한다.

### 7차: 앱 식별자를 바꾼 뒤의 패키지 (T099)

앱 식별자를 `com.okrbest.otalk.Desktop`으로 바꾼 작업 트리에서 `npm run build-prod`(종료 코드 0)와 `npm run package:linux:arch-x64 -- deb tar.gz --x64 --publish=never`(종료 코드 0)로 만들었다.
`XDG_CONFIG_HOME`과 `HOME`을 모두 임시 폴더로 바꿔서 실행했다.

| 확인 | 결과 |
|---|---|
| 실행 파일 | `/opt/Otalk/com.okrbest.otalk.Desktop`(`release/linux-unpacked/com.okrbest.otalk.Desktop`) |
| desktop 파일과 아이콘 | `/usr/share/applications/com.okrbest.otalk.Desktop.desktop`, `/usr/share/icons/hicolor/512x512/apps/com.okrbest.otalk.Desktop.png` |
| desktop 항목 | `Name=O'talk`, `Exec=/opt/Otalk/com.okrbest.otalk.Desktop %U`, `Icon=com.okrbest.otalk.Desktop`, `StartupWMClass=com.okrbest.otalk.Desktop`, `MimeType=x-scheme-handler/otalk;x-scheme-handler/mattermost;` |
| 실행 중인 창의 `WM_CLASS`(X11, `xwininfo`) | `("com.okrbest.otalk.desktop" "com.okrbest.otalk.Desktop")`. 앞의 값은 인스턴스 이름이고 소문자로 바뀌어 나온다. 뒤의 값이 클래스이며 desktop 항목의 `StartupWMClass`와 같다. 원본 앱도 같은 모양이었다(1차의 `("com.mattermost.desktop" "com.Mattermost.Desktop")`) |
| 실행 중의 앱 이름, 창 제목, User-Agent | `O'talk`, `O'talk Desktop App`, `… Mattermost/6.5.0-develop.1 Chrome/156.0.8078.149 Electron/45.8.0 …`. 6차와 같다 |
| 자동 시작 파일 | 임시 `HOME`의 `.config/autostart/com.okrbest.otalk.Desktop.desktop`에 생겼고 `Name=com.okrbest.otalk.Desktop`이다. 실제 홈의 `~/.config/autostart`는 비어 있다 |
| 경로의 아포스트로피 | deb의 경로 목록에서 0건 |

이 실행에서는 `rpm`, `appimage`, `flatpak`을 새 식별자로 다시 만들지 않았다. `rpm`과 `appimage`는 8차에서 다시 만들어 확인했다. `flatpak`은 T094에 남아 있다.

### 8차: 새 식별자의 `rpm`과 `AppImage`

`master`(`1d81d08b`)에서 `npm run build-prod`(종료 코드 0) 뒤에 `npm run package:linux:arch-x64 -- rpm appimage --x64 --publish=never`(종료 코드 0)로 만들었다.

| 대상 | 확인 | 결과 |
|---|---|---|
| `rpm` | 패키지 정보(`rpm -qpi`) | `Name: otalk-desktop`, `Vendor`와 `Packager`가 `OKR Best Inc <team@okr.best>`, `URL: https://okr.best` |
| `rpm` | 경로(`rpm -qpl`) | `/opt/Otalk/com.okrbest.otalk.Desktop`, `/usr/share/applications/com.okrbest.otalk.Desktop.desktop`, `/usr/share/icons/hicolor/512x512/apps/com.okrbest.otalk.Desktop.png`, `/opt/Otalk`의 `LICENSE.txt`·`NOTICE.txt`·`UPSTREAM-CHANGES.md`. 265개 경로에서 아포스트로피 0건, 예전 식별자 0건 |
| `rpm` | desktop 항목 | `Name=O'talk`, `Exec=/opt/Otalk/com.okrbest.otalk.Desktop %U`, `Icon`과 `StartupWMClass`가 `com.okrbest.otalk.Desktop`, `MimeType`에 두 스킴 |
| `AppImage` | 안의 파일 | 실행 파일 `com.okrbest.otalk.Desktop`, desktop 파일 `com.okrbest.otalk.Desktop.desktop`(`Name=O'talk`, `StartupWMClass=com.okrbest.otalk.Desktop`, `MimeType`에 두 스킴), 아이콘 `com.okrbest.otalk.Desktop.png` |
| `AppImage` | 실행(`APPIMAGE_EXTRACT_AND_RUN=1`, `HOME`과 `XDG_CONFIG_HOME`을 임시 폴더로) | 앱 이름 `O'talk`, 창 제목 `O'talk Desktop App`, 창의 클래스 `com.okrbest.otalk.Desktop`, 사용자 데이터 폴더 `Otalk`. 자동 시작 파일은 임시 홈에만 생겼다 |

`AppImage`를 끝낼 때 풀려난 앱의 프로세스가 남아서 따로 종료했다. 확인 도구가 실행기의 프로세스만 종료했기 때문이며 앱의 동작과는 관계가 없다.

## 성공 기준별 결과

| 기준 | 결과 | 근거 |
|---|---|---|
| SC-001 영어·한국어의 남은 제품명 0건 | 충족(자동 검사와 Linux 화면) | `productName.test.ts`: 문구 처리를 거친 영어와 한국어 문구에서 0건, 허용 목록의 항목 0개. 패키징한 앱이 받은 번역 묶음에서 다섯 문구를 세 언어로 확인했다(4차). 모든 화면을 눈으로 보지는 않았다 |
| SC-002 표면 점검표 | Linux 일부 충족, 나머지 **미검증** | Linux: 창 제목, 실행 중의 앱 이름, 환영 화면과 로딩 화면의 로고, desktop 항목의 이름을 확인했다. 트레이, 알림, 메뉴, 설치 과정은 확인하지 못했다. Windows와 macOS는 확인하지 못했다 |
| SC-003 경로의 아포스트로피 0건 | Linux 충족. Windows·macOS는 산출물의 파일 목록까지 확인했고 설치한 뒤의 경로는 **미검증** | deb, rpm, tar.gz의 경로와 사용자 데이터 폴더(`Otalk`)에서 0건. 패키징 설정의 파일 이름 값은 `builder.test.js`가, 고정하는 경로는 `bootstrap.test.ts`가 세 운영체제에 대해 단정한다. CI가 만든 Windows `zip`과 macOS `zip`의 파일 목록에서도 0건이다(아래 "CI 산출물 확인") |
| SC-004 Mattermost 공식 앱과의 공존 | **미검증** | 설치해서 확인하지 못했다. 근거가 되는 것: 식별자가 모두 다르다(`osIdentity.test.ts`), MSI 템플릿이 Mattermost의 설치본을 찾지 않는다, Linux에서 Mattermost의 설정 폴더가 있어도 빈 상태로 시작하고 그 폴더를 건드리지 않는다(3차), 자동 실행 항목의 이름이 Mattermost의 것과 다르다(`autoLaunch.test.ts`), Mattermost의 정책 키에 둔 값이 적용되지 않는다(`policyNamespace.test.ts`). `mattermost://` 링크는 두 앱이 공유한다("받아들인 위험") |
| SC-005 서버 인식과 "앱에서 열기" | 앱 안의 동작은 충족, 브라우저에서 앱이 실행되는 부분은 **미검증** | OKR Best의 개발 서버에서 확인했다(아래 "서버와의 약속 확인"). 웹 화면이 데스크톱 API로 앱과 통신하고, 서버가 만드는 "데스크톱 앱에서 보기" 링크(`mattermost://`)와 같은 형식의 `otalk://` 링크가 모두 그 채널을 연다. 브라우저에서 링크를 눌렀을 때 운영체제가 O'talk을 실행하는지는 설치해야 확인할 수 있다 |
| SC-006 Mattermost 소유 주소로의 요청 0건 | Linux에서 충족. 도움말 링크를 누른 뒤는 **미검증** | 5차의 네트워크 기록 두 건에서 0건. 서버에 로그인한 상태의 네트워크 기록에서도 0건이고 요청이 나간 호스트는 그 서버 하나다(아래 "서버와의 약속 확인"). 도움말 메뉴의 링크를 눌러 여는 주소는 확인하지 못했다. 값은 `helpMenu.test.ts`와 `urls.test.ts`가 확인한다 |
| SC-007 고치지 않기로 한 파일 | 충족 | `package.json`, lock 파일, `src/assets`, `resources`, `i18n/*.json`의 원본 대비 변경 0건. 고친 원본 파일 25개가 연결 지점 목록, 변경 고지 파일, 운영 문서의 표에 똑같이 있고 `git diff`의 결과와도 같다(`upstreamChanges.test.ts`) |
| SC-008 품질 게이트와 점검 | 충족 | "최종 품질 게이트"와 "점검이 위반을 잡는지" |
| SC-009 패키지 9종 | 9종 가운데 7종 만듦, 2종 **미검증** | 로컬에서 Linux x64의 `deb`, `rpm`, `tar.gz`, `appimage`를 만들었다. CI(PR 39)가 Linux의 `tar.gz`, Windows의 `zip`과 `msi`, macOS의 `zip`을 x64와 arm64로 만들었다. `dmg`는 CI가 만들지 않고 `flatpak`은 도구가 없어서 만들지 못했다(T093, T094) |

## `Otalk`으로 보이는 표면 (FR-002)

| 운영체제 | 표면 | 이유 | 확인 |
|---|---|---|---|
| Linux | 설치 폴더 `/opt/Otalk`, 사용자 데이터 폴더 `~/.config/Otalk` | 패키징 도구가 제품명에서 만든다 | 확인했다 |
| Linux | 패키지 파일 이름과 패키지 이름 `otalk-desktop` | 패키지 이름에서 만든다 | 확인했다 |
| Linux | 실행 파일, desktop 파일, 아이콘의 이름 `com.okrbest.otalk.Desktop` | 앱 식별자를 쓴다(원본도 식별자를 쓴다) | 확인했다(7차) |
| Linux | 패키지 설명과 desktop 항목의 `Comment`는 `O’talk`(굽은 아포스트로피) | 패키징 도구가 곧은 아포스트로피를 바꾼다 | 확인했다 |
| Windows | 실행 파일 `Otalk.exe`, 설치 폴더 `Program Files\Otalk`, 사용자 데이터 `%APPDATA%\Otalk` | 제품명에서 만든다 | 실행 파일의 이름은 CI 산출물로 확인했다. 설치 폴더와 사용자 데이터는 **미검증** |
| Windows | 작업 관리자의 설명 | 패키징 도구가 제품명에서 만들고 따로 바꾸는 설정이 없다 | **미검증** |
| Windows | "앱 및 기능"의 이름 | 템플릿 패치로 `O'talk`을 넣었다 | WiX가 이 이름으로 `msi`를 만드는 것은 CI로 확인했다. 설치한 뒤에 보이는 이름은 **미검증** |
| macOS | 앱 번들 `Otalk.app`, 메뉴 막대의 앱 이름(`CFBundleName`), DMG의 볼륨 이름과 파일 이름 | Electron이 보조 앱을 `CFBundleName`으로 찾으므로 파일 이름과 같게 둔다 | 앱 번들과 `Info.plist`의 값은 CI 산출물로 확인했다. 화면에 보이는 이름과 DMG는 **미검증** |
| Windows, macOS | 자동 실행 항목의 이름 `Otalk` | 자동 실행 라이브러리가 실행 파일의 이름을 쓴다 | 실제 라이브러리를 쓰는 테스트(`autoLaunch.test.ts`)로 확인. 운영체제에서는 **미검증** |
| Linux | 자동 실행 항목의 이름 `com.okrbest.otalk.Desktop`(`~/.config/autostart/com.okrbest.otalk.Desktop.desktop`, 항목의 `Name`도 같은 값) | 위와 같다. Linux의 실행 파일 이름은 앱 식별자다 | 패키징한 앱이 만든 파일로 확인했다(7차) |
| 공통 | 서버 화면이 받는 앱 이름(`appName`)은 `O'talk`이다. User-Agent에는 앱 이름으로 된 토큰이 없고 `Mattermost/<버전>`이 있다 | 서버가 `Mattermost` 토큰으로 데스크톱 앱을 판별한다(FR-010) | 패키징한 앱의 내부 화면에서 확인했다(6차) |

## 미검증 목록

| 항목 | 이유 | 확인할 방법 |
|---|---|---|
| Windows에서의 설치, 표면, 공존, 정책 이름공간(T086) | 설치할 `msi`가 없다 | quickstart.md 7절 |
| macOS에서의 설치, 표면, 공존(T087) | 설치할 `dmg`와 Mac이 없다 | quickstart.md 8절 |
| macOS의 `.icns` 표시, 메뉴 막대와 Finder의 이름, 로그 폴더와 `crashDumps`의 경로 | Mac이 없다 | 위와 같다. `~/Library/Logs`와 `~/Library/Application Support`에 아포스트로피가 든 폴더가 없는지 본다 |
| 브라우저에서 "데스크톱 앱에서 보기"를 눌렀을 때 운영체제가 O'talk을 실행하는지, 알림과 통화, 사이트 이름이 기본값 `O'talk`인 서버의 이름 | 링크를 앱에 넘기는 일은 운영체제가 하므로 설치가 필요하다. 알림은 이 환경에 D-Bus 세션 버스가 없고, 알림과 통화는 상대가 되는 계정이 하나 더 있어야 한다. 확인에 쓴 서버는 사이트 이름을 따로 정해 두었다 | T086, T087의 설치 확인에서 링크를 눌러 본다. 나머지는 데스크톱 환경과 계정 두 개로 본다 |
| 트레이 아이콘과 툴팁, 읽지 않음·멘션 상태의 아이콘, 알림의 아이콘 | 이 환경(WSLg)에는 D-Bus 세션 버스가 없어서 트레이와 알림이 만들어지지 않는다 | 데스크톱 환경이 있는 Linux나 Windows·macOS에서 본다 |
| 메뉴와 대화상자의 문구, 도움말 링크를 눌렀을 때 열리는 주소 | 메인 프로세스의 메뉴를 화면으로 조작하지 못했다 | 직접 눌러 본다. 값은 단위 테스트가 확인한다 |
| Wayland의 앱 ID | 측정 도구가 X11용이다 | Wayland 세션에서 작업 표시줄의 아이콘이 desktop 항목과 묶이는지 본다 |
| `flatpak` 패키지, Linux arm64의 `deb`·`rpm`·`appimage` | `flatpak` 도구가 없다. Linux의 arm64는 CI가 `tar.gz`만 만든다 | T094. arm64의 나머지 대상은 교차 컴파일 도구가 있는 환경에서 만든다 |
| 종단 테스트의 고친 단정 세 곳(MM-T4411_1, MM-T828, 정책 테스트) | 테스트 서버 계정, macOS, Windows가 각각 필요하다 | `e2e/AGENTS.md`의 방법으로 해당 환경에서 실행한다 |
| deb 설치와 제거(`dpkg -i`) | 관리자 권한으로 시스템에 설치하는 일이어서 하지 않았다. 패키지의 내용과 설치 스크립트만 읽었다 | 시험용 컴퓨터에서 설치한다 |
| macOS의 `dmg` | CI의 macOS 작업(`build-mac-no-dmg`)은 `dmg`를 만들지 않는다 | Mac에서 `npm run package:mac`의 `dmg` 대상을 직접 만들거나 `003-otalk-distribution`의 릴리스 빌드로 확인한다 |
| macOS 키체인 항목의 이름과 `.icns`의 작은 크기 | Mac이 없다. Electron은 암호화 키를 `<앱 이름> Safe Storage` 항목에 보관한다. `.icns`에는 16·32 크기의 1배율 항목이 없다 | T087에서 키체인 접근 앱과 Finder의 목록 보기로 확인한다 |
| 설치한 앱의 모든 화면에 원본의 로고가 없는지 | 화면을 모두 넘겨 보지는 않았다. 확인한 것은 다음과 같다. 번들에 원본 워드마크와 나침반 바늘의 경로가 없다. 환영 화면 첫 장과 로딩 화면을 캡처해서 봤다. 원본의 삽화 컴포넌트 여덟 개(`src/renderer/components/Images`의 `alert`, `background`, `calls`, `collaborate`, `server`, `server-small`, `threads-empty`, `tools`)를 그림으로 그려서 봤고 로고가 든 것은 없었다 | 설치한 앱에서 환영 화면의 슬라이드와 설정, 오류 화면을 넘겨 본다 |
| 아이콘과 설치 화면 배경의 디자인 품질 | 구현자가 생성한 아이콘의 모음 그림을 보고 형태와 색만 확인했다. 디자인으로 적합한지는 담당자와 디자이너가 판단할 일이다 | `brand/assets`의 파일을 운영체제별 화면에서 본다 |
| 헝가리어 문구 | `a`를 `az`로 바꾼 아홉 문구를 헝가리어 사용자가 읽어 보지 않았다 | 헝가리어를 아는 사람이 `brand/messages/hu.json`을 읽어 본다 |
| 새 앱 식별자(`com.okrbest.otalk.Desktop`)가 Flathub의 검사와 심사를 통과하는지 | 검사 도구와 `flatpak-builder`를 실행하지 못했다. 문서의 검사 이름(`appid-ends-with-lowercase-desktop`)으로 보면 대문자로 시작하는 `.Desktop`은 걸리지 않는다. 요구사항 문서의 "generic terms" 문장을 심사에서 어떻게 적용하는지는 알 수 없다 | T094에서 `flatpak` 패키지를 만들고, Flathub에 올리기로 하면 검사 도구를 실행한다 |
| 대문자가 든 앱 식별자의 Windows와 macOS에서의 동작 | 두 운영체제에서 실행하지 못했다. 리뷰어가 패키징 도구와 앱의 코드를 읽어서 식별자의 대소문자를 바꾸는 곳이 없는 것을 확인했다. 원본의 식별자(`Mattermost.Desktop`)에도 대문자가 있다 | T086, T087에서 알림의 묶음과 관리 설정의 도메인을 본다 |

## 받아들인 위험

- Mattermost 공식 앱과 O'talk이 함께 설치된 컴퓨터에서는 마지막으로 시작한 앱이 `mattermost://` 링크를 연다. 두 앱 모두 시작할 때마다 이 스킴의 처리 프로그램으로 자신을 등록하기 때문이다(`src/main/app/initialize.ts`의 `setAsDefaultProtocolClient`). 명세의 Edge Cases는 "운영체제가 정한다"고 적었는데 코드로 보면 이렇게 동작한다.
  O'talk을 제거하면 Mattermost 공식 앱을 다시 시작할 때까지 `mattermost://` 링크가 열리지 않을 수 있다. 서버가 `otalk://` 링크를 만들게 되면 O'talk이 `mattermost` 스킴을 등록하지 않아도 되므로 해소된다. Windows와 macOS에서 실제로 그런지는 확인하지 못했다.
  담당자가 2027-01-01에 이 동작을 알고 두 스킴의 등록을 그대로 두기로 정했다.
- 서명하지 않은 설치 파일에는 운영체제의 경고가 뜬다. 서명은 `003-otalk-distribution`에서 다룬다.
- 환영 화면의 소개 문구는 원본의 문구에서 제품명만 바뀐다(`O'talk is a sovereign collaboration platform…`). 문구 자체를 바꾸려면 `brand/messages/`에 문구를 더한다.
- 테스트용 빌드(`NODE_ENV=test`)에서는 원본의 규칙대로 업데이트 메뉴가 보인다(`src/common/config/index.ts:225`). 패키징한 앱에서는 `canUpgrade`가 `false`다.
- 진단의 연결 확인은 `team.okrbest.com`으로 간다. 이 서버가 응답하지 않으면 진단의 인터넷 연결 항목이 실패로 나온다(명세의 Assumptions).
- 구현 도중에 패키징 결과를 확인하다가 `asar extract-file`이 꺼낸 `package.json`이 worktree의 루트 `package.json`을 덮어썼다. 고친 내용이 없는 파일이어서 `git checkout HEAD -- package.json`으로 되돌렸고, 그 뒤 원본 대비 변경이 없는 것을 확인했다(T081).
- 패키징한 앱을 띄워 확인하는 동안(1차~5차) 담당자의 실제 홈에 자동 시작 파일 `~/.config/autostart/com.okrbest.otalk.desktop.desktop`(당시의 식별자)이 생겼다. `Exec`가 worktree의 `release/linux-unpacked`를 가리키는 파일이었다. 리뷰에서 발견해 지웠고, 그 밖에 실제 홈에서 바뀐 것은 찾지 못했다(`~/.config/mimeapps.list`는 바뀌지 않았다).
- 설치 패키지의 `resources/app-update.yml`에는 패키징 도구가 저장소 주소에서 만든 값(`owner: okrbest`, `repo: okrbest-desktop`)이 들어 있다. 업데이트 확인은 꺼져 있어서(`features.updateNotifications`) 이 파일을 읽는 동작이 없다. 업데이트 피드는 `003-otalk-distribution`에서 정한다.
- `app.asar`에는 원본이 `src/assets`에 둔 안내문과 테스트 파일(`linux/ICONS.md` 등)이 함께 들어간다. 원본의 빌드가 `src/assets`를 통째로 복사하기 때문이며 원본의 배포물도 같다.

## 담당자가 정한 것 (2027-01-01)

T091까지의 작업에서 담당자의 결정으로 남겨 둔 두 항목이다. 담당자가 2027-01-01에 정했고 spec.md의 Clarifications에 적었다.

| 항목 | 당시의 상황 | 결정 |
|---|---|---|
| 앱 식별자의 끝 낱말 | 앱 식별자가 `com.okrbest.otalk.desktop`이었다. Flathub의 요구사항 문서는 "The ID must not end in generic terms like `.desktop, .app, .linux`"라고 정하고(https://docs.flathub.org/docs/for-app-authors/requirements), 검사 도구의 `appid-ends-with-lowercase-desktop`은 예외를 두지 않는다(https://docs.flathub.org/docs/for-app-authors/linter). 두 문서는 2027-01-01에 읽었다. Electron도 `desktopName`의 끝에서 `.desktop`을 뗀다 | 첫 배포 전에 `com.okrbest.otalk.Desktop`으로 바꾼다. 구현과 확인은 아래 "앱 식별자 변경"에 있다 |
| `mattermost://` 링크의 공유 | "받아들인 위험"의 첫 항목이다. O'talk이 `mattermost` 스킴을 등록하지 않게 하려면 서버가 `otalk://` 링크를 만들어야 한다 | 지금처럼 두 스킴을 모두 등록한다. 서버가 `otalk://` 링크를 만드는 뒤 단계에서 다시 본다 |

## 리뷰 기록 (T090)

### 범위와 방법

| 항목 | 내용 |
|---|---|
| 대상 | `519b7093..58befe7e`의 세 커밋(구현 전체) |
| 리뷰어 | 새 컨텍스트로 시작한 서브에이전트. 읽기 전용으로 저장소를 읽었고, 이 세션의 대화 기록은 받지 않았다. 명세·계획·과제 문서의 경로와 변경 범위를 받았다 |
| 기준 | 명세 준수(spec.md, plan.md, contracts/)와 코드 품질 |
| 결과 | Critical 1건, Important 4건, Minor 11건. 판정은 "수정한 뒤 병합할 수 있다"였다 |
| 지적의 확인 | 고치기 전에 지적마다 코드와 실행으로 사실인지 확인했다(`.github/workflows/ci.yaml`의 Windows 작업 순서, `auto-launch`의 `fixOpts`, 실제 홈의 자동 시작 파일, `copy-webpack-plugin`의 동작). 사실이 아닌 지적은 없었다 |
| 수정의 검증 | 동작을 바꾼 수정은 실패하는 테스트를 먼저 확인했다. 이미 올바른 동작을 고정하는 테스트는 코드를 일부러 틀리게 바꿔서 실패하는 것을 확인하고 되돌렸다. 수정한 내용을 독립 리뷰어에게 다시 검토받지는 않았다 |

### 지적과 처리

| 번호 | 등급 | 지적 | 처리 | 증거 |
|---|---|---|---|---|
| C1 | Critical | 브랜드 테스트 세 곳이 Windows CI에서 실패한다: `webpackRenderer.test.js`의 경로 구분자, `linuxHelperFiles.test.ts`의 실행 권한 비트, 사본의 바이트 비교(CRLF 체크아웃) | 고쳤다. 경로를 `path`로 만들고, 권한 비트 검사는 Windows에서 건너뛰며, `sync-brand-values.mjs --check`가 CRLF를 차이로 보지 않는다(`--target` 옵션을 더해 임시 파일로 검사한다) | `brandValuesSync.test.ts`에 CRLF 사본과 바뀐 사본의 테스트를 더해 실패를 본 뒤 5건 통과. Windows에서의 실행은 **미검증**이다 |
| I1 | Important | 메인 프로세스가 직접 보내는 요청, 팝업 창, 내부 화면의 User-Agent에 `O'talk/<버전>`이 있고 `Mattermost/<버전>`이 없다. `src/main/utils.ts`의 필터는 서버 화면에만 적용된다(FR-010) | 고쳤다. bootstrap이 `app.userAgentFallback`의 앱 이름 토큰을 `Mattermost/<버전>`으로 바꾼다. `src/main/utils.ts`의 필터는 원본으로 되돌렸다 | `userAgent.test.ts`와 `bootstrap.test.ts`에서 10건 실패를 본 뒤 30건 통과. `serverContracts.test.ts`에 기본 User-Agent와 서버 화면의 단정을 더했다. 테스트용 빌드와 패키징한 앱에서 확인했다(6차) |
| I2 | Important | 브랜드 자산의 복사 규칙이 `**/source/**`를 절대 경로에 맞춰 보기 때문에, 저장소가 `source`라는 이름의 폴더 아래에 있으면 아이콘이 하나도 복사되지 않고 오류도 나지 않는다. 로고 모듈을 바꿔 끼우는 규칙도 대상 파일이 사라지면 조용히 지나간다 | 고쳤다. 복사 규칙은 `brand/assets` 기준의 상대 경로로 걸러 내고(`brandAssetsFilter`), 아무것도 복사하지 못하면 빌드가 실패한다. 바꿔 끼우기는 `BrandModulesPlugin`으로 바꿔서 대상 모듈이 번들에 없으면 `brand: <파일> was not bundled` 오류를 낸다. Windows의 드라이브 문자 대소문자도 맞춘다 | `webpackMain.test.js` 6건 실패 뒤 9건 통과, `webpackRenderer.test.js` 실패 뒤 15건 통과. `npm run build:main`, `npm run build:renderer` 종료 코드 0. 바꿔 끼울 경로를 일부러 틀리게 한 빌드가 종료 코드 1로 멈추는 것을 확인하고 되돌렸다 |
| I3 | Important | "원본과 실제로 다른 파일"을 공통 조상과의 `git diff`로 구하면, cherry-pick으로 원본을 받은 뒤에는 받은 파일이 모두 "포크가 고친 파일"로 잡힌다. 이 포크는 cherry-pick으로 동기화한다 | 고쳤다. `brand/src/audit/gitUpstream.ts`가 작업 트리의 파일 내용을 `upstream-master`에 있는 그 파일의 모든 판과 비교하고, 어느 판과도 같지 않을 때만 포크가 고친 파일로 본다. `upstream-master`가 없으면 이 비교를 건너뛴다 | `gitUpstream.test.ts`: 임시 Git 저장소에서 cherry-pick과 adapt를 재현한 4건이 실패한 뒤 통과 |
| I4 | Important | 실행 확인이 담당자의 실제 홈에 자동 시작 파일을 남겼고, 기록 세 곳이 사실과 다르다("실제 설정 폴더를 건드리지 않게", 자동 실행 항목의 이름이 `Otalk`이라는 두 곳) | 파일을 지웠다. 기록을 고쳤다(이 문서의 "Linux 패키지와 실행 확인"과 "`Otalk`으로 보이는 표면", contracts/os-identity.md). quickstart.md에 `HOME`도 바꾸라는 안내를 더했다 | 6차 실행 뒤 실제 홈의 `~/.config/autostart`가 비어 있다 |
| M1 | Minor | `src/main/AutoLauncher.ts`의 변경은 효과가 없다. `auto-launch`가 넘겨받은 이름을 실행 파일의 이름으로 덮어쓴다 | 고쳤다. 파일을 원본으로 되돌리고 연결 지점 기록 네 곳에서 뺐다. `autoLaunch.test.ts`는 원본의 `AutoLauncher`와 실제 라이브러리로 항목의 이름을 확인한다 | 되돌린 파일이 시작 커밋과 같다. 9건 통과. Linux 실행 파일의 이름을 표시 이름으로 바꾸면 2건이 실패하는 것을 확인하고 되돌렸다 |
| M2 | Minor | 헝가리어 문구 9개가 `a O'talk`으로 나온다(모음 앞에서는 `az`). 호주 영어의 문구 하나가 `a O'talk developer`로 나온다 | 고쳤다. `brand/messages/hu.json`(9개)과 `brand/messages/en-AU.json`(1개)을 더했다. 로캘 29개에서 이름 앞뒤의 낱말을 조사했고 다른 로캘에서는 이름의 첫소리에 따라 바뀌는 낱말을 찾지 못했다. `brand/messages/`의 문구가 번역 파일과 이름 주변에서만 다른지 보는 검사도 더했다 | `brandMessages.test.ts` 4건 실패 뒤 90건 통과. 덮어쓴 문구의 다른 낱말을 바꾸면 검사가 실패한다 |
| M3 | Minor | 서버 화면 안에서 누른 `otalk://` 링크는 `mattermost://` 링크와 다르게 처리된다. 다른 프로그램으로 열지 묻는 창이 뜬다(FR-011) | 고쳤다. `src/app/views/webContentEventsCommon.ts`의 두 판별 함수가 `brand/src/common/deepLink.ts`의 `isAppProtocol`을 쓴다. 새 연결 지점이어서 기록 네 곳에 더했다 | `inAppLinks.test.ts` 2건, `deepLink.test.ts` 3건 실패 뒤 통과. 기존 `src/app/views`의 테스트 통과 |
| M4 | Minor | `brand/README.md`의 "바꾸지 않는 값"에 `displayName`이 없다 | 고쳤다. 키체인 항목의 이름과 함께 적었다. 항목의 실제 이름은 macOS에서 **미검증**이다 | 문서 |
| M5 | Minor | `.icns`에 16·32 크기의 1배율 항목이 없다 | 미뤘다. macOS에서 작은 아이콘이 어떻게 보이는지 확인한 뒤(T087) 정한다 | 틀렸을 때: Finder의 목록 보기에서 아이콘이 큰 그림을 줄인 모양으로 보인다 |
| M6 | Minor | 아이콘이 바이트 단위로 같다는 것은 한 운영체제에서만 확인되었다. `generate-icons.mjs --check`도 텍스트 결과의 CRLF를 차이로 본다 | 고쳤다. `--check`가 SVG의 CRLF를 차이로 보지 않는다. README와 스크립트에 기준 환경(Linux x64)을 적었다 | SVG를 CRLF로 바꾸면 종료 코드 1이던 것이 0이 되고, 내용을 바꾸면 여전히 1이다 |
| M7 | Minor | 계약 테스트 일부가 소스의 글자를 검색한다 | 미뤘다. Electron 없이 가져올 수 없는 파일(`initialize.ts` 등)의 값을 확인하는 곳이다 | 틀렸을 때: 원본이 동작을 그대로 두고 코드의 모양만 바꾸면 테스트가 실패한다. 값이 글자로만 남고 쓰이지 않게 되어도 통과한다 |
| M8 | Minor | 식별자 점검에 MSI 업그레이드 코드가 없다. 자산 점검이 파일 시스템을 그대로 읽어서 `.DS_Store`가 있으면 실패한다 | 고쳤다. 업그레이드 코드를 점검 대상에 더하고, 자산 목록을 Git이 추적하거나 무시하지 않는 파일로 만든다. 스킴(`otalk`)은 일반 낱말이어서 점검 대상에 넣지 않았다 | `identifiers.test.ts` 2건 실패 뒤 23건 통과. `src/assets/.DS_Store`를 두면 실패하던 `assets.test.ts`가 통과하고, 무시되지 않는 새 파일은 여전히 보고한다 |
| M9 | Minor | 테스트가 직접 의존성이 아닌 패키지(`ejs`, `intl-messageformat`)를 가져온다 | 미뤘다. `package.json`을 고치지 않기로 했다(명세의 제약) | 틀렸을 때: 패키지의 배치가 바뀌면 그 테스트가 `Cannot find module`로 실패한다. 조용히 지나가지는 않는다 |
| M10 | Minor | 원본 테스트 파일(`policyConfigLoader.test.js`)에 테스트를 더했다. 원본과의 충돌이 늘어난다 | 고쳤다. 더한 테스트를 빼고 `brand/src/contracts/policyNamespace.test.ts`로 옮겼다. 원본 테스트에는 값이 바뀌어 필요한 수정만 남았다 | 4건 통과. 로더가 Mattermost의 정책 키를 읽게 바꾸면 3건이 실패하는 것을 확인하고 되돌렸다 |
| M11 | Minor | 스킴의 등록 시점과 `mattermost://` 링크를 여는 앱에 관한 문서의 서술이 정확하지 않다 | 고쳤다. contracts/os-identity.md에 운영체제별 등록 시점을, contracts/server-contracts.md와 이 문서에 "마지막으로 시작한 앱이 연다"를 적었다 | 문서. Windows와 macOS의 동작은 **미검증**이다 |

### 리뷰어가 판단을 미룬 항목에 대한 결정

| 항목 | 결정 | 틀렸을 때의 비용 |
|---|---|---|
| 아이콘과 설치 화면 배경의 디자인 품질 | 구현에서는 형태와 색만 확인했다. 디자인의 승인은 담당자의 일로 남긴다(미검증 목록) | 배포 뒤에 아이콘을 바꾸면 사용자가 보는 아이콘이 달라진다. 파일만 다시 만들면 된다 |
| 삽화에 원본의 로고가 있는지 | 삽화 컴포넌트 여덟 개를 그림으로 그려서 봤다. 로고가 든 것은 없었다. 설치한 앱의 화면을 모두 넘겨 보는 일은 미검증 목록에 남겼다 | 원본의 로고가 든 화면이 남는다 |
| 두 앱이 `mattermost://`를 번갈아 차지하는 것과 제거 뒤의 상태 | 받아들인 위험으로 두고 담당자의 결정으로 넘겼다. 담당자가 2027-01-01에 두 스킴의 등록을 유지하기로 정했다. 스킴을 유지하는 것은 명세의 요구(FR-011)다 | Mattermost 공식 앱을 함께 쓰는 사용자가 링크가 다른 앱에서 열리는 것을 겪는다 |
| Mac App Store 설정(`mas`, `masDev`)에 남은 원본 식별자 | 그대로 둔다. 명세가 Mac App Store 배포를 범위 밖으로 정했다 | 그 설정으로 빌드하면 원본의 식별자가 쓰인다. 서명 정보가 없어서 지금은 빌드되지 않는다 |
| CI와 릴리스 스크립트 | 고치지 않았다. `003-otalk-distribution`의 범위다 | 릴리스 작업이 원본의 이름과 저장 위치를 쓴다 |
| Windows CI의 `node_modules` 캐시 | 워크플로 파일은 고치지 않고 미검증 목록에 확인 방법을 적었다. 낡은 캐시는 `osIdentity.test.ts`의 실패로 드러난다 | CI를 한 번 더 실행해야 한다 |
| 리뷰하지 않은 나머지 종단 테스트 | `e2e/`에서 제품명과 식별자를 검색했다. 고친 세 파일 밖에는 입력하는 글자와 단정 메시지에만 `Mattermost`가 있다 | 검색이 놓친 단정이 있으면 종단 테스트가 실패한다 |
| 환영 화면의 소개 문구 | 받아들인 위험에 이미 있다 | 없다 |
| 패키지에 든 원본의 안내문과 `app-update.yml` | 받아들인 위험에 적었다. 제외 목록(`brand/audit-allowlist.json`)이 `linux/ICONS.md`를 "배포물에 들어가지 않는다"고 적은 것은 사실과 달라서 고쳤다 | 없다 |
| Linux 패키지의 아이콘이 한 크기뿐인 것 | 결정 기록의 T034와 같다 | 작은 크기에서 흐리게 보일 수 있다 |
| CI의 macOS 작업이 `dmg`를 만들지 않는 것 | 미검증 목록에 적었다 | `dmg`의 배경과 볼륨 이름을 릴리스 전에 확인하지 못한다 |

### 리뷰에서 바뀐 과제의 결과

tasks.md의 과제 문장은 고치지 않았다. 다음 과제는 리뷰 뒤에 구현이 달라졌다.

| 과제 | 과제가 적은 내용 | 지금의 구현 |
|---|---|---|
| T020, T026 | `AutoLauncher`가 `auto-launch`에 파일 이름을 넘긴다 | `AutoLauncher.ts`는 원본 그대로다. 항목의 이름이 실행 파일의 이름이고 아포스트로피가 없는 것을 실제 라이브러리로 확인한다(M1) |
| T045, T049 | `src/main/utils.ts`의 필터가 앱 이름으로 된 토큰을 지운다 | 필터는 원본 그대로다. bootstrap이 기본 User-Agent의 토큰을 바꾼다(I1) |
| T064, T066 | 원본 테스트에 "다른 정책 키를 읽지 않는다"를 더한다 | 그 테스트는 `brand/src/contracts/policyNamespace.test.ts`에 있다(M10) |

## 명세와의 비교 (T091)

리뷰를 반영한 작업 트리를 `speckit-converge`로 spec.md, plan.md, tasks.md, constitution과 비교했다. 훅은 등록되어 있지 않다(`.specify/extensions.yml`에는 `after_specify`와 `after_plan`만 있다).

| 확인한 대상 | 개수 |
|---|---|
| 기능 요구사항(FR-001~FR-026) | 26 |
| 성공 기준(SC-001~SC-009) | 9 |
| 수용 시나리오(US1~US6) | 26 |
| Edge Cases | 9 |
| 계획의 결정(research R1~R14) | 14 |
| constitution의 원칙 | 11 |

코드가 요구사항과 어긋나는 곳은 찾지 못했다. 찾은 것은 확인이 끝나지 않은 대상 두 개와 명세의 문장과 다르게 한 결정 하나다.

| 번호 | 종류 | 심각도 | 근거 | 관찰한 것 | 남은 일 |
|---|---|---|---|---|---|
| F1 | partial | HIGH | FR-025, SC-009, US1/AC1 | `dmg`를 만든 적이 없다. CI의 macOS 작업도 `zip`만 만든다(`CI_MAC_ZIP_ONLY`). 남아 있던 과제(T085, T087)로는 `dmg`가 만들어지지 않는다 | T093 |
| F2 | partial | MEDIUM | FR-025, SC-009, FR-006 | `flatpak` 빌드가 도구가 없어서 실패했다(`spawn flatpak ENOENT`). `ci.yaml`은 `flatpak`을 만들지 않는다 | T094 |
| F3 | contradicts | LOW | Edge Cases(다른 언어의 문법), FR-015 | 헝가리어의 아홉 문구를 영어로 돌리지 않고 정관사를 고친 문구로 두었다(결정 기록의 T090(M2)). 헝가리어 사용자의 검토가 없다 | T095 |

남은 과제는 담당자의 승인이나 다른 환경이 필요한 것들이다: T029와 T085(push와 PR), T084(서버 계정), T086(Windows), T087과 T093(Mac), T094(`flatpak` 도구), T095(헝가리어 검토), T092(브랜치 마무리).

## 브랜치 마무리 (T092)

| 항목 | 내용 |
|---|---|
| 요청 | 담당자가 2027-01-01에 `master`로의 선형 병합과 작업 브랜치의 정리를 요청했다 |
| 방법 | `master`(`f4d1245a`)가 작업 브랜치의 조상이므로 `git merge --ff-only`로 반영한다. 병합 커밋을 만들지 않는다 |
| 반영하는 커밋 | `master` 뒤의 커밋 8개다. 명세와 계획 2개(`3726686d`, `519b7093`), 구현 3개(`c7412d29`, `19509527`, `58befe7e`), 리뷰 반영 2개(`13a84f57`, `36f252a6`), 이 기록 1개 |
| 반영 전의 검사 | 이 기록을 더한 작업 트리에서 `npm run check`가 종료 코드 0이다(115개 스위트 2527건). `master`는 같은 커밋을 가리키게 되므로 반영한 결과의 트리가 검사한 트리와 같다 |
| 정리 | 반영한 뒤 worktree `.worktrees/002-otalk-rebrand-impl`과 작업 브랜치 `002-otalk-rebrand-impl`, `002-otalk-rebrand`, `001-adopt-workflow`를 지운다. 세 브랜치는 모두 `master`에 포함된다. `master-backup`(자체 커밋 15개, 원격에도 있다)과 `upstream-master`(원본 mirror)는 작업 브랜치가 아니어서 그대로 둔다 |
| push | 하지 않는다. 반영한 뒤 `master`는 `origin/master`보다 커밋 9개 앞선다 |
| 반영 시점의 미완료 과제 | T029, T084~T087, T093~T095. 모두 미검증 목록에 있다. 구현 규율은 과제가 남아 있으면 브랜치를 마무리하지 않도록 정한다. 이번에는 담당자가 반영을 직접 요청했고, 남은 과제는 승인이나 다른 환경이 필요한 확인이다 |
| 남은 확인에 미치는 영향 | `.github/workflows/ci.yaml`은 PR에서만 실행된다. `master`를 push하는 것만으로는 Windows와 macOS의 빌드(T085)가 실행되지 않는다. 확인하려면 `origin/master`를 대상으로 하는 PR을 연다 |
| 지워지는 빌드 산출물 | worktree의 `release/`에 있는 Linux 패키지(`deb`, `rpm`, `tar.gz`, `AppImage`)는 worktree와 함께 지워진다. `npm run build-prod` 뒤에 `npm run package:linux:arch-x64 -- deb rpm tar.gz appimage --x64 --publish=never`로 다시 만든다 |

## 앱 식별자 변경 (T096~T100)

### 분류와 격리

| 항목 | 내용 |
|---|---|
| 분류 | 기존 작업 재개(요구 변경의 반영). 앱 식별자는 FR-006이 값으로 정한 계약이고 담당자가 새 값을 정했다 |
| 절차 | 명세 쪽 산출물 갱신 → 실패하는 테스트 → 값 변경 → 게이트와 Linux 패키지 확인 → 리뷰 → 기록 |
| 격리 | `master`(`ac1b765e`)에서 브랜치 `002-otalk-appid`를 만들고 worktree `.worktrees/002-otalk-appid`에서 작업했다. 이 시점의 `origin/master`는 `master`와 같다(담당자가 push했다) |
| 기준선 | 시작 커밋에서 `npm run check`가 종료 코드 0이다(115개 스위트 2527건) |
| `mattermost://` | 코드를 고치지 않았다. 결정만 spec.md의 Clarifications와 Edge Cases, 전략 문서, 이 문서에 적었다 |

### 과제별 실패·통과 증거

| 과제 | 구현 전(실패) | 구현 후(통과) |
|---|---|---|
| T096 명세 쪽 산출물 | 해당 없음(문서) | spec.md(Clarifications의 2027-01-01, FR-006, Edge Cases), 전략 문서, data-model.md, contracts/os-identity.md, quickstart.md, research.md(R2, R9, R10), checklists/requirements.md, tasks.md(T094의 문장과 Phase 11)를 고쳤다 |
| T097 → T098 앱 식별자 | `brand/src/common/brand.test.ts` 2건 실패(`Expected: "com.okrbest.otalk.Desktop"`, `Received: "com.okrbest.otalk.desktop"`. 소문자 `.desktop`으로 끝난다) | `brand.json`의 값을 바꾸고 사본을 다시 만들었다. 그러자 손으로 쓴 사본이 어긋나서 `linuxHelperFiles.test.ts`와 `policy.test.ts`의 8건이 실패했고, 네 파일(`brand/assets/linux/`의 스크립트와 안내문, `brand/policy/`의 안내문 두 개)을 맞춘 뒤 `npm run test:unit -- brand/src`가 통과했다 |
| T098 남은 예전 값 | 해당 없음(확인) | `git grep -i`로 찾은 예전 식별자는 `specs/`와 `spec-docs/`의 이력과 측정 기록에만 있다 |
| T099 창의 클래스 | `osIdentity.test.ts`에 기록한 클래스와 desktop 파일 이름의 관계를 단정하는 테스트를 더했다. `linux.startupWMClass`를 예전 값으로 돌리면 이 테스트가 실패하는 것을 확인하고 되돌렸다 | 위 7차의 측정 결과와 같다. 20건 통과 |
| T100 리뷰 반영 | `identifiers.test.ts`: 대소문자만 다른 앱 식별자를 보고하는 테스트 1건 실패 | 점검이 앱 식별자를 대소문자를 가리지 않고 찾는다. `src/main/utils.ts`에 예전 식별자를 적으면 저장소 점검이 실패하는 것을 확인하고 되돌렸다. 24건 통과 |

### 품질 게이트 (T100)

리뷰를 반영한 작업 트리에서 실행했다.

| 명령 | 종료 코드 | 결과 | 기준선과의 차이 |
|---|---|---|---|
| `npm run check` | 0 | lint, 빌드 설정 검사, 타입 검사 통과. 단위 테스트 115개 스위트 2531건 통과 | 테스트 4건이 늘었다. 새 실패 0개 |
| `npm run i18n-extract:check`, `npm run i18n-check` | 0 | 변화 없음, 카탈로그 29개 통과 | 같다 |
| `npm run test:i18n-scripts`, `npm run test:ci-utils` | 0 | 9건, 228건 통과 | 같다 |
| `node .specify/scripts/check-workflow-wiring.mjs`와 `tests/`의 두 테스트 | 0 | 통과 | 같다 |
| `node brand/tools/sync-brand-values.mjs --check` | 0 | 사본이 정의와 같다 | 같다 |
| `node brand/tools/generate-icons.mjs --check` | 0 | 아이콘 41개가 원본에서 나온 결과와 같다 | 같다 |

`package.json`, lock 파일, `src/assets`, `resources`, `i18n/*.json`에는 변경이 없다. 고친 원본 파일의 목록(25개)도 그대로다. 이번 변경은 `brand/`와 생성된 사본, 문서만 고쳤다.

### 리뷰 기록

| 항목 | 내용 |
|---|---|
| 대상 | 커밋하기 전의 작업 트리(`ac1b765e` 대비 파일 18개) |
| 리뷰어 | 새 컨텍스트로 시작한 서브에이전트. 읽기 전용으로 저장소와 패키징 도구의 소스를 읽고 `npx jest brand/src`와 사본 점검을 실행했다. 패키지를 만들거나 앱을 띄우지는 않았다 |
| 결과 | Critical 0건, Important 1건, Minor 5건 |

| 번호 | 등급 | 지적 | 처리 |
|---|---|---|---|
| I1 | Important | 이 문서가 예전 식별자를 현재 값처럼 적고 있다(결정 기록의 T040·T043, 3차·5차·6차의 표, "`Otalk`으로 보이는 표면", "담당자가 정할 것") | 고쳤다. 예전 측정에는 당시의 식별자라는 표시를 달고, 현재 값은 7차와 표에 새 식별자로 적었다. "담당자가 정할 것"은 "담당자가 정한 것"으로 바꿨다 |
| M1 | Minor | 앱 식별자의 형식을 보는 정규식이 숫자로 시작하는 마디를 받아들이고, Flathub의 문장에 있는 다른 끝 낱말(`.app`, `.linux`)을 막지 않는다. `-`와 `_`는 받아들이지 않는다 | 앞의 두 가지를 고쳤다. `-`와 `_`는 지금의 식별자에 없어서 그대로 두었다. 값은 같은 테스트가 정확히 고정한다 |
| M2 | Minor | 창의 클래스를 단정하는 새 테스트는 측정을 하지 않고 기록한 값과 desktop 파일 이름의 관계만 본다. 주석이 "Measured"라고 적었다 | 테스트의 이름과 주석을 하는 일에 맞게 고쳤다. Electron의 동작이 바뀌는 것은 이 테스트로 잡을 수 없고 패키징한 앱에서 다시 재야 한다 |
| M3 | Minor | 식별자 점검이 대소문자를 가려서, 소스에 남은 예전 식별자를 잡지 못한다 | 고쳤다(위 표의 T100) |
| M4 | Minor | research.md의 예전 측정에 표시가 없어서 현재의 결론처럼 읽힌다 | 표시를 달았다 |
| M5 | Minor | 원본의 식별자를 `Mattermost.Desktop`이라고만 적었다. Linux에서는 `com.Mattermost.Desktop`이다 | spec.md와 전략 문서에 둘 다 적었다 |

리뷰어가 판단을 미룬 것은 Flathub의 검사와 심사, Wayland의 앱 ID, Windows와 macOS에서의 동작, `rpm`과 `appimage`다. 모두 미검증 목록에 있다.
리뷰어는 패키징 도구의 소스(`app-builder-lib`의 `linuxPackager.js`, `LinuxTargetHelper.js`, `FpmTarget.js`, `AppImageTarget.js`, `MsiTarget.js`)와 앱의 코드에서 식별자의 대소문자를 바꾸거나 소문자와 비교하는 곳을 찾지 못했다고 보고했다. 수정한 내용을 다시 리뷰받지는 않았다.

### 남은 과제

이 변경을 `origin/master`로 보내는 PR(39)을 열어 `ci.yaml`을 실행했고, 그 결과로 T029와 T085를 확인했다(아래 "CI 산출물 확인"). T084, T086, T087, T093~T095는 남아 있다.

## CI 산출물 확인 (T029, T085)

담당자의 요청으로 브랜치 `002-otalk-appid`를 push하고 `origin/master`를 대상으로 PR 39를 열었다. 커밋 `b47f9911`에서 `ci.yaml`이 실행되었고 모든 검사가 통과했다.
`master`에 있는 리브랜딩 전체가 Windows와 macOS에서 빌드되고 테스트된 것은 이 실행이 처음이다.

| 작업 | 결과 | 단위 테스트 | 산출물 |
|---|---|---|---|
| `build-linux` | 성공(9분) | 115개 스위트 2531건 통과 | `otalk-desktop-6.5.0-develop.1-linux-x64.tar.gz`, `…-linux-arm64.tar.gz` |
| `build-win-no-installer` | 성공(9분) | 114개 스위트 통과, 1개 건너뜀. 2514건 통과, 17건 건너뜀 | `…-win-x64.zip`, `…-win-arm64.zip`, `…-win-x64.msi`, `…-win-arm64.msi` |
| `build-mac-no-dmg` | 성공(5분 30초) | 114개 스위트 통과, 1개 건너뜀. 2514건 통과, 16건 건너뜀 | `…-mac-x64.zip`, `…-mac-arm64.zip` |

- 건너뛴 스위트는 원본의 `src/assets/linux/create_desktop_file.test.js`다. Linux에서만 실행하게 되어 있다. 건너뛴 테스트에는 `linuxHelperFiles.test.ts`의 Linux 전용 부분도 들어 있고, Windows에서는 실행 권한 비트를 보는 테스트 하나가 더 빠진다.
- `upstreamChanges.test.ts`의 Git 비교는 CI에서 건너뛴다. CI의 체크아웃에는 `upstream-master`가 없다.
- 리뷰의 C1(Windows에서 실패하던 브랜드 테스트 세 곳)은 Windows에서 통과하는 것이 확인되었다.
- Windows 작업은 `node_modules` 캐시를 복원했고 `osIdentity.test.ts`가 통과했다. 설치된 MSI 템플릿에 포크의 패치가 적용되어 있었다는 뜻이다.
- arm64 대상은 Linux의 `tar.gz`, Windows의 `zip`과 `msi`, macOS의 `zip`에서 만들어졌다.

산출물은 저장소 밖의 임시 폴더로 내려받아, 파일을 풀지 않고 목록과 설정 파일만 읽었다.

| 산출물 | 확인 | 결과 |
|---|---|---|
| Windows `zip`(x64) | 실행 파일 | `Otalk.exe` |
| Windows `zip`(x64) | 정책 템플릿과 고지 파일 | `gpo/otalk.admx`, `gpo/en-US/otalk.adml`, `gpo/README.md`, `LICENSE.txt`, `NOTICE.txt`, `UPSTREAM-CHANGES.md` |
| Windows `zip`(x64) | 경로의 아포스트로피, 이름에 `Mattermost`가 든 파일 | 299개 항목에서 0건, 0건 |
| Windows `msi`(x64, arm64) | WiX 빌드 | 아포스트로피가 든 제품 이름과 바로 가기 이름으로 빌드되었다(`target=MSI`, 종료 코드 0) |
| Windows `msi`(x64, arm64) | 파일 안의 문자열 | `O'talk` 5곳, `Otalk.exe` 1곳, `OKR Best Inc` 3곳, `com.okrbest.otalk.Desktop` 1곳, 업그레이드 코드 1곳. `Mattermost.exe`, `mattermost-desktop`, `Mattermost, Inc`는 0곳. 파일의 바이트를 검색한 결과이며 MSI의 표를 읽은 것은 아니다 |
| macOS `zip`(arm64) | 앱 번들과 실행 파일 | `Otalk.app`, `Contents/MacOS/Otalk`. 보조 앱은 `Otalk Helper.app`과 `Otalk Helper (GPU)`, `(Plugin)`, `(Renderer)`다 |
| macOS `zip`(arm64) | `Info.plist` | `CFBundleIdentifier`는 `com.okrbest.otalk.Desktop`, `CFBundleName`은 `Otalk`, `CFBundleDisplayName`은 `O'talk`, `NSHumanReadableCopyright`는 `Copyright © 2027 OKR Best Inc`, `CFBundleURLTypes`는 이름 `O'talk`에 스킴 `otalk`과 `mattermost`다. `ElectronAsarIntegrity`가 들어 있다 |
| macOS `zip`(arm64) | 함께 든 파일 | `Contents/Resources`에 `LICENSE.txt`, `NOTICE.txt`, `UPSTREAM-CHANGES.md`, `icon.icns`, `mdm/README.md`, `mdm/example-managed-preferences.plist` |
| macOS `zip`(arm64) | 경로의 아포스트로피, 이름에 `Mattermost`가 든 파일 | 0건, 0건 |

확인하지 못한 것은 설치와 실행이다. Windows의 설치 경로와 "앱 및 기능"에 보이는 이름, 공존, 정책은 T086에, macOS에서 화면에 보이는 이름과 아이콘, 키체인 항목은 T087에 남아 있다. CI의 산출물은 10일 동안 보관된다.

## 서버와의 약속 확인 (T084)

담당자가 알려 준 OKR Best의 개발 서버와 시험용 계정으로 확인했다. 서버의 주소와 계정은 이 문서에 적지 않는다.
8차에서 만든 앱(`release/linux-unpacked`)을 설치하지 않고 `HOME`과 `XDG_CONFIG_HOME`을 임시 폴더로 바꿔서 띄웠고, 화면의 값은 DevTools 프로토콜로 읽었다.
확인이 끝난 뒤 시험용 계정의 세션을 로그아웃하고 계정 정보와 세션이 든 임시 폴더를 지웠다.

| 확인(quickstart.md 6절) | 방법 | 결과 |
|---|---|---|
| 서버 추가 | 서버 추가 화면이 쓰는 검증 API(`validateServerURL`)에 서버 주소를 넣었다 | 상태 `OK`. 서버의 버전과 사이트 이름을 받았다. 사이트 이름이 기본값이 아니어서 그 이름이 서버 이름으로 제안되었다 |
| User-Agent | 서버 화면의 `navigator.userAgent` | `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.8078.149 Electron/45.8.0 Safari/537.36 Mattermost/6.5.0-develop.1`. `Mattermost/<버전>`과 `Electron/`이 있고 앱 이름으로 된 토큰이 없다 |
| 데스크톱 앱으로 인식 | 로그인한 서버 화면과 앱의 위쪽 막대 | `window.desktopAPI`가 있고 `getAppInfo()`가 `O'talk`과 버전을 돌려준다. 웹 화면이 보낸 읽지 않은 글의 수와 채널 이름이 앱의 탭에 나온다. 웹 화면에 앱 내려받기 안내가 보이지 않는다 |
| 쿠키 | 서버 화면의 `document.cookie`(이름만) | `MMUSERID`, `MMCSRF`. `MMAUTHTOKEN`은 스크립트에서 읽을 수 없는 쿠키다 |
| 알림 권한 창 | 서버가 알림 권한을 요청했을 때 앱이 띄운 창 | `O'talk (<서버 주소>) would like to send you notifications.` 제품명이 `O'talk`으로 나온다 |
| 서버가 만드는 링크 | 일반 브라우저로 서버의 `/landing#/<팀>/channels/<채널>`을 열었다 | "데스크톱 앱에서 보기"의 주소가 `mattermost://<서버>/<팀>/channels/<채널>`이다. 앱을 받는 곳의 주소는 `https://okr.best/`다 |
| `mattermost://` 링크 | 실행 중인 앱과 같은 환경에서 실행 파일에 링크를 인자로 넘겼다(두 번째 실행) | 두 번째 실행은 종료 코드 0으로 끝나고, 실행 중인 앱이 그 채널을 새 탭으로 열었다 |
| `otalk://` 링크 | 같은 방법. 스킴을 대문자로 쓴 링크도 넘겼다 | `mattermost://` 링크와 같이 그 채널을 새 탭으로 열었다 |
| 서버 화면 안의 `otalk://` 링크 | 서버 화면에서 `window.open`으로 열었다. `mattermost://` 링크로도 했다 | 두 링크 모두 앱이 그 채널을 새 탭으로 열었다. 다른 프로그램으로 열지 묻는 창은 뜨지 않았다 |
| 내려받기 | 채널에 있던 첨부 파일(62.7 kB)의 내려받기 링크를 마우스 입력으로 눌렀다 | 파일이 임시 홈에 저장되고 앱의 내려받기 목록에 `Downloaded`로 나왔다 |
| 로그인 유지 | 앱을 껐다가 다시 띄웠다 | 로그인한 상태로 마지막 채널이 열렸다 |
| 나가는 요청(SC-006) | `--log-net-log`와 함께 로그인한 상태로 28초 동안 띄워 두었다 | 요청이 나간 호스트는 그 서버 하나다. `mattermost.com`과 `sentry.io`가 든 기록은 0건이다 |

로그인한 상태에서는 링크가 새 탭으로 열린다. 원본의 동작이다(`src/app/navigationManager.ts`의 `openLinkInPrimaryTab`).

확인하지 못한 것은 다음과 같다.

- 브라우저에서 링크를 눌렀을 때 운영체제가 O'talk을 실행하는 부분. 스킴의 처리 프로그램은 설치해야 등록된다.
- 알림과 통화. 이 환경에서는 알림이 만들어지지 않고, 상대가 되는 계정이 하나 더 있어야 한다.
- 사이트 이름이 기본값 `O'talk`인 서버의 이름(FR-026). 확인에 쓴 서버는 사이트 이름을 따로 정해 두었다. 판별은 `serverName.test.ts`가 확인한다.

## 앱 아이콘의 모서리 (T101~T104)

### 분류와 격리

| 항목 | 내용 |
|---|---|
| 요청 | 담당자가 2027-01-01에 작업 표시줄의 화면을 보이며, 앱 아이콘이 각진 사각형으로 보이니 다른 앱의 아이콘처럼 모서리를 둥글게 하라고 요청했다 |
| 분류 | 기존 작업 재개(요구 변경의 반영). 앱 아이콘의 형태는 전략 문서 10절이 정한 규칙이다 |
| 격리 | T084의 기록 커밋(`d703c243`) 위에 브랜치 `002-otalk-icon`을 만들고 worktree `.worktrees/002-otalk-icon`에서 작업했다 |
| 기준선 | `master`(`1d81d08b`)에서 실행한 `npm run check`의 결과를 썼다(115개 스위트 2531건, 종료 코드 0). 시작 커밋은 거기에 문서만 더한 커밋이다 |

### 과제별 실패·통과 증거

| 과제 | 구현 전(실패) | 구현 후(통과) |
|---|---|---|
| T101 명세 쪽 산출물 | 해당 없음(문서) | spec.md(Clarifications, FR-004), 전략 문서 10절, research.md(R4), `brand/README.md`의 점검 표를 고쳤다 |
| T102 → T103 아이콘의 모양 | `brand/src/audit/iconShape.test.ts`: `icon.ico`의 여섯 크기와 `linux/app_icon.png`, `appicon_48.png`, `appicon_with_spacing_32.png`가 모두 `square-corners`로 보고되었다. `icon.icns`는 통과했다 | 생성 규칙을 바꾸고 다시 만든 뒤 통과했다. `node brand/tools/generate-icons.mjs --check`가 종료 코드 0이고, 바뀐 파일은 위의 네 개뿐이다. `icon.icns`와 나머지 36개는 바이트 단위로 같다 |
| T103 눈으로 본 것 | 해당 없음(확인) | 다시 만든 아이콘(512, 128, 64, 48, 32, 16)을 밝은 배경과 어두운 배경에 모아 놓고 봤다. 모든 크기에서 모서리가 둥글고 마크의 모양은 그대로다 |
| T104 리뷰 반영 | 깨진 파일에 관한 테스트 6건 실패(잘린 PNG, 줄이 모자란 PNG, 빈 ICO, 파일 밖을 가리키는 ICO 항목, 크기가 어긋난 ICO 비트맵, 그림이 없는 ICNS) | 점검이 그런 파일을 예외 없이 `unreadable`로 보고한다. 19건 통과. 길이 검사와 예외 처리를 빼면 2건이 실패하는 것을 확인하고 되돌렸다 |

### 패키지에서 확인한 것 (T104)

`npm run build-prod`(종료 코드 0) 뒤에 `npm run package:linux:arch-x64 -- deb tar.gz --x64 --publish=never`(종료 코드 0)로 만들었다.

| 확인 | 결과 |
|---|---|
| `app.asar`의 `assets/linux/app_icon.png`, `assets/appicon_48.png`, `assets/appicon_with_spacing_32.png`, `assets/icon.ico` | 네 파일 모두 `brand/assets`의 파일과 같다(파일을 꺼내지 않고 메모리에서 비교했다) |
| deb의 `/usr/share/icons/hicolor/512x512/apps/com.okrbest.otalk.Desktop.png`, 실행 파일 옆의 `app_icon.png` | `brand/assets/linux/app_icon.png`와 같다 |
| 실행 중인 창의 아이콘(`xprop`의 `_NET_WM_ICON`) | 512×512이고 첫 줄의 앞쪽 화소 값이 0이다. 왼쪽 위 모서리가 투명하다는 뜻이다. 고치기 전에는 이 자리가 불투명한 파란색이었다 |

담당자가 본 작업 표시줄의 아이콘은 WSLg가 Linux 창의 아이콘을 Windows에 넘겨서 그린 것이다. 그 창의 아이콘이 `linux/app_icon.png`다(`src/app/windows/baseWindow.ts:63`).

### 품질 게이트

| 명령 | 종료 코드 | 결과 | 기준선과의 차이 |
|---|---|---|---|
| `npm run check` | 0 | 단위 테스트 116개 스위트 2550건 통과 | 스위트 1개, 테스트 19건이 늘었다. 새 실패 0개 |
| `npm run i18n-extract:check`, `npm run i18n-check`, `npm run test:i18n-scripts`, `npm run test:ci-utils` | 0 | 통과 | 같다 |
| `node .specify/scripts/check-workflow-wiring.mjs`와 `tests/`의 두 테스트 | 0 | 통과 | 같다 |
| `node brand/tools/sync-brand-values.mjs --check`, `node brand/tools/generate-icons.mjs --check` | 0 | 사본과 아이콘 41개가 원본에서 나온 결과와 같다 | 같다 |

### 리뷰 기록

새 컨텍스트로 시작한 서브에이전트가 커밋하기 전의 작업 트리를 읽기 전용으로 검토했다. 결과는 Critical 0건, Important 4건, Minor 4건이다.

| 등급 | 지적 | 처리 |
|---|---|---|
| Important | 점검이 깨진 파일(잘린 PNG, 빈 ICO, 파일 밖을 가리키는 항목)을 만나면 문제를 보고하지 않고 예외로 끝난다. 줄이 모자란 PNG는 `empty`로 잘못 보고된다 | 고쳤다(위 표의 T104) |
| Important | 모서리 화소 하나로 판정하는 규칙은 약 15 화소보다 작은 그림에서 올바른 아이콘을 걸러 낸다 | 규칙 옆에 한계를 적었다. 생성 목록의 가장 작은 크기는 16이다 |
| Important | `brand/src/packaging/builder.js`의 주석이 Linux 아이콘을 "정사각형"이라고 적고 있다 | 고쳤다 |
| Important | tasks.md의 T101~T103이 끝났는데 표시되지 않았다 | T104와 함께 표시했다 |
| Minor | ICO 항목의 크기를 비트맵 머리의 너비와 대조하지 않는다 | 대조하게 했다 |
| Minor | ICO와 ICNS를 손으로 만든 입력으로 검사하는 테스트가 없다 | 더했다. 아래에서 위로 저장되는 줄의 순서와 여러 그림이 든 ICNS를 검사한다 |
| Minor | ICO의 투명 마스크를 읽지 않는다 | 그대로 두었다. 생성 스크립트는 알파가 0인 자리에만 마스크를 세우므로 알파 값과 같은 정보다 |
| Minor | `appicon_with_spacing_32.png`를 쓰는 코드가 없다 | 그대로 두었다. 원본의 같은 이름 파일을 대신하는 파일이어서 목록에 남긴다 |

리뷰어는 바뀐 파일을 쓰는 곳(알림의 아이콘, Linux 창의 아이콘, 패키지의 아이콘, MSI의 아이콘)을 찾아 투명한 모서리가 문제가 되는 곳이 없다고 보고했다. 수정한 내용을 다시 리뷰받지는 않았다.

### 확인하지 못한 것

- Windows의 작업 표시줄과 시작 메뉴에서 새 `icon.ico`가 보이는 모양. 설치해야 볼 수 있다(T086).
- WSLg를 거친 작업 표시줄에서 실제로 보이는 모양. 창의 아이콘 값까지만 확인했고 화면은 담당자가 본다.
- 모서리의 반지름이 디자인으로 적합한지. "아이콘과 설치 화면 배경의 디자인 품질" 항목에 들어 있다.
