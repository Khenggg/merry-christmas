import type { AtmosphereMode } from '../components/StoryAtmosphereCanvas'

export type StorySceneId =
  | 'prologue'
  | 'cafe_matcha'
  | 'midnight_room'
  | 'saigon_lobby'
  | 'toro_mic'
  | 'dec_third_quote'
  | 'everyday_warmth'
  | 'long_distance'
  | 'christmas_promise'

export interface StoryChapter {
  id: StorySceneId
  chapterLabel: string
  title: string
  lines: string[]
  buttonLabel: string
  /** Live 60fps 2D Canvas atmospheric weather & particle mode */
  atmosphere: AtmosphereMode
  /** Reading duration in ms when Auto-Play cinema mode is enabled */
  autoPlayMs: number
  /** Sky palette mood */
  mood:
    | 'midnight'
    | 'rain_cafe'
    | 'dorm_night'
    | 'saigon'
    | 'gaming'
    | 'dec_sunset'
    | 'warm_chat'
    | 'distance_sky'
    | 'golden'
}

export interface ReplyMoodOption {
  emoji: string
  label: string
  value: string
}

/**
 * Linh (Cáo nhỏ / ông chã — KTX Khu A ĐHQG TP.HCM)
 * & Như Ngọc (Thỏ nhỏ / bà chã / công chúa — Lê Hồng Phong, Đông Ninh, Khánh Hòa)
 * 9-Chapter Full-Screen Animated SVG + 60fps Canvas Love Story for Christmas 25/12.
 */
export const LOVE_STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'prologue',
    chapterLabel: 'MỞ ĐẦU',
    title: 'Gửi bà chã nhỏ của anh...',
    lines: [
      'Như Ngọc ơi — công chúa, bé iu của anh.',
      'Trước khi mở món quà Noel 25/12 này, ngồi lại với anh một chút nha. Anh muốn kể lại chuyện của chú Cáo, từ mấy ngày lủi thủi một mình cho tới khi Thỏ nhỏ bước vô.',
    ],
    buttonLabel: 'Nghe anh kể nè →',
    atmosphere: 'snow_stars',
    autoPlayMs: 7200,
    mood: 'midnight',
  },
  {
    id: 'cafe_matcha',
    chapterLabel: 'CHƯƠNG I',
    title: 'Mấy buổi chiều ngồi một mình bên ly matcha',
    lines: [
      'Trước lúc gặp em, ngày nào của anh cũng trôi qua êm ru mà trống trải lắm — cứ một mình ra quán quen, gọi ly matcha đá rồi ngồi học.',
      'Lâu lâu thấy mấy cặp đôi che chung cây dù đi ngang ngoài cửa kính mưa, anh cũng chỉ nhìn theo rồi thầm nghĩ... ước gì mình cũng có ai đó để kể chuyện mỗi ngày.',
    ],
    buttonLabel: 'Còn mấy buổi tối về phòng... →',
    atmosphere: 'rain_glass',
    autoPlayMs: 7800,
    mood: 'rain_cafe',
  },
  {
    id: 'midnight_room',
    chapterLabel: 'CHƯƠNG II',
    title: 'Những đêm 1 giờ sáng lặng thinh',
    lines: [
      'Thật ra anh từng sợ mở lòng lắm — sợ thương rồi lại đau, cũng sợ mình chưa đủ vững vàng để lo được cho người mình thương.',
      'Nên tối về phòng anh cứ nằm lướt truyện tới 1 giờ sáng, nghĩ lung tung đủ thứ trong im lặng, chỉ mong mau tới sáng để khỏi phải suy nghĩ nữa...',
    ],
    buttonLabel: 'Cho tới một cái duyên tình cờ... →',
    atmosphere: 'rain_glass',
    autoPlayMs: 7800,
    mood: 'dorm_night',
  },
  {
    id: 'saigon_lobby',
    chapterLabel: 'CHƯƠNG III',
    title: 'Chiếc thẻ chung cư & 1 năm rưỡi sau',
    lines: [
      'Lần đầu gặp ở Sài Gòn, hai đứa đâu có nói chuyện gì nhiều — chỉ nhớ hôm đó em đi lạc, không có thẻ lên chung cư nên anh dẫn em đi lên.',
      'Ai dè tận 1 năm rưỡi sau, tự dưng em nhắn trên TikTok hỏi thăm dạo này anh khỏe không. Lúc đầu anh còn trả lời cho qua, rồi hai đứa im luôn vì tưởng chẳng có gì chung...',
    ],
    buttonLabel: 'Vậy mà vài ngày sau... →',
    atmosphere: 'saigon_spark',
    autoPlayMs: 8200,
    mood: 'saigon',
  },
  {
    id: 'toro_mic',
    chapterLabel: 'CHƯƠNG IV',
    title: 'Toro SSS và lần bật mic bất ngờ',
    lines: [
      'Thấy story em đánh Toro đạt tận SSS, chú Cáo Chiến Thần hay đi lẻ bỗng rủ em vào chơi chung cho đỡ chán.',
      'Không ngờ em mạnh dạn bật mic nói chuyện trước luôn làm anh hết hồn, đành bật mic theo. Ai ngờ càng nói chuyện càng hợp, cười suốt cả trận...',
    ],
    buttonLabel: 'Rồi tới chiều ngày 3/12... →',
    atmosphere: 'arcade_pulse',
    autoPlayMs: 8200,
    mood: 'gaming',
  },
  {
    id: 'dec_third_quote',
    chapterLabel: 'CHƯƠNG V',
    title: '15:51 ngày 3/12 — Lúc tim anh thật sự rung động',
    lines: [
      'Hồi đó hai đứa còn chưa tỏ tình gì hết, vậy mà đọc mấy dòng em nhắn chiều 3/12 tự dưng mọi bức tường trong lòng anh mềm ra hết.',
      'Lần đầu tiên sau rất lâu, anh thấy mình không cần phải gồng một mình nữa — vì đã có một cô bé thật lòng lo cho anh.',
    ],
    buttonLabel: 'Từ hôm đó mọi thứ ấm hẳn lên... →',
    atmosphere: 'golden_sunbeams',
    autoPlayMs: 9000,
    mood: 'dec_sunset',
  },
  {
    id: 'everyday_warmth',
    chapterLabel: 'CHƯƠNG VI',
    title: 'Những ngày bình yên từ khi có bà chã',
    lines: [
      'Từ sau 20/11, mấy đêm 1 giờ sáng không còn trống rỗng nữa — vì có em call ngủ chung, xem TikTok, nghe em kể đủ chuyện trường lớp rồi anh kèm em học bài.',
      'Thấy anh quên ăn là em lại xót, tưởng công ty bóc lột đòi đập công ty luôn — mấy câu cằn nhằn dễ thương đó làm tim anh ấm cực kỳ.',
    ],
    buttonLabel: 'Dù hai đứa đang ở hơi xa... →',
    atmosphere: 'cozy_hearts',
    autoPlayMs: 8500,
    mood: 'warm_chat',
  },
  {
    id: 'long_distance',
    chapterLabel: 'CHƯƠNG VII',
    title: 'Sài Gòn — Khánh Hòa chung một bầu trời',
    lines: [
      'Từ KTX Khu A Sài Gòn ra Lê Hồng Phong, Đông Ninh, Khánh Hòa cũng xa thật đó...',
      'Nhưng cứ nhớ câu em bảo “còn năm nữa em dô giờ á, đủ sức quậy với em á”, anh lại thấy chờ bao lâu cũng đáng — miễn người phía trước là em.',
    ],
    buttonLabel: 'Lời anh muốn gửi em Noel này... →',
    atmosphere: 'starlight_bridge',
    autoPlayMs: 8200,
    mood: 'distance_sky',
  },
  {
    id: 'christmas_promise',
    chapterLabel: 'CHƯƠNG VIII',
    title: 'Cảm ơn, xin lỗi nhỏ và lời hẹn Giáng sinh',
    lines: [
      'Cảm ơn bà chã vì lúc nào cũng nhắc ông chã ăn uống, giữ sức khỏe. Cho anh xin lỗi xíu vì hơi nhát gan, để công chúa phải nói ra tình cảm trước...',
      'Giáng sinh đầu tiên mình yêu xa, anh chỉ mong hai đứa luôn bình an, lúc nào cũng vui vẻ và thương nhau thật lâu — để sớm tới ngày anh được ôm em ngoài đời thật ✨',
    ],
    buttonLabel: 'Nhắn lại cho anh vài chữ nha 💌',
    atmosphere: 'snow_stars',
    autoPlayMs: 9200,
    mood: 'golden',
  },
]

export const REPLY_MOOD_OPTIONS: ReplyMoodOption[] = [
  { emoji: '🥹', label: 'Cảm động xỉu luôn', value: '🥹 Cảm động xỉu luôn' },
  { emoji: '🥰', label: 'Thương ông chã ghê', value: '🥰 Thương ông chã ghê' },
  { emoji: '🤍', label: 'Muốn ôm bé iu một cái', value: '🤍 Muốn ôm bé iu một cái' },
  { emoji: '🎄', label: 'Mở quà ngay đi anh!', value: '🎄 Mở quà ngay đi anh!' },
]
