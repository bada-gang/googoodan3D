/**
 * 바닥에 깔린 천에 체크무늬를 칠한다 (models.ts 의 checker — 피크닉 세트 매트, 2026-11 사용자 요청).
 *
 * 3D 변환이 그림의 빨강 · 하양 체크무늬를 살리지 못하고 빨간 천으로 구웠다. 색 질감(아틀라스)은 조각조각 흩어져 있어서
 * 질감 그림 위에 바로 격자를 그리면 무늬가 어긋난다. 그래서 바닥 높이(maxY 아래)의 삼각형만 골라
 * 질감 위에 그 삼각형을 그리면서 칸마다 "실제 바닥 자리(x, z)"로 체크 색을 정한다 — 조각이 흩어져 있어도 무늬가 이어진다.
 * 천 색(빨강 · 흰색)인 곳만 바꾼다 (바닥 근처의 바구니 갈색은 그대로).
 * 크기를 맞춘 뒤(normalize), 질감을 줄이기 전에 부른다 (scripts/gen-model.ts).
 */
import type { Document } from '@gltf-transform/core';
import sharp from 'sharp';
import type { ModelSpec } from '@/config/models';

type Checker = NonNullable<ModelSpec['checker']>;

const RED: [number, number, number] = [232, 82, 74];
const WHITE: [number, number, number] = [255, 246, 236];

/** 천 색인지: 빨강 계열이거나 밝은 흰색 (바구니 갈색 · 사과 꼭지 초록은 아님) */
function isCloth(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const bright = max > 200 && max - min < 45;
  const red = r > 110 && r > g * 1.6 && r > b * 1.4;
  return red || bright;
}

export async function paintChecker(document: Document, checker: Checker): Promise<{ painted: number }> {
  let painted = 0;
  for (const node of document.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const m = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const texture = prim.getMaterial()?.getBaseColorTexture();
      const position = prim.getAttribute('POSITION');
      const uv = prim.getAttribute('TEXCOORD_0');
      const indices = prim.getIndices();
      if (!texture || !position || !uv || !indices) continue;
      const image = texture.getImage();
      if (!image) continue;
      const { data, info } = await sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const W = info.width;
      const H = info.height;
      const p = [0, 0, 0];
      const t = [0, 0];
      const world = (i: number) => {
        position.getElement(i, p);
        return [
          m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
          m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
          m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
        ];
      };
      const tex = (i: number) => {
        uv.getElement(i, t);
        return [t[0] * W, t[1] * H];
      };
      for (let f = 0; f < indices.getCount(); f += 3) {
        const ids = [indices.getScalar(f), indices.getScalar(f + 1), indices.getScalar(f + 2)];
        const w = ids.map(world);
        if (w.some((v) => v[1] > checker.maxY)) continue;
        const q = ids.map(tex);
        const minX = Math.max(0, Math.floor(Math.min(q[0][0], q[1][0], q[2][0])) - 1);
        const maxX = Math.min(W - 1, Math.ceil(Math.max(q[0][0], q[1][0], q[2][0])) + 1);
        const minY = Math.max(0, Math.floor(Math.min(q[0][1], q[1][1], q[2][1])) - 1);
        const maxY = Math.min(H - 1, Math.ceil(Math.max(q[0][1], q[1][1], q[2][1])) + 1);
        const det = (q[1][1] - q[2][1]) * (q[0][0] - q[2][0]) + (q[2][0] - q[1][0]) * (q[0][1] - q[2][1]);
        if (Math.abs(det) < 1e-9) continue;
        for (let y = minY; y <= maxY; y++) {
          for (let x = minX; x <= maxX; x++) {
            const px = x + 0.5;
            const py = y + 0.5;
            const a = ((q[1][1] - q[2][1]) * (px - q[2][0]) + (q[2][0] - q[1][0]) * (py - q[2][1])) / det;
            const b = ((q[2][1] - q[0][1]) * (px - q[2][0]) + (q[0][0] - q[2][0]) * (py - q[2][1])) / det;
            const c = 1 - a - b;
            // 조각 가장자리의 이음매가 비지 않게 살짝 넉넉히
            if (a < -0.05 || b < -0.05 || c < -0.05) continue;
            const k = (y * W + x) * 4;
            if (!isCloth(data[k], data[k + 1], data[k + 2])) continue;
            const wx = a * w[0][0] + b * w[1][0] + c * w[2][0];
            const wz = a * w[0][2] + b * w[1][2] + c * w[2][2];
            const odd = (Math.floor(wx / checker.cell) + Math.floor(wz / checker.cell)) & 1;
            const color = odd ? WHITE : RED;
            data[k] = color[0];
            data[k + 1] = color[1];
            data[k + 2] = color[2];
            painted++;
          }
        }
      }
      const png = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
      texture.setImage(new Uint8Array(png)).setMimeType('image/png');
    }
  }
  return { painted };
}
