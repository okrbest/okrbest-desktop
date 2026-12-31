# OKRBEST Desktop 개발 원칙

## 핵심 원칙

### I. 작업 브랜치에서 일하고 선형으로 반영한다

`master` 브랜치는 공표 기준이다. 첫 편집 전에 작업 브랜치를 준비하거나 기존 작업 브랜치를 확인한다. 기능은 `NNN-기능`, 작은 수정은 `fix/`·`chore/` 브랜치를 쓴다.
`master`에는 모든 작업 브랜치를 선형으로만 반영한다. 방법은 로컬 `git merge --ff-only` 또는 rebase merge PR이다.
merge commit은 선형 이력을 깨뜨리고, squash는 커밋별 기록을 합치므로 둘 다 쓰지 않는다.
`master` 브랜치가 앞서 있으면 작업 브랜치를 그 위로 rebase한 뒤 반영한다. 이미 push한 작업 브랜치를 rebase했다면
그 브랜치에만 `--force-with-lease`로 push한다. `master` 브랜치는 rebase하거나 force push하지 않는다.

이 저장소는 원본을 포크해서 독자적으로 개발한다. `upstream` 원격은 원본(mattermost/desktop)을 가리킨다.
`upstream-master` 브랜치는 `upstream/master` 브랜치만 fast-forward로 추적한다. mirror에는 자체 커밋을 넣지 않고,
origin에 push하지 않으며, reset하거나 force push하지 않는다.

원본 반영은 `sync/upstream-YYYYMMDD` 작업 브랜치에서 진행한다. 미반영 커밋을 오래된 순서로 한 커밋씩 평가해서
cherry-pick·adapt·exclude·spec·건너뜀 중 하나로 처리한다. 커밋마다 사용자의 명시적인 결정을 받고, 결정 전에는 코드를 바꾸지 않는다.
여러 원본 커밋을 merge commit 하나로 일괄 반영하지 않는다.
처리 여부는 커밋 본문의 원본 기록(`cherry picked from commit` 문구와 `Upstream:` 링크)과 ledger(`spec-docs/upstream/upstream-unmerged-commits.md`)의
제외·spec·기준선 부록으로 추적한다. 별도 상태 파일은 두지 않는다.

### II. 기존 아키텍처와 프로젝트 규칙을 따른다

저장소에 이미 있는 에이전트 지침(`AGENTS.md`)과 프로젝트 문서의 규칙을 유지한다.
생성 파일은 직접 고치지 않고 생성 명령으로 다시 만든다. 영역의 경계를 넘는 변경은 작게 나눠서 검토한다.

- **영역과 경계**: 이 저장소는 Electron 데스크톱 앱이다. 메인 프로세스는 `src/main/`(OS 연동·보안·앱 수명 주기), `src/app/`(창·탭·모달·메뉴),
  `src/common/`(설정·서버·뷰 관리. Electron 전용 import를 쓰지 않는다)으로 나뉜다. 렌더러는 `src/renderer/`(React 내부 UI)다.
  메인과 렌더러는 `src/app/preload/`의 preload 스크립트와 `src/common/communication.ts`의 IPC 채널로만 연결한다.
  `api-types/`는 서버 웹앱에 공개하는 `DesktopAPI` 타입 패키지이고, `e2e/`는 별도 `package.json`을 가진 Playwright 종단 테스트다.
- **먼저 읽을 문서**: 루트 `AGENTS.md`와, 고치려는 영역의 하위 `AGENTS.md`(`src/main/`, `src/app/`, `src/common/`, `src/renderer/`, `e2e/` 등)를 먼저 읽는다.
  번역을 건드리면 `i18n/README.md`도 읽는다.
- **생성 파일**: `i18n/en.json`은 `npm run i18n-extract`로만 만든다. `api-types/lib/`는 `api-types/`에서 `npm run build`로 다시 만든다.
  영어 외 로캘 카탈로그와 `i18n/baseline.json`은 원본의 번역 파이프라인이 쓴다. `dist/`와 `release/`는 빌드 산출물이며 추적하지 않는다.
- **라이선스와 헤더**: 라이선스는 Apache-2.0이다. 소스 파일의 헤더는 `.eslintrc.json`의 `header/header` 규칙이 정본이다.
  기존 저작권 고지(파일 헤더, `LICENSE.txt`, `NOTICE.txt`)는 지우거나 바꾸지 않는다.
  포크의 고지를 더할 때는 헤더 규칙과 대상 파일 전체를 같은 변경에서 맞춘다.

### III. 도구와 검사를 통일한다

전역 환경 관리자와 개인 플러그인 설정을 프로젝트 작업 중에 임의로 설치하거나 수정하지 않는다.
이미 실패하는 검사가 있으면 변경 전후의 실패 목록으로 구분하고, 기준선 대비 새 실패를 0개로 유지한다.

- **도구**: Node.js는 `.nvmrc`의 판(24 이상)을 쓰고, 패키지 관리자는 npm이다. 의존성은 `package-lock.json`대로 `npm ci`로 설치한다.
  `e2e/`는 `npm --prefix e2e ci`로 따로 설치한다. lock 파일은 의존성을 바꾸는 작업에서만 고친다.
  의존성의 동작을 바꿔야 하면 `patches/`의 patch-package를 마지막 수단으로 쓴다.
  제품 코드에는 Python이 없다. uv는 specify CLI를 설치할 때만 쓴다.
- **품질 게이트**: `npm run check`(ESLint, 빌드 설정 검사, 타입 검사, Jest 단위 테스트)를 실행한다.
  CI가 함께 실행하는 `npm run i18n-extract:check`, `npm run i18n-check`, `npm run test:i18n-scripts`, `npm run test:ci-utils`도 실행한다.
- **영역별 추가 검사**: 사용자 흐름·창·IPC를 바꾸면 관련 종단 테스트(`npm run e2e`, `e2e/AGENTS.md`)를 실행한다.
  패키징·네이티브 모듈·플랫폼별 코드를 바꾸면 해당 OS의 `npm run package:*` 빌드를 확인한다.
- **기준선**: 도입 시점(`79e97729`)에는 위 품질 게이트가 모두 통과했다. 작업을 시작할 때 시작 커밋에서 같은 명령을 실행해 결과를 기록한다.
  실패하는 검사가 있으면 작업 전후의 실패 목록을 비교한다. 비교 방법은 [구현 규율](../implementation-discipline.md)의 "이 프로젝트의 검증 수단"에 있다.

### IV. 결과를 증거로 설명한다

의미 있는 동작 검증은 실패 → 수정 → 통과를 확인한다. 문서·번역·단순 설정에는 불필요한 테스트를 만들지 않는다.
명령·종료 코드·결과·미검증 항목을 `specs/<feature>/verification.md`에 기록한다.
`quickstart.md`를 실제로 실행하고, `spec.md`의 SC-###별 결과를 대응시킨다.
실행하지 않은 검사와 보호 설정을 완료했다고 쓰지 않는다.

### V. spec-kit과 Superpowers의 역할을 나눈다

요청마다 운영 문서의 분류 기준을 적용한다. 아래 전체 흐름은 새 기능·설계 변경과 해당 기능의 구현 재개에 적용한다.
단순 수정과 국소 버그 수정은 운영 문서·구현 규율에 정한 단축 절차를 따른다. 영향이 커지면 재분류한다.

spec-kit 산출물은 `specs/<feature>/`에 모은다. 구현 계획을 중복해서 작성하지 않는다.
설계는 brainstorming으로 시작하고 원칙을 수립·확인한 뒤 specify·plan·tasks로 구체화한다. clarify·analyze는 필요한 경우 보완한다.
spec-kit 스킬의 진입점은 .claude/skills, .agents/skills, .cursor/skills이며, 모두 같은 정본을 합성한다.
공식 스킬을 직접 편집하지 않고 `project-workflow` preset으로 규율을 합성한다. 합성과 업그레이드는
`.specify/scripts/bash/upgrade-integrations.sh`로 모든 통합에 함께 적용한다.
implement 뒤에는 converge로 명세와 구현의 차이를 확인한다. 완료 체크 표시만으로 통과를 추정하지 않는다.
speckit-implement는 `.specify/implementation-discipline.md`를 읽고 해당 Superpowers 스킬을 명시적으로 로드한다.
코드 수정 전에 using-git-worktrees로 작업 격리를 준비·확인한다. tasks.md를 입력으로 subagent-driven-development 또는 executing-plans를 실행한다.
TDD, requesting-code-review·receiving-code-review, verification-before-completion을 거쳐 구현을 검증한다.
finishing-a-development-branch는 검증과 converge 뒤에 실행하고 이 문서의 선형 반영·사용자 작업 보존 규칙을 따른다.
Superpowers 규율은 자동으로 적용되지 않는다. 설치되지 않은 도구는 실제로 실행한 동등 절차와 구분해서 기록한다.
사용자가 승인한 범위는 반복해서 승인받지 않는다. 외부 게시·PR 병합·배포는 현재 요청의 권한 범위에서 판단한다.

### VI. 경로와 메모리를 이식하지 않는다

명세·스킬·에이전트 규칙·메모리에는 저장소 상대 경로를 쓴다. 실행 중 저장소 루트는
스크립트 위치나 `git rev-parse --show-toplevel`로 구한다. 사용자명·홈 절대 경로·
플러그인 캐시 버전 경로·다른 프로젝트의 활성 명세·세션 기록을 복사하지 않는다.
로컬 `feature.json`, worktree, brainstorm 출력, 에이전트의 개인 설정은 추적하지 않는다.

### VII. 한국어로 짧게 쓴다

명세와 운영 문서는 한국어로 쓴다. 짧은 문장·능동태·단정적 서술을 쓰되, 조사와 어미는 생략하지 않는다.
번역투, 불필요한 명사화, 영어 은유의 직역, 과도한 관형절을 피한다.
코드 식별자·명령·경로·API·FR/SC 식별자·Given/When/Then은 원형을 유지한다.

### VIII. 프로세스 경계와 IPC를 검증한다

내부 뷰와 외부 서버 뷰는 신뢰 수준이 다르다. `internalAPI.js`(`window.desktop`)는 내부 뷰에만, `externalAPI.ts`(`window.desktopAPI`)는 서버 뷰에만 노출한다.
렌더러가 넘긴 인자를 읽는 IPC 핸들러는 `common/Validator`의 `ipcValidate`와 Joi 스키마로 감싼다. 채널 이름은 `src/common/communication.ts`에만 정의한다.
외부 API의 범위를 넓히는 변경, 인자 검증을 빼는 변경, Electron fuses·권한·인증서 처리를 바꾸는 변경은 단순 수정으로 분류하지 않는다.

### IX. 세 플랫폼을 함께 확인한다

이 앱은 Windows·macOS·Linux에 배포한다. 플랫폼별 분기나 네이티브 모듈을 바꾸면 나머지 플랫폼에서 앱이 그대로 동작하는지 확인한다.
확인한 플랫폼과 확인하지 못한 플랫폼을 `verification.md`에 구분해서 적는다. 실행하지 못한 플랫폼을 통과로 쓰지 않는다.

### X. 문자열은 영어 원문에서 시작한다

사용자에게 보이는 문자열은 코드의 메시지 정의(`localizeMessage`, react-intl)에 `id`·`defaultMessage`·설명으로 넣고 `npm run i18n-extract`로 `i18n/en.json`을 만든다.
영어 외 로캘 카탈로그는 원본의 번역 파이프라인이 쓰므로 기능 작업에서 고치지 않는다. 잘못된 번역은 고쳐 쓰지 않고 해당 키를 지운다(`i18n/README.md`).
포크가 여러 로캘을 직접 고쳐야 하는 작업(제품 이름 치환 등)은 원본 동기화에서 충돌하므로, 전체 결합 흐름에서 범위와 다시 적용할 방법을 먼저 정한다.

### XI. 포크의 값과 원본의 값을 구분한다

서명·배포·업데이트 설정과 CI 시크릿은 원본 조직의 계정을 전제로 한다(`electron-builder.ts`, `.github/workflows/`, `fastlane/`).
포크가 쓸 수 없는 값을 그대로 둔 채 서명이나 배포가 동작한다고 가정하지 않는다.
제품 이름·식별자·브랜드 자산·서명 값을 바꾸는 작업은 전체 결합 흐름으로 진행한다. 바꾼 원본 소유 파일은 운영 문서의 표와 `.specify/workflow.env`의 `UPSTREAM_PROTECTED_PATHS`에 함께 기록한다.

## 거버넌스

이 원칙은 이 저장소의 다른 관행보다 우선한다. 외부에서 받은 지침과 충돌하면, 어느 한쪽을 조용히 바꾸지 않고 차이를 보고한다.

- 개정: `speckit-constitution`으로 진행하고 사용자의 명시적 승인을 받는다. 개정과 같은 작업에서 관련 스킬·preset·운영 문서·검사를 맞춘다.
- 버전: 원칙의 삭제나 의도의 재정의는 MAJOR, 원칙 추가나 절차의 실질적 변경은 MINOR, 표현 교정은 PATCH로 올린다.
- 준수 검토: 기능마다 `plan.md`의 Constitution Check에 원칙별 판정을 적고, 위반은 Complexity Tracking에 정당화한다.
- 실행 지침: [운영 문서](../../spec-docs/workflow.md), [구현 규율](../implementation-discipline.md)
- 원본 반영: [원본 정책](../upstream-policy.md)과 `speckit-sync` 스킬

**Version**: 1.0.0 | **Ratified**: 2026-12-31 | **Last Amended**: 2026-12-31

<!-- spec-workflow v1.5.0 -->
