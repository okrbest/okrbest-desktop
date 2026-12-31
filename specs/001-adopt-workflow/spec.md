# 001. spec-kit + Superpowers 결합 워크플로를 도입한다

- 작업 브랜치: `001-adopt-workflow`
- 기준 커밋: `79e97729` (`master`, 원본 `upstream/master`와 같은 커밋)
- 표준: spec-workflow v1.5.0, 포크 프로젝트 도입 절차
- 작성일: 2026-12-31

## 목적

이 저장소는 `mattermost/desktop`을 포크해서 OKRBEST Desktop으로 개발한다. 기능 작업과 원본 반영을 같은 절차로 진행하도록
spec-kit(명세·계획·태스크)과 Superpowers(구현 규율)를 결합한 워크플로를 Claude Code·Codex·Cursor에 똑같이 연결한다.

## 사용자 시나리오

1. 개발자가 세 앱 중 어느 것으로 저장소를 열어도 같은 문맥 진입점(`AGENTS.md`)에서 요청 분류와 결합 흐름을 읽는다.
2. 개발자가 새 기능을 요청하면 에이전트가 brainstorming → constitution 확인 → specify → plan → tasks → implement → converge 순서로 진행한다.
3. 개발자가 원본의 변경을 반영하려 하면 에이전트가 `speckit-sync`로 미반영 커밋을 오래된 순서로 하나씩 평가하고, 커밋마다 결정을 받는다.
4. CI가 pull request와 `master` push에서 워크플로 구성이 깨지지 않았는지 검사한다.

## 요구사항

- FR-001: `.specify/workflow.env`가 이 저장소의 값(기본 브랜치, 세 통합, 문맥 파일, 원본 원격·mirror·ledger)을 담는다.
- FR-002: `.claude/skills`, `.agents/skills`, `.cursor/skills`에 같은 `speckit-*` 스킬이 있고, 핵심 스킬마다 프로젝트 규칙이 합성되어 있다.
- FR-003: constitution, 구현 규율, 운영 문서, 원본 정책에 이 저장소에서 확인한 아키텍처·품질 게이트·기준선이 적혀 있다.
- FR-004: `AGENTS.md`가 워크플로 블록을 담고, `CLAUDE.md`가 `@AGENTS.md`로 같은 내용을 가져온다.
- FR-005: 원본 동기화 도구가 `upstream-master` mirror와 ledger를 관리하고, 세 통합의 `speckit-sync` 사본이 같다.
- FR-006: 기존 프로젝트 지침(`AGENTS.md`의 원본 내용, 하위 `AGENTS.md`, `.cursor/`의 원본 파일)을 지우거나 바꾸지 않는다.
- FR-007: 제품 코드와 기존 CI 워크플로를 바꾸지 않는다.

## 성공 기준

- SC-001: `node .specify/scripts/check-workflow-wiring.mjs`가 `Workflow wiring OK: 3 integrations × 11 skills (fork)`를 출력한다.
- SC-002: `.specify/scripts/tests/`의 표준 테스트 5종이 모두 종료 코드 0으로 끝난다.
- SC-003: `specify integration status --json`이 세 통합에서 수정·누락 0개를 보고하고, `specify workflow resolve speckit`이 implement 뒤에 converge를 보여 준다.
- SC-004: `upstream-sync.sh status`의 `pending`이 `git log --oneline HEAD..upstream/master`의 개수와 같고, ledger가 Git 추적 대상이다.
- SC-005: 프로젝트 품질 게이트가 기준 커밋의 결과와 비교해 새 실패 0개다.
- SC-006: 앱마다 새 세션에서 Superpowers 스킬 10개와 `speckit-*` 스킬 11개를 찾는다. 확인하지 못한 앱은 미검증으로 남긴다.

## 범위 밖

- 제품 이름·브랜드·서명 값을 바꾸는 작업. 이 도입 뒤에 별도 기능으로 진행한다.
- UI 디자인 스킬 모듈(표준 문서 13). 채택 여부를 정한 뒤 별도 작업으로 넣는다.
- 세 앱에서 기능 하나를 끝까지 실행하는 동작 확인(표준 문서 11). 첫 기능 작업에서 확인한다.

## 가정과 결정 대기

- 제품 이름은 `OKRBEST Desktop`으로 적었다. 문서 제목과 안내문에만 쓰이며, 제품 코드의 이름은 바꾸지 않았다.
- constitution의 원칙 VIII~XI는 저장소에서 확인한 사실로 쓴 초안이다. 프로젝트 담당자가 `speckit-constitution`으로 확정한다.
- 이전 작업 브랜치(`master-backup`)의 `CLAUDE.md`에 있던 규칙(커밋은 권고만 한다, brainstorming에서 spec-kit으로 넘어갈 때 선택을 받는다)은
  옮기지 않았다. 유지하려면 `AGENTS.md`의 프로젝트 영역에 추가한다.
