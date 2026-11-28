/**
 * '쥐를 쫓아라!'의 내 캐릭터 옆모습 그림. 학생이 고른 캐릭터의 3D 모델을 옆(오른쪽을 보는 모습)에서 한 번 찍어 그림으로 쓴다.
 * 캐릭터 고르기 그림은 정면이라 어느 쪽을 보는지 알 수 없었다 (사용자 요청). 새 그림 파일은 없다.
 * 왼쪽을 볼 때는 drawChase 가 좌우로 뒤집어 그린다. 캐릭터마다 한 번만 찍어 둔다.
 */
import {
  Box3,
  Color,
  DirectionalLight,
  HemisphereLight,
  OrthographicCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/** 찍는 그림 크기 (px). 게임 화면에서 캐릭터는 이보다 작게 그려진다 */
const SHOT = { width: 256, height: 384 };

const cache = new Map<string, Promise<HTMLCanvasElement | null>>();

/** 모델 파일 주소 → 오른쪽을 보는 옆모습 그림. 못 찍으면 null (그때는 고르기 그림을 쓴다) */
export function sideSprite(url: string): Promise<HTMLCanvasElement | null> {
  let shot = cache.get(url);
  if (!shot) {
    shot = render(url).catch((error) => {
      console.warn('[mouseChase] 캐릭터 옆모습을 찍지 못했다', error);
      return null;
    });
    cache.set(url, shot);
  }
  return shot;
}

async function render(url: string): Promise<HTMLCanvasElement | null> {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(url);
  const model = gltf.scene;
  // 그림자 전용 사본(경량화 단계에서 붙인 것)은 찍지 않는다
  model.traverse((node) => {
    if (node.name.toLowerCase().includes('shadow')) node.visible = false;
  });
  // 모델은 +z(카메라 쪽)를 본다. 오른쪽(+x)을 보게 돌린다
  model.rotation.y = Math.PI / 2;
  model.updateMatrixWorld(true);

  const scene = new Scene();
  scene.add(model);
  scene.add(new HemisphereLight(new Color('#ffffff'), new Color('#b9a98f'), 1.6));
  const sun = new DirectionalLight('#ffffff', 2.2);
  sun.position.set(-2, 4, 5);
  scene.add(sun);

  // 몸 전체가 꼭 맞게 들어가는 정면 카메라 (원근 없이)
  const box = new Box3().setFromObject(model);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  const aspect = SHOT.width / SHOT.height;
  const halfH = Math.max(size.y / 2, size.x / 2 / aspect) * 1.04;
  const halfW = halfH * aspect;
  const camera = new OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.01, 100);
  camera.position.set(center.x, center.y, center.z + 10);
  camera.lookAt(center);

  const renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  try {
    renderer.setSize(SHOT.width, SHOT.height, false);
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.render(scene, camera);
    // 발이 그림 맨 아래에 오게 옮겨 담는다 (몸이 그림 높이보다 작으면 위쪽이 빈다)
    const out = document.createElement('canvas');
    out.width = SHOT.width;
    out.height = SHOT.height;
    const g = out.getContext('2d');
    if (!g) return null;
    // 몸은 그림 가운데에 찍혔다 — 빈 아래쪽만큼 내린다
    const bodyPx = (size.y / (halfH * 2)) * SHOT.height;
    g.drawImage(renderer.domElement, 0, (SHOT.height - bodyPx) / 2);
    return out;
  } finally {
    renderer.dispose();
    renderer.forceContextLoss();
  }
}
