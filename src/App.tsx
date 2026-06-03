import { useState, useEffect } from "react";
import Header from "./components/Header";
import InputSection from "./components/InputSection";
import SentenceCard from "./components/SentenceCard";
import { Sentence } from "./types";
import { PRELOADED_DIAGNOSTICS } from "./data/presets";
import { Compass, BookOpen, AlertCircle, FileText, CheckCircle2, RefreshCw, Sparkles } from "lucide-react";

export default function App() {
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Load last session exercise if saved in localStorage
  useEffect(() => {
    const saved = localStorage.getItem("active_training_sentences");
    const activeIdx = localStorage.getItem("active_training_index");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSentences(parsed);
          setCurrentIndex(Number(activeIdx || 0));
        }
      } catch (err) {
        console.error("Local storage restoration failed:", err);
      }
    } else {
      // Direct defaults load to give a wonderful welcoming view
      const defaultText = "He won the overall temporary assignment last year.";
      if (PRELOADED_DIAGNOSTICS[defaultText]) {
        setSentences(PRELOADED_DIAGNOSTICS[defaultText]);
      }
    }
  }, []);

  // Save progress dynamically
  useEffect(() => {
    if (sentences.length > 0) {
      localStorage.setItem("active_training_sentences", JSON.stringify(sentences));
      localStorage.setItem("active_training_index", String(currentIndex));
    } else {
      localStorage.removeItem("active_training_sentences");
      localStorage.removeItem("active_training_index");
    }
  }, [sentences, currentIndex]);

  // Handle preset selector bypassing server requests for instant fluid reactions
  const handleSelectPresetDirectly = (sentenceText: string) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      if (PRELOADED_DIAGNOSTICS[sentenceText]) {
        setSentences(PRELOADED_DIAGNOSTICS[sentenceText]);
        setCurrentIndex(0);
        setIsLoading(false);
      } else {
        // Fallback to active API if no match
        handleDiagnoseCustomText(sentenceText);
      }
    } catch (err: any) {
      setErrorMessage(err.message || "未能加载预加载考题。");
      setIsLoading(false);
    }
  };

  // Perform full server-side AI paragraph breakdown and analysis
  const handleDiagnoseCustomText = async (text: string) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetch("/api/diagnose", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ text })
      });

      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.error || "获取听力分析包失败，请检查网络或秘密配置。");
      }

      if (Array.isArray(payload.data) && payload.data.length > 0) {
        setSentences(payload.data);
        setCurrentIndex(0);
      } else {
        throw new Error("诊断专家罢工：未能成功匹配段落听写结构，请重试输入。");
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "连接诊断中枢时发生未知差错，请核对开发端口及后端设置。");
    } finally {
      setIsLoading(false);
    }
  };

  const handleNext = () => {
    if (currentIndex < sentences.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const clearCurrentTraining = () => {
    setSentences([]);
    setCurrentIndex(0);
    setErrorMessage(null);
    localStorage.removeItem("active_training_sentences");
    localStorage.removeItem("active_training_index");
  };

  return (
    <div className="min-h-screen bg-cream selection:bg-softpink selection:text-wood py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col justify-between">
      
      {/* Upper Module Layout */}
      <div>
        <Header />

        {/* Global Error Alert block */}
        {errorMessage && (
          <div className="mb-6 p-4 bg-[#FAEBE6] border border-[#E9D9D5] rounded-2xl flex items-start gap-3 text-sm text-[#4A3E3D] animate-fade-in">
            <AlertCircle className="w-5 h-5 text-[#B93A3E] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold block text-[#B93A3E]">听力分析引擎异常</span>
              <p className="text-xs text-wood/80">{errorMessage}</p>
              <p className="text-[11px] text-wood/60 leading-relaxed">
                请确认您在 <strong>Settings &gt; Secrets</strong> 面板中成功配置了 <code>GEMINI_API_KEY</code>！如果后端服务没准备好，内置的预加载四六级大题依然能够无缝启动。您可以点击自带的那些卡片先进行离线模拟！
              </p>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-xs text-khaki-dark hover:text-wood font-bold shrink-0 self-end ml-auto"
            >
              忽略
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          
          {/* Controls Panel */}
          <div className="xl:col-span-4 space-y-6">
            <InputSection
              onDiagnose={handleDiagnoseCustomText}
              isLoading={isLoading}
            />

            {/* Micro Dashboard for ongoing session tracking */}
            {sentences.length > 0 && (
              <div className="bg-white border border-[#E6DCD2] rounded-2xl p-5 shadow-xs">
                <div className="flex items-center justify-between mb-3.5 pb-2 border-b border-cream">
                  <h4 className="text-xs font-bold text-wood uppercase tracking-wide flex items-center gap-1">
                    <Compass className="w-4 h-4 text-khaki-dark" />
                    听力特训进度台
                  </h4>
                  <button
                    onClick={clearCurrentTraining}
                    className="text-[10px] text-xs font-semibold text-[#8A5A5C] hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    清空重来
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-wood/60">当前诊断单句：</span>
                    <span className="font-bold font-mono text-wood text-sm">
                      {currentIndex + 1} / {sentences.length}
                    </span>
                  </div>

                  {/* Progressive Micro Steps */}
                  <div className="w-full bg-[#E6DCD2]/40 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-softpink h-full rounded-full transition-all duration-300"
                      style={{ width: `${((currentIndex + 1) / sentences.length) * 100}%` }}
                    />
                  </div>

                  {/* Interactive tracking block */}
                  <div className="mt-4 pt-1 bg-cream/30 border border-[#E6DCD2]/30 p-3 rounded-xl space-y-2">
                    <span className="text-[10px] font-bold text-khaki-dark block">当前拆解句子清单：</span>
                    <div className="max-h-[140px] overflow-y-auto pr-1 space-y-1.5">
                      {sentences.map((sent, sIdx) => (
                        <button
                          key={sent.id}
                          onClick={() => setCurrentIndex(sIdx)}
                          className={`w-full text-left p-2 rounded-lg text-xs font-mono transition-all flex items-start gap-2 ${
                            currentIndex === sIdx
                              ? "bg-softpink/40 text-wood border border-softpink/60 font-semibold shadow-xs"
                              : "hover:bg-cream text-wood/60 border border-transparent"
                          }`}
                        >
                          <span className="shrink-0 w-4 h-4 rounded-full bg-cream/80 text-wood/80 font-bold flex items-center justify-center text-[9px] border border-[#E6DCD2]/40">
                            {sIdx + 1}
                          </span>
                          <span className="line-clamp-1 italic text-wood">{sent.sentence}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Core Diagnostic Sentence View Panel */}
          <div className="xl:col-span-8">
            {sentences.length > 0 ? (
              <SentenceCard
                key={sentences[currentIndex].id}
                sentence={sentences[currentIndex]}
                index={currentIndex}
                total={sentences.length}
                onNext={handleNext}
                onPrev={handlePrev}
              />
            ) : (
              <div className="bg-white border border-[#E6DCD2] rounded-2xl p-12 text-center flex flex-col items-center justify-center shadow-xs">
                <FileText className="w-16 h-16 text-khaki-dark/40 mb-4 stroke-1" />
                <h3 className="text-base font-bold text-wood mb-2 font-sans">
                  大学听力专家：准备透视细节中挂号...
                </h3>
                <p className="text-xs text-wood/60 max-w-sm leading-relaxed mb-6">
                  点击左侧的“高频历年听力陷阱真题”直接载入，或用听力拆分引擎分析你喜欢的英语原文段落。
                </p>
                <div className="flex gap-3">
                  <div className="px-3.5 py-2 bg-cream rounded-xl border border-[#E6DCD2] text-xs text-wood flex items-center gap-1.5 font-mono">
                    <CheckCircle2 className="w-4 h-4 text-khaki" />
                    <span>0.7xx 至 1.3xx 速率盲听</span>
                  </div>
                  <div className="px-3.5 py-2 bg-cream rounded-xl border border-[#E6DCD2] text-xs text-wood flex items-center gap-1.5 font-mono">
                    <Sparkles className="w-4 h-4 text-softpink" />
                    <span>毒舌专家一针见血纠偏</span>
                  </div>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Decorative Brand footer */}
      <footer className="mt-12 py-4 border-t border-[#E6DCD2]/50 text-center text-[10px] text-wood/40 font-mono tracking-widest flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>© 2026 GEG 大学英语听力特训专家版</span>
        <div className="flex items-center gap-1">
          <span>AI 驱动</span>
          <span className="w-1 h-1 rounded-full bg-softpink" />
          <span>莫兰迪美学色谱</span>
        </div>
      </footer>

    </div>
  );
}
