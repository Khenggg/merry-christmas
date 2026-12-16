export interface QuizAnswerItem {
  questionId: string
  question: string
  answer: string
}

export interface CardReplyRecord {
  cardId: string
  cardNumber: number
  mood: string
  message: string
  createdAt: string
}

export interface QuizSubmission {
  id: string
  project?: string
  createdAt: string
  localTime: string
  answers: QuizAnswerItem[]
  note: string
  dodgeCount: number
  userAgent: string
  screen: string
  delivery: {
    serverSaved: boolean
    webhookSent: boolean
  }
}

const PROJECT_NAME = 'Như Ngọc'
const LOCAL_STORAGE_KEY = 'christmas_quiz_responses_v1'
const CARD_REPLIES_STORAGE_KEY = 'christmas_card_replies_v1'

export function readSavedCardReplies(): Record<string, CardReplyRecord> {
  try {
    const raw = window.localStorage.getItem(CARD_REPLIES_STORAGE_KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, CardReplyRecord>) : {}
  } catch {
    return {}
  }
}

export function saveCardReplyLocal(record: CardReplyRecord): void {
  try {
    const current = readSavedCardReplies()
    current[record.cardId] = record
    window.localStorage.setItem(CARD_REPLIES_STORAGE_KEY, JSON.stringify(current))
  } catch {
    // Ignore storage quota errors in private browsing mode
  }
}

function createSubmissionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `resp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function formatVietnamTime(date: Date): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      dateStyle: 'short',
      timeStyle: 'medium',
      hour12: false,
    }).format(date)
  } catch {
    return date.toLocaleString()
  }
}

function readLocalSubmissions(): QuizSubmission[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as QuizSubmission[]) : []
  } catch {
    return []
  }
}

function writeLocalSubmissions(list: QuizSubmission[]): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list.slice(0, 100)))
  } catch {
    // Ignore storage quota errors in private browsing mode
  }
}

function buildPlainSummary(sub: QuizSubmission): string {
  const lines = [
    `🎄 Phản hồi Giáng sinh mới (${sub.localTime})`,
    ...sub.answers.map((a, idx) => `${idx + 1}. ${a.question}\n   → ${a.answer}`),
  ]
  if (sub.dodgeCount > 0) {
    lines.push(`😜 Số lần đuổi theo nút từ chối: ${sub.dodgeCount}`)
  }
  if (sub.note.trim()) {
    lines.push(`💌 Lời nhắn: "${sub.note.trim()}"`)
  }
  lines.push(`📱 Thiết bị: ${sub.screen}`)
  return lines.join('\n')
}

async function sendToWebhookIfConfigured(sub: QuizSubmission): Promise<boolean> {
  const webhookUrl = (import.meta.env.VITE_WEBHOOK_URL as string | undefined)?.trim()
  const tgToken = (import.meta.env.VITE_TELEGRAM_BOT_TOKEN as string | undefined)?.trim()
  const tgChatId = (import.meta.env.VITE_TELEGRAM_CHAT_ID as string | undefined)?.trim()

  let sentAny = false

  // 1. Optional generic Webhook / Discord Webhook / Formspree / Google Apps Script
  if (webhookUrl) {
    try {
      const isDiscord = /discord(app)?\.com\/api\/webhooks\//i.test(webhookUrl)
      const isGoogleScript = /script\.google\.com\/macros\//i.test(webhookUrl)

      const body = isDiscord
        ? JSON.stringify({
            username: 'Merry Christmas 3D ✨',
            embeds: [
              {
                title: '🎄 Có câu trả lời Giáng sinh mới!',
                color: 0xf5d07a,
                fields: [
                  ...sub.answers.map((a) => ({
                    name: a.question,
                    value: a.answer,
                    inline: false,
                  })),
                  ...(sub.dodgeCount > 0
                    ? [
                        {
                          name: 'Nút chạy trốn 😜',
                          value: `Đã cố bấm ${sub.dodgeCount} lần`,
                          inline: true,
                        },
                      ]
                    : []),
                  ...(sub.note.trim()
                    ? [{ name: '💌 Lời nhắn gửi lại', value: sub.note.trim(), inline: false }]
                    : []),
                ],
                footer: { text: `${sub.localTime} • ${sub.screen}` },
                timestamp: sub.createdAt,
              },
            ],
          })
        : JSON.stringify(sub)

      const res = await fetch(webhookUrl, {
        method: 'POST',
        mode: isGoogleScript ? 'no-cors' : 'cors',
        headers: isGoogleScript
          ? { 'Content-Type': 'text/plain;charset=utf-8' }
          : { 'Content-Type': 'application/json', Accept: 'application/json' },
        body,
        keepalive: true,
      })
      if (res.ok || res.type === 'opaque') {
        sentAny = true
      }
    } catch {
      // Non-blocking: never interrupt the recipient's 3D experience
    }
  }

  // 2. Optional direct Telegram Bot push notification
  if (tgToken && tgChatId) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: tgChatId,
          text: buildPlainSummary(sub),
        }),
        keepalive: true,
      })
      if (res.ok) {
        sentAny = true
      }
    } catch {
      // Non-blocking
    }
  }

  return sentAny
}

function isStaticPublicHost(): boolean {
  if (typeof window === 'undefined') return true
  const host = window.location.hostname
  return /\.github\.io$/i.test(host) || /\.pages\.dev$/i.test(host)
}

async function saveToLocalApi(sub: QuizSubmission): Promise<boolean> {
  if (isStaticPublicHost()) return false
  try {
    const res = await fetch('/api/responses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sub),
      keepalive: true,
    })
    return res.ok
  } catch {
    return false
  }
}

export async function submitQuizResponse(input: {
  answers: QuizAnswerItem[]
  note: string
  dodgeCount: number
}): Promise<QuizSubmission> {
  const now = new Date()
  const submission: QuizSubmission = {
    id: createSubmissionId(),
    project: PROJECT_NAME,
    createdAt: now.toISOString(),
    localTime: formatVietnamTime(now),
    answers: input.answers,
    note: input.note.trim(),
    dodgeCount: input.dodgeCount,
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    screen:
      typeof window !== 'undefined'
        ? `${window.innerWidth}x${window.innerHeight}`
        : 'unknown',
    delivery: {
      serverSaved: false,
      webhookSent: false,
    },
  }

  // Always cache immediately in localStorage as instant resilient fallback
  const existing = readLocalSubmissions()
  writeLocalSubmissions([submission, ...existing])

  // Dispatch in background (keepalive: true) so UI responds in 0ms instead of waiting 2-3s for Google Apps Script cold start!
  void Promise.all([saveToLocalApi(submission), sendToWebhookIfConfigured(submission)]).then(
    ([serverSaved, webhookSent]) => {
      submission.delivery = { serverSaved, webhookSent }
      const updated = readLocalSubmissions().map((item) =>
        item.id === submission.id ? submission : item,
      )
      writeLocalSubmissions(updated)
    },
  )

  return submission
}

export async function fetchAllResponses(): Promise<{
  responses: QuizSubmission[]
  serverReachable: boolean
}> {
  const local = readLocalSubmissions()
  if (isStaticPublicHost()) {
    return { responses: local, serverReachable: false }
  }
  try {
    const res = await fetch('/api/responses', { cache: 'no-store' })
    if (!res.ok) {
      return { responses: local, serverReachable: false }
    }
    const data = (await res.json()) as { responses?: QuizSubmission[] }
    const remote = Array.isArray(data.responses) ? data.responses : []

    // Merge remote (authoritative JSON file) + local browser cache deduped by id
    const byId = new Map<string, QuizSubmission>()
    for (const item of local) byId.set(item.id, item)
    for (const item of remote) byId.set(item.id, item)

    const merged = Array.from(byId.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    )
    return { responses: merged, serverReachable: true }
  } catch {
    return { responses: local, serverReachable: false }
  }
}

export async function submitCardReply(input: {
  cardId: string
  cardNumber: number
  totalCards: number
  cardCaption: string
  mood: string
  message: string
}): Promise<{ record: CardReplyRecord; submission: QuizSubmission }> {
  const cleanMsg = input.message.trim()
  const cleanMood = input.mood.trim()
  const shortCaption = input.cardCaption.replace(/\s+/g, ' ').trim().slice(0, 72)

  const answers: QuizAnswerItem[] = [
    {
      questionId: 'card_ref',
      question: 'Thẻ cào bí mật',
      answer: shortCaption
        ? `Thẻ ${input.cardNumber}/${input.totalCards} — "${shortCaption}"`
        : `Thẻ ${input.cardNumber}/${input.totalCards}`,
    },
  ]

  if (cleanMood) {
    answers.push({
      questionId: 'card_mood',
      question: 'Cảm xúc về tấm ảnh này',
      answer: cleanMood,
    })
  }

  const record: CardReplyRecord = {
    cardId: input.cardId,
    cardNumber: input.cardNumber,
    mood: cleanMood,
    message: cleanMsg,
    createdAt: new Date().toISOString(),
  }

  saveCardReplyLocal(record)

  const submission = await submitQuizResponse({
    answers,
    note: cleanMsg,
    dodgeCount: 0,
  })

  return { record, submission }
}

export async function clearAllResponses(): Promise<void> {
  writeLocalSubmissions([])
  try {
    window.localStorage.removeItem(CARD_REPLIES_STORAGE_KEY)
  } catch {
    // Ignore
  }
  if (isStaticPublicHost()) return
  try {
    await fetch('/api/responses', { method: 'DELETE' })
  } catch {
    // Ignore when hosted statically without /api/responses
  }
}
