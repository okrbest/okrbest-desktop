# OKRBEST Desktop 개발 절차

이 문서는 이 저장소에서 spec-kit과 Superpowers를 함께 쓰는 방법을 정한다. 원칙의 정본은
[constitution](../.specify/memory/constitution.md)이고, 프로젝트 값의 정본은 `.specify/workflow.env`다.
표준은 spec-workflow v1.5.0을 따른다.

## 준비

이 저장소에서 개발하는 사람마다 한 번 준비한다.

- Git 2.40 이상과 Node 20 이상
- specify CLI 1.4.5(`specify --version`으로 확인한다). 판이 다르면 아래 "업그레이드" 절을 먼저 확인한다.
- 쓰는 에이전트마다 Superpowers 플러그인. `brainstorming`, `using-git-worktrees`, `subagent-driven-development`, `executing-plans`,
  `test-driven-development`, `systematic-debugging`, `requesting-code-review`, `receiving-code-review`,
  `verification-before-completion`, `finishing-a-development-branch`를 실제로 읽을 수 있어야 한다. 설치하지 못한 에이전트에서는
  [구현 규율](../.specify/implementation-discipline.md)의 절차를 직접 따르고 미설치 사실을 기록한다.

준비가 끝나면 `node .specify/scripts/check-workflow-wiring.mjs`가 `Workflow wiring OK`를 출력하는지 확인한다.
이어서 `node .specify/scripts/check-agent-setup.mjs`로 쓰는 앱마다 spec-kit 스킬과 Superpowers 플러그인의 상태를 확인한다.
`missing`은 설명에 나온 방법으로 설치한다. `check`는 스크립트가 판정하지 못한 항목이므로 그 앱의 새 세션에서 스킬 목록을 확인한다.
쓰지 않는 앱은 `--agents claude,codex`처럼 빼고 실행한다. 플러그인을 설치한 뒤에는 세션을 새로 연다.

## 요청을 먼저 분류한다

<!-- spec-workflow v1.5.0: routing -->
모든 요청은 편집 전에 다음 순서로 판단한다. 파일 수·수정 줄 수·예상 시간보다 동작과 영향 범위를 기준으로 삼는다.
이 절차는 에이전트가 문맥 지침을 읽고 실행한다. 셸이나 별도 분류기가 대화 내용을 가로채 실행하는 방식은 아니다.

1. **의도 확인**: 조회·설명·검토인지, 실제 변경 요청인지 구분한다. 검토만 요청했다면 발견한 문제를 임의로 고치지 않는다.
2. **현재 상태 확인**: 관련 지침, 작업 브랜치·미커밋 변경, 기존 spec·plan·tasks와 검증 결과를 읽는다. 전체 저장소를 매번 조사할 필요는 없다.
3. **경로 선택**: 아래 표를 위에서부터 적용한다. 서로 독립된 요청은 나눠 분류한다. 하나의 변경이 여러 조건에 걸리면 가장 넓은 영향에 맞춘다.
4. **분류 공유**: 편집 전에 `분류: … / 근거: … / 절차: …`를 짧게 알린다. 분류 자체에 별도 승인을 요구하지 않는다. 조회는 답변에 근거를 함께 적어도 된다.
5. **실행과 재분류**: 선택한 절차로 진행하고 새 영향이 드러나면 다시 판단한다. 완료할 때 변경 내용, 검사 결과, 미검증 항목을 남긴다.

사용자가 특정 단계나 실행 방식을 명시하면 그 요청을 우선한다. 선택한 단계의 입력과 선행 조건을 확인하고,
부족한 부분만 보완한다. 이미 승인한 범위를 다시 승인받거나 완료한 단계를 반복하지 않는다.
판단할 근거가 부족하면 먼저 읽기 전용으로 조사한다. 사용자 의도나 수용 기준을 결정할 수 없을 때만 필요한 질문을 한다.

| 분류 | 판단 기준 | 작동 절차 |
|---|---|---|
| 조회·설명·검토 | 코드·설정·문서를 바꾸라는 요청이 없다 | 자료 확인 → 답변 또는 리뷰. 브랜치·worktree·spec을 새로 만들지 않는다 |
| 원본 동기화 | 포크 원본의 변경을 평가하거나 반영한다 | 원본 정책과 `speckit-sync`를 따른다. `spec`으로 결정한 변경은 전체 결합 흐름으로 넘긴다. 원본 정책의 커밋별 결정 절차를 유지한다 |
| 원칙 변경 | 코딩·아키텍처·품질 원칙 자체를 바꾼다 | constitution 개정 → 영향받는 spec·plan·tasks·규칙 확인 및 갱신 → 일관성 검사. 기능 변경이 필요하면 전체 결합 흐름으로 연결한다 |
| 기존 작업 재개 | 기존 spec·plan·tasks가 요청과 수용 기준을 이미 포함한다 | 해당 기능·태스크·작업 공간과 완료 증거를 확인하고 미완료 단계부터 재개한다. 구현 단계는 Superpowers 구현 절차를 그대로 적용한다 |
| 단순 수정 | 아래 단순 수정 조건을 모두 충족한다 | 작업 브랜치에서 수정 → diff 검토 → 관련 검사. 새 spec·plan·tasks나 worktree를 의무로 만들지 않는다 |
| 국소 버그 수정 | 기대 동작이 기존 명세·테스트 등으로 확인되고, 기존 설계 안에서 제한된 원인을 고쳐 그 동작을 복원한다 | `systematic-debugging` → 재현·실패하는 회귀 테스트 확인 → 최소 수정 → 통과 → 리뷰·완료 전 검증. 코드 수정 전 격리 환경을 준비·확인한다 |
| 전체 결합 흐름 | 새 기능·수용 기준, 설계 결정, API·데이터·권한·호환성 변경이 필요하거나 위의 단축 조건을 충족하지 못한다 | brainstorming → constitution 확인·개정 → specify → 필요 시 clarify → plan → tasks → 필요 시 analyze → implement → converge → 브랜치 마무리 |

원본 동기화는 포크 모듈이 있는 프로젝트에만 적용한다. 없는 프로젝트에서는 원본 관계와 정책부터 설정한다.
기존 작업 재개는 검증을 생략하는 경로가 아니다. 요구가 달라졌다면 영향을 받는 명세·계획·태스크를 먼저 갱신한다.
전체 결합 흐름을 적용해도 같은 기능의 산출물을 재사용하고, 변경이 필요한 가장 이른 단계부터 진행한다.

### 단순 수정은 조건을 모두 확인한다

- 사용자 동작과 수용 기준을 바꾸지 않는다.
- 공개 API, 데이터 형식·스키마, 권한·인증, 호환성, 의존성의 실행 동작을 바꾸지 않는다.
- 수정 위치와 영향 범위를 확인했다. 새로운 설계 선택이나 여러 구성 요소의 연쇄 변경이 없다.
- 검증 방법이 분명하다. 문서 링크·표현·포맷·해당 설정 검사 등으로 변경을 확인할 수 있다.

오탈자·링크 교정·포맷 정리는 대개 이 조건에 맞는다. 요구사항 문서의 동작 기준 변경은 단순 수정이 아니다.
설정 한 줄이라도 인증, 데이터 보존, 배포 동작을 바꾸면 영향에 맞춰 전체 결합 흐름을 적용한다.
의존성 업데이트도 버전 숫자의 길이가 아니라 동작·호환성 영향을 조사해 판단한다.
국소 버그 수정은 새 동작을 정하거나 계약·스키마를 바꾸지 않아야 한다. 원인이 불명확하면 먼저 조사한 뒤 분류한다.

### 작업 중 영향이 커지면 전환한다

새 요구·설계 선택, API·데이터·권한·호환성 변화, 여러 구성 요소로 번지는 수정이 드러나면 단축 절차의 구현을 멈춘다.
`재분류: 국소 버그 수정 → 전체 결합 흐름 / 근거: … / 재개 단계: …`처럼 이유와 다음 단계를 알린다.
관련 spec·plan·tasks를 만들거나 갱신한 뒤 구현을 재개한다. 완료한 유효 작업과 사용자 변경을 보존한다.
사용자 판단이 필요한 요구 변경은 구현 전에 확인한다. 이미 승인한 범위 안의 절차 전환은 다시 승인받지 않는다.
테스트 실패 자체가 전체 흐름의 조건은 아니다. 먼저 원인을 조사하고 요구·설계·영향 범위가 달라지는지 확인한다.

### 실행과 기록을 남긴다

국소 버그 수정에는 `using-git-worktrees`, `test-driven-development`, `requesting-code-review`,
`receiving-code-review`, `verification-before-completion`을 적용한다. 지원하지 않는 기능은 구현 규율의 순차 절차로 대체하고 한계를 기록한다.
새 기능 명세를 만들 필요는 없지만 재현 조건·기대 동작·회귀 테스트·리뷰 결과는 남긴다.
단순 수정에도 diff 검토와 관련 검사는 필요하다. 문서·포맷 수정에 무관한 테스트를 새로 만들지는 않는다.
작업 종료에는 현재 권한과 브랜치 규칙에 따라 마무리한다. 검증 통과만으로 병합·push 권한을 얻지는 않는다.

기존 기능은 `specs/<feature>/verification.md`에 분류·근거·전환 이력과 검증 결과를 기록한다.
별도 명세가 없는 단축 작업은 응답 또는 사용하는 PR·이슈에 남긴다. 기록만을 위해 빈 spec을 만들지 않는다.

```text
분류: 국소 버그 수정
근거: 기존 수용 기준을 어긴 경계값 오류이며 API·데이터 형식은 그대로 유지한다.
절차: 원인 조사 → 격리 확인 → 회귀 테스트 실패 확인 → 수정 → 리뷰·검증
검증: <명령과 결과 또는 미실행 이유>
```

## 브랜치

| 이름 | 역할 |
|---|---|
| `master` | 공표 기준. 모든 작업 브랜치를 선형으로만 반영한다. |
| `NNN-기능` | 기능 작업. `specs/NNN-기능/`과 이름을 맞춘다. |
| `fix/이름`, `chore/이름` | 명세 전체가 필요하지 않은 작은 수정 |
| `upstream-master` | `upstream/master` 브랜치를 fast-forward로만 추적하는 mirror. 자체 커밋을 넣지 않고 origin에 push하지 않는다. |
| `sync/upstream-YYYYMMDD` | 원본 커밋을 하나씩 평가해서 반영하는 작업 |
| `release-X.Y` | 릴리스용. `master`에서 갈라져서 그 판의 시험판과 정식판, 수정판의 태그를 낸다. `master`로 합치지 않는다. |

변경 작업은 작업 브랜치에서 시작한다. 기존 작업을 재개하면 해당 브랜치와 worktree를 확인하고 재사용한다. 조회·설명·검토만 할 때는 새 브랜치를 만들지 않는다. 사용자 변경을 stash하거나 reset해서 숨기지 않는다.

```bash
git switch master
git switch -c 002-기능-이름
```

origin을 사용하는 저장소는 작업 브랜치를 만들기 전에 fetch하고 기본 브랜치를 fast-forward한다. 새 로컬 프로젝트는 원격 없이 시작할 수 있다.
문서 단계부터 격리가 필요하면 worktree를 먼저 만들고 이후 재사용한다.

spec-kit은 Git 브랜치를 만들지 않는다. 먼저 브랜치를 만든 뒤 같은 번호로 명세를 만든다.

### 릴리스 브랜치

`release-<주>.<부>` 브랜치는 `master`로 돌아오지 않는 유일한 브랜치 유형이다. 원본의 릴리스 스크립트와 최신 버전 안내의 갱신이 이 브랜치의 `package.json`을 전제로 한다.

- `master`에서 만들어 origin에 올린다. `master`로 되돌려 합치지 않는다.
- 릴리스 스크립트(`scripts/release.sh`)가 이 브랜치에서 `package.json`의 버전을 올리고 태그를 만든다. 버전을 올리는 커밋은 이 브랜치에만 있고, `master`의 `package.json`은 고치지 않는다.
- 저장소의 브랜치 규칙으로 삭제와 강제 push를 막는다.
- constitution의 원칙 I은 작업 브랜치를 `master`에 선형으로 반영하는 규칙만 정한다. 이 브랜치 유형을 constitution에 넣을지는 담당자가 정한다(`specs/003-otalk-distribution/plan.md`의 Complexity Tracking).

릴리스하는 순서는 [릴리스 절차와 자동화 운영](otalk-release-runbook.md)에 있다.

## 기능 개발 흐름

스킬은 Claude Code에서 `/speckit-specify`, Codex에서 `$speckit-specify`, Cursor에서 `/speckit-specify`처럼 부른다.

1. Superpowers `brainstorming`으로 요구·제약·설계를 정리한다. 요구가 이미 충분하면 짧게 확인한다. 승인된 범위를 다시 승인받지 않는다.
2. `speckit-constitution`으로 원칙을 수립한다. 이후 기능에서는 기존 원칙을 확인하고 필요한 경우만 개정한다.
3. `speckit-specify`로 무엇을 왜 만드는지 정의하고, 필요하면 `speckit-clarify`로 보완한다.
4. `speckit-plan`과 `speckit-tasks`로 계획·과제를 만든다. 필요하면 `speckit-analyze`로 누락·충돌을 확인한다.
5. `speckit-implement`가 [구현 규율](../.specify/implementation-discipline.md)을 읽고 다음을 실행한다.
   코드 수정 전에 `using-git-worktrees`로 격리를 준비·확인한다. tasks.md를 입력으로 `subagent-driven-development` 또는 `executing-plans`를 실행하고,
   `test-driven-development`로 실패 → 최소 구현 → 통과 → 리팩터링을 반복한다.
6. `requesting-code-review`와 `receiving-code-review`로 검토·수정한 뒤 `verification-before-completion`으로 최신 증거를 남긴다.
7. `speckit-converge`로 명세와 실제 구현을 비교한다. 남은 과제가 생기면 같은 구현·리뷰·검증 절차로 돌아간다.
8. 완료 조건을 충족하면 `finishing-a-development-branch`로 병합·PR·유지 등 마무리를 진행한다. 선형 반영 규칙을 우선한다.

`writing-plans`의 별도 계획은 만들지 않는다. 정본은 spec·plan·tasks이며, 실행용 메모는 원본 태스크 ID와 연결한다.
명령·리뷰·검증 결과는 `verification.md`에 기록한다. 지원하지 않는 스킬이나 서브에이전트는 동등한 순차 절차로 대체하고 한계를 기록한다.

```bash
git switch master
git merge --ff-only <작업 브랜치>
```

PR을 쓰면 rebase merge만 허용한다. squash와 merge commit은 쓰지 않는다. push와 PR 생성은 사용자가 결정한다.
단축 절차의 조건과 전환 기준은 위의 요청 분류 절을 따른다.

## 검증 명령

```bash
node .specify/scripts/check-workflow-wiring.mjs
node .specify/scripts/tests/workflow-env.test.mjs
node .specify/scripts/tests/workflow-wiring.test.mjs
node .specify/scripts/tests/upgrade-integrations.test.mjs
node .specify/scripts/tests/agent-setup.test.mjs
specify integration status --json
node .specify/scripts/check-agent-setup.mjs   # 개인 환경. 결과는 개발자마다 다르다
```

원본 동기화 도구의 테스트는 `node .specify/scripts/tests/upstream-sync.test.mjs`다.

### 이 프로젝트의 품질 게이트

코드를 바꾼 작업은 다음 명령을 모두 실행한다. CI(`.github/actions/test`)가 같은 명령을 Linux·Windows·macOS에서 실행한다.

```bash
npm run check                 # ESLint, 빌드 설정 검사, 타입 검사, Jest 단위 테스트
npm run i18n-extract:check    # i18n/en.json이 코드와 맞는지 확인한다
npm run i18n-check            # 카탈로그의 JSON·ICU 형식
npm run test:i18n-scripts
npm run test:ci-utils
```

사용자 흐름·창·IPC를 바꾸면 관련 종단 테스트도 실행한다. 영역별 검사와 한계는 [구현 규율](../.specify/implementation-discipline.md)의 "이 프로젝트의 검증 수단"에 있다.
도입 시점(`79e97729`)에는 위 명령이 모두 통과했다. 실패하는 검사가 생기면 작업 시작 커밋에서 같은 명령을 실행해 실패 목록을 저장하고,
변경 뒤의 목록과 비교해서 새 실패가 0개인지 확인한다.
의존성이 lock 파일과 다르면 검사 결과를 믿을 수 없다. 기본 브랜치를 받아 온 뒤에는 `npm ci`를 먼저 실행한다.

## 업그레이드

spec-kit 1.4.5는 preset과 extension을 기본 통합(`claude`)에만 합성한다. 다른 통합을 일반 upgrade하면
그 통합의 스킬에서 프로젝트 규칙이 사라지는데도 `specify integration status`는 ok를 보고한다.
그래서 통합 업그레이드는 다음 스크립트로만 한다. 먼저 `git clone`으로 만든 임시 사본에서 실행해서 diff를 확인한다.

```bash
bash .specify/scripts/bash/upgrade-integrations.sh
```

preset 원본을 고쳤다면 `specify preset remove`를 쓰지 않는다(원본 디렉터리까지 지운다). 임시 사본에서 다음 순서로 진행한다.

```bash
TMP=$(mktemp -d)
git clone -q . "$TMP/preset-edit" && cd "$TMP/preset-edit"
mkdir "$TMP/preset-src"
cp -a .specify/presets/project-workflow/preset.yml .specify/presets/project-workflow/commands \
  .specify/presets/project-workflow/templates "$TMP/preset-src/"
# $TMP/preset-src에서 규칙을 고친다.
specify preset update project-workflow --dev "$TMP/preset-src"
bash .specify/scripts/bash/upgrade-integrations.sh --recompose
```

`--force`는 이 스크립트 안에서만 쓴다. 통합 업그레이드에 직접 붙이지 않는다.

## 원본을 반영한다

원본 반영은 [원본 정책](../.specify/upstream-policy.md)과 `speckit-sync` 스킬을 따른다. 미반영 커밋을 오래된 순서로 하나씩 평가하고,
커밋마다 결정을 받아 cherry-pick·adapt·exclude·spec·건너뜀 중 하나로 처리한다. 진행 상태는 `spec-docs/upstream/upstream-unmerged-commits.md`에서 본다.

```bash
bash .specify/scripts/bash/upstream-sync.sh update          # fetch, mirror fast-forward, ledger 갱신
bash .specify/scripts/bash/upstream-sync.sh status          # 읽기 전용 요약
bash .specify/scripts/bash/upstream-sync.sh next            # 가장 오래된 미반영 커밋
bash .specify/scripts/bash/upstream-sync.sh signals <hash>  # 현재 HEAD 기준 판단 재료
```

### 수정한 원본 소유 파일

원본 동기화에서 충돌이 나면 이 목록을 기준으로 해결한다.

| 파일 | 수정 내용 | 이유 |
|---|---|---|
| `AGENTS.md` | 첫 제목 아래에 spec-kit + Superpowers 워크플로 블록과 `SPECKIT` 관리 구간을 넣었다 | Claude·Codex·Cursor가 같은 진입점에서 워크플로를 읽는다. 원본이 이 파일을 고치면 블록을 유지하고 원본의 변경을 그 아래에 받는다 |
| `.gitignore` | 끝에 워크플로의 로컬 상태와 임시 경로를 무시하는 규칙을 더했다 | `.specify/feature.json`, worktree, 임시 설계, 개인 설정이 추적되지 않게 한다 |
| `.eslintrc.json` | `overrides` 끝에 `brand/`와 `src/common/brandValues.ts`용 규칙(OKR Best Inc 헤더, 테스트 환경, 패키징 모듈과 `brand/src/ci/`의 CommonJS 허용)을 더했다. 기본 헤더 규칙은 그대로다 | 포크가 새로 만든 파일에만 포크의 헤더를 쓴다 |
| `electron-builder.ts` | 내보내는 설정을 `brand/src/packaging/builder.js`의 `applyBrand`로 감쌌다 | 제품명, 식별자, 스킴, 아이콘, 정책 템플릿, 고지 파일을 브랜드 정의에서 넣는다. 원본이 이 파일을 고치면 감싸는 두 줄만 유지한다 |
| `webpack.config.main.js` | 끝에 `applyBrand`로 감싸는 줄을 더했다 | 메인 번들의 맨 앞에 `brand/src/main/bootstrap.ts`를 두고 `brand/assets`로 아이콘을 덮어쓴다 |
| `webpack.config.renderer.js` | 끝에 `applyBrand`로 감싸는 줄을 더했다 | 내부 화면의 HTML 제목과 로고 모듈을 브랜드의 것으로 바꾼다 |
| `scripts/afterpack.js` | fuses를 설정할 Windows·macOS 실행 파일의 이름을 패키징 정보에서 읽게 했다 | 실행 파일 이름이 `Mattermost`가 아니다. fuses의 설정 값은 그대로다 |
| `patches/app-builder-lib+26.6.0.patch` | MSI 템플릿이 제품 표시 이름과 실행 파일 이름을 변수로 받게 하고, Mattermost의 예전 설치본을 찾아 지우는 부분을 뺐다 | O'talk은 별개의 제품이다. 원본이 패키징 도구의 판을 올리면 파일 이름이 바뀌므로 같은 변경을 다시 적용한다 |
| `i18n/i18n.ts` | 번역 묶음을 읽을 때 `brand/src/common/brandMessages.ts`의 `brandMessages`를 거치게 했다 | 번역 파일을 고치지 않고 제품명이 든 문구를 O'talk으로 보여 준다 |
| `src/main/app/initialize.ts` | AppUserModelID와 시작할 때 등록하는 스킴을 `common/brandValues`에서 읽는다 | 식별자를 Mattermost와 나누고 `otalk` 스킴을 함께 등록한다 |
| `src/main/app/utils.ts` | `getDeeplinkingURL`이 `brand/src/common/deepLink.ts`로 `otalk://` 링크를 `mattermost://`로 바꾼다 | 두 스킴의 링크를 같은 방식으로 처리한다 |
| `src/main/ParseArgs.ts` | 명령줄 인자에서 두 스킴의 링크를 찾고 `otalk://`을 `mattermost://`로 바꾼다 | 위와 같다 |
| `src/main/utils.ts` | 화면 녹화 권한을 초기화하는 명령의 앱 식별자를 `common/brandValues`에서 읽는다 | 식별자를 Mattermost와 나눈다. User-Agent를 만드는 줄은 고치지 않았다. 앱 이름이 든 토큰은 `brand/src/main/bootstrap.ts`가 기본 User-Agent에서 바꾼다 |
| `src/main/updateNotifier.ts` | 내려받을 설치 파일 이름의 접두사를 `common/brandValues`의 패키지 이름으로 바꿨다 | 산출물 파일 이름과 맞춘다 |
| `src/main/notifications/dnd-windows.ts` | 방해 금지 확인에 넘기는 앱 식별자를 `common/brandValues`에서 읽는다 | 식별자를 Mattermost와 나눈다 |
| `src/common/constants.ts` | 연결 확인 주소와 기본 링크 여섯 개를 `./brandValues`에서 읽는다 | Mattermost 소유의 주소로 요청과 링크가 가지 않게 한다 |
| `src/common/config/buildConfig.ts` | 업데이트 설정과 주소, 자동으로 허용하는 스킴을 `../brandValues`에서 읽는다 | 업데이트 확인을 끄고 `otalk` 스킴을 허용한다. 이 파일은 단독으로 컴파일되므로 사본을 상대 경로로 가져온다 |
| `src/common/config/policyConfigLoader.ts` | 정책 레지스트리 경로를 `common/brandValues`에서 읽는다 | Mattermost의 정책 키를 읽지 않는다 |
| `src/app/serverHub.ts` | 서버의 사이트 이름이 기본값인지를 `brand/src/common/serverName.ts`로 판별한다 | OKR Best 서버의 기본 사이트 이름 `O'talk`도 기본값으로 본다 |
| `src/app/views/webContentEventsCommon.ts` | 서버 화면 안에서 누른 링크가 앱의 스킴인지를 `brand/src/common/deepLink.ts`의 `isAppProtocol`로 판별한다 | `otalk://` 링크도 `mattermost://` 링크처럼 앱이 직접 연다. 고치기 전에는 다른 프로그램으로 열지 묻는 창이 떴다 |
| `src/common/config/policyConfigLoader.test.js` | 기대하는 정책 경로를 `common/brandValues`에서 읽는다 | 값이 바뀌어 실패하는 원본 테스트다 |
| `src/app/menus/appMenu/help.test.js` | 기대하는 문제 신고 주소를 `common/constants`에서 읽는다 | 위와 같다 |
| `e2e/specs/server_management/popout_windows.test.ts` | 창 제목의 기대값을 `brand/brand.json`의 표시 이름으로 바꿨다 | 위와 같다 |
| `e2e/specs/menu_bar/help_menu.test.ts` | 도움말 주소의 기대 호스트를 `brand/brand.json`에서 읽는다 | 위와 같다 |
| `e2e/specs/policy/policy.test.ts` | 테스트가 쓰는 정책 레지스트리 경로를 `brand/brand.json`에서 읽는다 | 위와 같다 |
| `.github/workflows/release.yaml` | 맨 앞에 포크 소유의 사전 점검 워크플로를 호출하는 작업을 두고 알림 작업이 그것을 기다리게 했다. 알림 두 곳의 보낸 이 이름과 아이콘을 브랜드 정의의 값으로 바꿨다. 초안 릴리스를 실행의 기본 토큰으로 만들고, 안내문과 알림 글을 `brand/src/ci/`의 생성기가 쓴다. 비밀 값의 이름이 있는 줄은 그대로다 | 릴리스가 Mattermost의 이름과 주소를 쓰지 않고(FR-010, FR-030), 준비물이 빠진 릴리스와 잘못 올린 태그가 빌드 전에 멈춘다(FR-008, FR-024). 원본이 같은 줄을 고치면 값만 다시 맞춘다 |
| `scripts/release.sh` | 릴리스 브랜치와 태그를 올릴 원격을 찾는 패턴 한 줄을 OKR Best 조직의 것으로 바꿨다. 나머지는 그대로다 | 스크립트가 안내하는 push 명령이 이 저장소의 원격을 가리킨다(research R8). 원본이 이 줄을 고치면 패턴만 다시 맞춘다 |
| `.github/workflows/release-mas.yaml` | 맨 앞에 포크 소유의 사전 점검 워크플로를 스토어용으로 호출하는 작업을 두고, 스토어용 빌드를 만드는 작업이 그것을 기다리게 했다. 나머지는 그대로다 | 팀 식별자나 스토어용 비밀 값이 빠진 스토어 릴리스가 빌드 전에 멈춘다(FR-017, FR-024). 원본이 작업의 이름을 바꾸면 기다리는 줄만 다시 맞춘다 |
| `.github/workflows/nightly-main.yml` | 나이틀리 알림의 내려받기 링크를 만드는 세 줄의 주소를 OKR Best의 배포 주소로 바꿨다. 맨 위에서 토큰의 권한을 읽기로 제한해서, 권한을 따로 적은 올리기 작업만 배포 저장소의 역할을 받게 했다. 나머지는 그대로다 | 알림의 링크가 Mattermost의 서버를 가리키지 않는다(FR-028, FR-030). 의존 패키지의 코드가 도는 빌드 작업이 배포 저장소의 역할을 받지 못한다. 원본이 이 줄을 고치면 주소만 다시 맞춘다 |
| `.github/workflows/nightly-rainforest.yml` | 시험용 빌드를 올리는 줄 하나에서 버킷의 이름을 저장소 변수 `OTALK_DAILY_BUILDS_BUCKET`으로 바꾸고 `--acl public-read`를 뺐다. 시험용 파일의 이름을 고정된 이름으로 바꾸는 두 줄의 패턴을 O'talk의 패키지 이름에 맞췄다. 나머지는 그대로다 | 시험용 빌드가 Mattermost의 저장소로 가지 않는다(FR-028). 새 버킷은 기본 설정에서 ACL을 받지 않으므로 공개 범위는 버킷의 정책으로 정한다(research R11). 원본의 패턴은 `mattermost`로 시작하는 파일만 바꿔서 O'talk의 파일에는 동작하지 않았다 |
| `.github/workflows/nightly-builds.yaml` | 맨 위에서 토큰의 권한을 읽기로 제한하고, 나이틀리 태그를 올리는 작업에만 `contents: write`를, `nightly-main.yml`을 호출하는 작업에만 `id-token: write`를 줬다. 태그를 만드는 커밋의 작성자 두 줄을 GitHub Actions 봇으로 바꿨다. 나머지는 그대로다 | 저장소의 워크플로 기본 권한이 읽기여도 올리는 작업이 배포 저장소의 역할을 받고(research R11), 빌드 작업은 그 권한을 받지 않는다. 태그의 작성자가 Mattermost의 주소가 아니다(FR-020) |
| `.github/workflows/pr-test-analysis.yml` | 포크에서 온 PR을 건너뛰는 조건과 분석의 대상 저장소 두 줄을 글자로 적힌 `mattermost/desktop` 대신 `github.repository`로 바꿨다. 나머지는 그대로다 | PR의 테스트 분석이 이 저장소를 대상으로 돈다(FR-032). 원본이 이 줄을 고치면 저장소 이름만 다시 맞춘다 |
| `.github/workflows/pr-test-analysis-override.yml` | 재정의 명령을 `mattermost/desktop`에서만 돌게 하던 조건을 포크가 아닌 저장소에서만 도는 조건으로 바꾸고, 대상 저장소를 `github.repository`로 바꿨다. 나머지는 그대로다 | 재정의 명령이 이 저장소에서 동작한다(FR-032). 저장소의 이름을 글자로 적지 않아서 이름이 바뀌어도 고칠 필요가 없다 |
| `.github/workflows/compatibility-matrix-testing.yml` | 호환성 시험의 커밋 상태를 쓸 저장소 한 줄을 글자로 적힌 `mattermost/desktop` 대신 `github.repository`로 바꿨다. 나머지는 그대로다 | 호환성 시험이 Mattermost의 저장소에 상태를 쓰려 하지 않는다(FR-020, FR-029). 이 워크플로는 종단 테스트의 준비가 끝날 때까지 대기다 |
| `e2e/utils/cmt-channel-notify.js` | 종단 테스트 알림의 아이콘 한 줄을 브랜드 정의의 아이콘 주소로 바꾸고, 보고서에 저장소 이름이 없을 때 링크에 쓰는 기본값 세 곳을 이 저장소로 바꿨다. 나머지는 그대로다 | 알림의 아이콘과 링크가 Mattermost의 것을 가리키지 않는다(FR-020, FR-030). 원본이 이 줄을 고치면 값만 다시 맞춘다 |
| `e2e/utils/cmt-triage-verdict.js` | 보고서에 저장소 이름이 없을 때 분류 결과에 쓰는 기본값 한 곳을 이 저장소로 바꿨다. 나머지는 그대로다 | 분류 결과가 Mattermost의 저장소를 가리키지 않는다(FR-020). 조사에서 놓친 자리이며 구현에서 찾았다 |

포크가 새로 만든 파일(`CLAUDE.md`, `.github/workflows/workflow-check.yml`, `.specify/`, `spec-docs/`, `specs/`, 에이전트의 `speckit-*`, `brand/`, `src/common/brandValues.ts`)은 원본에 없으므로 이 표에 넣지 않는다.
원본이 같은 경로에 파일을 추가하면 그때 표로 옮긴다. 제품 이름·브랜드·서명 값처럼 포크 고유 변경으로 원본 파일을 고치면 같은 작업에서 이 표와
`.specify/workflow.env`의 `UPSTREAM_PROTECTED_PATHS`를 함께 갱신한다.

브랜드 때문에 고친 파일은 `brand/connection-points.json`에도 같은 목록으로 있고, 배포물에 싣는 변경 고지 파일 `brand/UPSTREAM-CHANGES.md`에도 있다.
세 곳의 목록과 보호 경로가 어긋나면 `brand/src/audit/upstreamChanges.test.ts`가 실패한다. 원본 파일을 새로 고치면 네 곳을 함께 고친다.

## 표준을 다시 적용한다

복사한 파일의 `spec-workflow vX.Y.Z` 표기로 쓰고 있는 표준 판을 확인한다. 표준이 바뀌면 spec-workflow의 변경 기록을 보고,
같은 렌더링 도구로 바뀐 템플릿과 스크립트를 다시 복사한 뒤 wiring 검사와 테스트를 실행한다.

<!-- spec-workflow v1.5.0 -->
