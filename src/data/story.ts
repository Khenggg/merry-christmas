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
 * Linh (ông xã bot😛 / ông chã / chú Cáo) -> Như Ngọc (bà chã / cục cưng / công chúa nhỏ / Thỏ nhỏ)
 * Written in Linh's authentic, warm, playful everyday voice.
 */
export const LOVE_STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'prologue',
    chapterLabel: 'MỞ ĐẦU',
    title: 'Cục cưng ơi, ngồi xíu với anh nha...',
    lines: [
      'Gửi bà chã, công chúa nhỏ của anh nhoa.',
      'Trước khi mở quà Noel 25/12, cho ngừi già này kể lại xíu chuyện của chú Cáo — từ hồi lủi thủi một mình cho tới lúc Thỏ nhỏ bước vô nha :3',
    ],
    buttonLabel: 'Nghe anh kể nò →',
    atmosphere: 'snow_stars',
    autoPlayMs: 7200,
    mood: 'midnight',
  },
  {
    id: 'cafe_matcha',
    chapterLabel: 'CHƯƠNG I',
    title: 'Hồi xưa toàn một mình với ly matcha',
    lines: [
      'Trước khi quen em á, mấy thầy còn bảo anh có số xuất gia luôn mò =))) Ngày nào cũng lủi thủi ra quán quen gọi ly matcha đá ngồi học một mình thui.',
      'Lâu lâu nhìn mấy cặp đôi che chung cây dù đi ngang ngoài cửa kính mưa, cũng chạnh lòng xíu... ước gì mình cũng có ai đó để tâm sự mỗi ngày.',
    ],
    buttonLabel: 'Tối về phòng còn buồn hơn... →',
    atmosphere: 'rain_glass',
    autoPlayMs: 7800,
    mood: 'rain_cafe',
  },
  {
    id: 'midnight_room',
    chapterLabel: 'CHƯƠNG II',
    title: 'Mấy đêm 1 giờ sáng nghĩ lung tung',
    lines: [
      'Thật ra hồi đó anh sống trong sự lo lắng lâu quó — sợ mở lòng rùi lại đau, cũng sợ mình chưa đủ giỏi để lo được cho người mình thương.',
      'Nên tối về KTX toàn nằm lướt truyện tới 1h sáng, nghĩ đủ thứ trong im lặng rùi mong mau tới sáng cho xong chuyện...',
    ],
    buttonLabel: 'Ai dè đâu có cái duyên nè... →',
    atmosphere: 'rain_glass',
    autoPlayMs: 7800,
    mood: 'dorm_night',
  },
  {
    id: 'saigon_lobby',
    chapterLabel: 'CHƯƠNG III',
    title: 'Chiếc thẻ chung cư & 1 năm rưỡi sau',
    lines: [
      'Lần đầu gặp ở Sài Gòn hai đứa có nói gì đâu — chỉ nhớ hôm đó em đi lạc, không có thẻ lên chung cư nên anh dẫn em đi lên thui.',
      'Ai ngờ tận 1 năm rưỡi sau tự dưng em nhắn bên TikTok hỏi thăm anh. Hồi đầu anh còn trả lời qua loa rùi hai đứa im luôn tại tưởng chẳng có gì chung mò...',
    ],
    buttonLabel: 'Xong vài bữa sau... →',
    atmosphere: 'saigon_spark',
    autoPlayMs: 8200,
    mood: 'saigon',
  },
  {
    id: 'toro_mic',
    chapterLabel: 'CHƯƠNG IV',
    title: 'Toro SSS với pha bật mic hết hồn',
    lines: [
      'Thấy story em đánh Toro đạt tận SSS, chú Cáo Chiến Thần hay đi lẻ liền rủ em vô chơi chung cho đỡ chán.',
      'Tự dưng em mạnh dạn bật mic trước luôn làm anh hết hồn, đành bật mic theo =))) Tới 29/11 qua Messenger bà chã đặt ngay tên anh là “anh kanggg bánh bao” nữa chớ.',
    ],
    buttonLabel: 'Tới chiều 3/12 nè... →',
    atmosphere: 'arcade_pulse',
    autoPlayMs: 8400,
    mood: 'gaming',
  },
  {
    id: 'dec_third_quote',
    chapterLabel: 'CHƯƠNG V',
    title: '15:51 ngày 3/12 — Tự dưng mềm lòng ngang',
    lines: [
      'Chiều 3/12 lúc đó hai đứa còn chưa nói rõ gì hết, vậy mà đọc mấy dòng em nhắn xong tự dưng anh chạnh lòng mà ấm cực kỳ luôn ó.',
      'Lâu lắm rùi mới có cảm giác mình không phải gồng một mình nữa — vì có cục cưng thật lòng muốn quan tâm anh nè.',
    ],
    buttonLabel: 'Rồi tối 6/12 định mệnh... →',
    atmosphere: 'golden_sunbeams',
    autoPlayMs: 9000,
    mood: 'dec_sunset',
  },
  {
    id: 'dec_sixth_choice',
    chapterLabel: 'CHƯƠNG VI',
    title: '19:02 ngày 6/12 — “Em muốn anh là cơ hội”',
    lines: [
      'Tối đó anh kể hết nỗi tự ti, sợ em chán — ai ngờ em chốt luôn: “Em muốn anh là cơ hội, chuyện gì của anh là của em, ăm chã kheng đừng lo.”',
      '19:41 tối đó anh ngại ngùng nhắn “Ok bà chã”, sáng sau 7:01 em đổi tên anh thành “ông xã bot😛” rồi nhắn “Em iuuuuuu anh” — xỉu ngang luôn ó 💛',
    ],
    buttonLabel: 'Từ bữa đó ngày nào cũng vui →',
    atmosphere: 'cozy_hearts',
    autoPlayMs: 9200,
    mood: 'dec_sixth',
  },
  {
    id: 'everyday_warmth',
    chapterLabel: 'CHƯƠNG VII',
    title: 'Chuyện mỗi ngày của “ông xã bot” & bà chã',
    lines: [
      'Giờ 1h sáng hết trống trải rùi — có em call ngủ chung, xem bản đồ sao, tối ngồi giải đề chung, rùi đêm nào anh cũng gõ “/im lặng” sợ làm bé iu thức giấc.',
      'Có bữa bà chã ghen với con mèo, thấy anh quên ăn lại đòi đập công ty luôn — anh đi ăn rùi em đừng đập nữa nha :3',
    ],
    buttonLabel: 'Coi mấy con số của tụi mình nè →',
    atmosphere: 'cozy_hearts',
    autoPlayMs: 8800,
    mood: 'warm_chat',
  },
  {
    id: 'our_numbers',
    chapterLabel: 'CHƯƠNG VIII',
    title: 'Mới có 11 ngày mà tụi mình dính cỡ này',
    lines: [
      'Tính sương sương 11 ngày trên Messenger thui mà hai đứa đã kịp call ngủ tới sáng mấy chục tiếng với cả trăm tin thức khuya rùi ó.',
      'Đúng kiểu “có người chịu chung nó vui hơn” — từ “anh kanggg bánh bao” lên chức “ông xã bot😛”, ngày nào của anh cũng đỡ mệt hẳn.',
    ],
    buttonLabel: 'Dù hai đứa đang ở xa xíu... →',
    atmosphere: 'snow_stars',
    autoPlayMs: 8800,
    mood: 'wrapped_gold',
  },
  {
    id: 'long_distance',
    chapterLabel: 'CHƯƠNG IX',
    title: 'Sài Gòn — Khánh Hòa mà lòng ở gần xịt',
    lines: [
      'Từ KTX Khu A Sài Gòn ra Đông Ninh, Khánh Hòa xa thiệt đó — có tiền là anh thuê 7749 chiếc máy bay ra đón em với cả nhà đi chơi liền luôn =)))',
      'Cứ nhớ câu em kêu “còn năm nữa em dô giờ á, đủ sức quậy với em á”, là anh lại có động lực cố gắng liền. Ngoài em ra không còn ai nữa mò.',
    ],
    buttonLabel: 'Lời anh muốn nhắn Noel này... →',
    atmosphere: 'starlight_bridge',
    autoPlayMs: 8600,
    mood: 'distance_sky',
  },
  {
    id: 'christmas_promise',
    chapterLabel: 'CHƯƠNG X',
    title: 'Cảm ơn bà chã, thưn thưn nhiều lắm ó',
    lines: [
      'Cảm ơn cục cưng vì lúc nào cũng lo anh ăn chưa, ngủ chưa, mệt không. Sry công chúa xíu vì hồi đầu anh nhát, để bà chã phải chủ động trước...',
      'Noel đầu tiên mình yêu xa, chúc bà chã lúc nào cũng khỏe, ngủ ngon và vui vẻ nha — có gì phiền cứ call anh, anh nguyện ở với em tới khi nào em chán thì thui ✨',
    ],
    buttonLabel: 'Nhắn lại cho anh vài chữ ik 💌',
    atmosphere: 'snow_stars',
    autoPlayMs: 9200,
    mood: 'golden',
  },
]

export const REPLY_MOOD_OPTIONS: ReplyMoodOption[] = [
  { emoji: '🥹', label: 'Cảm động xỉu luôn', value: '🥹 Cảm động xỉu luôn' },
  { emoji: '🥰', label: 'Thương ông xã bot ghê', value: '🥰 Thương ông xã bot ghê' },
  { emoji: '🤍', label: 'Muốn ôm bé iu liền', value: '🤍 Muốn ôm bé iu liền' },
  { emoji: '🎄', label: 'Mở quà lẹ đi ông chã!', value: '🎄 Mở quà lẹ đi ông chã!' },
]
