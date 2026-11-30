/**
 * 캐릭터 신발을 정강이에 단단히 붙인다 (2026-11 사용자: 걸을 때 · 쥐 쫓기 옆모습에서 신발이 늘어난다).
 *
 * 자동 뼈대(scripts/lib/autorig)는 발 꼭짓점 일부가 몸통(root)이나 허벅지 쪽 무게를 함께 받아서,
 * 다리를 움직이면 신발이 늘어나고 뾰족한 조각이 튀어나왔다. 발목 아래 · 정강이 둘레의 꼭짓점은 그쪽 정강이만 따르게 바꾼다.
 *  - 바닥까지 내려온 꼬리(공룡) 같은 것은 정강이에서 멀어서 그대로 둔다
 *  - 뼈의 "처음 자세" 위치로 견주어, 걷는 중에 불러도 같은 결과
 *  - 모양(geometry)을 한 번 고치면 같은 모델을 쓰는 곳이 모두 바뀐다. 두 번 고치지 않게 표시해 둔다
 * 쓰는 곳: world/player/Player (게임 속 캐릭터), ui/overlays/mouseChase/characterSprite (쥐 쫓기 옆모습)
 * 그리기 비용은 그대로다 (처음 불러올 때 한 번 숫자만 바꾼다).
 */
import { Matrix4, Vector3, type Object3D, type SkinnedMesh } from 'three';

/** 발목 높이: 키의 13% (신발 높이 — 11% 는 신발 입구가 조금 남아 늘어났다) */
const ANKLE = 0.13;
/** 정강이에서 이만큼(키에 대한 비율) 안의 꼭짓점만 발로 본다 */
const REACH = 0.16;

export function stiffenFeet(root: Object3D): void {
  root.traverse((node) => {
    const mesh = node as SkinnedMesh;
    if (!mesh.isSkinnedMesh) return;
    const geometry = mesh.geometry;
    if (geometry.userData.feetStiffened) return;
    const position = geometry.getAttribute('position');
    const skinIndex = geometry.getAttribute('skinIndex');
    const skinWeight = geometry.getAttribute('skinWeight');
    const bones = mesh.skeleton.bones;
    const shinL = bones.findIndex((b) => b.name === 'shin_L');
    const shinR = bones.findIndex((b) => b.name === 'shin_R');
    if (!position || !skinIndex || !skinWeight || shinL < 0 || shinR < 0) return;

    // 뼈대 공간에서 견준다: 꼭짓점은 bindMatrix 로, 뼈의 처음 자리는 boneInverses 의 역행렬로
    const bind = mesh.bindMatrix;
    const boneHome = (i: number) => new Vector3().setFromMatrixPosition(new Matrix4().copy(mesh.skeleton.boneInverses[i]).invert());
    const left = boneHome(shinL);
    const right = boneHome(shinR);
    const v = new Vector3();
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(bind);
      if (v.y < minY) minY = v.y;
      if (v.y > maxY) maxY = v.y;
    }
    const height = maxY - minY;
    const ankle = minY + height * ANKLE;
    const reach = height * REACH;
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(bind);
      if (v.y > ankle) continue;
      const dLeft = Math.hypot(v.x - left.x, v.z - left.z);
      const dRight = Math.hypot(v.x - right.x, v.z - right.z);
      if (Math.min(dLeft, dRight) > reach) continue;
      skinIndex.setXYZW(i, dLeft < dRight ? shinL : shinR, 0, 0, 0);
      skinWeight.setXYZW(i, 1, 0, 0, 0);
    }
    skinIndex.needsUpdate = true;
    skinWeight.needsUpdate = true;
    geometry.userData.feetStiffened = true;
  });
}
