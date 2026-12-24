/**
 * 내 캐릭터.
 *
 * 몸 전체는 장난감 피규어처럼 통통 튀고, 팔다리는 자동으로 단 뼈대(scripts/lib/autorig.ts)로 흔든다.
 *  - 걷기: 통통 튀며 좌우로 살짝 기우뚱, 팔다리를 엇갈려 흔든다. 다리를 앞으로 내딛을 때 무릎을 굽힌다
 *  - 서 있기: 숨쉬듯 아주 조금 커졌다 작아졌다, 팔도 살랑 (가만히 있어도 움직인다 — ART_DIRECTION 5)
 *  - 기쁨(정답): 두 팔을 번쩍 들고 폴짝 + 한 바퀴
 *  - 행동(문제 요청): 앞으로 까딱하며 두 팔을 앞으로
 *  - 앉기 · 눕기: 가구 위로 폴짝 옮겨 가 자세를 잡는다 (seatPose, 어디에 앉는지는 gameplay/seating)
 *
 * 뼈 방향: 모델은 +z 를 본다. 팔다리 뼈를 x 축으로 음수만큼 돌리면 앞으로 나간다,
 * 팔을 z 축으로 돌리면 옆으로 들린다 (arm_L 은 +, arm_R 은 −).
 */
import { useCallback, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3, type Bone, type Group, type Object3D, type SkinnedMesh } from 'three';
import { MODELS } from '@/config/models';
import { useGameStore } from '@/state/gameStore';
import { characterOf, type CharacterId } from '@/types/game';
import { audio } from '@/audio/sfx';
import { GltfModel } from '../rendering/assets';
import { stepMovement } from '../systems/movement';
import { groundHeight, player } from '../state/runtime';
import { hasWoodFloor, isIndoorScene, useWorldScene } from '../state/sceneStore';
import { BlobShadow } from './BlobShadow';
import { LIE, SIT, hipHeight, rockAngle, seatHop, seatedRoot } from './seatPose';
import { stiffenFeet } from './stiffenFeet';

/** 발소리 간격 (초) */
const STEP_INTERVAL = 0.32;
const HAPPY_SECONDS = 0.7;
/** 낚시할 때 오른팔을 앞으로 드는 정도 (라디안). 낚싯대는 오른손에 쥔다 */
const FISHING_ARM = 0.95;
const INTERACT_SECONDS = 0.35;
/**
 * 걸을 때 허벅지를 흔드는 크기 (라디안). 앞으로 내딛는 쪽을 크게 해야 성큼성큼 걷는 것처럼 보인다.
 * 뒤로 차는 쪽까지 크게 하면 다리가 몸 뒤로 너무 빠진다.
 */
const LEG_FORWARD = 1.2;
const LEG_BACK = 0.75;
const ARM_SWING = 0.6;
/** 다리를 앞으로 가져올 때 무릎을 굽히는 크기. 없으면 막대처럼 뻣뻣해 보인다 */
const KNEE_BEND = 1.35;
/** 뒤로 찬 다리도 발끝이 땅을 밀며 무릎이 조금 굽는다 */
const KNEE_PUSH = 0.35;
/**
 * 뼈가 목표 자세로 다가가는 빠르기. 걷다 멈출 때 팔다리가 툭 끊기지 않게.
 * 걷는 중에는 빠르게 따라가야 목표 각도까지 다리가 벌어진다 (14 로는 70~80% 만 벌어져 걸음이 작아 보였다)
 */
const LIMB_FOLLOW = 14;
const LIMB_FOLLOW_WALK = 26;

interface Limbs {
  legL?: Bone;
  legR?: Bone;
  shinL?: Bone;
  shinR?: Bone;
  armL?: Bone;
  armR?: Bone;
}

/** 뼈 하나를 목표 각도로 부드럽게 */
function ease(bone: Bone | undefined, x: number, z: number, k: number): void {
  if (!bone) return;
  bone.rotation.x += (x - bone.rotation.x) * k;
  bone.rotation.z += (z - bone.rotation.z) * k;
}

/** 모델을 불러온 뒤 한 번: 신발을 정강이에 단단히 (같은 모양을 쓰는 곳 모두 바뀌고, 두 번 하지 않는다) */
function stiffenOnLoad(object: Object3D | null): void {
  if (object) stiffenFeet(object);
}

export function Player(): React.ReactElement {
  const characterId = useGameStore((s) => characterOf(s.profile));
  // 실내(집 안 · 헛간)는 발밑 동그란 그림자 (BlobShadow)
  const indoor = useWorldScene((s) => isIndoorScene(s.scene));
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const blob = useRef<Group>(null);
  /** 앉거나 일어나기 직전의 몸 자리 · 방향 (거기서 새 자리로 폴짝 옮겨 간다) */
  const hopFrom = useRef({ changedAt: 0, position: new Vector3(), facing: 0, lean: 0 });
  const walkPhase = useRef(0);
  const stepTimer = useRef(0);
  const limbs = useRef<Limbs>({});
  /** 오른팔 뼈 기준 손 자리. 모델을 불러온 뒤 한 번 잰다 (handInArm) */
  const hand = useRef<Vector3 | null>(null);
  const onBones = useCallback((bones: Record<string, Bone> | null) => {
    hand.current = null;
    limbs.current = bones
      ? {
          legL: bones.leg_L,
          legR: bones.leg_R,
          shinL: bones.shin_L,
          shinR: bones.shin_R,
          armL: bones.arm_L,
          armR: bones.arm_R,
        }
      : {};
  }, []);

  useFrame((_, rawDelta) => {
    // 탭이 백그라운드에서 돌아오면 delta 가 커서 순간이동한다. 한 프레임 길이를 묶는다.
    const dt = Math.min(rawDelta, 1 / 20);
    const walking = stepMovement(dt);
    if (!root.current || !body.current) return;

    // 밭처럼 높은 곳에 오르내릴 때는 톡 튀지 않게 빨리 따라간다
    const groundY = groundHeight(player.position.x, player.position.z);
    const y = root.current.position.y + (groundY - root.current.position.y) * Math.min(1, dt * 18);
    const seat = player.seat;
    const legBone = limbs.current.legL;
    const rock = seat ? rockAngle(seat, player.seatChangedAt) : 0;
    const seated = seat && seatedRoot(seat, legBone ? hipHeight(body.current, legBone) : 0.35, rock);
    if (hopFrom.current.changedAt !== player.seatChangedAt) {
      hopFrom.current.changedAt = player.seatChangedAt;
      hopFrom.current.position.copy(root.current.position);
      hopFrom.current.facing = root.current.rotation.y;
      hopFrom.current.lean = body.current.rotation.x;
    }
    root.current.position.set(
      player.position.x + (seated ? Math.sin(player.facing) * seated.forward : 0),
      seated ? seated.y : y,
      player.position.z + (seated ? Math.cos(player.facing) * seated.forward : 0),
    );
    root.current.rotation.y = player.facing;
    const hop = seatHop(player.seatChangedAt);
    if (hop) {
      const { position, facing } = hopFrom.current;
      if (!seated) root.current.position.y = groundY;
      root.current.position.lerpVectors(position, root.current.position, hop.ease);
      root.current.position.y += hop.lift;
      const turn = Math.atan2(Math.sin(player.facing - facing), Math.cos(player.facing - facing));
      root.current.rotation.y = facing + turn * hop.ease;
    }
    // 가구 위에서는 발밑 그림자를 감춘다 (공중에 뜬 동그라미로 보인다)
    if (blob.current) blob.current.visible = !seat;

    const t = performance.now() / 1000;
    let bob = 0;
    let tilt = 0;
    let lean = 0;
    let squash = 1;
    // 팔다리 목표 각도. legs/arms 는 앞뒤(x 축), raise 는 팔을 옆으로 드는 정도(z 축)
    let legSwing = 0;
    let kneeL = 0;
    let kneeR = 0;
    let armSwing = 0;
    let armForward = 0;
    let raise = 0.08;

    if (walking) {
      // 걸음 박자는 빠르기에 맞춘다 (느리면 느리게 튄다)
      walkPhase.current += dt * (6 + player.speed * 1.8);
      const step = Math.sin(walkPhase.current);
      // 팔다리가 움직이니 몸통 기우뚱은 조금만
      bob = Math.abs(step) * 0.07;
      tilt = step * 0.05;
      lean = 0.06;
      const strength = Math.min(1, player.speed / 3);
      legSwing = step * strength;
      armSwing = step * ARM_SWING * strength;
      // 다리가 앞으로 나오는 동안(허벅지가 앞으로 움직이는 동안) 무릎을 굽힌다. 왼쪽과 오른쪽은 반 박자 차이.
      // 왼 허벅지 각도는 -sin(박자) 라서, 각도가 줄어드는(앞으로 가는) 때는 cos(박자) > 0 이다
      const forwardL = Math.cos(walkPhase.current);
      kneeL = (Math.max(0, forwardL) * KNEE_BEND + Math.max(0, -forwardL) * KNEE_PUSH) * strength;
      kneeR = (Math.max(0, -forwardL) * KNEE_BEND + Math.max(0, forwardL) * KNEE_PUSH) * strength;
      stepTimer.current += dt;
      if (stepTimer.current > STEP_INTERVAL) {
        stepTimer.current = 0;
        // 집 안 · 아지트는 나무 바닥, 밖은 풀밭 발소리
        audio.play('step', hasWoodFloor(useWorldScene.getState().scene) ? 'wood' : 'grass');
      }
    } else {
      walkPhase.current = 0;
      stepTimer.current = STEP_INTERVAL * 0.6;
      squash = 1 + Math.sin(t * 2.4) * 0.015;
      armSwing = Math.sin(t * 1.6) * 0.04;
    }

    let spin = 0;
    const emote = player.emote;
    if (emote) {
      const age = (performance.now() - emote.startedAt) / 1000;
      if (emote.kind === 'happy' && age < HAPPY_SECONDS) {
        const k = age / HAPPY_SECONDS;
        bob += Math.sin(k * Math.PI) * 0.45;
        spin = k * Math.PI * 2;
        squash *= k < 0.15 ? 1 - (0.15 - k) * 0.8 : 1;
        // 만세: 두 팔을 옆으로 번쩍
        raise = 2.5 * Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5);
        legSwing = 0;
        armSwing = 0;
      } else if (emote.kind === 'interact' && age < INTERACT_SECONDS) {
        const k = Math.sin((age / INTERACT_SECONDS) * Math.PI);
        lean += k * 0.25;
        armForward = k * 1.1;
      } else {
        player.emote = null;
      }
    }

    // 낚시 자세: 오른팔을 앞으로 내밀어 낚싯대를 쥔다 (낚싯대는 연못 쪽 FishingGear 가 오른손 자리에 그린다)
    const fishing = player.pose === 'fishing' && !walking;
    if (fishing) armSwing = 0;

    // 앉기 · 눕기 (숨쉬기만 남는다)
    let legForward = 0;
    if (seat) {
      const lying = seat.pose === 'lie';
      if (lying) lean = LIE.lean;
      else {
        lean = rock;
        legForward = SIT.leg;
        kneeL = SIT.shin;
        kneeR = SIT.shin;
      }
      armSwing = 0;
      armForward = -(lying ? LIE.arm : SIT.arm);
      raise = lying ? LIE.raise : SIT.raise;
    }

    if (hop) lean = hopFrom.current.lean + (lean - hopFrom.current.lean) * hop.ease;

    body.current.position.y = bob;
    body.current.rotation.set(lean, spin, tilt);
    body.current.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));

    // 팔다리. 같은 쪽 팔다리는 반대로 (왼다리가 앞이면 왼팔은 뒤)
    const k = 1 - Math.exp(-(walking ? LIMB_FOLLOW_WALK : LIMB_FOLLOW) * dt);
    const { legL, legR, shinL, shinR, armL, armR } = limbs.current;
    // legSwing > 0 이면 왼다리가 앞(각도 −), 오른다리가 뒤
    ease(legL, legSwing > 0 ? -legSwing * LEG_FORWARD : -legSwing * LEG_BACK + legForward, 0, k);
    ease(legR, legSwing > 0 ? legSwing * LEG_BACK : legSwing * LEG_FORWARD + legForward, 0, k);
    // 무릎은 뒤로만 굽는다 (정강이를 +x 로 돌리면 발이 뒤로 간다)
    ease(shinL, kneeL, 0, k);
    ease(shinR, kneeR, 0, k);
    ease(armL, armSwing - armForward, raise, k);
    ease(armR, fishing ? -FISHING_ARM : -armSwing - armForward, -raise, k);

    // 오른손 자리를 알린다 (낚싯대). 뼈 위치는 지난 프레임 것이지만 서 있을 때만 쓰므로 괜찮다
    if (armR && !hand.current && body.current) hand.current = handInArm(body.current, armR);
    player.handReady = !!(armR && hand.current);
    if (armR && hand.current) player.hand.copy(hand.current).applyMatrix4(armR.matrixWorld);
  });

  return (
    <group ref={root}>
      {/* 실내에서는 실시간 그림자 대신 발밑 동그란 그림자 */}
      {indoor && (
        <group ref={blob}>
          <BlobShadow />
        </group>
      )}
      <group ref={body}>
        <GltfModel
          modelKey={MODELS.characters[characterId]}
          fallback={<ToyKid characterId={characterId} />}
          onBones={onBones}
          // 신발이 걸을 때 늘어나지 않게 정강이에 단단히 붙인다 (stiffenFeet, 처음 한 번)
          onLoaded={stiffenOnLoad}
        />
      </group>
    </group>
  );
}

/**
 * 오른팔 뼈 기준 손 자리. 오른팔에 붙은 점들 중 가장 아래(팔 끝)에 모인 점들의 가운데.
 * 뼈는 회전 없이 위치만 있으므로(autorig) 뼈 역행렬로 옮기면 바로 뼈 기준 좌표다.
 */
function handInArm(root: Group, armR: Bone): Vector3 | null {
  let mesh: SkinnedMesh | null = null;
  root.traverse((node) => {
    const skinned = node as SkinnedMesh;
    if (!mesh && skinned.isSkinnedMesh && skinned.skeleton.bones.includes(armR)) mesh = skinned;
  });
  if (!mesh) return null;
  const { geometry, skeleton, bindMatrix } = mesh as SkinnedMesh;
  const bone = skeleton.bones.indexOf(armR);
  const toBone = skeleton.boneInverses[bone].clone().multiply(bindMatrix);
  const position = geometry.getAttribute('position');
  const skinIndex = geometry.getAttribute('skinIndex');
  const skinWeight = geometry.getAttribute('skinWeight');
  const points: Vector3[] = [];
  for (let i = 0; i < position.count; i++) {
    let weight = 0;
    for (let j = 0; j < 4; j++) if (skinIndex.getComponent(i, j) === bone) weight += skinWeight.getComponent(i, j);
    if (weight < 0.6) continue;
    points.push(new Vector3().fromBufferAttribute(position, i).applyMatrix4(toBone));
  }
  if (points.length === 0) return null;
  const lowest = Math.min(...points.map((p) => p.y));
  const tip = points.filter((p) => p.y < lowest + 0.05);
  const center = tip.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(tip.length);
  // 손끝보다 조금 위를 쥔다
  center.y += 0.03;
  return center;
}

/** 모델이 아직 없을 때의 임시 캐릭터. 캐릭터마다 옷 색만 다르다 */
const LOOK: Record<CharacterId, { body: string; head: string }> = {
  boy: { body: '#f3c74f', head: '#6b4632' },
  girl: { body: '#f6a8bd', head: '#835a41' },
  farmer: { body: '#8fd8c4', head: '#e3cfa4' },
  dino: { body: '#8ed486', head: '#6fbf6a' },
  bunny: { body: '#fdfaf2', head: '#fdfaf2' },
  astro: { body: '#e8e8f0', head: '#b8a0e0' },
};

function ToyKid({ characterId }: { characterId: CharacterId }): React.ReactElement {
  const look = LOOK[characterId];
  return (
    <group>
      <mesh position-y={0.42} castShadow>
        <capsuleGeometry args={[0.24, 0.32, 6, 16]} />
        <meshStandardMaterial color={look.body} roughness={0.85} />
      </mesh>
      <mesh position-y={0.92} castShadow>
        <sphereGeometry args={[0.27, 24, 16]} />
        <meshStandardMaterial color="#f6d3ae" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.02, -0.03]} castShadow>
        <sphereGeometry args={[0.285, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={look.head} roughness={0.85} />
      </mesh>
      {[-0.09, 0.09].map((x) => (
        <mesh key={x} position={[x, 0.93, 0.25]}>
          <sphereGeometry args={[0.035, 12, 8]} />
          <meshStandardMaterial color="#4a3a2f" />
        </mesh>
      ))}
    </group>
  );
}
