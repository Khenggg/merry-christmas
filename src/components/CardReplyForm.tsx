import { useCallback, useState } from 'react'
import { submitCardReply, type CardReplyRecord } from '../services/responseStore'

interface CardReplyFormProps {
  cardId: string
  cardNumber: number
  totalCards: number
  cardCaption: string
  savedReply?: CardReplyRecord
  onReplySaved: (record: CardReplyRecord) => void
  onUiTap?: () => void
}

const QUICK_MOODS = ['🥺 Dễ thưn quó', '🥰 Thưn ông chã', '😂 Cười xỉu', '💛 Nhớ anh ó']

export function CardReplyForm({
  cardId,
  cardNumber,
  totalCards,
  cardCaption,
  savedReply,
  onReplySaved,
  onUiTap,
}: CardReplyFormProps) {
  const [mood, setMood] = useState(savedReply?.mood ?? '')
  const [message, setMessage] = useState('')
  const [editing, setEditing] = useState(!savedReply)
  const [submitting, setSubmitting] = useState(false)

  const canSubmit = !submitting && (mood.trim().length > 0 || message.trim().length > 0)

  const handleSubmit = useCallback(async () => {
    if (!canSubmit) return
    onUiTap?.()
    setSubmitting(true)
    const { record } = await submitCardReply({
      cardId,
      cardNumber,
      totalCards,
      cardCaption,
      mood,
      message,
    })
    setSubmitting(false)
    setEditing(false)
    setMessage('')
    onReplySaved(record)
  }, [canSubmit, cardCaption, cardId, cardNumber, message, mood, onReplySaved, onUiTap, totalCards])

  const stopDrag = (e: React.SyntheticEvent) => {
    e.stopPropagation()
  }

  return (
    <div
      data-card-reply-form="true"
      onPointerDown={stopDrag}
      onPointerMove={stopDrag}
      onPointerUp={stopDrag}
      onPointerCancel={stopDrag}
      onClick={stopDrag}
      className="animate-card-reveal mt-2.5 border-t border-[#f5d07a]/22 pt-2.5 touch-auto select-text"
    >
      {!editing && savedReply ? (
        <div className="rounded-xl border border-[#5ce6a4]/35 bg-[#12261e]/55 px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#b8f7d9]">
              💌 Anh nhận được rồi nha ✓
            </span>
            <button
              type="button"
              onClick={() => {
                onUiTap?.()
                setEditing(true)
              }}
              className="cursor-pointer text-[11px] text-[#f5d07a]/85 underline-offset-2 transition hover:text-[#ffeab0] hover:underline"
            >
              Nhắn thêm
            </button>
          </div>
          {savedReply.mood && (
            <div className="mt-1 inline-block rounded-full border border-[#f5d07a]/30 bg-[#f5d07a]/12 px-2 py-0.5 text-[11px] text-[#ffe9b3]">
              {savedReply.mood}
            </div>
          )}
          {savedReply.message && (
            <p className="mt-1 text-[12.5px] leading-relaxed whitespace-pre-line text-[#f8ecd2]/92">
              “{savedReply.message}”
            </p>
          )}
        </div>
      ) : (
        <div>
          <p className="mb-1.5 text-center text-[11px] font-medium tracking-wide text-[#f5d07a]/85">
            💌 Cào ra tấm này bà chã nghĩ gì hẻ?
          </p>

          {/* Compact 1-row quick reaction chips */}
          <div className="grid grid-cols-2 gap-1.5">
            {QUICK_MOODS.map((opt) => {
              const active = mood === opt
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    onUiTap?.()
                    setMood((prev) => (prev === opt ? '' : opt))
                  }}
                  className={`cursor-pointer rounded-lg border px-2 py-1 text-center text-[11.5px] transition active:scale-95 ${
                    active
                      ? 'border-[#f5d07a]/90 bg-[#f5d07a]/22 font-medium text-[#fff4d6] shadow-[0_0_12px_rgba(245,208,122,0.2)]'
                      : 'border-[#f5d07a]/20 bg-[#171525]/85 text-[#f2e4c4]/78 hover:border-[#f5d07a]/45'
                  }`}
                >
                  {opt}
                </button>
              )
            })}
          </div>

          {/* Inline note input + submit button */}
          <div className="mt-2 flex flex-col gap-1.5">
            <textarea
              rows={2}
              maxLength={400}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  void handleSubmit()
                }
              }}
              placeholder="Nhắn cho ông xã bot biết cảm nghĩ của cục cưng nha :3"
              className="w-full resize-none rounded-xl border border-[#f5d07a]/26 bg-[#141222]/90 px-3 py-2 text-[12.5px] leading-relaxed text-[#fff5dc] placeholder-[#f5e7c6]/40 focus:border-[#f5d07a]/75 focus:outline-none"
            />
            <div className="flex items-center gap-2">
              {savedReply && (
                <button
                  type="button"
                  onClick={() => {
                    onUiTap?.()
                    setEditing(false)
                  }}
                  className="cursor-pointer rounded-full border border-[#f5d07a]/24 bg-[#171525] px-3 py-1.5 text-[11.5px] text-[#f5e7c6]/75 transition hover:border-[#f5d07a]/50"
                >
                  Hủy
                </button>
              )}
              <button
                type="button"
                disabled={!canSubmit}
                onClick={() => void handleSubmit()}
                className="flex-1 cursor-pointer rounded-full border border-[#ffeab0]/85 bg-gradient-to-r from-[#d49d3e] via-[#f5d07a] to-[#d9a446] px-3.5 py-2 text-[12.5px] font-semibold text-[#171005] shadow-[0_0_20px_rgba(245,208,122,0.28)] transition hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {submitting ? 'Đang gửi...' : 'Gửi cho anh 💌'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
