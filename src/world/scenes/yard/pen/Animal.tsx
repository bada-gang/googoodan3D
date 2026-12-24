/**
 * 우리 안을 돌아다니는 동물 한 마리. 헛간에 넣은 동물(stall)은 정해진 자리에 서 있기만 한다.
 *
 * 동물 모델에는 뼈대가 없어서 몸 전체를 장난감처럼 움직인다.
 *  - 걷기: 통통 튀며 좌우로 뒤뚱
 *  - 서 있기: 숨쉬기 + 가끔 고개(몸) 돌리기, 닭은 가끔 쪼기 (가만히 있어도 움직인다 — ART_DIRECTION 5)
 *  - 먹기: 앞으로 숙였다 들었다
 *  - 기쁨: 폴짝
 */
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { MODELS } from '@/config/models';
import { useGameStore } from '@/state/gameStore';
import type { AnimalInstance, AnimalSpeciesId, PenAnimalId } from '@/types/game';
import { GltfModel } from '../../../rendering/assets';
import { Marker } from '../../../effects/effects';
import { useInteractable } from '../../../systems/interaction';
import { obstacles, type Obstacle } from '../../../state/runtime';
import { BlobShadow } from '../../../player/BlobShadow';
import { ANIMAL_BODY } from './penLayout';
import { useAnimalResting } from './animalRest';
import { animalPrompts, handleAnimalAction } from './animalActions';
import { type AnimalMotion, VISIT_EAT_MS, motions, randomSpot, settle, startSpot, stepDirection, troughVisit } from './animalWander';

/* ---------------------------------- 동물 ---------------------------------- */

export function Animal({
  animal,
  index,
  stall,
}: {
  animal: AnimalInstance;
  index: number;
  /** 헛간 자리 (scenes/barn/barnLayout 의 ANIMAL_SPOTS). 있으면 돌아다니지 않는다 */
  stall?: { x: number; z: number; facing: number };
}): React.ReactElement {
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const size = ANIMAL_BODY[animal.species];
  const produceReady = useGameStore((s) => s.animals.find((a) => a.id === animal.id)?.produceReady ?? false);
  // 생산물을 여러 번 받으면 잠시 쉰다 (zzz)
  const resting = useAnimalResting(animal.id);
  // 쉬기 시작하는 순간 한 번만 건초통 · 물통 앞으로 보낸다 (그 뒤로는 원래대로 돌아다닌다).
  // 처음 그릴 때 이미 쉬는 중이면(다시 들어온 경우) 보내지 않는다
  const wasResting = useRef(resting);
  const goToTrough = useRef(false);
  useEffect(() => {
    if (resting && !wasResting.current) goToTrough.current = true;
    wasResting.current = resting;
  }, [resting]);

  const motion = useMemo<AnimalMotion>(() => {
    const spot = stall ? { x: stall.x, z: stall.z } : startSpot(animal, index, size.radius);
    return {
      ...spot,
      radius: size.radius,
      reach: size.reach,
      facing: stall?.facing ?? Math.random() * Math.PI * 2,
      target: null,
      restUntil: performance.now() / 1000 + 1 + Math.random() * 3,
      emote: null,
      walkPhase: 0,
      moving: false,
      visit: null,
      faceTo: null,
    };
    // 처음 한 번만 정한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animal.id]);

  // 위치를 공유하고, 캐릭터가 동물을 뚫고 지나가지 않게 부딪힘을 단다
  const obstacle = useMemo<Obstacle & { kind: 'circle' }>(
    () => ({ kind: 'circle', x: motion.x, z: motion.z, radius: size.radius }),
    [motion, size.radius],
  );
  // 첫 화면을 그리기 전에(layout) 한 마리씩 차례로, 먼저 자리 잡은 동물과 겹치지 않게 놓는다
  useLayoutEffect(() => {
    if (!stall) settle(motion);
    obstacle.x = motion.x;
    obstacle.z = motion.z;
    motions.set(animal.id, motion);
    obstacles.set(`animal_${animal.id}`, obstacle);
    return () => {
      motions.delete(animal.id);
      obstacles.delete(`animal_${animal.id}`);
    };
    // 헛간 자리(stall)는 들어올 때 정해져 바뀌지 않는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animal.id, motion, obstacle]);

  useInteractable({
    id: `animal_${animal.id}`,
    position: () => ({ x: motion.x, z: motion.z }),
    range: size.radius + 1.2,
    prompts: () => animalPrompts(animal.id),
    onAction: (actionId) => handleAnimalAction(animal.id, actionId),
  });

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 1 / 20);
    const now = performance.now() / 1000;
    const busy = motion.emote && performance.now() - motion.emote.startedAt < (motion.emote.duration ?? 1200);

    // 쉬기 시작했다: 걷던 길을 버리고 건초통이나 물통 앞으로 (도착할 때까지, animalWander)
    if (goToTrough.current && !stall) {
      goToTrough.current = false;
      motion.visit = troughVisit(size.radius);
      motion.target = motion.visit.spot;
    }
    // 돌아다니기: 쉬다가 → 우리 안 아무 곳으로 걸어가기
    if (!stall && !motion.target && !busy && now > motion.restUntil) motion.target = randomSpot(motion);
    motion.moving = false;
    if (motion.target && !busy) {
      const dx = motion.target.x - motion.x;
      const dz = motion.target.z - motion.z;
      const distance = Math.hypot(dx, dz);
      const step = Math.min(distance, size.speed * dt);
      const arrived = distance < 0.1;
      // 다른 동물과 겹치게 되는 걸음은 딛지 않는다 (animalSpacing)
      const direction = arrived ? null : stepDirection(motion, dx / distance, dz / distance, step, now);
      if (arrived && motion.visit) {
        // 통에 닿았다: 통을 보고 먹기 · 마시기를 한 번 한 뒤 다시 자유롭게
        motion.faceTo = motion.visit.face;
        motion.visit = null;
        motion.target = null;
        motion.emote = { kind: 'eat', startedAt: performance.now(), duration: VISIT_EAT_MS };
        motion.restUntil = now + VISIT_EAT_MS / 1000 + 0.8;
      } else if (direction) {
        motion.x += direction.x * step;
        motion.z += direction.z * step;
        let diff = Math.atan2(direction.x, direction.z) - motion.facing;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        motion.facing += diff * Math.min(1, dt * 5);
        motion.moving = true;
      } else if (!motion.visit) {
        // 도착했거나 막혔다: 쉬었다가 다른 곳을 고른다 (쉬러 가는 중이면 그 자리에서 잠깐 기다린다)
        motion.target = null;
        motion.restUntil = now + 1.6 + Math.random() * 3.4;
      }
    }
    // 통 앞에서 먹는 동안 통 쪽으로 천천히 돈다
    if (motion.faceTo !== null) {
      let turnTo = motion.faceTo - motion.facing;
      turnTo = Math.atan2(Math.sin(turnTo), Math.cos(turnTo));
      motion.facing += turnTo * Math.min(1, dt * 4);
      if (!busy) motion.faceTo = null;
    }
    obstacle.x = motion.x;
    obstacle.z = motion.z;

    if (!root.current || !body.current) return;
    root.current.position.set(motion.x, 0, motion.z);
    root.current.rotation.y = motion.facing;

    let bob = 0;
    let lean = 0;
    let tilt = 0;
    let turn = 0;
    let squash = 1;
    if (motion.moving) {
      motion.walkPhase += dt * 11;
      const step = Math.sin(motion.walkPhase);
      bob = Math.abs(step) * 0.05;
      tilt = step * 0.07;
    } else {
      // 숨쉬기 + 가끔 고개(몸) 돌리기. 동물마다 박자를 달리해 한꺼번에 움직이지 않게
      const t = now + index * 1.7;
      squash = 1 + Math.sin(t * 2.2) * 0.018;
      turn = Math.sin(t * 0.7) * 0.25 * Math.max(0, Math.sin(t * 0.31));
      if (animal.species === 'chicken') lean = Math.max(0, Math.sin(t * 1.3)) ** 6 * 0.6;
    }
    if (motion.emote) {
      const age = (performance.now() - motion.emote.startedAt) / 1000;
      if (motion.emote.kind === 'eat' && age < (motion.emote.duration ?? 1200) / 1000) {
        lean = Math.abs(Math.sin(age * Math.PI * 2.5)) * 0.45;
      } else if (motion.emote.kind === 'happy' && age < 0.6) {
        bob += Math.sin((age / 0.6) * Math.PI) * 0.35;
      } else {
        motion.emote = null;
      }
    }
    // 앞으로 숙일 때는 앞발 쪽을 축으로 (뒤가 들리지 않게 조금 내린다)
    body.current.position.y = bob - lean * 0.05;
    body.current.rotation.set(lean, turn, tilt);
    body.current.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
  });

  return (
    <>
      <group ref={root}>
        {stall && <BlobShadow size={size.radius * 2.9} />}
        <group ref={body}>
          <GltfModel
            // 꿀벌은 여기 오지 않는다 (AnimalPen 이 우리 동물만 넘긴다)
            modelKey={MODELS.animals[animal.species as PenAnimalId]}
            fallback={<FallbackAnimal species={animal.species} />}
          />
        </group>
      </group>
      {produceReady && <Marker follow={() => motion} height={size.marker} />}
      {!produceReady && resting && <Marker follow={() => motion} height={size.marker} kind="sleep" />}
    </>
  );
}

function FallbackAnimal({ species }: { species: AnimalSpeciesId }): React.ReactElement {
  const { radius, color } = ANIMAL_BODY[species];
  return (
    <group>
      <mesh position-y={radius * 1.1} scale={[0.8, 0.75, 1.15]} castShadow>
        <sphereGeometry args={[radius, 18, 12]} />
        <meshStandardMaterial color={color} roughness={0.85} />
      </mesh>
      <mesh position={[0, radius * 1.6, radius * 1.05]} castShadow>
        <sphereGeometry args={[radius * 0.5, 16, 12]} />
        <meshStandardMaterial color={color} roughness={0.85} />
      </mesh>
    </group>
  );
}
