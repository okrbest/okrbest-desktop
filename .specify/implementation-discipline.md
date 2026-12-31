# 구현 규율

저장소의 에이전트 지침과 상위 지침을 먼저 따른다. spec-kit이 명세·계획·태스크를 관리하고 Superpowers가 구현 절차를 실행한다.
이 규율은 자동으로 적용되지 않는다. 현재 도구의 스킬 목록에서 해당 스킬을 찾아 내용을 읽는다.
에이전트별로 `superpowers:` 접두사가 붙을 수 있다. 플러그인 캐시 경로는 현재 세션에서만 쓰고 문서에 저장하지 않는다.

## 요청 분류에 맞춰 적용한다

[운영 문서](../spec-docs/workflow.md)의 요청 분류를 먼저 따른다.
전체 결합 흐름과 그 구현 재개에는 아래 절차 전체를 적용한다.
국소 버그 수정에는 원인 조사, 1절 격리, 2절 TDD, 3절 리뷰, 4절 완료 전 검증, 5절 마무리를 적용한다.
이때 spec-kit 산출물·태스크 ID·quickstart·SC·converge는 기존 기능에 해당 자료가 있을 때 사용한다.
별도 명세가 없으면 재현 조건·기대 동작·회귀 테스트를 입력으로 직접 실행하고 결과를 응답 또는 PR·이슈에 기록한다.
태스크 실행 스킬을 위해 빈 spec·plan·tasks나 writing-plans 계획을 만들지 않는다.
단순 수정에는 작업 브랜치, diff 검토, 관련 검사만 요구한다. 조회·설명·검토는 읽기 전용으로 처리한다.
단축 조건을 벗어나면 구현을 멈추고 재분류한 뒤 필요한 명세·계획·태스크를 보완한다.

## spec-kit 산출물을 실행 입력으로 쓴다

- 명세는 `specs/<feature>/spec.md`, 기술 계획은 `plan.md`, 실행 순서·의존성·완료 상태는 `tasks.md`가 정본이다.
- Superpowers의 `writing-plans` 계획을 따로 만들지 않는다. `speckit-plan`과 `speckit-tasks`가 그 역할을 맡는다.
- `subagent-driven-development`와 `executing-plans`에는 세 파일과 constitution, quickstart, 현재 태스크 ID를 전달한다.
  실행 스킬이 writing-plans의 산출물을 전제해도 이 결합에서는 위 파일들을 입력으로 사용한다.
- `### Task N:`을 찾는 보조 파서에 `- [ ] T001 ...` 형식을 그대로 넘기지 않는다. 필요하면 `.superpowers/`에
  원본 경로와 태스크 ID를 연결한 임시 실행 자료를 만든다. 정본에서 다시 만들 수 있어야 하며 별도 계획을 작성하지 않는다.
- 보조 도구의 형식을 맞출 수 없으면 태스크를 직접 읽고 같은 검증·리뷰 절차를 실행한다. 실행 성공을 꾸며내지 않는다.
  완료 상태는 `tasks.md`, 명령·리뷰·결정 근거는 `verification.md`로 되돌려 기록한다.

## 1. 격리 환경을 준비한다

`using-git-worktrees`를 로드한다. 이미 도구가 만든 격리 작업 공간이 있으면 재사용하고, 그렇지 않으면 지원하는 worktree 기능을 사용한다.
수동 생성 시 `.worktrees/`가 Git에서 무시되는지 먼저 확인한다. 구현 코드를 수정하기 전에 격리를 마친다.

- `master`와 detached HEAD에서는 구현하지 않는다. 작업 브랜치를 확인한다.
- 문서 작업을 다른 worktree로 옮길 때는 관련 명세·계획·태스크를 먼저 커밋한다. 미커밋 파일은 새 worktree에 따라오지 않는다.
- 같은 브랜치를 두 worktree에 체크아웃하지 않는다. 필요한 경우 현재 작업 커밋에서 별도 구현 브랜치를 만들고 이후 실행을 그곳에서 이어간다.
- 새 worktree에서 같은 기능 경로를 선택한다. `.specify/feature.json`은 로컬 상태이므로 자동 복사를 기대하지 않는다.
- 의존성은 프로젝트가 정한 도구로 설치한다. Python은 uv를 사용한다. 외부 스킬의 pip·poetry 예시는 그대로 실행하지 않는다.
- 기준선 검사를 실행한다. 실패하면 변경 전후를 구분해 기록한다. 사용자의 작업을 자동으로 stash·reset하지 않는다.
- 환경 제약이나 사용자의 선택으로 worktree를 못 쓰면 작업 브랜치에서 진행하고 격리 미실행과 이유를 기록한다.

## 2. 태스크와 TDD를 실행한다

서브에이전트를 지원하고 위임이 허용되면 `subagent-driven-development`를 로드한다.
미지원 환경이거나 사용자가 순차 실행을 선택하면 `executing-plans`를 로드하고 같은 태스크를 현재 세션에서 처리한다.

태스크 ID·입력·변경 파일·의존성·검증 방법을 확인한다. 위임할 때도 이 내용을 전달한다.
독립 태스크만 병렬로 실행한다. 같은 파일의 편집이나 선행 과제의 결과가 필요한 작업은 순차로 진행한다.
태스크가 너무 크거나 모호하면 spec-kit의 plan·tasks를 보완한다. 실행용 메모에서 요구사항을 임의로 바꾸지 않는다.

`test-driven-development`로 동작 변경마다 RED → 실패 확인 → GREEN → REFACTOR를 실행한다.
실패를 보지 않은 테스트를 구현 전 증거로 쓰지 않는다. 문서·번역·단순 설정에는 관련 검사만 실행한다.
예상 밖의 실패에는 `systematic-debugging`으로 재현 → 원인 가설 → 최소 확인 → 수정을 진행한다.
각 태스크는 검증 후에만 완료로 표시한다.

## 3. 리뷰를 요청하고 반영한다

`requesting-code-review`로 명세 준수와 코드 품질을 검토한다. 검토자에게 spec·plan·태스크 ID·변경 diff·테스트 증거를 전달한다.
`subagent-driven-development`는 태스크별 리뷰와 최종 리뷰를, `executing-plans`는 최종 변경 전체 리뷰를 포함한다.
서브에이전트가 없으면 같은 기준으로 순차 diff 검토를 수행한다. 독립 리뷰를 하지 못한 사실을 기록한다.

`receiving-code-review`로 지적을 재현·확인하고 반영한다. 타당하지 않은 지적은 코드·테스트 근거로 설명한다.
Critical·Important 문제는 해결하고 다시 검사한다. 미해결 중요 문제를 남긴 채 완료나 병합으로 넘어가지 않는다.

## 4. 검증하고 명세와 비교한다

`verification-before-completion`을 로드하고 최신 코드의 품질 게이트, quickstart 종단 검증, SC-###별 실제 결과를 남긴다.
실행하지 못한 검사는 미검증으로 기록한다. 기준선 대비 새 실패가 없는지 확인한다.

`speckit-converge`로 명세와 구현의 차이를 평가한다. 남은 과제는 `tasks.md`에 추가하고 같은 실행·리뷰·검증 절차로 돌아간다.
실행 스킬이 바로 브랜치 마무리를 지시하더라도 이 비교를 먼저 한다. 완료 체크 표시만으로 Converged를 추정하지 않는다.

## 5. 브랜치를 마무리한다

검증과 converge를 마친 뒤 `finishing-a-development-branch`를 로드한다.
현재 권한 범위에 따라 병합·PR·현 상태 유지를 진행한다. 병합은 `--ff-only` 또는 rebase merge로 하며 원본 스킬의 일반 merge 예시보다 이 규칙을 우선한다.
병합 결과도 검사한다. PR 후속 작업이 남으면 worktree를 유지한다.
삭제 전에 명세·리뷰·검증 증거를 공유 가능한 위치에 남긴다. 미커밋 작업이 있는 worktree를 강제로 삭제하지 않는다.

## 스킬이 없으면 구분해서 기록한다

설치되지 않은 스킬은 위의 동등 절차를 직접 수행하고 미설치·대체 실행 사실을 `verification.md`에 적는다.
서브에이전트를 호출하지 않았는데 호출했다고 쓰거나, 자체 diff 검토를 독립 리뷰로 쓰지 않는다.

## 이 프로젝트의 검증 수단

- **도구**: Node.js는 `.nvmrc`의 판, 패키지 관리자는 npm이다. 새 worktree에서는 `npm ci`를 실행한다. 종단 테스트를 실행하려면 `npm --prefix e2e ci`도 실행한다.
- **기준선**: 도입 시점(`79e97729`, 2026-12-31)에 아래 품질 게이트가 모두 종료 코드 0으로 끝났다. 단위 테스트는 86개 스위트 2091건이 통과했다.
  종단 테스트(`npm run e2e`)는 도입 시점에 실행하지 않았으므로 미측정이다. 종단 테스트가 처음 필요한 기능에서 시작 커밋의 결과를 먼저 기록한다.
- **품질 게이트**: 코드를 바꾼 작업은 모두 실행한다. CI(`.github/actions/test`)가 같은 명령을 실행한다.

  ```bash
  npm run check                 # lint:js-quiet, check-build-config, check-types, test:unit을 함께 실행한다
  npm run i18n-extract:check    # i18n/en.json이 코드와 맞는지 확인한다. 어긋나면 en.json을 다시 쓰므로 diff를 확인한다
  npm run i18n-check            # 모든 카탈로그의 JSON·ICU 형식
  npm run test:i18n-scripts     # scripts/의 node:test
  npm run test:ci-utils         # e2e/utils, e2e/helpers의 node:test
  ```

- **영역별 검사**:

  | 변경 영역 | 추가로 실행할 검사 |
  |---|---|
  | `src/main/`, `src/app/`, `src/common/` | 고친 모듈 옆의 `*.test.js`·`*.test.ts`를 `npm run test:unit -- <경로>`로 먼저 실행한다 |
  | `src/renderer/` | 품질 게이트 뒤 `npm run watch`로 앱을 띄워 해당 화면과 상호작용을 확인한다 |
  | 창·탭·서버 뷰·IPC 흐름 | `npm run build-test` 뒤 `e2e/`에서 관련 spec을 실행한다. 명령과 필요한 서버 환경 변수는 `e2e/AGENTS.md`를 따른다 |
  | `electron-builder.ts`, `scripts/`, 네이티브 모듈 | 해당 OS에서 `npm run package:<플랫폼>` 빌드를 확인한다 |
  | 명세·운영 문서·워크플로 파일 | `node .specify/scripts/check-workflow-wiring.mjs` |

- **실패 비교**: 실패하는 검사가 있으면 시작 커밋과 변경 뒤에 같은 명령의 출력을 저장하고, 실패한 테스트 이름이나 `파일 + 규칙` 단위의 lint 오류를 비교해서 새 실패가 0개인지 확인한다.
- **한계**: 서버가 필요한 종단 테스트, 다른 OS의 빌드, 서명·공증·스토어 배포는 로컬에서 재현하지 못할 수 있다. 실행하지 못한 검사는 미검증으로 적는다.

기록에는 명령, 검사 대상 커밋이나 작업 트리, 종료 코드, 결과, 한계를 포함한다.
개인 절대 경로·비밀값·대화 전문 대신 재현에 필요한 상대 경로와 요약을 남긴다.

<!-- spec-workflow v1.5.0 -->
