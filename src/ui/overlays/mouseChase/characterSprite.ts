/**
 * '쥐를 쫓아라!'의 내 캐릭터 옆모습 그림. 학생이 고른 캐릭터의 3D 모델을 옆(오른쪽을 보는 모습)에서 찍어 그림으로 쓴다.
 * 캐릭터 고르기 그림은 정면이라 어느 쪽을 보는지 알 수 없었다 (사용자 요청). 새 그림 파일은 없다.
 *
 * 뛰는 모습 2장(run A · B)을 찍는다 (2026-11 사용자 요청: 걷기보다 쫓아가며 뛰는 느낌).
 *  - A 크게 벌린 걸음: 왼다리 앞으로 쭉 · 오른다리 뒤로 차올림, 팔 크게, 몸은 앞으로 숙임
 *  - B 다리를 모은 순간: 오른 무릎을 높이 올리고 왼발로 딛는다, 팔은 작게
 *  - 옆에서 보면 왼발 앞 · 오른발 앞은 모양이 같아서(다리가 겹친다) 번갈아도 뛰는 것처럼 안 보인다. 그래서 A · B 는
 *    만화의 뛰기 두 장(벌림 · 모음)처럼 모양이 다른 두 순간으로 찍는다
 *  - drawChase 가 한 칸 오를 때마다 A · B 를 번갈아 그린다. 왼쪽을 볼 때는 좌우로 뒤집어 그린다 (그래서 좌 2장 · 우 2장)
 *  - 뼈 이름은 캐릭터 자동 뼈대(scripts/lib/autorig)의 것: leg · shin · arm _L/_R. 뼈가 없는 모델이면 서 있는 모습 1장
 * 캐릭터마다 한 번만 찍어 둔다 (시작 화면을 열 때 미리 찍기 시작한다, chaseAssets).
 */
import {
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  OrthographicCamera,
  Scene,
  SRGBColorSpace,
  Box3,
  Vector3,
  WebGLRenderer,
  type Bone,
  type Object3D,
  type SkinnedMesh,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/** 찍는 그림 높이 (px). 게임 화면에서 캐릭터는 이보다 작게 그려진다. 너비는 뛰는 다리가 다 들어가게 정한다 */
const SHOT_HEIGHT = 384;
/** 처음 찍는 너비 (다리를 크게 벌려도 넉넉하게). 다 찍은 뒤 몸이 있는 만큼만 남긴다 */
const RAW_WIDTH = 512;
/** 이만큼 크게 찍어 줄인다 (가장자리를 매끈하게 — 한 번만 찍으니 게임 성능과는 상관없다) */
const SUPERSAMPLE = 2;

/**
 * 뛰는 자세 (라디안). 허벅지 − 는 앞, 정강이 + 는 무릎을 뒤로 굽힘, 팔 − 는 앞 (Player 의 걷기와 같은 방향).
 * 왼쪽 것(L)과 오른쪽 것(R)을 따로 적는다. 팔은 몸에서 살짝 벌린다 (armOut)
 */
const POSES = {
  // A 크게 벌린 걸음: 왼다리 앞 · 오른다리 뒤로 차올림. 같은 쪽 팔다리는 반대 (오른팔 앞)
  // 무릎을 너무 접으면(1.75 · 1.95) 발목의 신발이 정강이를 따라 늘어나고 찢어져 보였다 — 덜 접는다 (2026-11 사용자 요청)
  A: { legL: -1.1, shinL: 0.6, legR: 0.75, shinR: 1.2, armL: 0.95, armR: -1.15 },
  // B 모은 순간: 오른 무릎을 높이 올려 접고, 왼발로 딛는다. 팔은 반쯤
  B: { legL: 0.2, shinL: 0.3, legR: -1.2, shinR: 1.35, armL: -0.55, armR: 0.5 },
} as const;
const ARM_OUT = 0.12;
/** 몸을 앞으로 숙임 */
const LEAN = 0.3;

export interface CharacterSprites {
  /** 오른쪽을 보는 뛰는 모습 [A, B]. 뼈가 없는 모델이면 서 있는 모습 하나 */
  frames: HTMLCanvasElement[];
}

const cache = new Map<string, Promise<CharacterSprites | null>>();

/** 모델 파일 주소 → 오른쪽을 보는 뛰는 옆모습. 못 찍으면 null (그때는 고르기 그림을 쓴다) */
export function sideSprites(url: string): Promise<CharacterSprites | null> {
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

type Pose = keyof typeof POSES;

/** 뼈를 뛰는 자세로 */
function pose(bones: Record<string, Bone>, which: Pose): void {
  const p = POSES[which];
  const set = (name: string, x: number, z = 0) => {
    const bone = bones[name];
    if (bone) bone.rotation.set(x, 0, z);
  };
  set('leg_L', p.legL);
  set('shin_L', p.shinL);
  set('leg_R', p.legR);
  set('shin_R', p.shinR);
  // 팔은 옆으로 살짝 벌린다 (왼팔 +z, 오른팔 −z)
  set('arm_L', p.armL, ARM_OUT);
  set('arm_R', p.armR, -ARM_OUT);
}

async function render(url: string): Promise<CharacterSprites | null> {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(url);
  const model = gltf.scene;
  const bones: Record<string, Bone> = {};
  model.traverse((node: Object3D) => {
    // 그림자 전용 사본(경량화 단계에서 붙인 것)은 찍지 않는다
    if (node.name.toLowerCase().includes('shadow')) node.visible = false;
    if ((node as Bone).isBone) bones[node.name] = node as Bone;
  });
  const rigged = !!(bones.leg_L && bones.leg_R);
  if (rigged) stiffenFeet(model, bones);

  // 바깥 틀은 오른쪽(+x)을 보게 돌리고, 안쪽 모델은 앞으로 숙인다 (모델은 +z 를 본다)
  const turn = new Group();
  turn.rotation.y = Math.PI / 2;
  turn.add(model);
  model.updateMatrixWorld(true);

  const scene = new Scene();
  scene.add(turn);
  scene.add(new HemisphereLight(new Color('#ffffff'), new Color('#b9a98f'), 1.6));
  const sun = new DirectionalLight('#ffffff', 2.2);
  sun.position.set(-2, 4, 5);
  scene.add(sun);

  // 크기는 서 있는 모습 기준 (예전 옆모습과 같은 크기로 보이게). 원근 없는 카메라
  turn.updateMatrixWorld(true);
  const box = new Box3().setFromObject(turn);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  const halfH = (size.y / 2) * 1.04;
  const halfW = halfH * (RAW_WIDTH / SHOT_HEIGHT);
  const camera = new OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.01, 100);
  camera.position.set(center.x, center.y, center.z + 10);
  camera.lookAt(center);

  const renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  try {
    renderer.setSize(RAW_WIDTH * SUPERSAMPLE, SHOT_HEIGHT * SUPERSAMPLE, false);
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    const shoot = (): HTMLCanvasElement => {
      turn.updateMatrixWorld(true);
      renderer.render(scene, camera);
      const raw = document.createElement('canvas');
      raw.width = RAW_WIDTH;
      raw.height = SHOT_HEIGHT;
      const g = raw.getContext('2d')!;
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.drawImage(renderer.domElement, 0, 0, RAW_WIDTH, SHOT_HEIGHT);
      return raw;
    };
    let raws: HTMLCanvasElement[];
    if (rigged) {
      model.rotation.x = LEAN;
      raws = (['A', 'B'] as Pose[]).map((which) => {
        pose(bones, which);
        return shoot();
      });
    } else {
      raws = [shoot()];
    }
    return { frames: trim(raws) };
  } finally {
    renderer.dispose();
    renderer.forceContextLoss();
  }
}

/**
 * 신발을 정강이에 단단히 붙인다 (찍을 때만 — 게임 속 3D 캐릭터는 그대로).
 * 자동 뼈대는 발끝 꼭짓점 일부가 몸통(root)이나 허벅지 쪽 무게를 함께 받아서, 다리를 크게 움직이면 신발이 늘어나고
 * 뾰족한 조각이 튀어나왔다 (2026-11 사용자: 신발이 엉성하게 늘어나 있다). 발목 아래 꼭짓점은 그쪽 정강이만 따르게 한다.
 */
function stiffenFeet(model: Object3D, bones: Record<string, Bone>): void {
  model.updateMatrixWorld(true);
  model.traverse((node) => {
    const mesh = node as SkinnedMesh;
    if (!mesh.isSkinnedMesh) return;
    const geometry = mesh.geometry;
    const position = geometry.getAttribute('position');
    const skinIndex = geometry.getAttribute('skinIndex');
    const skinWeight = geometry.getAttribute('skinWeight');
    if (!position || !skinIndex || !skinWeight) return;
    const shinL = mesh.skeleton.bones.indexOf(bones.shin_L);
    const shinR = mesh.skeleton.bones.indexOf(bones.shin_R);
    if (shinL < 0 || shinR < 0) return;
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    // 발목 높이: 키의 13% (신발 높이 — 11% 는 신발 입구가 조금 남아 늘어났다). 왼 · 오른쪽은 두 정강이 뼈 중 가까운 쪽
    const ankle = box.min.y + (box.max.y - box.min.y) * 0.13;
    const toMesh = mesh.matrixWorld.clone().invert();
    const left = bones.shin_L.getWorldPosition(new Vector3()).applyMatrix4(toMesh);
    const right = bones.shin_R.getWorldPosition(new Vector3()).applyMatrix4(toMesh);
    // 발은 정강이 바로 아래 둘레에만 있다 — 바닥까지 내려온 꼬리(공룡) 같은 것은 빼야 다리를 따라 끌려가지 않는다
    const reach = (box.max.y - box.min.y) * 0.16;
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) > ankle) continue;
      const x = position.getX(i);
      const z = position.getZ(i);
      const dLeft = Math.hypot(x - left.x, z - left.z);
      const dRight = Math.hypot(x - right.x, z - right.z);
      if (Math.min(dLeft, dRight) > reach) continue;
      const bone = dLeft < dRight ? shinL : shinR;
      skinIndex.setXYZW(i, bone, 0, 0, 0);
      skinWeight.setXYZW(i, 1, 0, 0, 0);
    }
    skinIndex.needsUpdate = true;
    skinWeight.needsUpdate = true;
  });
}

/** 그림에서 몸이 있는 범위 (투명하지 않은 픽셀) */
function bounds(canvas: HTMLCanvasElement): { left: number; right: number; bottom: number } | null {
  const { data, width, height } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
  let left = width;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 16) {
        if (x < left) left = x;
        if (x > right) right = x;
        bottom = y;
      }
    }
  }
  return right < 0 ? null : { left, right, bottom };
}

/**
 * 찍은 그림들을 같은 너비로 다듬는다: 가운데(몸 중심)를 그대로 두고 좌우로 몸이 있는 만큼만 남기고,
 * 그림마다 발(가장 아래 픽셀)이 그림 맨 아래에 닿게 내린다 (drawChase 가 그림 아래를 칸 위에 맞춘다)
 */
function trim(raws: HTMLCanvasElement[]): HTMLCanvasElement[] {
  const found = raws.map(bounds);
  const mid = RAW_WIDTH / 2;
  const reach = Math.max(8, ...found.map((b) => (b ? Math.max(mid - b.left, b.right - mid) : 0))) + 4;
  const width = Math.min(RAW_WIDTH, Math.ceil(reach * 2));
  return raws.map((raw, i) => {
    const out = document.createElement('canvas');
    out.width = width;
    out.height = SHOT_HEIGHT;
    const drop = found[i] ? SHOT_HEIGHT - 1 - found[i]!.bottom : 0;
    out.getContext('2d')!.drawImage(raw, (width - RAW_WIDTH) / 2, drop);
    return out;
  });
}
