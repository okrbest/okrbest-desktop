# 001. 도입 과제

표준 문서 03(기본 모듈)의 단계와 04(원본 동기화 모듈)의 절을 순서대로 실행한다. 표시는 [verification.md](verification.md)의 증거에 대응한다.

## 준비

- [x] T001 도구 판을 확인한다: Git, Node.js, uv, specify CLI 1.4.5, 세 앱의 Superpowers 플러그인
- [x] T002 `master`가 깨끗한지 확인하고 `001-adopt-workflow` 브랜치와 도입 상태 파일을 만든다 (03의 1단계)
- [x] T003 `npm ci`로 의존성을 lock 파일에 맞추고, 기준 커밋에서 품질 게이트의 기준선을 측정한다

## 기본 모듈

- [x] T004 `.specify/workflow.env`를 프로필 값으로 채우고 Node와 bash가 같은 값을 읽는지 확인한다 (2단계)
- [x] T005 임시 디렉터리에서 preset을 렌더링하고 세 통합의 스캐폴딩을 만든다 (3단계)
- [x] T006 스캐폴딩과 `speckit-*` 스킬을 저장소로 가져온다 (4단계)
- [x] T007 검사 스크립트와 테스트를 복사한다 (5단계)
- [x] T008 constitution, 구현 규율, 운영 문서, CI 파일, 문맥 블록을 렌더링한다 (6단계)
- [x] T009 `AGENTS.md`에 블록을 넣고 `CLAUDE.md`에 `@AGENTS.md`를 넣는다. agent-context가 `AGENTS.md`를 관리하게 한다 (7단계)
- [x] T010 `.gitignore`에 무시 규칙을 더하고, 스킬이 추적되는지와 커밋 훅·포매터가 관리 파일을 고치지 않는지 확인한다 (8단계)
- [x] T011 PROJECT 표지를 이 저장소에서 확인한 값으로 채운다 (9단계)
- [x] T012 도입 명세를 쓰고 문맥 파일에 현재 plan을 연결한다 (10단계)
- [x] T013 임시 디렉터리를 지운다 (11단계)

## 원본 동기화 모듈

- [x] T014 원격과 mirror의 상태를 확인하고 시작 상태를 판정한다 (04의 1~2절)
- [x] T015 동기화 도구와 테스트를 복사하고, 원본 정책과 `speckit-sync`를 렌더링해 세 통합에 같은 사본을 둔다 (3절)
- [x] T016 운영 문서의 "수정한 원본 소유 파일" 표를 채운다 (3절)
- [x] T017 `upstream-sync.sh update`와 `status`로 첫 목록을 만들고 `pending`을 확인한다 (4절)
- [x] T018 동기화 테스트를 실행하고 ledger가 추적 대상인지 확인한다 (5절)

## 검증 과제

- [x] T019 `upgrade-integrations.sh`로 모든 통합에 preset을 합성하고 구성 검사를 통과시킨다 (03의 12단계)
- [x] T020 표준 테스트 5종, `specify integration status --json`, `specify workflow resolve speckit`을 실행한다
- [x] T021 도입 뒤 프로젝트 품질 게이트를 다시 실행하고 기준선과 비교한다
- [x] T022 `check-agent-setup.mjs`로 앱별 설치 상태를 확인한다
- [x] T023 결과를 `verification.md`에 기록한다

## 남은 과제

- [x] T024 Claude Code와 Codex의 새 세션에서 스킬 목록을 확인하고 결과를 `verification.md`에 기록한다 (표준 문서 12의 3절)
- [ ] T024a Cursor의 새 Agent 대화에서 같은 문장으로 스킬 목록을 확인하고 `verification.md`의 표를 채운다
- [ ] T025 프로젝트 담당자가 constitution의 원칙 VIII~XI를 검토하고 `speckit-constitution`으로 확정한다
- [ ] T026 변경을 커밋하고, 확인을 받은 뒤 `master`에 `git merge --ff-only`로 반영한다. 반영 뒤 도입 상태 파일을 지운다 (03의 13단계)
- [ ] T027 첫 기능 작업에서 표준 문서 11의 동작 확인(핸드오프, 실패 테스트 우선, converge)을 실행한다
