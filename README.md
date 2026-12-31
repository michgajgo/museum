# Museum · 야간 경찰서

[브라우저에서 바로 걷기](https://michgajgo.github.io/museum/)

한밤중의 경찰서 로비와 계단, 상층 회랑, 양쪽 사무실과 기록실, 비 내리는 정문을 둘러보는 1인칭 공간입니다. 제공된 평면도와 사진을 보고 모델과 재질을 다시 제작했습니다. 사진에 보이지 않은 곳의 구조와 물건 배치는 창작했습니다. 원작 전체 맵을 재현한 공식 게임이 아닙니다.

![접수대와 중앙 계단이 보이는 로비](docs/hall.png)

## 둘러보기

| 동작 | 컴퓨터 | 터치스크린 |
| --- | --- | --- |
| 이동 | W A S D | 왼쪽 영역을 밀기 |
| 시선 | 화면 클릭 후 마우스 이동 또는 드래그 | 오른쪽 영역 드래그 |
| 빠르게 걷기 | Shift를 누른 채 이동 | |
| 마우스 해제 | Esc | |

접수대 양옆의 경사로로 올라가 조각상 양쪽 계단을 따라가면 회랑이 나옵니다. 시작 위치에서 뒤를 돌면 정문과 도로로 이어집니다. 로비 바깥쪽 아치 뒤의 열린 문으로 들어가면 사무실과 기록실을 둘러볼 수 있습니다. NPC, 전투, 메뉴, HUD는 없습니다.

## 웹에서 실행하기

최신 WebGL 2 브라우저에서 열어 주세요. GitHub Pages는 저장소의 `main` 루트에서 `index.html`과 빌드된 `station.js`를 읽습니다. 모델, 조명, 사진 기반 표면은 `Museum/Assets/StreamingAssets/Hall`에 있습니다. 첫 접속에는 약 20 MB를 읽습니다.

로컬에서는 저장소 루트에서 다음 명령을 실행하고 [로컬 페이지](http://localhost:4173)를 엽니다.

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

렌더러나 이동 코드를 수정할 때는 Node.js 22.12 이상에서 `npm ci`, `npm run build`, `npm test`를 차례로 실행합니다. 소스는 `src/`에 있습니다. 실시간 평면 반사, 조명 번짐, 광선, 먼지, 비와 물결은 웹 셰이더 및 입자 효과로 구현했습니다. 프레임 시간이 길어지면 렌더링 해상도를 조절합니다.

오프라인 사본이 필요하면 의존성 설치 후 `node tools/offline.mjs`를 실행합니다. `work/Museum.html` 하나에 실행 코드, 모델, 텍스처가 포함됩니다. 로컬 파일 열기를 허용하는 WebGL 2 브라우저에서 사용할 수 있습니다.

## Unity에서 열기

1. Unity Hub에서 **Add → Add project from disk**로 `Museum` 폴더를 선택합니다. 프로젝트 버전은 Unity 6000.7.1f1과 URP 17.7입니다.
2. **Assets → Scenes → Station**을 열고 ▶를 누릅니다. 장면의 Visitor가 실행 시 모델을 불러옵니다. 재생하기 전에는 카메라만 보일 수 있습니다.
3. Linux용 파일이 필요하면 에디터 상단의 **Museum → Build Linux player**를 선택합니다. 출력 경로는 `Museum/Builds/Linux/`입니다.

Unity판에는 URP 조명 번짐, 비네트, 카메라 반사와 동일한 보행 경로가 들어 있습니다. 화면 효과는 엔진에 따라 다릅니다. 새 모델을 만들지 않고 사용하려면 설치된 Unity와 저장소의 파일만 있으면 됩니다.

## Unreal Engine 프로젝트 소스

`Unreal/Museum.uproject`는 UE 5.5 C++용입니다. 저장소 전체를 유지한 채 IDE 프로젝트 파일을 생성하고 Development Editor 대상 빌드 후 에디터에서 엽니다. 처음 열 때 `Content/Python/init_unreal.py`가 `/Game/Station/M_Hall` 재질을 생성합니다. 에디터의 Python 및 Procedural Mesh 플러그인을 활성화해야 합니다. Play를 누르면 게임 모드가 공간과 시점을 만듭니다. 이 포트는 공유 모델과 라이트맵, 보행에 초점을 맞추었으며 UE 에디터에서 컴파일과 실행을 확인하지 못했습니다.

## 모델과 조명을 바꾸려면

- `models/StandardBearer.blend`에는 Blender로 만든 조각상이 들어 있습니다. 생성 코드는 `tools/sculpt.py`에 있습니다.
- 건물 전체를 Blender로 열려면 저장소 루트에서 `blender -b -P tools/blender_scene.py`를 실행하세요. 생성되는 `work/Museum.blend`에 네 구역과 입구·회랑·정문 카메라, 텍스처, 미리 계산된 조명이 들어 있습니다. Blender에서 바꾼 모양은 게임에 자동으로 반영되지 않습니다.
- `tools/station.mjs`는 건물, 소품, 조명, 충돌 경계를 정의합니다. `tools/mesh.mjs`가 정점과 조명 좌표를 정리합니다.
- `tools/bake.cpp`는 Embree 4로 광원 가시성과 주변광 차폐를 계산하고, `tools/pack.rs`가 위치, 법선, 조명과 텍스처 좌표를 정점당 20바이트로 압축합니다.
- 모델 전체를 다시 생성하려면 Linux에서 Blender 4.3, Python 3, curl, C++20, OpenMP, Embree 4 개발 헤더, Rust와 Node.js를 준비한 다음 `npm ci`와 `bash tools/rebuild.sh`를 실행합니다. 기본 샘플 수는 24입니다. 빠른 조명 점검은 `bash tools/rebuild.sh 3`으로 가능합니다. 이 과정은 생성된 모델과 조명 파일을 다시 씁니다.

## 출처

이 팬 작업에서는 원본 게임 데이터나 음악을 가져오지 않았습니다. Resident Evil과 관련 명칭은 해당 권리자에게 귀속됩니다. 표면 스캔 자료는 [Poly Haven](https://polyhaven.com/license)의 CC0 자료입니다. [자료별 출처](docs/materials.md)와 [Three.js MIT 라이선스](docs/three-license.txt)를 확인하세요.
