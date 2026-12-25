/**
 * 이미지 생성 프롬프트. 키는 src/config/assets.ts 의 ASSET_MANIFEST 와 같아야 한다.
 * 빠지거나 남는 키가 있으면 생성 스크립트가 시작하지 않는다.
 *
 * 규칙은 ART_DIRECTION.md 6번. 프롬프트는 영어로 쓴다 (생성 품질이 더 안정적이다).
 * 각 항목에는 "무엇"만 쓰고, 화풍·빛·배경은 종류(kind)별 공통 문장이 붙인다.
 */
import { ASSETS, furnitureTextureKey } from '@/config/assets';
import type { AssetKind } from '@/config/assets';

/** 모든 그림에 붙는 화풍 문장. ART_DIRECTION 1, 4 */
export const STYLE =
  'Stylized 3D game art for a cozy farming game for young children. ' +
  'Soft rounded low-poly shapes with smooth bevelled edges, matte clay-like materials, ' +
  'bright warm pastel colors, soft key light from the upper left, gentle soft shading toward the lower right. ' +
  'Simple, clean, toy-like, charming but not babyish. ' +
  'Absolutely no text, letters, numbers, logos, labels or watermarks anywhere in the image.';

/** 종류별 공통 문장 */
export const KIND_PROMPT: Record<Exclude<AssetKind, 'thumbnail'>, (subject: string) => string> = {
  icon: (subject) =>
    `${STYLE} A single game item icon: ${subject}. ` +
    'Seen from slightly above in three-quarter view, centered, filling about 80% of the frame. ' +
    'Isolated object only: no ground, no floor, no cast shadow, no frame, no border.',
  particle: (subject) =>
    `${STYLE} A single small visual effect sprite: ${subject}. ` +
    'Centered, filling about 70% of the frame, simple flat-ish shape that reads clearly when tiny. ' +
    'Isolated, no ground, no shadow, no border.',
  texture: (subject) =>
    `${STYLE} A seamless tileable square texture, viewed straight from above: ${subject}. ` +
    'Perfectly even, flat lighting across the whole image: no directional shadows, no vignette, ' +
    'no darker corners, no single focal point. Low detail, soft hand-painted look, gentle color variation. ' +
    'The pattern must continue naturally across all four edges.',
  background: (subject) =>
    `${STYLE} A wide landscape scene: ${subject}. ` +
    'Bright daytime, soft clouds, slight depth haze toward the horizon.',
};

/**
 * 생성 후 색 보정. 다시 생성하지 않고 후처리(--reprocess)만으로 바뀐다.
 * saturation / brightness 는 1 이 그대로.
 */
export const ART_ADJUST: Record<string, { saturation?: number; brightness?: number }> = {
  // 생성된 잔디가 팔레트(#a8d66f)보다 쨍하다
  [ASSETS.textures.grass]: { saturation: 0.82 },
  // 귤: 더 쨍하고 먹음직스럽게 (사용자 요청)
  [ASSETS.crops.tangerine]: { saturation: 1.3, brightness: 1.04 },
};

/**
 * 무늬가 흩어진 벽지 · 바닥: 생성 그림에서 또렷한 무늬만 오려 이 개수(가로 × 줄)로 다시 놓는다 (scripts/lib/motifPattern).
 * 보통 질감처럼 가장자리를 섞으면 흐린 유령 무늬가 생긴다. 숫자만 바꾸고 --reprocess 하면 촘촘함이 바뀐다.
 */
export const ART_PATTERN: Record<string, { cols: number; rows: number }> = {
  [ASSETS.textures.wallStar]: { cols: 2, rows: 3 },
  [ASSETS.textures.wallCloud]: { cols: 3, rows: 3 },
  [ASSETS.textures.wallHeart]: { cols: 3, rows: 3 },
  [ASSETS.textures.wallLeaf]: { cols: 3, rows: 3 },
  [ASSETS.textures.wallStrawberry]: { cols: 3, rows: 3 },
  // 별빛 바닥: 처음(촘촘)과 듬성듬성의 중간 (사용자 요청)
  [ASSETS.textures.floorStar]: { cols: 4, rows: 4 },
};

/** 키별 "무엇" */
export const ART_PROMPTS: Record<string, string> = {
  /* ---- 이름 목록 아바타: 동물 얼굴 ---- */
  [ASSETS.avatars.rabbit]: 'the head of a cute cream-white rabbit with long upright ears and pink inner ears, front view, friendly smile',
  [ASSETS.avatars.bear]: 'the head of a cute light-brown teddy bear with round ears, front view, friendly smile',
  [ASSETS.avatars.cat]: 'the head of a cute orange tabby cat with pointed ears, front view, friendly smile',
  [ASSETS.avatars.fox]: 'the head of a cute orange fox with a white muzzle and pointed ears, front view, friendly smile',
  [ASSETS.avatars.bird]: 'the head of a cute round sky-blue bird with a small yellow beak, front view, friendly',
  [ASSETS.avatars.frog]: 'the head of a cute bright-green frog with big round eyes on top, front view, wide friendly smile',
  // 2026-11 추가: 허스키 느낌 강아지 (사용자 요청)
  [ASSETS.avatars.dog]:
    'the head of a cute husky puppy, front view, friendly smile: grey and white fur with the classic husky face mask (white face, grey forehead and cheeks), ' +
    'two pointed upright triangle ears with pink inner ears, big bright light-blue eyes, small round black nose',

  /* ---- 수확물 ---- */
  [ASSETS.crops.apple]: 'one glossy red apple (#e8524a) with a short brown stem and one small green leaf',
  [ASSETS.crops.orange]: 'one round orange fruit (#f2953a) with dimpled peel and a small green leaf',
  [ASSETS.crops.peach]: 'one soft pink peach (#f7a3a0) with a blush of red and one green leaf',
  [ASSETS.crops.cherry]: 'a pair of shiny dark-red cherries (#d1385c) joined by green stems with one leaf',
  [ASSETS.crops.grape]: 'one bunch of purple grapes (#8f6fc4) with a short vine stem and one green leaf',
  [ASSETS.crops.persimmon]: 'one orange persimmon fruit (#ea8034), slightly flattened, with a green four-petal calyx on top',
  [ASSETS.crops.banana]: 'one hand of three plump curved yellow bananas (#f6d24a) joined at a short green stem, with small brown tips',
  [ASSETS.crops.blueberry]: 'a small cluster of five round dusty-blue blueberries (#4f6fc4) with tiny star-shaped crowns, on a short twig with one small green leaf',
  [ASSETS.crops.egg]: 'one smooth cream-white chicken egg standing upright',
  // 염소의 생산물: 치즈 (키는 옛 이름 goatMilk 그대로 — 저장된 가방과 맞춰야 한다)
  [ASSETS.crops.goatMilk]: 'a cute wedge of creamy pale-yellow goat cheese (#f4e3a1) with a few round holes, next to a small round cheese wheel with a soft white rind, simple chunky shapes',
  [ASSETS.crops.wool]: 'a fluffy bundle of soft white sheep wool, like a cloud, tied with a pink ribbon',
  [ASSETS.crops.milk]: 'a glass bottle of fresh white milk with a sky-blue cap',
  // 2026-11 추가: 귤 · 키위 · 벌꿀
  [ASSETS.crops.tangerine]: 'one small round bright orange mandarin tangerine (#f59a2a), slightly flattened, with a softly dimpled peel and two small glossy green leaves on a short stem',
  [ASSETS.crops.kiwi]: 'one whole oval kiwi fruit with fuzzy brown skin (#8a6a3c) next to one kiwi cut in half showing bright green juicy flesh (#8cc63f) with a pale cream center and a ring of tiny black seeds',
  // 2026-12 추가: 밤 · 용과
  [ASSETS.crops.chestnut]: 'one round open chestnut burr with short chunky yellow-green soft spikes (#a9b85a), split open to show two plump glossy dark-brown chestnuts (#8a4b2a) with pale tan bases sitting inside a cream-colored lining',
  [ASSETS.crops.dragonfruit]: 'one whole oval dragon fruit (pitaya) with vivid hot-pink skin (#e8428c) and thick soft leaf-like scales with bright green tips, next to one dragon fruit cut in half showing white flesh full of tiny black seeds',
  // 쥐를 쫓아라! 최고 기록 메달
  [ASSETS.crops.medal]: 'one shiny round gold medal (#f6c453) with a small cute gray mouse face and a tiny hay bale embossed on it, hanging from a short red-and-white striped ribbon, a few small sparkles',
  [ASSETS.crops.honey]: 'a round glass honey jar full of glowing golden honey (#f2b632) with a red-and-white checkered cloth lid tied with a string, and a wooden honey dipper leaning against it with a drip of honey',

  /* ---- 물고기: 옆모습, 머리가 왼쪽 ---- */
  [ASSETS.crops.minnow]: 'one tiny slender silver-gray minnow fish (#b9c9d6) with a pale belly and big round eye, side view, head pointing left',
  [ASSETS.crops.loach]: 'one long slim wiggly olive-brown pond loach fish (#a08a5c) with small speckles and tiny whiskers around the mouth, side view, head pointing left',
  [ASSETS.crops.crucian]: 'one round chubby golden-olive crucian carp fish (#b8a36a) with a tall back and soft fins, side view, head pointing left',
  [ASSETS.crops.catfish]: 'one smooth dark gray-brown catfish (#6f6a5e) with a wide flat head and long whiskers, side view, head pointing left',
  [ASSETS.crops.trout]: 'one rainbow trout fish with a silver body, a soft pink-red stripe along its side (#e59a9a) and small dark spots, side view, head pointing left',
  [ASSETS.crops.carp]: 'one big plump Japanese nishikigoi koi carp fish with a glossy pearly white body covered in bold bright orange-red patches (#e8743b) and a few small black patches, large shiny scales, long flowing graceful fins and tail, two short whiskers, side view, head pointing left',
  [ASSETS.crops.goldfish]: 'one bright orange goldfish (#f08a3c) with a round body and a long flowing double tail fin, side view, head pointing left',
  [ASSETS.crops.mackerel]: 'one sleek mackerel fish with a shiny blue-green back with dark wavy stripes (#5f8fae) and a bright silver belly, a forked tail, side view, head pointing left',
  [ASSETS.crops.squid]: 'one cute pale pink-cream squid (#f0c9b8) seen from the side at a slight diagonal, head pointing up-right: a slender tall torpedo-shaped mantle (much longer than wide) with two small triangular fins at its pointed tip, big round friendly eyes near the bottom of the mantle. From under the eyes the arms flow down-left, spread out like an open fan with a clear gap between every arm: EXACTLY TEN in total, eight shorter tapered arms and two clearly longer thin tentacles ending in small diamond-shaped club tips. No arm overlaps or hides behind another, so a child can count exactly 10',
  // 2026-12 다시 그림: 번개가 있어 전기뱀장어처럼 보였다 (사용자 요청)
  [ASSETS.crops.eel]: 'one ordinary Korean freshwater eel (baemjangeo): a long smooth slippery snake-like body with a dark charcoal-olive back (#4f5140) and a creamy white belly, one long low fin running along its back all the way around the thin pointed tail, one tiny rounded side fin behind the head, a small friendly round eye and a gentle little smile, body curved in a relaxed S shape, NO lightning, NO electricity, NO sparks, NO yellow, NO blue, no spots, side view, head pointing left',
  [ASSETS.crops.octopus]: 'one cute round reddish-orange octopus (#d9775f) with a big soft head, friendly eyes and EXACTLY EIGHT curly tentacles with small pale suction cups, front view, perfectly left-right symmetrical: EXACTLY FOUR tentacles on the left half and EXACTLY FOUR on the right half, eight in total, fanned out evenly around the lower body with clear gaps between them, none overlap or hide behind another, so a child can count exactly 8',
  [ASSETS.crops.treasureMap]: 'one old rolled-open parchment treasure map (#d9b77a) with slightly torn edges, a dotted path and a big red X mark, tied with a small brown string, a few water drops on it',
  [ASSETS.crops.bottle]: 'one small clear sea-green glass bottle (#9fd3c7) with a cork, a rolled paper letter tied with a red string inside it',
  [ASSETS.crops.pearl]: 'one huge giant clam shell, open, with a thick wavy pink-and-cream rim (#f3d9e2), holding one very big shiny round white pearl inside, with a soft glow and sparkles',
  [ASSETS.crops.crown]: 'one magnificent golden crown of the Dragon King of the sea from Korean folk tales: a gold crown with a small coiled friendly dragon on the front, decorated with sea-blue jade, pink coral and white pearls, with a soft golden glow and a few sparkles',
  [ASSETS.crops.salmon]: 'one big majestic legendary salmon fish with silver-pink scales and a coral-orange belly (#f2785a), a soft golden glow and a few small sparkles around it, leaping in a gentle arc, side view, head pointing left',
  // 2026-11 추가: 물고기 8 + 보물 4
  [ASSETS.crops.paleChub]: 'one small slender Korean pale chub fish (Zacco platypus, pirami) with a shiny silver body, several soft vertical pastel blue-green and pink bands on its sides (#9cc7c0), a big round eye and a slightly long lower fin, side view, head pointing left',
  [ASSETS.crops.crab]: 'one cute orange-red Korean swimming crab (kkotge, #e0674a) seen from the front and slightly above: a wide flat shell with a sharp point on each side, friendly eyes on short stalks, two big claws raised up happily, perfectly left-right symmetrical with EXACTLY FOUR legs on the left side and EXACTLY FOUR legs on the right side, the last pair of legs flat like small paddles, clear gaps between all legs so a child can count them',
  [ASSETS.crops.hairtail]: 'one very long thin ribbon-like cutlassfish (hairtail fish) with a shiny bright metallic silver body (#d7dde6), no tail fin: the body tapers into a long thin pointed thread, a long low fin running along its whole back, a big round eye and a cheeky grin with tiny sharp teeth, curved in a gentle wave, side view, head pointing left',
  [ASSETS.crops.pufferfish]: 'one cute pufferfish fully puffed up into a round ball (#efd98c): cream-yellow body with a few brown spots on its back, many small soft rounded spikes all over, tiny fins, a small pouty mouth and big round surprised eyes, side view, head pointing left',
  [ASSETS.crops.flounder]: 'one flat oval flounder fish (#b8996f) seen from above lying flat: sandy brown with soft darker speckles, BOTH round eyes close together on the same side of its head, a frilly fin running all around the edge of its body, a small fan-shaped tail, head pointing left',
  [ASSETS.crops.stingray]: 'one cute stingray (#8fa9bd) seen from above: a wide flat diamond-shaped body like a kite with soft wavy wing-like fins, pale blue-gray with a lighter edge, two small friendly eyes on top, a long thin whip-like tail',
  [ASSETS.crops.tuna]: 'one big powerful bluefin tuna fish with a dark navy-blue back (#355c8a) and a shiny silver belly, a thick torpedo-shaped body, a row of small yellow finlets near the tail, a stiff crescent-moon-shaped tail fin, side view, head pointing left',
  [ASSETS.crops.sturgeon]: 'one big long ancient-looking sturgeon fish (#7f8c8e): a long pointed shovel-like snout with four small whiskers underneath, rows of bony diamond-shaped plates along its gray back and sides, a shark-like tail with a longer upper lobe, side view, head pointing left',
  // 2026-12 추가: 물고기 7 + 보물 1
  [ASSETS.crops.shrimp]: 'one cute plump coral-pink shrimp (#f2a58c) with a curved segmented body with soft darker stripes, two long thin feelers, a big round friendly eye, small neat legs under its body and a small fan-shaped tail, side view, head pointing left',
  [ASSETS.crops.clownfish]: 'one cute clownfish with a bright orange body (#f58a3a), EXACTLY THREE wide white vertical bands with thin black edges, rounded fins with black tips, a big round friendly eye, side view, head pointing left',
  [ASSETS.crops.jellyfish]: 'one cute jellyfish with a soft round dome-shaped lavender bell (#c9b8ef) with a pale pink frilly edge, two friendly eyes and a small smile, several soft wavy tentacles hanging down with clear gaps between them, solid opaque pastel colors, front view',
  [ASSETS.crops.seaBream]: 'one beautiful red sea bream fish (Korean chamdom) with a tall oval pinkish-red body (#ee7f86) and a silvery-pink belly, small sparkling bright blue dots scattered on its upper back, a spiny fin along its back, a rounded forehead, a forked tail, side view, head pointing left',
  [ASSETS.crops.anglerfish]: 'one cute funny anglerfish with a round chubby dark brown body (#7a5f56), a huge wide grinning mouth with small uneven teeth, small friendly eyes, tiny fins, and a thin curved stalk on its forehead with a small glowing yellow light ball at the end, friendly not scary, side view, head pointing left',
  [ASSETS.crops.sunfish]: 'one cute ocean sunfish (Mola mola) with a big flat round gray-blue body (#a9bccb) and a paler belly, one tall pointed fin straight up on top and one tall pointed fin straight down below, NO normal tail: the back end is cut off short with a low wavy rounded edge, a tiny surprised round mouth and a big round eye, side view, head pointing left',
  [ASSETS.crops.coelacanth]: 'one big majestic legendary coelacanth, an ancient living-fossil fish: a thick sturdy deep-blue body (#3f5fa3) with large rough scales and scattered pale white-blue spots, chunky fleshy limb-like lobed fins that look almost like little legs, a broad three-part rounded tail with a small middle tuft, a wise friendly big eye, a soft golden glow and a few small sparkles around it, side view, head pointing left',
  [ASSETS.crops.magicLamp]: 'one magical antique golden oil lamp from an old fairy tale (#e9b949) with a long curved spout, a curly handle and a small domed lid, decorated with a few blue and purple gems, a small swirl of soft purple-blue magic smoke rising from the spout with ONE single bright shining star in it, a soft golden glow and a few sparkles, no face, no character, side view',
  [ASSETS.crops.rubberDuck]: 'one classic bright yellow rubber duck bath toy (#f6d24a) with an orange beak and small black eyes, shiny and wet with a few water drops on it, side view, facing left',
  [ASSETS.crops.baleen]: 'one handful of blue whale baleen: a bundle of five long gently curved flat baleen plates with fine hair-like fringes at their tips, tied together in the middle with a thin rope, shimmering sky-blue and pearly silver (#bfe3f2) with a soft magical glow and a few sparkles around it',
  [ASSETS.crops.coinPouch]: 'one plump brown leather coin pouch of a pirate king, tied with a red cord, its top open and overflowing with shiny gold coins (#f6c453) and one small red gem, a little gold anchor charm hanging from the cord, a soft golden shine',
  // 인어공주의 목소리로 만든 머리핀 (키는 옛 이름 mermaidComb 그대로)
  [ASSETS.crops.mermaidComb]: 'one magical hairpin made from the singing voice of a mermaid princess: an elegant pearly pink-and-aqua hairpin (#f4b8d0) whose head is a small spiral seashell with soft glowing sound-wave ripples and two tiny floating music notes made of light curling out of it, one small teardrop pearl dangling below, a soft dreamy pink-and-aqua magical glow and a few sparkles',

  /* ---- 씨앗 봉투: 글자 대신 열매 그림 ---- */
  [ASSETS.seeds.apple]: 'a small kraft-paper seed packet, folded at the top, with a picture of a red apple printed on the front',
  [ASSETS.seeds.orange]: 'a small kraft-paper seed packet, folded at the top, with a picture of an orange fruit printed on the front',
  [ASSETS.seeds.peach]: 'a small kraft-paper seed packet, folded at the top, with a picture of a pink peach printed on the front',
  [ASSETS.seeds.cherry]: 'a small kraft-paper seed packet, folded at the top, with a picture of two red cherries printed on the front',
  [ASSETS.seeds.grape]: 'a small kraft-paper seed packet, folded at the top, with a picture of a bunch of purple grapes printed on the front',
  [ASSETS.seeds.persimmon]: 'a small kraft-paper seed packet, folded at the top, with a picture of an orange persimmon printed on the front',
  [ASSETS.seeds.banana]: 'a small kraft-paper seed packet, folded at the top, with a picture of a bunch of yellow bananas printed on the front',
  [ASSETS.seeds.blueberry]: 'a small kraft-paper seed packet, folded at the top, with a picture of a cluster of blue blueberries printed on the front',
  [ASSETS.seeds.tangerine]: 'a small kraft-paper seed packet, folded at the top, with a picture of an orange tangerine with a green leaf printed on the front',
  [ASSETS.seeds.kiwi]: 'a small kraft-paper seed packet, folded at the top, with a picture of a green kiwi fruit cut in half printed on the front',
  [ASSETS.seeds.chestnut]: 'a small kraft-paper seed packet, folded at the top, with a picture of two glossy brown chestnuts in an open green spiky burr printed on the front',
  [ASSETS.seeds.dragonfruit]: 'a small kraft-paper seed packet, folded at the top, with a picture of a hot-pink dragon fruit with green-tipped scales printed on the front',

  /* ---- 코드로 만드는 놀이기구의 가게 그림 (3D 모델이 없어 따로 그린다) ---- */
  [furnitureTextureKey('jungle_gym')]: 'a wide low playground climbing frame (jungle gym) made of thick rounded bars: a bottom layer 4 cells wide and 3 cells deep and one cell high with red posts and yellow bars, and on top of it in the middle a smaller section 2 cells wide and 1 cell deep with blue bars and small yellow caps on the posts',
  [furnitureTextureKey('swing')]: 'a playground swing set: a sky-blue (#7fb8e6) A-frame with two swings hanging on chains, each with a yellow seat',

  /* ---- 잡화: 낚싯대 (config/rods) ---- */
  [ASSETS.tools.rodBamboo]: 'a sturdy fishing rod made of thick light-green bamboo (#9cc46a) with visible joints, a wooden reel and a line with a red-and-white float, lying diagonally',
  [ASSETS.tools.rodStar]: 'a sparkly fishing rod in soft lavender and sky blue (#a996d8) with a little gold star on its tip, a round silver reel and tiny twinkles, lying diagonally',
  // 포세이돈의 낚싯대 (키는 옛 이름 rodDragon 그대로)
  [ASSETS.tools.rodDragon]: 'a magnificent golden fishing rod of Poseidon, the sea god (#f6c453): the tip of the rod ends in a small golden trident head with three prongs, the handle wrapped in sea-blue cloth and decorated with small seashells, pearls and a curling sea-wave pattern, a soft golden glow and a few sparkles, lying diagonally',

  /* ---- UI ---- */
  [ASSETS.ui.coin]: 'one thick shiny gold coin (#f6c453) with a simple embossed star in the middle, tilted slightly',
  [ASSETS.ui.star]: 'one chunky puffy gold star (#f6c453) with rounded points',
  [ASSETS.ui.basket]: 'a small woven wicker basket with a handle, light wood color, empty',
  [ASSETS.ui.waterCan]: 'a small sky-blue (#7fb8e6) watering can with a long spout',
  [ASSETS.ui.feedBag]: 'a small burlap sack of animal feed, tied at the top, with a few golden grains spilling out',
  [ASSETS.ui.chest]: 'a closed wooden treasure chest with rounded lid, gold trim and a gold clasp',
  [ASSETS.ui.chestOpen]: 'an open wooden treasure chest with gold trim, soft golden glow and small sparkles rising from inside',

  /* ---- 질감 ---- */
  [ASSETS.textures.grass]: 'short soft lawn grass, fresh light green (#a8d66f) with slightly lighter and darker green tufts',
  [ASSETS.textures.soil]: 'tilled farm soil, warm brown (#a9764c) with soft furrows and tiny pebbles',
  [ASSETS.textures.path]: 'a packed sandy dirt path, pale beige (#e3cfa4) with a few small smooth pebbles',
  [ASSETS.textures.wall]: 'plain interior wallpaper, almost pure white (#f6f6f6) with an extremely faint paper grain',
  [ASSETS.textures.wallStar]: 'interior wallpaper, almost pure white (#f6f6f6) background with a few small light-gray five-pointed stars. SPARSE pattern: only about 6 motifs in the whole image, spread far apart with lots of plain empty background between them, nothing crowded. Every motif is fully solid, bright and opaque, all the same strength: no faded, pale, ghostly or semi-transparent motifs',
  [ASSETS.textures.floor]: 'light wooden floor planks running horizontally, very pale near-white wood (#f2f2f2) with faint light-gray grain lines',
  [ASSETS.textures.floorCheck]: 'floor tiles in a checkerboard pattern of near-white (#f6f6f6) and light gray (#d8d8d8) squares, 4 by 4 squares',
  [ASSETS.textures.water]:
    'clear stylized pond water surface like the water in a cozy toy fountain: bright clear turquoise (#4fc3e0) with soft lighter cyan wavy ripple highlights and gentle rounded caustic light patterns, a few tiny white sparkles',
  [ASSETS.textures.floorCarpet]: 'a soft woven carpet, near-white (#f4f4f4) with a subtle light-gray diamond weave pattern',
  // 2026-11 추가 벽지 · 바닥재. 색까지 그린다 (방에서는 흰색으로 곱해 그대로 보인다)
  [ASSETS.textures.wallCloud]: 'children room wallpaper: a plain soft pale sky-blue (#d9ecfa) background with a few small fluffy white clouds. SPARSE pattern: only about 6 motifs in the whole image, spread far apart with lots of plain empty background between them, nothing crowded',
  [ASSETS.textures.wallStripe]: 'children room wallpaper with even vertical stripes, alternating soft cream (#fbf3e6) and pale coral pink (#f3c9c4), 6 stripes across',
  [ASSETS.textures.wallHeart]: 'a simple wallpaper pattern made ONLY of small plain pastel pink heart shapes (#f6b8c8) on a plain soft cream-white background (#fdf5f2). Nothing else at all: no animals, no buildings, no objects, no other shapes, only hearts. SPARSE pattern: only about 6 motifs in the whole image, spread far apart with lots of plain empty background between them, nothing crowded',
  [ASSETS.textures.wallLeaf]: 'children room wallpaper: a plain soft pale mint (#eef7ea) background with a few small simple green leaves (#9dcf8f) at different angles. SPARSE pattern: only about 6 motifs in the whole image, spread far apart with lots of plain empty background between them, nothing crowded',
  [ASSETS.textures.wallStrawberry]: 'children room wallpaper: a plain soft cream-white (#fff8f2) background with a few small cute red strawberries (#ea6a6a) with green tops. SPARSE pattern: only about 6 motifs in the whole image, spread far apart with lots of plain empty background between them, nothing crowded. Every motif is fully solid, bright and opaque, all the same strength: no faded, pale, ghostly or semi-transparent motifs',
  [ASSETS.textures.floorMarble]: 'polished white marble floor tiles (#f4f4f2) with very soft pale gray veins and thin light-gray grout lines, 2 by 2 tiles',
  // 별빛 바닥 전용 (별빛 벽지와 따로): 별을 듬성듬성. 흰 바탕 × 바닥 색
  [ASSETS.textures.floorStar]: 'floor surface: almost pure white (#f6f6f6) background with small light-gray five-pointed stars, a moderately spaced pattern: about 14 motifs in the whole image, evenly spread with comfortable empty space between them. Every motif is fully solid, bright and opaque, all the same strength: no faded, pale, ghostly or semi-transparent motifs',

  /* ---- 배경 ---- */
  [ASSETS.environment.title]:
    'a cozy little farm village seen from a slightly elevated angle: a small cream house with a coral-red roof on the left, ' +
    'a row of round fruit trees, a fenced pen with chickens and fluffy sheep on the right, rolling green hills behind, ' +
    'blue sky. Keep the center of the image calm and open (a menu panel will cover the center)',

  // 창밖 풍경 (2026-11). 창에 그대로 보이는 그림이라 글자 · 사람 · 동물 없이 차분하게
  [ASSETS.environment.homeWindow]:
    'the view through a cozy cottage window at the back of the house: a strip of soft green lawn in the near foreground, ' +
    'behind it a dense grove of round leafy green trees of different heights filling most of the view, ' +
    'a little bright blue sky with soft clouds peeking above the treetops. Calm, simple shapes, no buildings, no people, no animals, no window frame',
  [ASSETS.environment.barnWindow]:
    'the view through a high loft window of a farm barn: the leafy round tops of tall green trees across the lower half, ' +
    'bright blue sky with a few soft white clouds filling the upper half. Calm, simple shapes, no buildings, no people, no animals, no window frame',

  // 둥근 창이라 가운데 정사각형만 보인다 — 중요한 것은 가운데에
  [ASSETS.environment.hideoutWindow]:
    'a bird\'s-eye view looking down over a tiny cozy farm village from the top of a tall tree: ' +
    'gathered in the CENTER of the image, one cream cottage with a terracotta red-orange tiled roof, one red wooden barn with white trim beside a small fenced green meadow, ' +
    'a few neat brown vegetable plots with small round fruit trees, a sandy path winding between them toward two little market stalls with striped awnings and a small blue pond. ' +
    'Soft green hills and a thin band of bright blue sky with soft clouds at the top. Big simple chunky shapes readable at a very small size, ' +
    'no people, no animals, no text, no window frame, no branches in front',

  /* ---- 헛간 밤 미니 게임 '쥐를 쫓아라!' ---- */
  [ASSETS.mouseChase.wall]:
    'the inside wall of a cozy wooden barn at night: vertical wooden planks in calm deep blue moonlit tones (#2b3352 to #3a456b) with soft lighter wood grain, a few gentle pale moonlight streaks, simple and dark enough for bright game objects to stand out',
  [ASSETS.mouseChase.bale]:
    'one rectangular golden hay bale (#e3b04b) seen from the front at a slight angle from above, wrapped around by two thin plain brown twine lines that simply go straight around the bale, NO bows, NO knots, NO ribbons, a few loose straws, chunky and toy-like, wider than tall',
  [ASSETS.mouseChase.mouseRun]:
    'one cute small gray mouse (#9a9ca6) running happily to the right, side view, big round pink ears, a tiny pink nose, big shiny eyes, a long curvy pink tail, cheeky playful expression, friendly not scary',
  [ASSETS.mouseChase.mouseScared]:
    'one cute small gray mouse (#9a9ca6) jumping up in surprise, front view, big round pink ears standing up, wide surprised eyes, tiny paws raised, long curvy pink tail, a small comic surprise mark above its head, funny not scary',

  /* ---- 연출 ---- */
  [ASSETS.particles.star]: 'one small glowing golden yellow star',
  [ASSETS.particles.sparkle]: 'one four-pointed white and pale-gold twinkle sparkle',
};
