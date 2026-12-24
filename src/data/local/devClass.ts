/**
 * 개발용 ?dev-class: 오프라인 시험 서버(5174)에 '시험반'(학생 비밀번호 켜짐)과 학생 '가나' · '다라'를 만들어 둔다.
 * 이미 있으면 그대로 쓴다 (비밀번호 · 진행도도 그대로). Firebase 설정이 없을 때만 불린다 (data/index) — 실제 학급에는 손대지 않는다.
 */
import type { RepositoryBundle } from '../repositories';

const CLASS_NAME = '시험반';
const STUDENTS = [
  { name: '가나', avatar: 'rabbit', character: 'boy' },
  { name: '다라', avatar: 'cat', character: 'girl' },
] as const;

export async function seedTestClass({ classes, player }: RepositoryBundle): Promise<void> {
  if (!new URLSearchParams(location.search).has('dev-class')) return;
  const room = (await classes.listClasses()).find((c) => c.name === CLASS_NAME) ?? (await classes.createClass(CLASS_NAME, null));
  await classes.setStudentPins(room.id, true);
  const all = await player.listProfiles();
  for (const { name, avatar, character } of STUDENTS) {
    const found = all.find((p) => p.displayName === name);
    if (!found) await player.createProfile(name, avatar, character, room.id);
    else if (found.classId !== room.id) await player.setClass(found.id, room.id);
  }
}
