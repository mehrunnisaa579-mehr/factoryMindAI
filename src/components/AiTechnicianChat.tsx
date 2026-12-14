import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ClipboardList,
  History,
  Mic,
  MicOff,
  RefreshCw,
  Send,
  Square,
  Volume2,
} from 'lucide-react';
import type {
  ChatMessage,
  HistoryRecord,
  Machine,
  ManualPage,
  UILanguage,
} from '../types/factory';
import type { UIStrings } from '../utils/translations';
import {
  detectQueryLanguage,
  extractCitedPages,
  searchHistory,
  searchManual,
} from '../utils/retrieval';
import { buildFallbackChatReply } from '../utils/fallbackResponses';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal?: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex?: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface AiTechnicianChatProps {
  machines: Machine[];
  manualPages: ManualPage[];
  historyRecords: HistoryRecord[];
  selectedMachineId: string;
  onChangeSelectedMachine: (machineId: string) => void;
  messages: ChatMessage[];
  onAddMessages: (newMsgs: ChatMessage[]) => void;
  onReplaceMessage: (id: string, updated: ChatMessage) => void;
  onCreateWorkOrderFromChat: (machineId: string, diagnosis: string) => void;
  creatingWo: boolean;
  uiLang: UILanguage;
  t: UIStrings;
}

const SAMPLE_QUESTIONS = [
  'motor bohat garam ho rahi hai aur awaaz aa rahi hai',
  'Bearing vibration and loud grinding noise at startup',
  'موٹر بہت گرم ہو رہی ہے اور بند ہو جاتی ہے',
  'How do I calibrate an industrial espresso boiler?',
  'موٹر کے بیرنگ میں آواز اور کمپن آ رہی ہے',
];

export const AiTechnicianChat: React.FC<AiTechnicianChatProps> = ({
  machines,
  manualPages,
  historyRecords,
  selectedMachineId,
  onChangeSelectedMachine,
  messages,
  onAddMessages,
  onReplaceMessage,
  onCreateWorkOrderFromChat,
  creatingWo,
  uiLang,
  t,
}) => {
  const [input, setInput] = useState('');
  const [voiceLang, setVoiceLang] = useState<'ur-PK' | 'en-US'>(() =>
    uiLang === 'ur' ? 'ur-PK' : 'en-US'
  );
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [expandedPagesByMsg, setExpandedPagesByMsg] = useState<
    Record<string, string | null>
  >({});

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setVoiceLang(uiLang === 'ur' ? 'ur-PK' : 'en-US');
  }, [uiLang]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggleMic = () => {
    setSpeechNotice(null);
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      setInterimTranscript('');
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SpeechRec) {
      setSpeechNotice(t.chat.speechUnsupported);
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = voiceLang;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        let finalText = '';
        let interimText = '';
        const startIdx = event.resultIndex ?? 0;
        for (let i = startIdx; i < event.results.length; i++) {
          const res = event.results[i];
          const transcript = res?.[0]?.transcript ?? '';
          if (!transcript) continue;
          if (res.isFinal !== false) {
            finalText += `${transcript} `;
          } else {
            interimText += `${transcript} `;
          }
        }
        const cleanInterim = interimText.trim();
        const cleanFinal = finalText.trim();
        setInterimTranscript(cleanInterim);
        if (cleanFinal) {
          setInput((prev) => (prev ? `${prev} ${cleanFinal}` : cleanFinal));
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
        setInterimTranscript('');
        setSpeechNotice(t.chat.speechUnsupported);
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
      };

      recognitionRef.current = recognition;
      setInterimTranscript('');
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setInterimTranscript('');
      setSpeechNotice(t.chat.speechUnsupported);
    }
  };

  const handleReadAloud = (msg: ChatMessage) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechNotice('Text-to-speech is not supported in this browser.');
      return;
    }

    if (speakingMessageId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(msg.content);
    const isUrdu = msg.queryLanguage === 'urdu_script';
    utterance.lang = isUrdu ? 'ur-PK' : 'en-US';
    const voices = window.speechSynthesis.getVoices();
    const matchedVoice = voices.find((v) =>
      isUrdu ? v.lang.toLowerCase().startsWith('ur') : v.lang.toLowerCase().startsWith('en')
    );
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }
    utterance.onend = () => setSpeakingMessageId(null);
    utterance.onerror = () => setSpeakingMessageId(null);

    setSpeakingMessageId(msg.id);
    window.speechSynthesis.speak(utterance);
  };

  const runChatQuery = async (
    queryText: string,
    existingAssistantId?: string
  ) => {
    const trimmed = queryText.trim();
    if (!trimmed || isLoading) return;

    const langHint = detectQueryLanguage(trimmed);
    const retrievedPages = searchManual(trimmed, manualPages, 3);
    const matchedHistory = searchHistory(
      trimmed,
      selectedMachineId || null,
      historyRecords,
      3
    );
    const machineObj =
      machines.find((m) => m.id === selectedMachineId) ?? null;

    if (!existingAssistantId) {
      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: trimmed,
        machineId: selectedMachineId || undefined,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        queryLanguage: langHint,
      };
      onAddMessages([userMsg]);
      setInput('');
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          message: trimmed,
          machineId: selectedMachineId || undefined,
          languageHint: langHint,
          machineContext: machineObj,
          retrievedPages: retrievedPages.map((p) => ({
            page: p.page,
            manual: p.manual,
            manualLabel: p.manualLabel,
            citation: p.citation,
            text: p.text,
          })),
          matchedHistory,
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        provider?: 'gemini' | 'groq';
        error?: string;
      };

      if (!response.ok || !data.reply) {
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      const citedPages = extractCitedPages(data.reply);
      const assistantMsg: ChatMessage = {
        id: existingAssistantId || `ai-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        machineId: selectedMachineId || machineObj?.id || undefined,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        retrievedPages,
        matchedHistory,
        citedPages:
          citedPages.length > 0
            ? citedPages
            : retrievedPages.map((p) => p.page),
        isFallback: false,
        provider: data.provider,
        queryLanguage: langHint,
      };

      if (existingAssistantId) {
        onReplaceMessage(existingAssistantId, assistantMsg);
      } else {
        onAddMessages([assistantMsg]);
      }
    } catch {
      const fallbackReply = buildFallbackChatReply(
        trimmed,
        langHint,
        retrievedPages,
        matchedHistory
      );
      const assistantMsg: ChatMessage = {
        id: existingAssistantId || `ai-${Date.now()}`,
        role: 'assistant',
        content: fallbackReply,
        machineId: selectedMachineId || machineObj?.id || undefined,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        retrievedPages,
        matchedHistory,
        citedPages: retrievedPages.map((p) => p.page),
        isFallback: true,
        errorBanner: t.chat.fallbackBanner,
        queryLanguage: langHint,
      };

      if (existingAssistantId) {
        onReplaceMessage(existingAssistantId, assistantMsg);
      } else {
        onAddMessages([assistantMsg]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runChatQuery(input);
  };

  const togglePagePreview = (msgId: string, pageKey: string) => {
    setExpandedPagesByMsg((prev) => ({
      ...prev,
      [msgId]: prev[msgId] === pageKey ? null : pageKey,
    }));
  };

  return (
    <div className="flex flex-col h-[calc(100vh-10.5rem)] min-h-[540px] space-y-5">
      {/* Header & Machine / Voice Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className={`font-display text-xl font-semibold text-[#3E2F23] tracking-tight ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            {t.chat.title}
          </h1>
          <p className={`mt-1 text-sm text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            {t.chat.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex flex-col gap-1 text-xs font-medium text-[#7A6652]">
            <span>{t.chat.selectedMachine}</span>
            <select
              value={selectedMachineId}
              onChange={(e) => onChangeSelectedMachine(e.target.value)}
              className="min-h-[40px] rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3 text-sm font-medium text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
            >
              <option value="">{t.chat.allMachines}</option>
              {machines
                .slice()
                .sort((a, b) => b.risk - a.risk)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id} ({m.status.toUpperCase()} · {m.risk.toFixed(0)}%)
                  </option>
                ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-[#7A6652]">
            <span>{t.chat.voiceLangLabel}</span>
            <select
              value={voiceLang}
              onChange={(e) => setVoiceLang(e.target.value as 'ur-PK' | 'en-US')}
              className="min-h-[40px] rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3 text-sm font-medium text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
            >
              <option value="ur-PK">Urdu (ur-PK)</option>
              <option value="en-US">English (en-US)</option>
            </select>
          </label>
        </div>
      </div>

      {speechNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-[12px] border border-[#E5C07B] bg-[#FAF0D7] px-4 py-3 text-xs text-[#8A6A1F]"
        >
          <span>{speechNotice}</span>
          <button
            type="button"
            onClick={() => setSpeechNotice(null)}
            className="font-semibold underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Chat Thread */}
      <div className="flex-1 overflow-y-auto rounded-[12px] border border-[#E8DFD0] bg-[#FAF6EE]/70 p-5 sm:p-6 space-y-5">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto py-8 space-y-5">
            <BookOpen className="h-8 w-8 text-[#B08968]" strokeWidth={1.75} />
            <div className="space-y-1.5">
              <h2 className={`font-display text-base font-semibold text-[#3E2F23] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                {t.chat.emptyPromptTitle}
              </h2>
              <p className="text-sm text-[#7A6652]">
                Supports English, Roman Urdu, and Urdu script with cited motor and pump manual pages and repair history.
              </p>
            </div>
            <div className="w-full space-y-2.5 pt-1">
              <p className="text-xs font-medium text-[#7A6652]">{t.chat.sampleQuestionsLabel}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SAMPLE_QUESTIONS.map((sample, idx) => {
                  const isUrduSample = /[\u0600-\u06FF]/.test(sample);
                  return (
                    <button
                      key={sample}
                      type="button"
                      dir={isUrduSample ? 'rtl' : 'ltr'}
                      onClick={() => runChatQuery(sample)}
                      className={`min-h-[44px] rounded-[8px] border border-[#E8DFD0] bg-[#FFFDF8] px-3.5 py-2.5 text-xs font-medium text-[#3E2F23] hover:border-[#B08968] hover:bg-[#F5ECE0]/50 transition-colors ${
                        isUrduSample ? 'font-urdu text-right' : 'text-left'
                      } ${idx === SAMPLE_QUESTIONS.length - 1 && SAMPLE_QUESTIONS.length % 2 === 1 ? 'sm:col-span-2' : ''}`}
                    >
                      {sample}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-2xl rounded-[12px] bg-[#EFE4D2] px-4 py-3.5 text-[#3E2F23] space-y-1">
                    <div className="flex items-center justify-between gap-4 text-[11px] text-[#7A6652]">
                      <span>{msg.machineId ? `Machine ${msg.machineId}` : 'Floor Technician'}</span>
                      <span className="font-mono-tabular">{msg.timestamp}</span>
                    </div>
                    <p
                      dir={msg.queryLanguage === 'urdu_script' ? 'rtl' : 'ltr'}
                      className={`text-sm leading-relaxed ${
                        msg.queryLanguage === 'urdu_script' ? 'font-urdu text-base' : ''
                      }`}
                    >
                      {msg.content}
                    </p>
                  </div>
                </div>
              );
            }

            const prevUserMsg = [...messages.slice(0, idx)]
              .reverse()
              .find((m) => m.role === 'user');
            const expandedPageKey = expandedPagesByMsg[msg.id] ?? null;
            const expandedPageObj = msg.retrievedPages?.find(
              (p) => `${p.manual}-${p.page}` === expandedPageKey
            );
            const targetMachineId =
              msg.machineId ||
              msg.matchedHistory?.[0]?.machine_id ||
              selectedMachineId ||
              machines[0]?.id ||
              'M-001';

            return (
              <div key={msg.id} className="flex justify-start">
                <div className="w-full max-w-3xl rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-5 sm:p-6 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                    <div className="flex items-center gap-2 text-xs text-[#7A6652]">
                      <span className="font-semibold text-[#3E2F23]">FactoryMind AI Engineer</span>
                      {msg.machineId && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{msg.machineId}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{msg.timestamp}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleReadAloud(msg)}
                        className="min-h-[34px] inline-flex items-center gap-1.5 rounded-[8px] border border-[#9C7E5E] bg-[#FAF6EE] px-3 py-1 text-xs font-medium text-[#3E2F23] hover:bg-[#F0E8DA] transition-colors"
                      >
                        {speakingMessageId === msg.id ? (
                          <>
                            <Square className="h-3.5 w-3.5 text-[#8B6B4A]" strokeWidth={1.75} />
                            <span>{t.chat.stopReading}</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5 text-[#7A6652]" strokeWidth={1.75} />
                            <span>{t.chat.readAloud}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={creatingWo}
                        onClick={() =>
                          onCreateWorkOrderFromChat(targetMachineId, msg.content)
                        }
                        className="min-h-[34px] inline-flex items-center gap-1.5 rounded-[8px] bg-[#8B6B4A] px-3 py-1 text-xs font-medium text-[#FAF6EE] hover:bg-[#755A3D] disabled:opacity-60 transition-colors"
                      >
                        <ClipboardList className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>{t.chat.createWoFromChat}</span>
                      </button>
                    </div>
                  </div>

                  {!msg.isFallback && msg.provider === 'groq' && (
                    <div className="rounded-[8px] border border-[#E2CCB3] bg-[#F6EDE0] px-3 py-1.5 text-xs text-[#6B4E34]">
                      {t.chat.answeredByGroq}
                    </div>
                  )}

                  {msg.isFallback && msg.errorBanner && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-[12px] border border-[#E5C07B] bg-[#FAF0D7] px-3.5 py-2.5 text-xs text-[#8A6A1F]">
                      <span className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-[#8A6A1F] shrink-0" strokeWidth={1.75} />
                        <span>{msg.errorBanner}</span>
                      </span>
                      {prevUserMsg && (
                        <button
                          type="button"
                          onClick={() => runChatQuery(prevUserMsg.content, msg.id)}
                          className="inline-flex items-center gap-1 font-semibold text-[#8A6A1F] underline shrink-0"
                        >
                          <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>{t.chat.retryButton}</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* AI Answer Text */}
                  <div
                    dir={msg.queryLanguage === 'urdu_script' ? 'rtl' : 'ltr'}
                    className={`whitespace-pre-line text-[15px] leading-relaxed text-[#3E2F23] ${
                      msg.queryLanguage === 'urdu_script' ? 'font-urdu text-base leading-loose' : ''
                    }`}
                  >
                    {msg.content}
                  </div>

                  {/* Page Reference Buttons */}
                  {msg.retrievedPages && msg.retrievedPages.length > 0 ? (
                    <div className="space-y-2.5 pt-1">
                      <p className={`text-xs font-medium text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                        {msg.retrievedPages.length === 1
                          ? t.chat.groundedInSinglePage
                          : t.chat.groundedInPages.replace(
                              '{count}',
                              String(msg.retrievedPages.length)
                            )}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {msg.retrievedPages.map((page) => {
                          const pageKey = `${page.manual}-${page.page}`;
                          const active = expandedPageKey === pageKey;
                          const oneLineExcerpt =
                            page.snippet.length > 110
                              ? `${page.snippet.slice(0, 110).trim()}...`
                              : page.snippet;
                          return (
                            <button
                              key={pageKey}
                              type="button"
                              title={oneLineExcerpt}
                              onClick={() => togglePagePreview(msg.id, pageKey)}
                              className={`min-h-[32px] inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium transition-colors ${
                                active
                                  ? 'border-[#B08968] bg-[#B08968] text-[#FFFDF8]'
                                  : 'border-[#E2CCB3] bg-[#F6EDE0] text-[#6B4E34] hover:bg-[#EFE0CC]'
                              }`}
                            >
                              <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
                              <span className="font-mono-tabular">
                                {page.citation || `${page.manualLabel}, p.${page.page}`}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {expandedPageObj && (
                        <div className="rounded-[12px] border border-[#E8DFD0] bg-[#FAF6EE] p-4 text-xs text-[#3E2F23] space-y-1.5">
                          <div className="flex items-center justify-between text-[#7A6652]">
                            <span className="font-mono-tabular font-semibold text-[#3E2F23]">
                              {expandedPageObj.manualLabel} — Page {expandedPageObj.page}
                            </span>
                            <span>
                              Matched: {expandedPageObj.matchedKeywords.slice(0, 5).join(', ')}
                            </span>
                          </div>
                          <p className="leading-relaxed truncate" title={expandedPageObj.snippet}>
                            {expandedPageObj.snippet}
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className={`text-xs font-medium text-[#7A6652] pt-1 ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                      {t.chat.noManualMatchNotice}
                    </p>
                  )}

                  {/* Similar Past Repair Card */}
                  {msg.matchedHistory && msg.matchedHistory.length > 0 && (
                    <div className="rounded-2xl border border-[#E2CCB3] bg-[#F6EDE0] px-4 py-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EBDAC4] px-2.5 py-0.5 text-xs font-semibold text-[#6B4E34]">
                          <History className="h-3.5 w-3.5 text-[#8B6B4A]" strokeWidth={1.75} />
                          <span>{t.chat.similarRepair}</span>
                        </span>
                        <span className="text-[11px] text-[#7A6652]">
                          {t.sampleRecordsLabel}
                        </span>
                      </div>
                      {msg.matchedHistory.slice(0, 2).map((h, hIdx) => (
                        <div
                          key={`${h.machine_id}-${hIdx}`}
                          className="text-xs text-[#3E2F23] space-y-0.5 pt-1"
                        >
                          <div className="font-medium text-[#3E2F23]">
                            <span className="font-mono-tabular">{h.machine_id}</span> logged{' '}
                            <span className="font-mono-tabular">{h.error_code}</span> on{' '}
                            <span className="font-mono-tabular">{h.date}</span>
                            {h.component_replaced ? (
                              <>
                                ; <span className="font-semibold">{h.component_replaced}</span> was replaced.
                              </>
                            ) : (
                              ` (${h.symptom}).`
                            )}
                          </div>
                          <div className="text-[#7A6652]">
                            {h.symptom}
                            {h.downtime_hours !== undefined ? ` · ${h.downtime_hours}h downtime` : ''}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {isLoading && (
          <div className="flex justify-start">
            <div className="rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] px-4 py-3 text-sm text-[#7A6652] animate-pulse">
              {t.chat.thinking}
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Live Listening / Interim Voice Transcript */}
      {isListening && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-2 rounded-[12px] border border-[#E2CCB3] bg-[#F6EDE0] px-4 py-2.5 text-xs text-[#3E2F23]"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-[#B08968] animate-pulse shrink-0" />
          <span className="font-semibold">{t.chat.listeningState}</span>
          {interimTranscript && (
            <span className="text-[#7A6652]">
              {t.chat.interimLabel}: &ldquo;{interimTranscript}&rdquo;
            </span>
          )}
        </div>
      )}

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        <div className="flex-1 flex items-center gap-2.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.chat.inputPlaceholder}
            aria-label="Ask maintenance question"
            className="min-h-[44px] flex-1 rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-4 text-sm text-[#3E2F23] placeholder:text-[#9A8570] focus:border-[#B08968] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleToggleMic}
            aria-label={isListening ? t.chat.micStop : t.chat.micStart}
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-2 rounded-[8px] border px-3.5 text-sm font-medium transition-colors shrink-0 ${
              isListening
                ? 'border-[#B08968] bg-[#B08968] text-[#FFFDF8]'
                : 'border-[#9C7E5E] bg-[#FAF6EE] text-[#3E2F23] hover:bg-[#F0E8DA]'
            }`}
          >
            {isListening ? <MicOff className="h-4 w-4" strokeWidth={1.75} /> : <Mic className="h-4 w-4" strokeWidth={1.75} />}
            <span className="hidden sm:inline">
              {isListening ? t.chat.micStop : t.chat.micStart}
            </span>
          </button>
        </div>

        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#8B6B4A] px-5 text-sm font-medium text-[#FAF6EE] hover:bg-[#755A3D] disabled:opacity-50 transition-colors shrink-0"
        >
          <Send className="h-4 w-4" strokeWidth={1.75} />
          <span>{t.chat.sendButton}</span>
        </button>
      </form>
    </div>
  );
};
