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
| 커밋 | 과제별 커밋을 만들지 않았다. tasks.md의 T001과 Notes가 커밋을 담당자의 요청에 따르도록 정했기 때문이다 |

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
| T020 → T026 자동 실행 이름 | `autoLaunch.test.ts` 2건 실패(등록 이름이 `O'talk`) | 2건 통과. 기존 `src/main/AutoLauncher.test.js` 1건 통과 |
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
| T045 → T049 User-Agent | `userAgent.test.ts`: `Cannot find module './userAgent'`. `serverContracts.test.ts`의 User-Agent 단정 3건 실패(`O'talk/6.5.0` 토큰이 남는다) | `userAgent.test.ts` 17건, `serverContracts.test.ts` 19건 통과. 기존 `src/main/utils.test.js`, `utils.test.ts` 통과 |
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
| T001 | 과제별 커밋을 만들지 않는다 | tasks.md가 커밋을 담당자의 요청에 따르도록 정했다 | 변경을 단계별로 나눠 커밋하려면 마지막에 파일 단위로 나눠야 한다 |
| T005 | `.mjs` 파일은 `npm run lint:js`의 대상이 아니다. 헤더는 파일을 직접 지정해 확인한다 | lint 명령이 `--ext .js,.jsx,.tsx,.ts`를 주기 때문에 재정의의 `files` 패턴이 대상 파일을 늘리지 않는 것을 실행해서 확인했다. JSON 파일도 대상이 되지 않는다 | `brand/tools/*.mjs`의 헤더가 빠져도 품질 게이트가 알려 주지 않는다 |
| T008 | 사본 일치 테스트에 "생성 스크립트의 출력과 같은지"를 더했다(`--check`) | 값은 같지만 손으로 고친 사본을 잡기 위해서다 | 테스트가 Node 프로세스를 하나 더 띄운다(약 0.1초) |
| T015, T021 | bootstrap은 `userData`만 고정하고, macOS에서만 `logs`를 고정한다. `sessionData`와 `crashDumps`는 고정하지 않는다 | 임시 Electron 앱으로 실험했다(Electron 45.8.0, Linux). `userData`를 고정하면 이름을 바꾼 뒤에도 `sessionData`, `crashDumps`, `logs`가 `userData`를 따라간다. 계획(R1)대로 넷을 모두 고정하면 `--data-dir`(`src/main/app/initialize.ts:148`)로 `userData`를 옮겨도 `sessionData`와 `crashDumps`가 기본 위치에 남는다 | macOS에서 `crashDumps`가 앱 이름에서 직접 계산된다면 그 경로에 아포스트로피가 들어간다. macOS는 확인하지 못했다 |
| T015, T021 | bootstrap이 `electron-log`도 가져와서 로그 파일의 앱 이름을 이름을 바꾸기 전의 값으로 정한다 | `electron-log`는 macOS의 로그 폴더를 `~/Library/Logs/<앱 이름>`으로 스스로 만든다(`node_modules/electron-log/src/node/NodeExternalApi.js:15-21`). 이름을 바꾼 뒤에는 그 폴더에 아포스트로피가 들어간다(FR-003). 과제는 "Electron과 브랜드 정의만 가져온다"고 적었다 | `electron-log`를 가져오는 것만으로 경로를 읽지 않는다는 판단이 틀리면 bootstrap보다 먼저 경로가 정해진다. T028의 실행 결과(`~/.config/Otalk`)로 확인한다 |
| T016 | `extraMetadata.desktopName`의 단정을 이름 테스트에서 빼고 식별자 테스트(T039)로 옮겼다 | 값이 식별자이고, 이름 단계에서는 "문자열이다"밖에 단정할 수 없다 | 없다 |
| T023, T024 | 웹팩 설정 두 개는 파일 끝에 `module.exports = applyBrand(module.exports);`를 더하는 방식으로 감쌌다 | 원본의 줄을 고치지 않고 줄을 더하기만 하므로 원본과의 충돌이 가장 적다 | 없다 |
| T033 | `.ico`와 `.icns`는 `app-builder`의 `icon` 명령을 쓰지 않고 생성 스크립트가 직접 쓴다 | 계획(R4)은 `app-builder`로 묶는다고 적었다. 그 도구는 트레이 아이콘의 크기(16·24·32·48·64)를 지정할 수 없고, 원본이 패키징 도구의 판을 올리면 출력이 달라져 "같은 원본에서 같은 결과"(FR-005)가 루트 의존성에 묶인다. 직접 쓰면 결과가 고정한 `sharp`의 판에만 달려 있다. 만든 `.icns`를 `app-builder icon --format set`이 읽는 것을 확인했다 | macOS가 이 `.icns`를 제대로 읽지 못하면 앱 아이콘이 기본 그림으로 보인다. macOS에서는 확인하지 못했다. 16·32 크기의 ARGB 항목(`ic04`, `ic05`)은 넣지 않았다 |
| T033 | 아이콘은 Figma의 PNG를 줄여 쓰지 않고, 마크의 벡터 경로와 배경색으로 크기마다 다시 그린다. Figma의 PNG는 대조용으로 쓴다 | 작은 크기와 단색·배지 변형을 같은 방법으로 만들 수 있다. 생성 스크립트는 512 크기로 그린 그림이 Figma의 PNG와 다르면 멈춘다 | Figma 심벌에 벡터 경로와 배경 말고 다른 요소가 더해지면 그 요소가 빠진다. 대조에서 걸린다 |
| T034 | Linux의 패키지 아이콘은 `brand/assets/linux/app_icon.png`(512×512) 하나를 쓴다 | 전략 문서 10절이 Windows와 Linux는 여백 없는 정사각형을 쓰도록 정했다. `.icns`는 macOS용 형태다 | deb의 `hicolor`에 512 크기 하나만 들어간다. 원본은 `.icns`에서 여러 크기를 만든다. 작은 크기에서 흐리게 보이면 크기별 PNG 묶음을 더한다 |
| T036 | `brand/assets/linux/`의 스크립트와 안내문은 손으로 쓴 사본이며, 브랜드 정의와 같은지는 `brand/src/contracts/linuxHelperFiles.test.ts`가 스크립트를 실제로 실행해서 확인한다 | 과제는 "브랜드 정의의 값을 쓴다"고만 적었다. 값이 바뀌면 테스트가 알려 준다 | 없다 |
| T037 | 내려받기 목록의 썸네일(`thumbnails/mattermost.svg`)도 생성 스크립트가 만든다 | 손으로 그린 그림을 저장소에 넣지 않는다는 규칙(전략 문서 10절)에 맞춘다 | 없다 |
| T037 | 로딩 화면의 대체 컴포넌트는 원본의 바늘 그림자용 마스크 두 개(`…needle-behind-mask`, `…needle-front-mask`)를 두지 않고, 가운데 점의 회전 기준점을 인라인 스타일로 점의 중심에 둔다 | 마크에는 바늘이 없다. 원본 스타일은 바늘을 (54, 46)을 기준으로 돌리는데, 점을 그 기준으로 돌리면 점이 궤도를 그린다 | 원본이 스타일의 클래스를 더하면 `brandComponents.test.ts`가 실패해서 알려 준다 |
| T040, T043 | 패키징된 `package.json`의 `desktopName`은 앱 식별자에 `.desktop`을 붙인 값(`com.okrbest.otalk.desktop.desktop`)이다 | Electron 45.8.0은 `desktopName`에서 끝의 `.desktop`을 떼어 창의 클래스를 만든다. 임시 앱으로 쟀다. `com.okrbest.otalk.desktop`을 주면 `WM_CLASS`가 `com.okrbest.otalk`이 되어 desktop 파일(`com.okrbest.otalk.desktop.desktop`)과 어긋난다. 원본의 값(`com.Mattermost.Desktop`)은 대문자 `D` 때문에 떼어지지 않는다 | Electron이 이 처리를 바꾸면 창과 desktop 항목이 다시 어긋난다. T043의 측정을 다시 하면 드러난다 |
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

## 점검이 위반을 잡는지 (T079, SC-008)

위반을 하나씩 넣고 `npm run test:unit -- brand/src`를 실행한 뒤 되돌렸다.

| 넣은 위반 | 실패한 테스트 |
|---|---|
| `src/main/utils.ts`에 앱 식별자를 직접 적었다 | `brand/src/audit/identifiers.test.ts` › `the repository › should write the brand identifiers nowhere but in the brand definition` |
| `i18n/en.json`에 `Mattermost`가 든 새 키를 더했다 | `brand/src/audit/productName.test.ts` › `the en messages the app shows › should not name the upstream product`. 번역 파일이 바뀌었으므로 `upstreamChanges.test.ts` › `should record exactly the upstream files that differ from upstream`도 실패했다 |
| `src/assets`에 PNG를 하나 두었다 | `brand/src/audit/assets.test.ts` › `src/assets › should be covered file by file by the brand assets or the exclusion list` |
| `brand/UPSTREAM-CHANGES.md`에서 `src/main/AutoLauncher.ts`의 줄을 지웠다 | `brand/src/audit/upstreamChanges.test.ts` › `should record the same files in the list, the notice and the operating guide, all protected`와 `should record exactly the upstream files that differ from upstream` |
| `brand/src/packaging/builder.js`에서 권한 안내문을 넣는 부분을 뺐다 | `brand/src/packaging/noUpstreamName.test.js` › `should not name the upstream product outside the allowed blocks`와 `brand/src/contracts/urls.test.ts`의 2건 |

되돌린 뒤 `git status --short`, 추적 파일의 `git diff`, 새 파일의 체크섬이 넣기 전과 같고 `npm run test:unit -- brand/src`가 종료 코드 0이다.

## Linux 패키지와 실행 확인

`npm run build-prod` 뒤에 `npm run package:linux:arch-x64 -- deb tar.gz --x64 --publish=never`로 만들었다(둘 다 종료 코드 0).
실행 확인은 사용자의 실제 설정 폴더를 건드리지 않게 `XDG_CONFIG_HOME`을 임시 폴더로 바꾸고, `release/linux-unpacked`의 실행 파일을
`--no-sandbox --remote-debugging-port=<포트> --ozone-platform=x11`로 띄워서 했다. 내부 화면의 값은 DevTools 프로토콜로 읽고, 창의 제목과 `WM_CLASS`는 `xwininfo -root -tree`로 읽었다.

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
- 내부 화면의 기본 User-Agent에 `O'talk/6.5.0-develop.1` 토큰이 들어 있다. 서버 화면의 User-Agent에서는 T049가 이 토큰을 지운다.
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

## 성공 기준별 결과

| 기준 | 결과 | 근거 |
|---|---|---|
| SC-001 영어·한국어의 남은 제품명 0건 | 충족(자동 검사와 Linux 화면) | `productName.test.ts`: 문구 처리를 거친 영어와 한국어 문구에서 0건, 허용 목록의 항목 0개. 패키징한 앱이 받은 번역 묶음에서 다섯 문구를 세 언어로 확인했다(4차). 모든 화면을 눈으로 보지는 않았다 |
| SC-002 표면 점검표 | Linux 일부 충족, 나머지 **미검증** | Linux: 창 제목, 실행 중의 앱 이름, 환영 화면과 로딩 화면의 로고, desktop 항목의 이름을 확인했다. 트레이, 알림, 메뉴, 설치 과정은 확인하지 못했다. Windows와 macOS는 확인하지 못했다 |
| SC-003 경로의 아포스트로피 0건 | Linux 충족, Windows·macOS **미검증** | deb, rpm, tar.gz의 경로와 사용자 데이터 폴더(`Otalk`)에서 0건. 패키징 설정의 파일 이름 값은 `builder.test.js`가, 고정하는 경로는 `bootstrap.test.ts`가 세 운영체제에 대해 단정한다 |
| SC-004 Mattermost 공식 앱과의 공존 | **미검증** | 설치해서 확인하지 못했다. 근거가 되는 것: 식별자가 모두 다르다(`osIdentity.test.ts`), MSI 템플릿이 Mattermost의 설치본을 찾지 않는다, Linux에서 Mattermost의 설정 폴더가 있어도 빈 상태로 시작하고 그 폴더를 건드리지 않는다(3차) |
| SC-005 서버 인식과 "앱에서 열기" | **미검증** | 서버에서 확인하지 못했다. 근거가 되는 것: `serverContracts.test.ts`(User-Agent의 모양이 원본과 같다, 두 스킴 등록), `deepLinkEntryPoints.test.ts`(`otalk://`과 `mattermost://`의 결과가 같다), desktop 항목의 `MimeType`에 두 스킴이 있다 |
| SC-006 Mattermost 소유 주소로의 요청 0건 | Linux에서 서버 접속 전까지 충족, 나머지 **미검증** | 5차의 네트워크 기록 두 건에서 0건. 서버에 접속한 뒤와 도움말 링크를 누른 뒤는 확인하지 못했다 |
| SC-007 고치지 않기로 한 파일 | 충족 | `package.json`, lock 파일, `src/assets`, `resources`, `i18n/*.json`의 원본 대비 변경 0건. 고친 원본 파일 25개가 연결 지점 목록, 변경 고지 파일, 운영 문서의 표에 똑같이 있고 `git diff`의 결과와도 같다(`upstreamChanges.test.ts`) |
| SC-008 품질 게이트와 점검 | 충족 | "최종 품질 게이트"와 "점검이 위반을 잡는지" |
| SC-009 패키지 9종 | 9종 가운데 4종 만듦, 5종 **미검증** | Linux x64의 `deb`, `rpm`, `tar.gz`, `appimage`를 만들었다. `flatpak`은 도구가 없어서, Windows의 `zip`·`msi`와 macOS의 `zip`·`dmg`는 CI 실행이 없어서 만들지 못했다 |

## `Otalk`으로 보이는 표면 (FR-002)

| 운영체제 | 표면 | 이유 | 확인 |
|---|---|---|---|
| Linux | 설치 폴더 `/opt/Otalk`, 사용자 데이터 폴더 `~/.config/Otalk` | 패키징 도구가 제품명에서 만든다 | 확인했다 |
| Linux | 패키지 파일 이름과 패키지 이름 `otalk-desktop` | 패키지 이름에서 만든다 | 확인했다 |
| Linux | 실행 파일, desktop 파일, 아이콘의 이름 `com.okrbest.otalk.desktop` | 앱 식별자를 쓴다(원본도 식별자를 쓴다) | 확인했다 |
| Linux | 패키지 설명과 desktop 항목의 `Comment`는 `O’talk`(굽은 아포스트로피) | 패키징 도구가 곧은 아포스트로피를 바꾼다 | 확인했다 |
| Windows | 실행 파일 `Otalk.exe`, 설치 폴더 `Program Files\Otalk`, 사용자 데이터 `%APPDATA%\Otalk` | 제품명에서 만든다 | **미검증**(설정 값만 확인) |
| Windows | 작업 관리자의 설명 | 패키징 도구가 제품명에서 만들고 따로 바꾸는 설정이 없다 | **미검증** |
| Windows | "앱 및 기능"의 이름 | 템플릿 패치로 `O'talk`을 넣었다. WiX가 받아들이지 않으면 `Otalk`으로 둔다 | **미검증** |
| macOS | 앱 번들 `Otalk.app`, 메뉴 막대의 앱 이름(`CFBundleName`), DMG의 볼륨 이름과 파일 이름 | Electron이 보조 앱을 `CFBundleName`으로 찾으므로 파일 이름과 같게 둔다 | **미검증** |
| 공통 | 자동 실행 항목의 이름 `Otalk` | 항목의 이름이 파일 이름으로 쓰인다 | 단위 테스트로 확인 |
| 공통 | 서버 화면의 `appName` 인자와 내부 화면의 기본 User-Agent에 든 `O'talk/<버전>` | 실행 중의 앱 이름을 쓴다. 서버로 가는 User-Agent에서는 이 토큰을 지운다 | 내부 화면에서 확인했다 |

## 미검증 목록

| 항목 | 이유 | 확인할 방법 |
|---|---|---|
| Windows와 macOS의 패키지 빌드(T029, T085) | 작업 브랜치의 push와 `master`로의 PR이 필요하고 담당자의 승인을 받지 않았다 | 승인 뒤 PR을 열어 `ci.yaml`의 `build-windows`, `build-macos` 산출물을 받는다 |
| WiX가 아포스트로피가 든 제품 이름과 바로 가기 이름으로 빌드되는지 | 위와 같다 | CI의 `msi` 빌드. 실패하면 `productDisplayName`을 빼서 "앱 및 기능"의 이름을 `Otalk`으로 둔다 |
| Windows에서의 설치, 표면, 공존, 정책 이름공간(T086) | 설치할 `msi`가 없다 | quickstart.md 7절 |
| macOS에서의 설치, 표면, 공존(T087) | 설치할 `dmg`와 Mac이 없다 | quickstart.md 8절 |
| macOS의 `.icns` 표시, 메뉴 막대와 Finder의 이름, 로그 폴더와 `crashDumps`의 경로 | Mac이 없다 | 위와 같다. `~/Library/Logs`와 `~/Library/Application Support`에 아포스트로피가 든 폴더가 없는지 본다 |
| OKR Best 서버에서의 인식, "앱에서 열기", `otalk://` 링크, 알림과 내려받기, 기본 사이트 이름(T084) | 서버의 계정이 필요하다 | quickstart.md 6절 |
| 트레이 아이콘과 툴팁, 읽지 않음·멘션 상태의 아이콘, 알림의 아이콘 | 이 환경(WSLg)에는 D-Bus 세션 버스가 없어서 트레이와 알림이 만들어지지 않는다 | 데스크톱 환경이 있는 Linux나 Windows·macOS에서 본다 |
| 메뉴와 대화상자의 문구, 도움말 링크를 눌렀을 때 열리는 주소 | 메인 프로세스의 메뉴를 화면으로 조작하지 못했다 | 직접 눌러 본다. 값은 단위 테스트가 확인한다 |
| Wayland의 앱 ID | 측정 도구가 X11용이다 | Wayland 세션에서 작업 표시줄의 아이콘이 desktop 항목과 묶이는지 본다 |
| `flatpak` 패키지, arm64 대상, AppImage의 실행 | `flatpak` 도구와 교차 컴파일 환경이 없다. AppImage는 만들기만 했다 | 도구가 있는 환경이나 CI |
| 종단 테스트의 고친 단정 세 곳(MM-T4411_1, MM-T828, 정책 테스트) | 테스트 서버 계정, macOS, Windows가 각각 필요하다 | `e2e/AGENTS.md`의 방법으로 해당 환경에서 실행한다 |
| deb 설치와 제거(`dpkg -i`) | 관리자 권한으로 시스템에 설치하는 일이어서 하지 않았다. 패키지의 내용과 설치 스크립트만 읽었다 | 시험용 컴퓨터에서 설치한다 |

## 받아들인 위험

- Mattermost 공식 앱과 O'talk이 함께 설치된 컴퓨터에서는 `mattermost://` 링크를 어느 앱이 여는지 운영체제가 정한다(명세의 Edge Cases). 서버가 `otalk://` 링크를 만들게 되면 해소된다.
- 서명하지 않은 설치 파일에는 운영체제의 경고가 뜬다. 서명은 `003-otalk-distribution`에서 다룬다.
- 환영 화면의 소개 문구는 원본의 문구에서 제품명만 바뀐다(`O'talk is a sovereign collaboration platform…`). 문구 자체를 바꾸려면 `brand/messages/`에 문구를 더한다.
- 테스트용 빌드(`NODE_ENV=test`)에서는 원본의 규칙대로 업데이트 메뉴가 보인다(`src/common/config/index.ts:225`). 패키징한 앱에서는 `canUpgrade`가 `false`다.
- 진단의 연결 확인은 `team.okrbest.com`으로 간다. 이 서버가 응답하지 않으면 진단의 인터넷 연결 항목이 실패로 나온다(명세의 Assumptions).
- 구현 도중에 패키징 결과를 확인하다가 `asar extract-file`이 꺼낸 `package.json`이 worktree의 루트 `package.json`을 덮어썼다. 고친 내용이 없는 파일이어서 `git checkout HEAD -- package.json`으로 되돌렸고, 그 뒤 원본 대비 변경이 없는 것을 확인했다(T081).

## 리뷰 기록

(T090에서 채운다)
