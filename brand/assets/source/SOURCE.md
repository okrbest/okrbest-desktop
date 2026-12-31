# 아이콘 원본

O'talk의 모든 아이콘은 이 디렉터리의 두 파일에서 만든다. 두 파일은 Figma에서 받은 그대로이며 손으로 고치지 않는다.
생성 결과는 `brand/assets/` 아래에 커밋되어 있으므로 빌드는 Figma에 접근하지 않는다.

## 출처

| 항목 | 값 |
|---|---|
| Figma 파일 키 | `aPhgeZ1wi6CU0b5cTUqJBG` |
| 심벌 | `App Icon`, node `19:13839` (512×512) |
| 마크 | 심벌 안의 프레임 `icon-icons 1`, node `602:1217` (380×380, 심벌의 (66, 66)에 놓여 있다). 벡터는 node `602:1218`이다 |
| 배경색 | `#0866FF` (심벌의 `Background Color` 사각형, node `5:26973`) |
| 마크의 색 | `#FFFFFF` |
| 받은 날짜 | 2027-01-01 |
| 받은 도구 | Figma MCP의 `download_assets` |

## 파일

| 파일 | 받은 방법 | SHA-256 |
|---|---|---|
| `mark.svg` | node `602:1217`을 `defaultFormat: svg`로 요청하고, 응답의 `svgAssets` 첫 항목(벡터 레이어의 SVG)을 저장했다 | `d67a0bcb8f18883f7430ef16453a71e8812a9088422a121073a35d86b774fbf3` |
| `app-icon.png` | node `19:13839`를 `defaultFormat: png`, `defaultScale: 1`로 요청하고, 응답의 `export`를 저장했다 | `c406180737fd791b3633bebe54c2bffcc32ac74ec72b5834090a88ba2f5255fa` |

같은 요청의 `export` SVG(node 전체를 내보낸 것)는 쓰지 않았다. 그 파일에는 Figma 캔버스의 배경인 회색 사각형(`#E5E5E5`)이 함께 들어 있다.

## 쓰임

- `mark.svg`의 `<path>` 하나가 마크의 모양이다. 생성 스크립트(`brand/tools/generate-icons.mjs`)가 이 경로를 읽어 모든 크기와 변형을 그린다.
- `app-icon.png`는 대조용이다. 생성 스크립트는 마크와 배경색으로 512×512 아이콘을 다시 그린 뒤 이 파일과 비교해서, 두 그림이 다르면 멈춘다.
  Figma의 도형이나 배치가 바뀌었는데 한 파일만 다시 받은 경우를 이 비교가 잡는다.

## 다시 받을 때

1. 위의 방법으로 두 파일을 다시 받아 덮어쓴다.
2. 이 문서의 받은 날짜와 SHA-256을 고친다. 배경색이나 마크의 위치가 바뀌었으면 `brand/assets/manifest.json`의 `source` 값도 고친다.
3. `npm --prefix brand/tools ci` 뒤에 `node brand/tools/generate-icons.mjs`를 실행하고 생성 결과를 함께 커밋한다.
