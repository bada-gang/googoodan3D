/**
 * 나만의 아지트 안 (2026-12 사용자 요청, 시안 A). 마당에 놓은 아지트로 올라와서 집처럼 꾸민다.
 * 집 안 가구를 놓을 수 있고, 놓은 것은 집과 따로 저장된다 (hideout.placed). 벽 · 바닥은 나무 그대로다.
 * 숫자는 hideoutLayout, 모양은 HideoutStructure, 드나들기는 hideoutDoor, 비밀 상자는 SecretBox.
 */
import { useEffect } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { DecorateSystem, PlacedFurnitureLayer, decorateFloorHover, decorateFloorTap, type DecorateRules } from '../../gameplay/decorate';
import { BakedShadows, StaticShadow } from '../../rendering/bakedShadows';
import { input, obstacles, walkBounds } from '../../state/runtime';
import { useInteractable } from '../../systems/interaction';
import { placePlayer } from '../../systems/movement';
import { leaveHideout } from './hideoutDoor';
import {
  BACK_Z,
  BOX,
  FRONT_Z,
  HALF_W,
  HATCH,
  HIDEOUT_SHADOW,
  HIDEOUT_SHADOW_BOUNDS,
  PLACE_BOUNDS,
  SPAWN,
  TRUNK,
  WALL_THICKNESS,
  WINDOW,
} from './hideoutLayout';
import { Floor, RoundWindow, Walls, Woodwork } from './HideoutStructure';
import { SecretBox } from './SecretBox';

export { HIDEOUT_VIEW } from './hideoutLayout';

const RULES: DecorateRules = {
  area: 'hideout',
  bakeShadows: true,
  bounds: PLACE_BOUNDS,
  // 벽에 거는 물건은 둥근 창과 나무 줄기 사이에
  wall: {
    z: BACK_Z + WALL_THICKNESS / 2 + 0.05,
    y: 1.0,
    minX: WINDOW.x + WINDOW.size / 2 + 0.1,
    maxX: TRUNK.x - TRUNK.radius - 0.1,
  },
  blocked: (x, z, radius) => {
    // 내려가는 구멍과 그 왼쪽 서는 자리는 비워 둔다 (갇히지 않게), 줄기 · 상자 위에는 카펫도 못 깐다
    const half = HATCH.size / 2;
    const atHatch = x + radius > HATCH.x - half - 0.9 && Math.abs(z - HATCH.z) < half + radius;
    const atTrunk = Math.hypot(x - TRUNK.x, z - TRUNK.z) < TRUNK.radius + radius;
    const atBox = Math.abs(x - BOX.x) < BOX.width / 2 + radius && z - radius < BOX.z + BOX.depth / 2 + 0.7;
    return atHatch || atTrunk || atBox;
  },
};

export function HideoutWorld(): React.ReactElement {
  useEffect(() => {
    Object.assign(walkBounds, { minX: -HALF_W + 0.4, maxX: HALF_W - 0.4, minZ: BACK_Z + 0.4, maxZ: FRONT_Z - 0.25 });
    placePlayer(SPAWN.x, SPAWN.z, SPAWN.facing);

    const half = HATCH.size / 2;
    obstacles.set('hideout_hatch', { kind: 'box', minX: HATCH.x - half, maxX: HATCH.x + half, minZ: HATCH.z - half, maxZ: HATCH.z + half });
    obstacles.set('hideout_trunk', { kind: 'circle', x: TRUNK.x, z: TRUNK.z, radius: TRUNK.radius });
    obstacles.set('hideout_box', {
      kind: 'box',
      minX: BOX.x - BOX.width / 2,
      maxX: BOX.x + BOX.width / 2,
      minZ: BOX.z - BOX.depth / 2,
      maxZ: BOX.z + BOX.depth / 2,
    });
    return () => {
      for (const key of ['hideout_hatch', 'hideout_trunk', 'hideout_box']) obstacles.delete(key);
    };
  }, []);

  useInteractable({
    id: 'hideout_exit',
    silentTap: true,
    position: () => HATCH,
    range: 1.6,
    prompts: () => [{ id: 'leave_hideout', label: '내려가기', enabled: true }],
    onAction: leaveHideout,
  });

  const wallFrontZ = BACK_Z + 0.6;
  /** 바닥이나 뒷벽을 눌렀다: 꾸미기 중이면 놓고, 아니면 걸어간다 */
  const tapAt = (event: ThreeEvent<MouseEvent>, z: number) => {
    if (event.delta > 10) return;
    if (decorateFloorTap(event.point.x, z)) return;
    input.tapTarget = { x: event.point.x, z };
  };

  return (
    <group>
      <DecorateSystem rules={RULES} />
      <Floor
        onClick={(event) => tapAt(event, event.point.z)}
        onPointerMove={(event) => decorateFloorHover(event.point.x, event.point.z)}
      />
      <BakedShadows bounds={HIDEOUT_SHADOW_BOUNDS} color={HIDEOUT_SHADOW.color} opacity={HIDEOUT_SHADOW.opacity} />
      <Walls
        onBackWallClick={(event) => tapAt(event, wallFrontZ)}
        onBackWallMove={(event) => decorateFloorHover(event.point.x, wallFrontZ)}
      />
      <RoundWindow />
      <Woodwork />
      <StaticShadow>
        <SecretBox />
      </StaticShadow>
      <PlacedFurnitureLayer rules={RULES} />
    </group>
  );
}
