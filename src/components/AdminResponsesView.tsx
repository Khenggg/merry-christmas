import { useCallback, useEffect, useState } from 'react'
import {
  clearAllResponses,
  fetchAllResponses,
  type QuizSubmission,
} from '../services/responseStore'

interface AdminResponsesViewProps {
  onExitToScene: () => void
}

export function AdminResponsesView({ onExitToScene }: AdminResponsesViewProps) {
  const [responses, setResponses] = useState<QuizSubmission[]>([])
  const [serverReachable, setServerReachable] = useState(false)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    const result = await fetchAllResponses()
    setResponses(result.responses)
    setServerReachable(result.serverReachable)
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true
    void fetchAllResponses().then((result) => {
      if (!active) return
      setResponses(result.responses)
      setServerReachable(result.serverReachable)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  const handleCopyJson = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(responses, null, 2))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }, [responses])

  const handleDownloadJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(responses, null, 2)], {
      type: 'application/json;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `christmas-responses-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }, [responses])

  const handleClear = useCallback(async () => {
    if (!confirmClear) {
      setConfirmClear(true)
      window.setTimeout(() => setConfirmClear(false), 3500)
      return
    }
    await clearAllResponses()
    setConfirmClear(false)
    setResponses([])
  }, [confirmClear])

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#040408] px-4 py-6 text-[#f5e7c6] touch-pan-y select-text sm:px-8 sm:py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Header bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f5d07a]/20 pb-5">
          <div>
            <p className="font-story-serif text-xs font-semibold tracking-[0.22em] text-[#f5d07a]/85 uppercase">
              NHẬT KÝ LỜI NHẮN CỦA BÀ CHÃ
            </p>
            <h1 className="font-story-serif mt-1 text-xl font-semibold text-[#fff5dc] sm:text-2xl">
              Lời nhắn đã lưu ({responses.length})
            </h1>
            <p className="mt-1 text-xs text-[#f5e7c6]/65">
              {serverReachable
                ? 'Đang lưu trực tiếp vào data/responses.json trên máy chủ nội bộ'
                : 'Đang lưu cục bộ trên trình duyệt này (localStorage) — có thể sao chép hoặc tải file .json bất cứ lúc nào'}
            </p>
          </div>

          <button
            type="button"
            onClick={onExitToScene}
            className="cursor-pointer rounded-full border border-[#f5d07a]/45 bg-[#f5d07a]/15 px-4 py-2 text-xs font-medium text-[#fff2cc] transition hover:bg-[#f5d07a]/25 active:scale-95"
          >
            Xem cây thông 3D →
          </button>
        </div>

        {/* Action controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void refresh()}
            className="cursor-pointer rounded-xl border border-[#f5d07a]/25 bg-[#12101c] px-3.5 py-2 text-xs font-medium text-[#f5e7c6] transition hover:border-[#f5d07a]/55"
          >
            Làm mới
          </button>
          <button
            type="button"
            onClick={() => void handleCopyJson()}
            disabled={responses.length === 0}
            className="cursor-pointer rounded-xl border border-[#f5d07a]/25 bg-[#12101c] px-3.5 py-2 text-xs font-medium text-[#f5e7c6] transition hover:border-[#f5d07a]/55 disabled:opacity-40"
          >
            {copied ? 'Đã sao chép JSON ✓' : 'Sao chép JSON'}
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            disabled={responses.length === 0}
            className="cursor-pointer rounded-xl border border-[#f5d07a]/25 bg-[#12101c] px-3.5 py-2 text-xs font-medium text-[#f5e7c6] transition hover:border-[#f5d07a]/55 disabled:opacity-40"
          >
            Tải file .json
          </button>
          {responses.length > 0 && (
            <button
              type="button"
              onClick={() => void handleClear()}
              className={`ml-auto cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                confirmClear
                  ? 'border-[#e04856] bg-[#c82333]/30 text-[#ffd8dc]'
                  : 'border-[#f5d07a]/20 bg-[#12101c] text-[#f5e7c6]/70 hover:border-[#e04856]/60 hover:text-[#ffccd2]'
              }`}
            >
              {confirmClear ? 'Bấm lần nữa để xác nhận xóa' : 'Xóa lịch sử'}
            </button>
          )}
        </div>

        {/* Responses list */}
        {loading ? (
          <div className="rounded-2xl border border-[#f5d07a]/18 bg-[#0d0c16] p-8 text-center text-sm text-[#f5e7c6]/60">
            Đang tải danh sách câu trả lời...
          </div>
        ) : responses.length === 0 ? (
          <div className="rounded-2xl border border-[#f5d07a]/18 bg-[#0d0c16] p-8 text-center">
            <p className="text-sm text-[#fff2d2]">Chưa có lời nhắn nào được lưu.</p>
            <p className="mt-2 text-xs leading-relaxed text-[#f5e7c6]/65">
              Khi bà chã nhắn lại sau khi cào từng tấm ảnh, ở cuối câu chuyện, hay ở màn tỏ tình 25/12,
              tất cả sẽ tự lưu cục bộ tại đây để bạn đọc lại hoặc tải file{' '}
              <code className="text-[#f5d07a]">.json</code>.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {responses.map((item) => {
              const isCardReply = item.answers.some((a) => a.questionId === 'card_ref')
              const isProposal = item.answers.some((a) => a.questionId === 'proposal_answer')
              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-[#f5d07a]/25 bg-[#0e0d18]/90 p-5 shadow-[0_12px_36px_rgba(0,0,0,0.45)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f5d07a]/15 pb-3 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          isProposal
                            ? 'border-[#ff9eb0]/60 bg-[#ff8ca8]/18 text-[#ffd9e2]'
                            : isCardReply
                              ? 'border-[#f5d07a]/50 bg-[#f5d07a]/16 text-[#ffe7a8]'
                              : 'border-[#9ec8ff]/35 bg-[#1b2438] text-[#cfe4ff]'
                        }`}
                      >
                        {isProposal
                          ? '💍 Lời tỏ tình 25/12'
                          : isCardReply
                            ? '🃏 Thẻ cào bí mật'
                            : '📖 Cuối câu chuyện'}
                      </span>
                      <span className="font-medium text-[#ffd97d]">{item.localTime}</span>
                      <span className="rounded-md border border-[#f5d07a]/20 bg-[#171525] px-2 py-0.5 text-[11px] text-[#f5e7c6]/70">
                        {item.screen}
                      </span>
                      {item.dodgeCount > 0 && (
                        <span className="rounded-md border border-[#f5d07a]/25 bg-[#f5d07a]/10 px-2 py-0.5 text-[11px] text-[#ffe5a3]">
                          Đuổi nút chạy trốn: {item.dodgeCount} lần 😜
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px]">
                      {item.delivery?.serverSaved && (
                        <span className="rounded-full border border-[#1b7a4c]/60 bg-[#1b7a4c]/20 px-2.5 py-0.5 text-[#9ee8c0]">
                          Server JSON ✓
                        </span>
                      )}
                      {item.delivery?.webhookSent && (
                        <span className="rounded-full border border-[#f5d07a]/50 bg-[#f5d07a]/15 px-2.5 py-0.5 text-[#ffe9b3]">
                          Webhook ✓
                        </span>
                      )}
                    </div>
                  </div>

                  <dl className="mt-3.5 space-y-2.5 text-sm">
                    {item.answers.map((ans) => (
                      <div key={ans.questionId}>
                        <dt className="text-xs text-[#f5e7c6]/58">{ans.question}</dt>
                        <dd className="mt-0.5 font-medium text-[#fff4d8]">{ans.answer}</dd>
                      </div>
                    ))}
                  </dl>

                  {item.note && (
                    <div className="mt-4 rounded-xl border border-[#f5d07a]/30 bg-[#f5d07a]/8 px-4 py-3">
                      <div className="text-[11px] font-medium tracking-wider text-[#f5d07a]/85 uppercase">
                        💌 Lời nhắn gửi lại
                      </div>
                      <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-[#fff5dc]">
                        {item.note}
                      </p>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
