# Quickstart: O'talk 서명과 배포의 검증 절차

**Date**: 2027-01-01 | **Spec**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md)

이 문서는 구현이 끝났는지 확인하는 절차다. 세 층으로 나뉜다(research R16). 1~2절은 준비물 없이 저장소에서 실행한다. 3절은 담당자가 저장소 설정을 마친 뒤에 실행한다.
4절 이후는 저장소 밖의 준비물과 각 운영체제의 컴퓨터가 필요하다. 실행하지 못한 절은 `verification.md`에 미검증으로 적는다.
9절(종단 테스트)은 OKR Best가 운영하는 시험 인프라가 있어야 한다. 그 준비는 릴리스보다 늦을 수 있고, 4~8절과 10절은 9절을 기다리지 않는다.

명령은 저장소의 루트에서 실행한다. 구조와 이름은 [contracts/](contracts/)와 [data-model.md](data-model.md)를 본다.

## 준비

```bash
nvm use
npm ci
```

## 1. 품질 게이트 (준비물 없음)

```bash
npm run check
npm run i18n-extract:check
npm run i18n-check
npm run test:i18n-scripts
npm run test:ci-utils
node .specify/scripts/check-workflow-wiring.mjs
node .specify/scripts/tests/workflow-env.test.mjs
node .specify/scripts/tests/upstream-sync.test.mjs
node brand/tools/sync-brand-values.mjs --check
```

기대: 모두 종료 코드 0. 기준선(`bfa39833`: Jest 116개 묶음, 2550개 테스트)보다 묶음과 테스트가 늘고 새 실패가 없다(SC-010).

## 2. 이 기능의 테스트 (준비물 없음)

```bash
npx jest brand/src/audit/automation.test.ts
npx jest brand/src/packaging
npx jest brand/src/ci
npx jest brand/src/contracts/updateFeed.test.ts brand/src/contracts/urls.test.ts brand/src/contracts/helpMenu.test.ts
```

| 확인하는 것 | 기대 | 대응 |
|---|---|---|
| 자동화 점검 | 워크플로 28개가 모두 목록에 있고, 동작과 고쳐서 동작인 파일에 금지하는 값이 0건이다. 대기인 파일은 준비물과 준비된 뒤의 상태가 적혀 있다 | FR-020, FR-026, FR-031, SC-011 |
| 자동화 점검의 실패 경로 | 시험용으로 만든 워크플로 글자에 `releases.mattermost.com`이나 Mattermost의 올리기 액션, 목록에 없는 파일을 넣으면 그 파일과 줄을 지목하며 실패한다. 결과 수집 서비스의 주소가 비어 있는데 종단 테스트의 상태를 동작으로 바꿔도 실패한다 | US5의 5번 |
| 서명 절 | 서명 환경 변수가 있으면 브랜드 정의의 값이 들어가고, Mattermost의 서명 값은 어느 경우에도 없다 | FR-001, FR-025 |
| 서명 점검 | "서명 필요" 워크플로에서 값이 없으면 없는 항목의 이름을 돌려준다. 그 밖의 워크플로와 로컬에서는 통과한다 | FR-004, FR-021 |
| 권한 파일의 변환 | 결과에 원본의 팀 식별자와 `Mattermost`가 0건이다 | FR-017, SC-007 |
| 안내문과 알림 글 | 링크가 배포 구조의 계약과 같고 Mattermost의 주소가 0건이다. 이전 태그가 없어도 실패하지 않는다 | FR-010 |
| 사전 점검 | 태그와 버전이 다르거나, 커밋이 릴리스 브랜치에 없거나, 비밀 값의 이름이 빠지면 이유를 알리며 실패한다 | FR-007, FR-024 |
| 업데이트 주소 | 알림이 켜져 있고, 기준 주소가 OKR Best의 주소이며, 설치 파일의 주소가 계약과 같다 | FR-013~FR-016 |
| 저장소 이름과 아이콘 | `pr-test-analysis.yml`·`pr-test-analysis-override.yml`·`compatibility-matrix-testing.yml`에 `mattermost/desktop`이 대상으로 남아 있지 않고, 종단 테스트 알림의 아이콘이 브랜드 정의의 값과 같다 | FR-030, FR-032 |

`e2e/utils/`의 파일을 고친 뒤에는 `npm run test:ci-utils`가 통과하는지 본다. 이 명령은 `npm run check`에 들어 있지 않다.

로컬의 패키징이 지금과 같이 동작하는지도 확인한다.

```bash
npm run package:linux-tar
```

기대: 서명 값 없이 종료 코드 0. `release/<버전>/otalk-desktop-<버전>-linux-x64.tar.gz`가 있다(FR-003, FR-021).

## 3. 저장소 설정의 점검 (담당자의 설정 뒤)

```bash
node brand/src/ci/checkRepoSettings.js
```

기대: [contracts/repository-settings.md](contracts/repository-settings.md)의 항목마다 "맞음"이나 "없음"을 출력한다. 릴리스에 필수인 항목이 모두 "맞음"이면 4절로 간다.
출력에 비밀 값이 없어야 한다. 이 출력이 준비물 점검표다(FR-024, FR-031).

PR을 하나 열어서 검사가 비밀 값 없이 통과하는지 확인한다(FR-021, US5의 3번).

## 4. 시험판 릴리스 (준비물 전부)

1. `master`에서 `release-<주>.<부>` 브랜치를 만들어 올린다.
2. `run-release-script.yml`을 `start`로 실행한다(토큰이 없으면 로컬에서 `scripts/release.sh start`를 실행하고 브랜치와 태그를 올린다).
3. 실행 목록에서 `release`와 `release-mas`가 시작되고 사전 점검을 통과하는지 확인한다. 태그를 올린 시각을 적는다(US1의 1번).
4. 실행이 끝나면 아래를 확인한다.

| 확인하는 것 | 방법 | 대응 |
|---|---|---|
| 대상 산출물이 빠짐없이 있다 | 배포 저장소의 버전 폴더와 초안 릴리스의 파일 목록을 [contracts/distribution-layout.md](contracts/distribution-layout.md)의 표와 비교한다 | FR-005, FR-006, SC-004 |
| 주소가 열린다 | 안내문의 링크마다 `curl -sI <주소>`가 200이다 | SC-004 |
| 초안 릴리스가 시험판으로 표시되어 있다 | `gh release view v<버전> --json isDraft,isPrerelease` | FR-006 |
| 걸린 시간 | 태그를 올린 때부터 초안 릴리스까지 60분 안이다 | SC-003 |
| 알림 | O'talk의 릴리스 채널에 시작과 끝의 글이 있고 보낸 이가 O'talk의 이름이다 | FR-030 |
| Mattermost의 주소 | 실행 기록과 안내문에서 `mattermost.com`을 찾아 0건이다 | SC-006 |

실패 경로도 한 번씩 확인한다.

| 상황 | 기대 | 대응 |
|---|---|---|
| 태그를 만들 권한이 없는 계정으로 `v*` 태그를 올린다 | 저장소가 거부하고 실행이 시작되지 않는다 | FR-007, SC-008, US1의 2번 |
| 태그의 이름과 `package.json`의 버전이 다르다 | 사전 점검에서 멈추고 만들어지거나 올라간 파일이 0개다 | 명세의 Edge Cases |
| 같은 태그의 실행을 다시 돌린다 | 사전 점검이 "이미 게시된 버전"이라며 멈춘다 | 명세의 Edge Cases |
| 릴리스 브랜치에 없는 커밋에 `v*` 태그를 올린다(이 기능이 반영된 뒤의 커밋이어야 한다. 그보다 앞선 커밋과 원본의 태그는 사전 점검이 없어서 이 확인의 대상이 아니다) | 사전 점검에서 멈춘다 | 명세의 Edge Cases |

## 5. 서명의 확인 (각 운영체제의 컴퓨터)

배포 주소에서 받은 파일로 확인한다. O'talk을 설치한 적 없는 컴퓨터를 쓴다.

**Windows** (x64와 arm64의 `msi`, 설치된 `Otalk.exe`)

```powershell
Get-AuthenticodeSignature .\otalk-desktop-<버전>-win-x64.msi | Format-List Status, SignerCertificate, TimeStamperCertificate
```

기대: `Status`가 `Valid`이고 서명자의 주체가 OKR Best의 확인된 회사 이름이며 시각 증명이 있다(FR-001, SC-001).
설치할 때 게시자가 OKR Best로 보인다(US2의 1번). 평판 경고가 뜨면 그 사실을 적는다(명세의 Edge Cases).

**macOS** (x64와 arm64의 Mac, `dmg`)

```bash
spctl --assess --type open --context context:primary-signature -v otalk-desktop-<버전>-mac-arm64.dmg
codesign --verify --deep --strict --verbose=2 /Applications/Otalk.app
spctl --assess --type execute -v /Applications/Otalk.app
xcrun stapler validate /Applications/Otalk.app
```

기대: 모두 통과하고 출처가 "Notarized Developer ID"다. 받은 앱이 격리 속성을 지우지 않고 열린다(FR-002, SC-002, US2의 2번).

**Linux**: 패키지를 설치해서 실행한다. 내용이 단계 1의 패키지와 같다(FR-003). 단계 1에서 남은 `dmg`와 `flatpak`의 확인도 이 산출물로 하고 단계 1의 검증 기록에 적는다.

## 6. 업데이트 알림 (시험판 두 개)

1. 첫 시험판을 세 운영체제에 설치한다.
2. 두 번째 시험판을 낸다(`run-release-script.yml`의 `rc`). 초안 릴리스를 게시한다. 이때까지 알림이 뜨지 않아야 한다(US3의 6번).
3. `update-latest-version.yml`을 `master`에서 실행하고 입력값으로 릴리스 브랜치를 준다. `curl -s https://releases.okrbest.com/desktop/rc.txt`가 두 번째 버전이다.
4. 한 시간 안에 첫 시험판의 앱이 알림을 보인다. 메뉴의 업데이트 확인으로 바로 볼 수도 있다(SC-005).

| 확인하는 것 | 기대 | 대응 |
|---|---|---|
| Windows와 macOS의 내려받기 | 그 컴퓨터의 아키텍처에 맞는 `msi`와 `dmg`의 주소가 열린다 | FR-014, US3의 2번 |
| Linux의 안내 | 설치 안내 주소와 이 저장소의 릴리스 페이지가 열린다 | FR-014, US3의 3번 |
| 최신 버전의 앱 | 메뉴에서 확인하면 최신 버전이라는 안내를 본다 | US3의 4번 |
| 정식판 사용자 | `latest.txt`가 없거나 그대로면 알림이 없다 | FR-015, US3의 5번 |
| 알림과 내려받기 목록의 문구 | 제품 이름이 O'talk으로 보인다. 이 문구들은 앱 이름을 넣는 자리표시자를 쓴다 | 단계 1의 문구 요구사항 |
| 요청한 주소 | 앱의 로그와 네트워크 기록에 `mattermost.com`이 0건이다 | FR-016, SC-006 |

## 7. Mac App Store (스토어의 준비물)

1. 시험판 태그의 `release-mas` 실행이 끝났는지 확인한다.
2. App Store Connect에서 빌드가 처리 완료 상태인지 확인한다(FR-018, SC-007).
3. 시험 배포로 설치해서 실행하고 서버에 접속한다(US4의 4번).

```bash
codesign -d --entitlements :- /Applications/Otalk.app | grep -c UQ8HT4Q2XM
```

기대: 0이다. 권한의 팀과 앱 식별자가 OKR Best의 것이다(FR-017, US4의 2번). 업데이트 확인은 스토어의 O'talk 페이지를 연다(FR-019).
같은 Mac에 직접 배포용 앱이 있을 때 두 앱이 사용자 데이터를 어떻게 다루는지 적는다(명세의 Edge Cases).

## 8. 나이틀리 (나이틀리의 준비물)

1. `nightly-builds.yaml`을 켜고 손으로 한 번 실행한다. 실행이 시작되고, 호출되는 워크플로가 필요한 권한을 받는다(research R11).
2. 배포 저장소에 나이틀리의 버전 폴더와 `nightly.txt`가 있고, `latest.txt`와 `rc.txt`는 그대로다(FR-028).
3. 시험용 저장소에 Windows와 macOS의 파일이 있다.
4. O'talk의 나이틀리 채널에 링크가 오고 링크의 주소가 `releases.okrbest.com`이다(FR-030).
5. 다음 날 예약 실행이 도는지 확인한다(US5의 1번).

## 9. 종단 테스트와 호환성 시험 (OKR Best의 시험 인프라)

준비는 [종단 테스트 인프라 준비 안내](../../spec-docs/otalk-e2e-infra-setup.md)를 따른다. 아래의 순서는 그 문서의 두 단계와 같다.

**연결의 확인(값만 있으면 된다)**

1. 담당자가 알려 준 결과 수집 서비스의 주소와 복제한 올리기 액션의 커밋을 넣은 변경이 반영되어 있다. 자동화 점검이 통과한다(2절).
2. 종단 테스트의 워크플로와 보조 스크립트에 `test-io.test.mattermost.com`과 `mattermost/mattermost-test-system-io`가 0건이다(FR-020).

**1단계: 결과 수집 서비스와 손으로 시작한 실행**

3. 결과 수집 서비스의 `/health`가 열리고, 이 저장소의 실행이 올린 결과만 받는다. 다른 저장소의 토큰은 거부된다.
4. 이미 있는 시험 서버의 주소를 넣어 `e2e-functional.yml`을 작업 브랜치에서 손으로 실행한다. 봇이 넘기는 것과 같은 입력값을 쓴다.
5. 테스트가 그 서버를 상대로 돌고, 결과가 OKR Best의 결과 수집 서비스에 올라가며, 보고서에 따라 커밋 상태 `e2e/<운영체제>`가 정해진다(FR-029).
6. 실패가 있으면 분류가 돌고, 요약이 O'talk의 채널에 온다. 알림의 이름과 아이콘이 Mattermost의 것이 아니다(FR-030, US5의 7번).
7. 실행 기록에 Mattermost의 주소로 간 요청이 없다(SC-009).

**2단계: 봇이 시작한 실행**

8. 이 저장소의 브랜치에서 PR을 열면 `E2E/Run` 라벨이 붙고, 봇이 시험 서버 세 대를 만들어 `e2e-functional.yml`을 호출한다. 서버의 이미지가 O'talk 서버의 것이다(US5의 6번).
9. PR을 닫으면 그 PR의 시험 서버가 지워진다.
10. 다른 계정의 포크에서 온 PR에는 서버가 만들어지지 않는다(SC-008).
11. `master`에 반영하면 같은 절차가 `master`용으로 돌고, 결과가 `master`의 채널에 온다.
12. 시험판 태그를 올리면 호환성 시험이 돌고, 커밋 상태가 이 저장소에 쓰인다. 결과가 호환성 시험의 채널에 온다.
13. `E2E/Override` 라벨을 붙이면 종단 테스트의 상태가 통과로 바뀐다(명세의 Edge Cases).
14. 실패한 테스트를 서버의 차이와 앱의 문제로 나눠 `verification.md`에 적는다(명세의 Edge Cases).

준비가 끝나기 전에는 종단 테스트의 워크플로가 꺼져 있고 새 실행이 없는지만 확인한다(FR-031, US5의 8번).

## 10. 보조 자동화 (계정과 키)

| 확인하는 것 | 방법 | 대응 |
|---|---|---|
| 취약점 검사 | 릴리스를 게시하면 `snyk-sbom.yml`이 돌고, 그 릴리스에 `sbom-<저장소 이름>-<태그>.json`이 붙는다. 손으로는 `gh workflow run snyk-sbom.yml -f tag_name=<태그>`로 실행한다 | FR-032, US5의 9번 |
| PR의 테스트 분석 | 이 저장소의 브랜치에서 PR을 열면 분석이 돌고 커밋 상태 `Tests/analysis`가 생긴다. 변수 `PR_TEST_ANALYSIS_DRY_RUN`이 `true`이면 결과가 실행 요약에만 있고 상태는 성공이다 | FR-032, US5의 9번 |
| 분석의 재정의 | 분석이 실패로 판정한 PR에 `/test-analysis-override <이유>` 댓글을 달면 상태가 바뀐다 | FR-032 |
| 문서 영향 검토 | PR을 열면 O'talk의 문서 저장소를 받아 검토하고 댓글을 남긴다. 실행 기록에 `mattermost/docs`를 받아 온 흔적이 없다 | FR-020, FR-032 |
| 키가 없을 때 | 다른 계정의 포크에서 온 PR에서는 분석과 검토가 실패 없이 건너뛴다 | FR-031, SC-008 |

준비가 끝나기 전에는 네 워크플로가 꺼져 있고 새 실행이 없는지만 확인한다.

## 11. 외부 PR과 Mattermost의 인프라

| 확인하는 것 | 방법 | 대응 |
|---|---|---|
| 외부 PR에 비밀 값이 가지 않는다 | 다른 계정의 포크에서 PR을 열고, 비밀 값의 길이를 출력하는 시험용 단계로 모두 0인지 확인한다. 확인한 뒤 PR을 닫는다 | FR-022, SC-008 |
| 작업 브랜치에서 배포 저장소의 권한을 받지 못한다 | 작업 브랜치에서 역할을 받으려는 시험용 작업이 AWS에서 거부된다. 확인한 뒤 시험용 브랜치를 지운다 | FR-007, SC-008 |
| 쓰기 권한의 범위 | 저장소의 쓰기 권한자 목록과 봇의 서버를 관리하는 사람이 유지보수자용 문서에 적힌 범위와 같다 | FR-033 |
| 꺼 둔 워크플로가 돌지 않는다 | `gh run list`에 대기인 워크플로의 새 실행이 없다 | FR-020, FR-031 |
| 30일 동안 Mattermost의 인프라에 닿지 않는다 | 실행 기록에서 금지하는 값을 찾는다. 0건이다 | SC-009 |
| 원본을 받았을 때 점검이 알려 준다 | 다음 원본 동기화에서 자동화 점검의 결과를 적는다. 올리기 액션의 `uses:` 줄이 충돌하면 복제본을 같은 판으로 맞춘다 | FR-026, US5의 5번 |

## SC 대응

| SC | 확인하는 절 | 준비물 없이 확인할 수 있는가 |
|---|---|---|
| SC-001 | 5 | 아니다 |
| SC-002 | 5 | 아니다 |
| SC-003 | 4 | 아니다 |
| SC-004 | 4 | 아니다 |
| SC-005 | 6 | 아니다. 주소의 계약은 2절에서 확인한다 |
| SC-006 | 2, 4, 6 | 일부(안내문과 설정은 2절에서) |
| SC-007 | 2, 7 | 일부(권한 파일의 변환은 2절에서) |
| SC-008 | 4, 9, 11 | 아니다 |
| SC-009 | 9, 11 | 아니다(30일의 기록이 필요하다) |
| SC-010 | 1 | 그렇다 |
| SC-011 | 2, 3, 8, 9, 10 | 일부(목록과 점검은 2절에서) |
