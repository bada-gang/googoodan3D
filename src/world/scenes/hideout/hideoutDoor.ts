/** 나만의 아지트 드나들기. 내려오면 올라갈 때 서 있던 아지트 옆 자리로 돌아온다 (아지트가 여러 채여도 그 옆) */
import { player } from '../../state/runtime';
import { goToScene, type Spawn } from '../../state/scenes';

let climbedFrom: Spawn | undefined;

export function enterHideout(): void {
  climbedFrom = { x: player.position.x, z: player.position.z, facing: 0 };
  goToScene('HideoutScene');
}

export function leaveHideout(): void {
  goToScene('YardScene', climbedFrom);
}
