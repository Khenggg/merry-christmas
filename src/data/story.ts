import type { AtmosphereMode } from '../components/StoryAtmosphereCanvas'

export type StorySceneId =
  | 'prologue'
  | 'cafe_matcha'
  | 'midnight_room'
  | 'saigon_lobby'
  | 'toro_mic'
  | 'dec_third_quote'
  | 'dec_sixth_choice'
  | 'everyday_warmth'
  | 'our_numbers'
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
    | 'dec_sixth'
    | 'warm_chat'
    | 'wrapped_gold'
    | 'distance_sky'
    | 'golden'
}

export interface ReplyMoodOption {
  emoji: string
  label: string
  value: string
}

/**
 * Linh (Cáo nhỏ / ông xã bot😛 / ông chã — KTX Khu A ĐHQG TP.HCM)
 * & Như Ngọc (Thỏ nhỏ / bà chã / công chúa — Lê Hồng Phong, Đông Ninh, Khánh Hòa)
 * Enriched 11-Chapter Animated Love Story grounded in real Messenger memories (29/11 – 09/12).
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
      'Không ngờ em mạnh dạn bật mic nói chuyện trước luôn làm anh hết hồn, đành bật mic theo. Rồi ngày 29/11 qua Messenger, bà chã còn đặt ngay tên anh là “anh kanggg bánh bao” nữa chứ...',
    ],
    buttonLabel: 'Rồi tới chiều ngày 3/12... →',
    atmosphere: 'arcade_pulse',
    autoPlayMs: 8400,
    mood: 'gaming',
  },
  {
    id: 'dec_third_quote',
    chapterLabel: 'CHƯƠNG V',
    title: '15:51 ngày 3/12 — Lúc tim anh thật sự rung động',
    lines: [
      'Hồi đó hai đứa còn chưa nói gì rõ ràng hết, vậy mà đọc mấy dòng em nhắn chiều 3/12 tự dưng mọi bức tường trong lòng anh mềm ra hết.',
      'Lần đầu tiên sau rất lâu, anh thấy mình không cần phải gồng một mình nữa — vì đã có một cô bé thật lòng lo cho anh.',
    ],
    buttonLabel: 'Và tối 6/12 định mệnh... →',
    atmosphere: 'golden_sunbeams',
    autoPlayMs: 9000,
    mood: 'dec_sunset',
  },
  {
    id: 'dec_sixth_choice',
    chapterLabel: 'CHƯƠNG VI',
    title: '19:02 ngày 6/12 — “Em muốn anh là cơ hội”',
    lines: [
      'Tối đó anh kể hết nỗi tự ti, cứ sợ em nản — vậy mà em nhẹ nhàng bảo: “Em muốn anh là cơ hội, chuyện gì của anh là của em.”',
      '19:41 tối đó anh lần đầu gọi “Ok bà chã”, sáng sau 7:01 em đổi tên anh thành “ông xã bot😛” rồi nhắn “Em iuuuuuu anh” 💛',
    ],
    buttonLabel: 'Từ hôm đó ngày nào cũng ấm →',
    atmosphere: 'cozy_hearts',
    autoPlayMs: 9200,
    mood: 'dec_sixth',
  },
  {
    id: 'everyday_warmth',
    chapterLabel: 'CHƯƠNG VII',
    title: 'Chuyện hằng ngày của hai đứa',
    lines: [
      'Từ lúc có em, đêm 1h sáng không còn trống nữa — có em call ngủ chung, xem bản đồ sao, kèm giải đề, rồi đêm nào anh cũng gõ “/im lặng” sợ bé iu tỉnh giấc.',
      'Có hôm bà chã ghen với cả sticker con mèo, thấy anh quên ăn lại đòi đập công ty luôn — thương muốn xỉu.',
    ],
    buttonLabel: 'Xem con số của tụi mình nè →',
    atmosphere: 'cozy_hearts',
    autoPlayMs: 8800,
    mood: 'warm_chat',
  },
  {
    id: 'our_numbers',
    chapterLabel: 'CHƯƠNG VIII',
    title: '11 ngày nhỏ mà tụi mình thương nhau tới vậy',
    lines: [
      'Chỉ tính riêng hơn mười ngày đầu trên Messenger thôi mà tụi mình đã kịp đi qua bao nhiêu đêm thức cùng nhau và hàng chục tiếng nghe giọng nhau tới sáng.',
      'Từ “anh kanggg bánh bao” thành “ông xã bot😛”, mỗi con số trên màn hình này đều là một lần em làm ngày của anh vui hơn hẳn.',
    ],
    buttonLabel: 'Dù hai đứa đang ở hơi xa... →',
    atmosphere: 'snow_stars',
    autoPlayMs: 8800,
    mood: 'wrapped_gold',
  },
  {
    id: 'long_distance',
    chapterLabel: 'CHƯƠNG IX',
    title: 'Sài Gòn — Khánh Hòa chung một bầu trời',
    lines: [
      'Từ KTX Khu A Sài Gòn ra Lê Hồng Phong, Đông Ninh, Khánh Hòa cũng xa thật đó — có lúc anh chỉ ước có 7749 chiếc máy bay bay ra đón em với cả nhà đi chơi liền.',
      'Nhưng cứ nhớ câu em bảo “còn năm nữa em dô giờ á, đủ sức quậy với em á”, anh lại thấy chờ bao lâu cũng đáng — miễn người phía trước là em.',
    ],
    buttonLabel: 'Lời anh muốn gửi em Noel này... →',
    atmosphere: 'starlight_bridge',
    autoPlayMs: 8600,
    mood: 'distance_sky',
  },
  {
    id: 'christmas_promise',
    chapterLabel: 'CHƯƠNG X',
    title: 'Cảm ơn, xin lỗi nhỏ và lời hẹn Giáng sinh',
    lines: [
      'Cảm ơn bà chã vì lúc nào cũng nhắc ông chã ăn uống, giữ sức khỏe và tin anh tới vậy. Cho anh xin lỗi xíu vì từng nhát gan, để công chúa phải nói ra tình cảm trước...',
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
