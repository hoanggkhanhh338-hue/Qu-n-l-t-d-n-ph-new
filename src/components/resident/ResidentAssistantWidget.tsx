import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Bot,
  ChevronRight,
  Loader2,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { Household, User, VietQRSettings } from '@/src/types/models';

interface ResidentAssistantWidgetProps {
  user: User;
  household?: Household;
  unpaidCount: number;
  vietqrSettings: VietQRSettings | null;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
}

interface HandbookTopic {
  id: string;
  title: string;
  steps: string[];
}

const QUICK_PROMPTS = [
  'Hướng dẫn đóng phí qua VietQR và tải minh chứng',
  'Cách gửi phản ánh, kiến nghị tới Tổ dân phố',
  'Thủ tục đăng ký tạm trú, tạm vắng và VNeID mức 2',
];

const HANDBOOK_TOPICS: HandbookTopic[] = [
  {
    id: 'vietqr',
    title: 'Đóng phí VietQR & Gửi minh chứng',
    steps: [
      '1. Mở mục "Thu phí & VietQR" ở thanh điều hướng bên trái.',
      '2. Nhấn "Thanh toán VietQR" tại khoản phí chưa hoàn thành.',
      '3. Quét mã QR bằng ứng dụng ngân hàng hoặc dùng nút Copy STK / Nội dung chuyển khoản.',
      '4. Tải ảnh chụp biên lai (hệ thống tự động nén dưới 300KB) rồi bấm "Gửi minh chứng xác nhận".',
    ],
  },
  {
    id: 'feedback',
    title: 'Gửi phản ánh & Theo dõi tiến độ',
    steps: [
      '1. Vào mục "Phản ánh & Kiến nghị", chọn "Gửi phản ánh mới".',
      '2. Chọn nhóm vấn đề (Vệ sinh, An ninh, Hạ tầng điện/nước, Khác) và mô tả rõ vị trí.',
      '3. Đính kèm ảnh hiện trường nếu có và gửi lên Ban điều hành Tổ dân phố 5.',
      '4. Theo dõi tiến độ 3 bước (Đã tiếp nhận -> Đang xử lý -> Đã giải quyết).',
    ],
  },
  {
    id: 'vneid',
    title: 'Thủ tục Tạm trú, Tạm vắng & VNeID mức 2',
    steps: [
      '• Đăng ký tạm trú / tạm vắng: Chuẩn bị CCCD gắn chip và giấy tờ chỗ ở hợp pháp; nộp qua Cổng Dịch vụ công Quốc gia, ứng dụng VNeID hoặc Công an Phường Thiên Hương.',
      '• Định danh VNeID mức 2: Mang CCCD gắn chip đến trực tiếp Công an Phường Thiên Hương để thu nhận sinh trắc học.',
    ],
  },
];

export const ResidentAssistantWidget: React.FC<ResidentAssistantWidgetProps> = ({
  user,
  household,
  unpaidCount,
  vietqrSettings,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<'chat' | 'handbook'>('chat');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [expandedTopic, setExpandedTopic] = useState<string>('vietqr');
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen && panelMode === 'chat') {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(timer);
    }
  }, [isOpen, panelMode, messages, loading]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setPanelMode('chat');

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const apiMessages = nextHistory
        .filter((m) => !m.isError)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          context: {
            residentName: user.fullName,
            householdCode: household?.code || user.householdCode,
            unpaidCount,
            bankConfigured: Boolean(
              vietqrSettings?.bankId &&
                vietqrSettings?.accountNo &&
                vietqrSettings?.accountName
            ),
          },
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };

      if (!res.ok || !data.reply) {
        throw new Error(
          data.error || 'Không thể kết nối tới Trợ lý số lúc này. Vui lòng thử lại.'
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: data.reply!,
        },
      ]);
    } catch (err) {
      const errorText =
        err instanceof Error
          ? err.message
          : 'Đã xảy ra lỗi khi gửi câu hỏi. Vui lòng thử lại.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          content: errorText,
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleReset = () => {
    if (loading) return;
    setMessages([]);
    setInput('');
  };

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Mở Trợ lý số TDP 5"
          className="fixed bottom-[calc(4.65rem+env(safe-area-inset-bottom,0px))] right-3 md:bottom-6 md:right-6 z-30 inline-flex items-center gap-2 px-3.5 sm:px-4 min-h-[44px] rounded-full bg-gradient-to-r from-[#7F1D1D] to-[#991B1B] hover:from-[#991B1B] hover:to-[#B91C1C] text-white shadow-lg shadow-red-950/25 border border-amber-400/40 transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-95"
        >
          <MessageCircle className="w-4.5 h-4.5 text-amber-300 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold">
            <span className="sm:hidden">Trợ lý</span>
            <span className="hidden sm:inline">Trợ lý số TDP 5</span>
          </span>
        </button>
      )}

      {isOpen && (
        <>
          <div
            className="sm:hidden fixed inset-0 z-40 bg-stone-950/60 dark:bg-[#05080F]/75 backdrop-blur-[2px]"
            onClick={() => setIsOpen(false)}
          />
          <section
            aria-label="Trợ lý số TDP 5"
            className="animate-sheet-up sm:animate-modal-in fixed inset-x-0 bottom-0 sm:inset-auto sm:bottom-6 sm:right-6 z-50 w-full sm:w-[400px] h-[85dvh] sm:h-[530px] sm:max-h-[calc(100vh-7rem)] flex flex-col rounded-t-2xl sm:rounded-2xl border border-[#E7E5E4] dark:border-slate-800/90 bg-white dark:bg-[#131926] shadow-2xl dark:shadow-black/60 ring-1 ring-stone-900/5 dark:ring-white/10 overflow-hidden pb-safe sm:pb-0"
          >
            <div className="sm:hidden flex justify-center pt-2 pb-1 bg-gradient-to-r from-[#7F1D1D] to-[#991B1B] dark:from-[#1A0D10] dark:to-[#111622] shrink-0">
              <span className="w-10 h-1 rounded-full bg-white/30" aria-hidden="true" />
            </div>
            {/* Header */}
            <div className="px-4 py-3 bg-gradient-to-r from-[#7F1D1D] to-[#991B1B] dark:from-[#1A0D10] dark:to-[#111622] text-white flex items-center justify-between gap-2 shrink-0 border-b border-amber-400/20 dark:border-white/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#D97706] to-[#F59E0B] flex items-center justify-center shrink-0 shadow-xs">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold leading-tight truncate text-white dark:text-[#F8FAFC]">
                    Trợ lý số TDP 5
                  </h2>
                  <p className="text-[11px] text-amber-200/85 truncate">
                    Tổ dân phố 5 - Phường Thiên Hương
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {panelMode === 'chat' && messages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={loading}
                    title="Cuộc trò chuyện mới"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-red-100 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Đóng Trợ lý số"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-red-100 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>

          {/* Mode Switch: Hỏi đáp AI vs Cẩm nang ngoại tuyến */}
          <div className="px-3 py-2 bg-[#F8F7F4] dark:bg-[#0D121C] border-b border-[#E7E5E4] dark:border-slate-800/80 grid grid-cols-2 gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPanelMode('chat')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                panelMode === 'chat'
                  ? 'bg-white dark:bg-[#131926] text-[#991B1B] dark:text-amber-400 shadow-xs border border-[#E7E5E4] dark:border-slate-700/80'
                  : 'text-stone-500 dark:text-[#94A3B8] hover:text-stone-800 dark:hover:text-[#F8FAFC]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#B91C1C] dark:text-amber-400" />
              Hỏi đáp trực tuyến
            </button>
            <button
              type="button"
              onClick={() => setPanelMode('handbook')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                panelMode === 'handbook'
                  ? 'bg-white dark:bg-[#131926] text-[#991B1B] dark:text-amber-400 shadow-xs border border-[#E7E5E4] dark:border-slate-700/80'
                  : 'text-stone-500 dark:text-[#94A3B8] hover:text-stone-800 dark:hover:text-[#F8FAFC]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
              Cẩm nang nghiệp vụ
            </button>
          </div>

          {panelMode === 'handbook' ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[#F8F7F4]/70 dark:bg-[#0B0F17]/70">
              <p className="text-[11px] text-stone-500 dark:text-[#94A3B8] mb-1">
                Hướng dẫn quy trình thao tác chuẩn tại Tổ dân phố 5 (xem ngoại tuyến mọi lúc):
              </p>
              {HANDBOOK_TOPICS.map((topic) => {
                const isExpanded = expandedTopic === topic.id;
                return (
                  <div
                    key={topic.id}
                    className="rounded-xl bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedTopic(isExpanded ? '' : topic.id)
                      }
                      className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left text-xs font-semibold text-stone-900 dark:text-[#F8FAFC] hover:bg-[#F8F7F4] dark:hover:bg-slate-800/60 cursor-pointer"
                    >
                      <span>{topic.title}</span>
                      <ChevronRight
                        className={`w-4 h-4 text-stone-400 dark:text-[#64748B] transition-transform ${
                          isExpanded ? 'rotate-90' : ''
                        }`}
                      />
                    </button>
                    {isExpanded && (
                      <div className="px-3.5 pb-3 pt-1 border-t border-stone-100 dark:border-slate-800/80 space-y-1.5 text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
                        {topic.steps.map((step, i) => (
                          <p key={i}>{step}</p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <>
              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8F7F4]/70 dark:bg-[#0B0F17]/70">
                {messages.length === 0 ? (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 shadow-xs">
                      <div className="flex items-center gap-2 text-[#B91C1C] dark:text-amber-400 text-xs font-semibold mb-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        Xin chào {user.fullName}
                      </div>
                      <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
                        Tôi là Trợ lý số của Tổ dân phố 5 - Phường Thiên Hương. Hãy đặt câu hỏi về thanh toán VietQR, phản ánh kiến nghị hoặc thủ tục cư trú.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-[11px] font-medium text-stone-500 dark:text-[#94A3B8] px-0.5">
                        Câu hỏi gợi ý
                      </p>
                      {QUICK_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void sendMessage(prompt)}
                          className="w-full text-left px-3 py-2 rounded-xl bg-white dark:bg-[#131926] hover:bg-red-50/70 dark:hover:bg-slate-800/80 border border-[#E7E5E4] dark:border-slate-800/90 hover:border-[#B91C1C]/50 dark:hover:border-amber-500/40 text-xs text-stone-700 dark:text-slate-200 transition-colors cursor-pointer"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${
                        msg.role === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {msg.isError ? (
                        <div className="max-w-[90%] space-y-2 px-3 py-2.5 rounded-xl bg-rose-50 dark:bg-red-500/10 border border-rose-200 dark:border-red-500/30 text-xs text-rose-700 dark:text-red-300 leading-relaxed">
                          <div className="flex items-start gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{msg.content}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPanelMode('handbook')}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-[#131926] border border-rose-200 dark:border-red-500/30 text-[11px] font-semibold text-rose-700 dark:text-red-300 hover:bg-rose-100/60 dark:hover:bg-red-500/20 cursor-pointer"
                          >
                            <BookOpen className="w-3 h-3" />
                            Mở Cẩm nang hướng dẫn ngoại tuyến
                          </button>
                        </div>
                      ) : (
                        <div
                          className={`max-w-[88%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap break-words ${
                            msg.role === 'user'
                              ? 'bg-[#B91C1C] dark:bg-[#DC2626] text-white rounded-br-sm'
                              : 'bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 text-stone-800 dark:text-slate-200 rounded-bl-sm shadow-xs'
                          }`}
                        >
                          {msg.content}
                        </div>
                      )}
                    </div>
                  ))
                )}

                {loading && (
                  <div className="flex justify-start">
                    <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl rounded-bl-sm bg-white dark:bg-[#131926] border border-[#E7E5E4] dark:border-slate-800/90 text-xs text-stone-500 dark:text-[#94A3B8]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B91C1C] dark:text-amber-400" />
                      Đang soạn hướng dẫn...
                    </div>
                  </div>
                )}

                <div ref={scrollEndRef} />
              </div>

              {/* Input */}
              <form
                onSubmit={handleSubmit}
                className="p-3 border-t border-[#E7E5E4] dark:border-slate-800/90 bg-white dark:bg-[#131926] flex items-center gap-2 shrink-0"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={loading}
                  placeholder="Nhập câu hỏi của bạn..."
                  className="flex-1 min-w-0 px-3.5 py-2.5 sm:py-2 rounded-xl border border-[#E7E5E4] dark:border-slate-700/80 bg-[#F8F7F4] dark:bg-[#0D121C] text-sm sm:text-xs text-stone-900 dark:text-[#F8FAFC] placeholder:text-stone-400 dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30 focus:border-[#B91C1C] dark:focus:border-red-500/70 dark:focus:ring-red-500/20 disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Gửi câu hỏi"
                  className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#EF4444] text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
          </section>
        </>
      )}
    </>
  );
};
