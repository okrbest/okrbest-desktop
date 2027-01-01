# O'talk 종단 테스트 인프라 준비 안내

이 문서는 종단 테스트와 호환성 시험을 원본(Mattermost)과 같은 절차로 돌리기 위해 담당자가 **저장소 밖에서** 준비할 것을 적는다.
근거는 [003-otalk-distribution의 계획](../specs/003-otalk-distribution/plan.md)과 [조사 문서](../specs/003-otalk-distribution/research.md)의 R12이고, 이름과 형식의 정본은 [저장소 밖의 설정 계약](../specs/003-otalk-distribution/contracts/repository-settings.md)이다.
릴리스에 필요한 준비는 [배포 준비 안내](otalk-distribution-setup.md)에 따로 있다.

이 문서의 사실은 2027-01-01에 Mattermost의 공개 저장소를 받아 소스에서 읽은 것이다. 읽은 커밋은 `mattermost/matterwick` `f875b50`, `mattermost/mattermost-cloud` `b7850a5`, `mattermost/mattermost-test-system-io` `acae594`다.
직접 실행해서 확인한 것은 없다. 읽은 소스에서 답을 찾지 못한 것은 "확인 필요"로 적었고, 준비하면서 확인한다.

## 먼저 알아 둘 것

- **이 준비는 서버와 클러스터를 운영하는 일이다.** [배포 준비 안내](otalk-distribution-setup.md)는 계정을 만들고 값을 등록하는 일이 대부분이지만, 이 문서는 서비스 세 가지를 세워서 계속 운영하는 일을 다룬다. AWS와 Kubernetes를 다뤄 본 사람이 맡아야 하고, 달마다 고정 비용이 든다.
- **릴리스는 이 준비를 기다리지 않는다.** 종단 테스트가 없어도 릴리스, 업데이트 알림, 나이틀리는 동작한다. 이 준비가 끝날 때까지 종단 테스트의 워크플로는 GitHub에서 꺼 둔다.
- **두 단계로 나눠서 확인할 수 있다.** 1단계는 결과 수집 서비스만 세우고 이미 있는 시험 서버로 워크플로를 손으로 실행한다. 2단계는 서버를 만드는 체계와 봇을 세워서 원본과 같이 자동으로 돌린다.
- **비밀 값은 알려 주지 않는다.** 토큰, 암호, 키는 서비스의 설정과 GitHub의 비밀 값에 직접 넣는다. 알려 줄 것은 [마지막 절](#알려-줄-값)의 공개 값뿐이다.
- **복제본 두 개를 유지하게 된다.** 결과 수집 서비스의 저장소와 봇은 Mattermost의 것을 그대로 쓸 수 없는 부분이 하나씩 있어서, OKR Best의 조직에 복제본을 두고 고쳐서 쓴다.

## 원본의 절차

원본에서 종단 테스트는 아래의 순서로 돈다. 이 문서의 준비가 끝나면 O'talk도 같은 순서로 돈다.

```text
이 저장소의 브랜치에서 온 PR(초안이 아닌 것)에 E2E/Run 라벨이 붙는다(e2e-pr-trigger.yml이 붙인다)
  → 봇이 GitHub의 웹훅으로 라벨을 안다
  → 봇이 프로비저너에 시험 서버 세 대(linux, macos, windows용)를 요청한다
  → 서버가 뜨면 봇이 관리자 계정과 팀을 만들고 e2e-functional.yml을 PR의 브랜치에서 호출한다
  → 세 운영체제의 러너에서 테스트가 돌고, 조각마다 결과를 결과 수집 서비스에 올린다
  → 상태 작업이 결과 수집 서비스의 보고서를 읽어 커밋 상태(e2e/linux 등)를 정한다
  → 실패가 있으면 AI가 분류하고, 요약이 O'talk의 채널로 온다
  → PR을 닫거나 한 시간 동안 실행이 없으면 봇이 서버를 지운다
```

`master`에 반영될 때에도 같은 절차가 돈다. 시험판 태그를 올리면 봇이 서버 버전마다 서버를 하나씩 만들어 호환성 시험을 돌린다.

## 준비할 것의 전체 그림

| 준비할 것 | 하는 일 | 원본의 소스 | OKR Best가 할 일 | 단계 |
|---|---|---|---|---|
| 결과 수집 서비스 | 테스트의 결과를 받아 보고서를 만든다. 합격 여부가 이 보고서로 정해진다 | `mattermost/mattermost-test-system-io`(Apache-2.0) | 조직에 공개 복제본을 만들어 올리기 액션의 주소를 바꾸고, 서버를 세운다 | 1 |
| GitHub의 설정 | 라벨, 비밀 값, 웹훅 | | 이 문서의 B절과 F절 | 1, 2 |
| 서버를 만드는 체계 | 요청을 받아 시험 서버를 만들고 지운다 | `mattermost/mattermost-cloud`(프로비저너), Mattermost Operator | Kubernetes 클러스터와 프로비저너, 공유 데이터베이스, 시험 서버의 도메인을 세운다 | 2 |
| 봇 | 라벨과 push, 시험판 태그를 보고 서버를 요청한 뒤 워크플로를 호출한다 | `mattermost/matterwick` | 복제본에서 서버의 이미지를 지정하고, 서버를 세워 웹훅을 연결한다 | 2 |

준비의 순서는 A → B → C(1단계의 확인) → D → E → F → G(2단계의 확인)다.

## 1단계

### A. 결과 수집 서비스

**A-1. 저장소를 복제한다.**

`mattermost/mattermost-test-system-io`를 OKR Best의 조직에 복제한다. 공개 저장소의 워크플로가 부르는 액션이 들어 있으므로 복제본도 공개 저장소여야 한다.
이 저장소의 워크플로는 올리기 액션을 커밋 `18a0baa05c20060a4036d38ccdb030c5e53051be`(release-0.15.0)로 고정해 두었다. 액션과 서버의 판이 맞도록 그 커밋에서 브랜치를 만들어 작업한다.

**A-2. 올리기 액션의 주소를 바꾼다.**

올리기 액션은 서버의 주소를 입력으로 받지 않고 소스에 적어 두었다. 바꾸지 않으면 결과가 Mattermost의 서버로 간다.

1. `.github/actions/test-system-io-report-upload/src/main.ts`의 `PRODUCTION_URL`과 `STAGING_URL`(19~20행)을 OKR Best의 결과 수집 서비스 주소로 바꾼다. 시험용 주소가 따로 없으면 두 값을 같게 둔다.
2. 그 폴더에서 `npm ci`와 `npm run build`를 실행해서 `dist/index.js`를 다시 만든다. 러너가 실행하는 것은 함께 커밋된 `dist/index.js`다.
3. 바뀐 `src/main.ts`와 `dist/index.js`를 커밋하고 올린다. 이 커밋의 해시를 적어 둔다.

같은 저장소의 다른 액션 세 개(`summary`, `dispatch-begin`, `dispatch-run`)는 이 저장소의 워크플로가 쓰지 않으므로 고치지 않아도 된다.

**A-3. 서버를 세운다.**

서버는 컨테이너 하나다. 웹 화면과 데이터베이스의 구조 변경이 그 안에 들어 있다. 필요한 것은 네 가지다.

| 필요한 것 | 내용 |
|---|---|
| 컨테이너 이미지 | 복제본의 같은 커밋에서 저장소의 루트를 기준으로 `docker build -f apps/server/Dockerfile .`로 만든다 |
| PostgreSQL 18 | 서버가 시작할 때 구조를 스스로 맞춘다 |
| S3 호환 저장소 | 결과와 실패 화면을 담는 비공개 버킷 하나 |
| 공개 주소 | HTTPS로 서버의 8080 포트에 닿는 주소. 상태 확인 경로는 `/health`다. GitHub가 제공하는 러너가 인터넷에서 접속한다 |

환경 변수는 아래와 같다. 비밀인 값은 컨테이너를 돌리는 곳의 비밀 저장 기능에 둔다.

| 변수 | 값 | 비밀인가 |
|---|---|---|
| `TSIO_DATABASE_URL` | PostgreSQL의 접속 주소 | 그렇다 |
| `TSIO_S3_BUCKET`, `TSIO_S3_REGION` | 버킷의 이름과 지역 | 아니다 |
| `TSIO_S3_ACCESS_KEY`, `TSIO_S3_SECRET_KEY` | 버킷에 쓰는 키. AWS에서 컨테이너의 역할로 권한을 주면 넣지 않는다 | 그렇다 |
| `TSIO_SESSION_SECRET` | 길고 무작위인 글자 | 그렇다 |
| `TSIO_ADMIN_KEY` | 길고 무작위인 글자. 기본값이 소스에 공개되어 있으므로 반드시 바꾼다 | 그렇다 |
| `TSIO_GITHUB_ACTIONS_OIDC_AUDIENCE` | `mattermost-test-system-io`. 이 저장소의 워크플로가 이 이름으로 토큰을 받는다. 이름일 뿐이고, 같게 두면 저장소의 파일을 더 고치지 않는다 | 아니다 |
| `TSIO_BOOTSTRAP_OIDC_POLICIES` | `okrbest/okrbest-desktop=uploader`. 이 저장소의 실행만 결과를 올릴 수 있게 한다 | 아니다 |
| `TSIO_AUTHZ_MODE` | `enforce`. 기본값은 어긋난 요청을 기록만 하고 받아 준다 | 아니다 |
| `TSIO_CORS_ALLOWED_ORIGINS` | 서비스의 공개 주소 | 아니다 |

알아 둘 점:

- Mattermost가 쓰는 AWS 배포 코드(저장소의 `infra/`)에는 Mattermost의 도메인과 조직 이름이 적혀 있다. 구성을 참고할 수는 있지만 그대로 실행할 수 없다.
- 보고서를 읽는 데에는 로그인이 필요 없다. 주소를 아는 사람은 누구나 테스트의 이름과 실패 화면을 볼 수 있다. 시험 서버에는 실제 데이터를 두지 않는다.
- 올라온 결과를 자동으로 지우는 기능이 없다. 버킷의 수명 주기 규칙과 데이터베이스의 정리 주기를 따로 정한다.
- 웹 화면의 로그인(GitHub OAuth)은 선택이다. 보고서를 읽는 데에는 필요 없으므로 처음에는 설정하지 않아도 된다.

**A-4. 확인한다.**

```bash
curl https://<결과 수집 서비스의 주소>/health
curl https://<결과 수집 서비스의 주소>/api/v1/info
```

두 요청이 응답하면 [알려 줄 값](#알려-줄-값)의 두 가지(서비스의 주소, 복제본의 이름과 커밋)를 알려 준다. 그 값으로 이 저장소의 다섯 곳을 고친다.

### B. GitHub의 설정

비밀 값을 등록하는 방법은 [배포 준비 안내](otalk-distribution-setup.md)의 3절과 같다.

| 종류 | 이름 | 내용 |
|---|---|---|
| 라벨 | `E2E/Run`, `E2E/Override`, `E2E/Reset-Servers` | Issues → Labels에서 만든다. 이름이 글자 그대로 같아야 한다 |
| 비밀 값 | `MM_DESKTOP_E2E_USER_NAME` | 시험 서버의 관리자 계정 이름. 2단계에서 봇의 설정에 같은 값을 넣는다 |
| 비밀 값 | `MM_DESKTOP_E2E_USER_CREDENTIALS` | 그 계정의 암호. 봇의 설정과 같은 값이어야 한다 |
| 비밀 값 | `ANTHROPIC_API_KEY` | 실패를 분류하는 AI의 키. [배포 준비 안내](otalk-distribution-setup.md)의 11절에서 등록했으면 다시 하지 않는다 |
| 비밀 값 | `MM_DESKTOP_E2E_WEBHOOK_URL` | PR의 결과를 받을 O'talk 채널의 수신 웹훅 |
| 비밀 값 | `MM_E2E_MASTER_HEALTH_WEBHOOK_URL` | `master`의 결과를 받을 채널의 수신 웹훅 |
| 비밀 값 | `MM_E2E_RELEASE_WEBHOOK_URL` | 호환성 시험의 결과를 받을 채널의 수신 웹훅 |
| 변수(선택) | `E2E_TRIAGE_MODE` | `report-only`로 두면 AI의 분류가 커밋 상태를 바꾸지 않고 의견만 적는다. 없으면 분류가 상태를 정한다. 처음에는 `report-only`를 권한다 |

세 채널은 하나로 합쳐도 된다. 그때는 같은 웹훅 주소를 세 이름으로 등록한다.

### C. 손으로 실행해서 확인한다

주소와 올리기 액션을 바꾸는 변경이 이 저장소에 반영된 뒤에 한다. 봇이 하는 일을 사람이 대신한다.

1. 시험 전용 O'talk 서버를 준비한다. 운영 서버나 다른 사람이 쓰는 서버는 쓰지 않는다. 테스트가 관리자 계정으로 팀과 채널을 만들고 지우며, 서버의 주소가 공개된 실행 기록에 보인다.
   운영체제마다 서버를 하나씩 두기를 권한다. 같은 서버를 함께 쓰면 테스트가 서로 방해할 수 있다.
2. 그 서버에 B절의 이름과 암호로 관리자 계정을 만들고, 이름이 `ad-1`인 공개 팀을 만들어 그 계정을 넣는다. 봇이 서버마다 하는 일과 같다.
3. `e2e-functional.yml`과 그것이 호출하는 `e2e-functional-template.yml`을 켜고 작업 브랜치에서 실행한다.

   ```bash
   gh workflow enable e2e-functional.yml
   gh workflow enable e2e-functional-template.yml
   gh workflow run e2e-functional.yml --ref <브랜치> \
     -f version_name=<브랜치> \
     -f MM_SERVER_VERSION=<서버 버전> \
     -f instance_details='[{"platform":"linux","runner":"ubuntu-latest","url":"https://<시험 서버>","server_version":"<서버 버전>"}]'
   ```

   입력값의 이름은 봇의 소스에서 읽은 것이다. 구현에서 워크플로와 대조한 뒤 확정한 명령을 릴리스 절차 문서에 적는다.
4. 기대하는 결과는 [검증 절차](../specs/003-otalk-distribution/quickstart.md) 9절의 3~7번이다. 결과가 OKR Best의 결과 수집 서비스에 올라가고, 커밋 상태가 정해지며, 요약이 채널에 온다.

여기까지 되면 워크플로와 결과 수집 서비스의 연결은 원본과 같다. 남은 것은 서버를 자동으로 만들고 워크플로를 자동으로 시작하는 부분이다.

## 2단계

### D. 서버를 만드는 체계

봇은 시험 서버를 직접 만들지 않고 프로비저너에 요청한다. 봇이 보내는 요청의 값은 소스에 고정되어 있어서, 프로비저너 쪽에 그 조합이 준비되어 있어야 한다.

| 요청의 항목 | 봇이 보내는 값 | 프로비저너 쪽에 필요한 것 |
|---|---|---|
| 크기 | `miniSingleton` | 없음. 프로비저너가 받는 크기다 |
| 데이터베이스 | `aws-multitenant-rds-postgres-pgbouncer` | 태그를 붙인 공유 Aurora PostgreSQL 클러스터, 클러스터 안의 PgBouncer, 비밀 값 두 개 |
| 파일 저장 | `bifrost` | 공유 S3 버킷. 게이트웨이를 따로 띄워야 하는지는 확인 필요 |
| 클러스터의 주석 | `multi-tenant` | 클러스터를 가져올 때 같은 주석을 붙인다 |
| 이미지 | 보내지 않는다 | E절에서 다룬다 |

따라갈 문서는 `mattermost/mattermost-cloud` 저장소의 `docs/deploy-provisioner-new-infra.md`다. 이미 있는 EKS 클러스터를 가져와 쓰는 절차를 1절부터 13절까지 적고 있다.

| 순서 | 할 일 | 그 문서의 절 |
|---|---|---|
| 1 | VPC 안에 EKS 클러스터를 만든다 | 전제 |
| 2 | 프로비저너가 쓸 Aurora PostgreSQL을 만들고 사용자와 데이터베이스를 만든다 | 1 |
| 3 | 프로비저너를 클러스터에 배포한다. 시작할 때 구조 변경이 먼저 돈다 | 2 |
| 4 | VPC, 서브넷, 보안 그룹에 태그를 붙인다 | 3 |
| 5 | 클러스터의 접속 설정을 Secrets Manager에 넣고, 프로비저너의 역할을 클러스터에 승인한다 | 4, 5 |
| 6 | 클러스터를 프로비저너로 가져온다. 주석 `multi-tenant`를 붙인다 | 6 |
| 7 | 공유 Aurora PostgreSQL 클러스터를 만들어 태그를 붙이고, 관리자 암호와 PgBouncer 사용자의 비밀 값을 만든다 | 8, 9, 10 |
| 8 | 상태를 담을 S3 버킷을 만든다 | 11 |
| 9 | 프로비저너가 데이터베이스에 닿도록 보안 그룹을 연다 | 13 |

그 밖에 준비할 것:

- **시험 서버의 도메인**: 시험 서버는 `<이름>.<도메인>`의 주소를 받는다. GitHub가 제공하는 러너가 인터넷에서 접속하므로 공개 DNS와 유효한 인증서가 필요하다. 이 도메인을 봇의 설정(`DNSNameTestServer`)에 넣는다.
- **O'talk 서버의 이미지**: 클러스터가 받을 수 있는 컨테이너 저장소에 O'talk 서버의 이미지가 있어야 한다. 시험 서버는 Mattermost Operator가 띄우므로, 그 Operator가 띄울 수 있는 이미지여야 한다.
- **프로비저너의 주소**: 봇이 닿을 수 있어야 한다. 프로비저너의 API는 인증을 설정하지 않으면 누구의 요청이든 받는다. 인터넷에 열지 않고 봇만 닿게 둔다.

확인 필요:

- `bifrost` 방식에 게이트웨이가 따로 필요한지, 필요한 IAM 권한의 목록. 읽은 문서에 없었다.
- 가져온 클러스터에 Mattermost Operator와 PgBouncer를 누가 설치하는지. 그 문서는 PgBouncer가 이미 떠 있는 것을 전제로 한다.
- O'talk 서버의 이미지가 Mattermost Operator에서 그대로 뜨는지.
- 시험 서버의 DNS 레코드와 인증서를 프로비저너가 어떻게 만드는지.

확인: 프로비저너의 `cloud` 명령으로 봇과 같은 조합(위 표의 크기, 데이터베이스, 파일 저장, 주석)에 O'talk 서버의 이미지를 지정한 설치를 하나 만든다. 주소가 열리고 관리자 계정을 만들 수 있으면 된다. 확인한 뒤 지운다.

### E. 봇

**E-1. 복제해서 서버의 이미지를 지정한다.**

봇은 설치 요청에 이미지를 넣지 않는다. 그대로 쓰면 프로비저너의 기본값인 Mattermost의 서버 이미지로 시험 서버가 만들어진다.
`mattermost/matterwick`을 복제해서 `server/e2e_tests.go`의 설치 요청(`CreateInstallationRequest`)에 `Image` 항목으로 O'talk 서버의 이미지를 지정한다. 복제본은 비공개여도 된다.

**E-2. 설정 파일을 채운다.**

`config/config-matterwick.default.json`을 복사해서 채운다. 종단 테스트에 쓰는 항목은 아래와 같다. 나머지 항목(SpinWick, CWS, Grafana, Docker로 시작하는 것)은 다른 기능의 것이므로 비워 둔다.

| 항목 | 값 | 비밀인가 |
|---|---|---|
| `ListenAddress` | `0.0.0.0:8077` | 아니다 |
| `GithubAccessToken` | E-3의 토큰 | 그렇다 |
| `GitHubWebhookSecret` | 길고 무작위인 글자. F절의 웹훅에 같은 값을 넣는다 | 그렇다 |
| `Org` | `okrbest`. `master`의 실행과 호환성 시험이 이 값으로 저장소를 찾는다 | 아니다 |
| `Username` | 토큰을 가진 계정의 이름. 봇이 자기가 쓴 댓글을 알아보는 데 쓴다 | 아니다 |
| `ProvisionerServer` | 프로비저너의 주소 | 아니다 |
| `DNSNameTestServer` | 시험 서버의 도메인 | 아니다 |
| `E2EUsername`, `E2EPassword` | B절의 비밀 값과 같은 이름과 암호 | 암호는 그렇다 |
| `E2EServerVersion` | O'talk 서버 이미지의 태그. `latest`로 두면 Mattermost의 릴리스 목록에서 버전을 찾으므로 태그를 직접 적는다 | 아니다 |
| `CMTServerVersions` | 호환성 시험을 돌릴 O'talk 서버의 태그 목록(다섯 개까지). 비워 두면 Mattermost의 릴리스에서 계산한다 | 아니다 |
| `CloudAuth` | 기본 파일에 Mattermost의 인증 주소가 들어 있다. 세 값을 모두 비우거나 OKR Best의 인증으로 바꾼다 | 쓰면 그렇다 |
| `E2ELabel`, `E2EResetServersLabel`, `CMTTriggerWorkflowName`, `CMTTestWorkflowName` | 기본값을 그대로 둔다. 이 저장소의 라벨과 워크플로의 이름과 같다 | 아니다 |
| `E2EAutoTriggerOnMaster` | `true`. `master`에 반영될 때에도 돌린다 | 아니다 |

**E-3. 토큰을 만든다.**

봇 전용 계정을 만들어 이 저장소에 권한을 주고, 그 계정으로 이 저장소 하나에만 쓸 수 있는 세분화된 개인 토큰을 만든다.
봇이 부르는 API로 보면 필요한 권한은 Actions, Pull requests, Issues, Contents의 읽기와 쓰기, 그리고 Metadata의 읽기다. 이 목록은 소스의 호출에서 추정한 것이므로 첫 실행에서 확인한다.

**E-4. 서버를 세운다.**

- 저장소의 `make build-image`로 이미지를 만든다. 포트는 8077이고 자체 데이터베이스가 없다.
- GitHub의 웹훅이 닿을 수 있도록 HTTPS의 공개 주소를 준다. 받는 경로는 `/github_event`다.
- 다시 시작하면 메모리의 추적 상태를 잃고, 프로비저너를 조회해서 다시 맞춘다.

**E-5. 알아 둘 점.**

- 봇은 15분마다 이름이 `desktop-`, `mobile-`, `oxide-`로 시작하는 설치를 프로비저너 전체에서 찾아 오래된 것을 지운다. 이 프로비저너를 다른 용도와 함께 쓰지 않는다.
- 봇은 포크에서 온 PR에 서버를 만들지 않고 안내 댓글만 남긴다.
- 봇은 라벨을 붙인 사람을 확인하지 않는다. 라벨을 붙일 수 있는 사람(Triage 이상)이 서버의 생성을 시작할 수 있다.

### F. 웹훅을 연결하고 워크플로를 켠다

1. 저장소의 Settings → Webhooks → Add webhook에서 웹훅을 만든다.

   | 항목 | 값 |
   |---|---|
   | Payload URL | `https://<봇의 주소>/github_event` |
   | Content type | `application/json` |
   | Secret | 봇의 설정 `GitHubWebhookSecret`과 같은 값 |
   | 이벤트 | "Let me select individual events"에서 Pull requests, Pushes, Workflow runs, Issue comments |

2. 만든 뒤 "Recent Deliveries"에서 첫 요청(ping)이 성공했는지 본다.
3. 종단 테스트의 워크플로를 켠다.

   ```bash
   gh workflow enable e2e-pr-trigger.yml
   gh workflow enable e2e-functional.yml
   gh workflow enable e2e-functional-template.yml
   gh workflow enable e2e-label-cleanup.yml
   gh workflow enable e2e-tests-rerun.yml
   gh workflow enable cmt-provisioner.yml
   gh workflow enable compatibility-matrix-testing.yml
   ```

### G. 확인한다

[검증 절차](../specs/003-otalk-distribution/quickstart.md) 9절의 8~14번을 차례로 한다. 이 저장소의 브랜치에서 PR을 열어 서버가 만들어지고 테스트가 도는지 보고, PR을 닫아 서버가 지워지는지 본다.

종단 테스트가 안정되면 `master`의 브랜치 규칙에 `e2e/linux`, `e2e/macos`, `e2e/windows` 등을 필수 상태 검사로 더할 수 있다. 원본은 이 상태들을 필수로 두고 `E2E/Override` 라벨로 재정의한다.
인프라가 안정되기 전에 더하면 인프라가 멈출 때마다 PR이 막힌다.

## 보안에서 달라지는 것

- **봇의 토큰과 서버가 신뢰 범위에 들어온다.** 봇의 토큰은 이 저장소의 워크플로를 호출할 수 있고, 호출된 실행은 저장소의 비밀 값을 읽는다. 봇을 돌리는 서버를 관리하는 사람은 쓰기 권한자와 같은 범위로 본다.
- **공개 주소가 두 개 생긴다.** 봇과 결과 수집 서비스다. 봇은 웹훅의 서명이 맞는 요청만 처리한다.
- **시험 서버의 관리자 암호는 모든 시험 서버에서 같다.** 서버의 주소는 공개된 실행 기록에 보인다. 암호가 새면 떠 있는 시험 서버를 다른 사람이 쓸 수 있다. 시험 서버에 실제 데이터를 두지 않는다.
- **PR의 종단 테스트는 배포 저장소에 닿지 않는다.** PR에서 시작한 실행은 PR의 브랜치에서 돌기 때문에 배포 저장소의 역할을 받지 못한다.

## 운영하면서 챙길 것

| 대상 | 때 | 하지 않으면 |
|---|---|---|
| 올리기 액션의 복제본 | 원본을 받아 오다가 올리기 액션의 `uses:` 줄이 충돌할 때. 복제본을 원본의 새 판으로 맞추고 주소를 다시 바꿔 빌드한다 | 액션과 서버의 판이 어긋나 올리기가 실패할 수 있다 |
| 결과 수집 서비스의 서버 | 위와 같은 때에 같은 판으로 올린다 | 위와 같다 |
| 봇의 복제본 | Mattermost가 봇을 고쳐서 이 저장소의 워크플로가 새 입력값을 요구할 때 | 호출이 실패한다 |
| 봇의 토큰 | 토큰의 만료일 | 종단 테스트가 시작되지 않는다 |
| 관리자 암호 | 회사의 교체 주기. 봇의 설정과 저장소의 비밀 값을 함께 바꾼다 | 테스트가 로그인하지 못한다 |
| 결과의 보존 | 버킷과 데이터베이스의 크기를 보고 정리한다 | 저장 비용이 계속 는다 |
| `E2EServerVersion`, `CMTServerVersions` | O'talk 서버의 새 판이 나올 때 | 옛 서버로 시험한다 |

## 알려 줄 값

아래의 값은 비밀이 아니다. 워크플로 파일에 그대로 적히는 값이다.

| 값 | 쓰는 곳 | 정해지는 때 |
|---|---|---|
| 결과 수집 서비스의 공개 주소 | 브랜드 정의(`distribution.e2e.reportsUrl`)와 이 저장소의 세 곳 | 서버를 세우기 전에 주소만 먼저 정해도 된다 |
| 복제한 결과 수집 서비스 저장소의 이름과 A-2의 커밋 해시 | 워크플로 두 개의 `uses:` 줄 | A-2를 마친 뒤 |

**비밀 값(토큰, 암호, 웹훅의 비밀 값, 데이터베이스의 접속 주소, 관리자 키)은 알려 주지 않는다.**
