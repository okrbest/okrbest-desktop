# 001. 검증 기록

- 대상: 브랜치 `001-adopt-workflow`, 기준 커밋 `79e97729`, 커밋하지 않은 작업 트리
- 실행일: 2026-12-31
- 실행 환경: WSL2(Linux), Node.js 24.16.0, npm, Git 2.54.0, uv 0.13.13

## 도구와 판

| 항목 | 판 |
|---|---|
| specify CLI | 1.4.5 (스캐폴딩 1.4.5) |
| 표준 | spec-workflow v1.5.0 |
| Claude Code | 2.1.352, Superpowers `superpowers@claude-plugins-official` 7.0.2 |
| Codex | codex-cli 0.178.0, Superpowers `superpowers@openai-curated-remote` 7.1.0 |
| Cursor | 3.36.4, Superpowers 플러그인 파일 7.0.2(켜져 있는지는 스크립트로 판정하지 못한다) |

## 기준선 (도입 전)

도입을 시작할 때 설치된 의존성이 lock 파일과 달랐다(Electron 41.2.0, lock은 45.8.0. 버전 불일치 16개, 미설치 128개).
`npm ci`(종료 코드 0)로 맞춘 뒤, `.specify/workflow.env`만 더한 상태의 기준 커밋에서 다음을 실행했다.

| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `npm run lint:js-quiet` | 0 | 오류 없음 |
| `npm run check-types` | 0 | |
| `npm run check-build-config` | 0 | |
| `npm run test:unit` | 0 | 86개 스위트, 2091건 통과 |
| `npm run i18n-extract:check` | 0 | `i18n/en.json` 변화 없음 |
| `npm run i18n-check` | 0 | 카탈로그 29개 통과 |
| `npm run test:i18n-scripts` | 0 | 9건 통과 |
| `npm run test:ci-utils` | 0 | 228건 통과 |

종단 테스트(`npm run e2e`)는 실행하지 않았다. 미측정이다.

## 성공 기준별 결과

### SC-001 구성 검사

```text
$ bash .specify/scripts/bash/upgrade-integrations.sh     # 종료 코드 0
Workflow wiring OK: 3 integrations × 11 skills (fork); manifests, presets, rules, ignore rules and portable paths checked.
```

명세 파일을 모두 쓴 뒤 `node .specify/scripts/check-workflow-wiring.mjs`를 다시 실행했고 같은 줄을 출력했다(종료 코드 0).

### SC-002 표준 테스트

| 테스트 | 종료 코드 | 결과 |
|---|---|---|
| `node .specify/scripts/tests/workflow-env.test.mjs` | 0 | 6건 통과 |
| `node .specify/scripts/tests/workflow-wiring.test.mjs` | 0 | 42건 통과 |
| `node .specify/scripts/tests/upgrade-integrations.test.mjs` | 0 | 11건 통과 |
| `node .specify/scripts/tests/agent-setup.test.mjs` | 0 | 11건 통과 |
| `node .specify/scripts/tests/upstream-sync.test.mjs` | 0 | 34건 통과 |

테스트를 실행한 뒤 작업 트리에 도입 파일 외의 변화가 없음을 `git status --porcelain`으로 확인했다.

### SC-003 CLI 상태

- `specify integration status --json`: `status` ok, `missing_managed_files` 0, `modified_managed_files` 0, `invalid_manifest_paths` 0, `unchecked_manifests` 0.
  manifest를 검사한 통합은 `claude`, `codex`, `cursor-agent`, `speckit`이다.
- `specify workflow resolve speckit`: 단계가 specify → review-spec → plan → review-plan → tasks → implement → converge 순서이고,
  converge의 출처는 `project:project-converge`다.

### SC-004 원본 동기화

```text
$ bash .specify/scripts/bash/upstream-sync.sh update     # 종료 코드 0
updated: spec-docs/upstream/upstream-unmerged-commits.md (pending 0)
$ bash .specify/scripts/bash/upstream-sync.sh status
base: 001-adopt-workflow (79e97729)
pending: 0
last processed: 79e97729 MM-73108: Update client certificate selection handling (#4167)
excluded: 0, spec: 0, baseline: 0
```

- `git log --oneline HEAD..upstream/master`의 개수는 0이고 `pending`과 같다.
- `git cherry -v HEAD upstream/master`에 `-` 줄이 없다. 시작 상태는 표준 04의 A이고 기준선을 기록하지 않았다.
- `git check-ignore`로 ledger가 추적 대상임을 확인했다(`ledger is tracked`).
- `update`가 원본을 fetch하면서 `upstream`의 원격 추적 브랜치와 태그 참조가 갱신되었다. 로컬 브랜치와 mirror의 위치는 바뀌지 않았다.

### SC-005 프로젝트 품질 게이트 (도입 뒤)

도입 파일을 모두 넣은 작업 트리에서 기준선과 같은 8개 명령을 다시 실행했다. 모두 종료 코드 0이고, 단위 테스트는 86개 스위트 2091건이 통과했다.
기준선 대비 새 실패는 0개다. `i18n/en.json`은 바뀌지 않았다.

### SC-006 앱별 스킬 확인

`node .specify/scripts/check-agent-setup.mjs`의 출력(종료 코드 0):

```text
specify       cli          ok     1.4.5 (scaffold 1.4.5)
claude        spec-kit     ok     11/11 skills in .claude/skills
claude        superpowers  ok     superpowers@claude-plugins-official 7.0.2
codex         spec-kit     ok     11/11 skills in .agents/skills
codex         superpowers  ok     superpowers@openai-curated-remote 7.1.0
cursor-agent  spec-kit     ok     11/11 skills in .cursor/skills
cursor-agent  superpowers  check  plugin files found (7.0.2); confirm it is enabled in a new Agent chat
```

새 세션 확인(표준 문서 12의 3절 문장)의 결과:

| 앱 | 명령 | FOUND | MISSING | SPECKIT |
|---|---|---|---|---|
| Claude Code | `claude -p "$PROBE" < /dev/null` | Superpowers 스킬 10개 | 없음 | 11개 |
| Codex | `codex exec -s read-only "$PROBE" < /dev/null` | Superpowers 스킬 10개 | 없음 | 11개 |
| Cursor | 미실행 | 미검증 | 미검증 | 미검증 |

두 앱이 찾은 `speckit-*` 스킬은 `agent-context-update`, `analyze`, `checklist`, `clarify`, `constitution`, `converge`, `implement`, `plan`, `specify`, `sync`, `tasks`다.
Cursor는 터미널에서 확인할 방법이 없다. Cursor의 새 Agent 대화에 같은 문장을 넣어 확인한 뒤 이 표를 채운다.

## 그 밖의 확인

- 무시 규칙: 세 통합의 `speckit-plan/SKILL.md`, `.specify/workflow.env`, `spec-docs/workflow.md`, `CLAUDE.md`는 무시되지 않는다.
  `.specify/feature.json`, `.worktrees/`, `.superpowers/`, `docs/superpowers/`, `.claude/settings.local.json`은 무시된다.
- ESLint: `.specify/scripts/check-workflow-wiring.mjs`를 직접 지정하면 "File ignored by default"로 건너뛴다. 점으로 시작하는 디렉터리는 lint 대상이 아니다.
- `speckit-sync` 사본: 세 통합의 `SKILL.md`가 서로 같다(`cmp`).
- 기존 지침: `AGENTS.md`는 첫 제목 아래의 워크플로 블록과 끝의 `SPECKIT` 구간이 더해졌고(`git diff --numstat` 60줄 추가, 1줄 삭제), 원본의 줄은 모두 남아 있다.
  삭제로 보이는 1줄은 원본의 마지막 줄이며, 줄 끝에 개행이 붙었을 뿐 내용은 같다. 하위 `AGENTS.md`와 `.cursor/`의 원본 파일은 건드리지 않았다.

## 한계와 미검증

- 구성 검사와 스킬 목록 확인은 규칙이 배포되고 연결되었다는 것까지만 보여 준다. 에이전트가 대화에서 요청 분류, 핸드오프, 실패 테스트 우선,
  converge를 실제로 지키는지는 확인하지 않았다(표준 문서 11). 첫 기능 작업에서 앱별로 확인한다.
- Cursor의 새 세션 확인은 실행하지 않았다.
- 종단 테스트와 다른 OS의 빌드는 실행하지 않았다. 이 도입은 제품 코드를 바꾸지 않았다.
- CI 워크플로(`.github/workflows/workflow-check.yml`)는 GitHub에서 실행해 보지 않았다. 같은 명령을 로컬에서 실행한 결과만 있다.
- 독립 리뷰를 하지 않았다. 도입을 실행한 에이전트가 구성 검사와 표준 테스트로 확인했다.
- 변경을 커밋하지 않았다. `master` 반영과 도입 상태 파일(`.git/spec-workflow-adopt.env`) 삭제가 남아 있다.
