import { useState, useEffect } from "react";
import { Sentence, ExpertFeedback } from "../types";
import { diffWords, DiffPart } from "../utils/diff";
import { Play, Pause, Volume2, HelpCircle, CheckCircle2, RefreshCw, Send, Sliders, AlertCircle, Sparkles, ChevronRight } from "lucide-react";

interface SentenceCardProps {
  sentence: Sentence;
  index: number;
  total: number;
  onNext: () => void;
  onPrev: () => void;
  key?: any;
}

export default function SentenceCard({ sentence, index, total, onNext, onPrev }: SentenceCardProps) {
  const [speed, setSpeed] = useState(1.0);
  const [userDictation, setUserDictation] = useState("");
  const [step, setStep] = useState<1 | 2 | 3>(1); // 1: 盲听, 2: 听写, 3: 诊断
  const [showAnalysis, setShowAnalysis] = useState(false);
  
  // LCS word diff result state
  const [diffResult, setDiffResult] = useState<DiffPart[]>([]);
  
  // AI Expert deep-correction states
  const [isGettingExpertReview, setIsGettingExpertReview] = useState(false);
  const [expertReview, setExpertReview] = useState<ExpertFeedback | null>(null);
  const [errorReview, setErrorReview] = useState<string | null>(null);

  // Audio Playback states
  const [isPlaying, setIsPlaying] = useState(false);
  const [playProgress, setPlayProgress] = useState(0);

  // Trigger speech synthesis initialization
  useEffect(() => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
    // Clean up synthesis on change
    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [sentence]);

  // Handle smooth playback progress simulation when speaking is active
  useEffect(() => {
    let interval: any = null;
    if (isPlaying) {
      // Estimate speaking duration (approx 4.5s for 10 average words at 1.0x speed)
      const wordsCount = sentence.sentence.split(/\s+/).filter(Boolean).length || 5;
      const estimatedDurationMs = (wordsCount * 380 + 500) / speed;
      const startTime = Date.now();

      interval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const pct = Math.min(Math.round((elapsed / estimatedDurationMs) * 100), 98);
        setPlayProgress(pct);
      }, 50);
    } else {
      setPlayProgress(0);
    }
    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isPlaying, sentence, speed]);

  // Clean state when moving to another sentence
  useEffect(() => {
    setUserDictation("");
    setStep(1);
    setShowAnalysis(false);
    setDiffResult([]);
    setExpertReview(null);
    setErrorReview(null);
    setIsPlaying(false);
    setPlayProgress(0);
  }, [sentence]);

  // Handle Speech Synthesis verbal playback with Play/Pause state and boundary events
  const playSpeech = () => {
    if (!("speechSynthesis" in window)) {
      alert("抱歉，您的浏览器不支持 Web Speech API 声音播放。建议在 Chrome 或 Edge 浏览器打开。");
      return;
    }

    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
      setPlayProgress(0);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(sentence.sentence);
    utterance.lang = "en-US";
    utterance.rate = speed;

    utterance.onstart = () => {
      setIsPlaying(true);
      setPlayProgress(0);
    };

    utterance.onend = () => {
      setIsPlaying(false);
      setPlayProgress(100);
      setTimeout(() => setPlayProgress(0), 400); // graceful clear
    };

    utterance.onerror = () => {
      setIsPlaying(false);
      setPlayProgress(0);
    };

    utterance.onboundary = (event) => {
      if (event.name === "word") {
        const charIndex = event.charIndex;
        const totalLen = sentence.sentence.length || 1;
        const boundaryPct = Math.min(Math.round((charIndex / totalLen) * 100), 100);
        // Only override if ahead of simulated estimation for precision
        setPlayProgress((prev) => Math.max(prev, boundaryPct));
      }
    };
    
    // Attempt standard female/male english voice if configured
    const voices = window.speechSynthesis.getVoices();
    const englishVoice = voices.find(v => v.lang.startsWith("en-US") || v.lang.startsWith("en-GB"));
    if (englishVoice) {
      utterance.voice = englishVoice;
    }
    window.speechSynthesis.speak(utterance);
  };

  // Step 2 Proceed
  const handleStartWriting = () => {
    setStep(2);
  };

  // Step 3 Diagnose Trigger
  const handleCheckDictation = () => {
    const diff = diffWords(sentence.sentence, userDictation);
    setDiffResult(diff);
    setStep(3);
    setShowAnalysis(true);
  };

  // Calls server API for sharp-tongued evaluation of spelling mismatches
  const fetchDeepExpertReview = async () => {
    setIsGettingExpertReview(true);
    setErrorReview(null);
    setExpertReview(null);
    
    try {
      const response = await fetch("/api/expert-correction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sentence: sentence.sentence,
          userDraft: userDictation
        })
      });
      
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.error || "获取纠纠总结发生未知错误。");
      }
      
      setExpertReview(payload.data);
    } catch (err: any) {
      console.error(err);
      setErrorReview(err.message || "请求 AI 专家评估遭遇连接失败。");
    } finally {
      setIsGettingExpertReview(false);
    }
  };

  return (
    <div className="bg-white border border-[#E6DCD2] rounded-2xl p-6 shadow-xs flex flex-col gap-6">
      
      {/* Upper Tracker & Stepper */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-4 border-b border-[#E6DCD2]/50">
        <div>
          <span className="text-sm font-mono font-bold text-khaki-dark bg-cream px-2 py-1 rounded-md border border-[#E6DCD2]/40">
            SENTENCE {index + 1} OF {total}
          </span>
          <h3 className="text-lg font-bold text-wood font-sans mt-2">
            当前特训单句诊断
          </h3>
        </div>
        
        {/* Step progress bar */}
        <div className="flex items-center gap-1.5 self-stretch sm:self-auto mt-2 sm:mt-0 bg-cream/70 p-1 rounded-xl border border-[#E6DCD2]/50 text-xs">
          <div className={`px-2.5 py-1.5 rounded-lg font-medium flex items-center gap-1 transition-all ${
            step === 1 ? "bg-softpink text-wood shadow-xs" : "text-wood/60"
          }`}>
            <span className="font-mono text-[10px] bg-white/40 w-4 h-4 rounded-full flex items-center justify-center">1</span>
            <span>盲听</span>
          </div>
          <div className="w-4 h-px bg-[#E6DCD2]" />
          <div className={`px-2.5 py-1.5 rounded-lg font-medium flex items-center gap-1 transition-all ${
            step === 2 ? "bg-softpink text-wood shadow-xs" : "text-wood/60"
          }`}>
            <span className="font-mono text-[10px] bg-white/40 w-4 h-4 rounded-full flex items-center justify-center">2</span>
            <span>听写</span>
          </div>
          <div className="w-4 h-px bg-[#E6DCD2]" />
          <div className={`px-2.5 py-1.5 rounded-lg font-medium flex items-center gap-1 transition-all ${
            step === 3 ? "bg-[#C3A380] text-white shadow-xs" : "text-wood/60"
          }`}>
            <span className="font-mono text-[10px] bg-white/40 w-4 h-4 rounded-full flex items-center justify-center">3</span>
            <span>诊断</span>
          </div>
        </div>
      </div>

      {/* Main interaction workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left pane: Audio & Input controls */}
        <div className="lg:col-span-6 space-y-6">
          
          {/* STEP 1 Block */}
          <div className={`p-4 rounded-2xl border transition-all ${
            step === 1 
              ? "bg-[#FDFBF7] border-softpink shadow-md shadow-softpink/5" 
              : "bg-white/40 border-[#E6DCD2]/60 filter grayscale-30"
          }`}>
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-bold text-wood uppercase tracking-wide flex items-center gap-1.5 flex-wrap">
                <Volume2 className="w-4 h-4 text-[#A78B8D]" />
                [步骤 1: 盲听特训]
              </span>
              {step === 1 && (
                <span className="text-[10px] bg-[#E8C5C8]/30 text-[#8A5A5C] px-2 py-0.5 rounded-full font-medium animate-pulse">
                  当前处于盲听
                </span>
              )}
            </div>

            <p className="text-xs text-wood/70 leading-relaxed mb-4">
              通过拖拽下方滑块可以调整慢速或快速，专门用来捕捉听写里的辅音连读或爆破细节 (如 0.8x)，反复播放直至耳朵抓取全部音素。
            </p>

            {/* Speeds and Player actions */}
            <div className="flex items-center gap-4 mb-4">
              <button
                type="button"
                onClick={playSpeech}
                className={`w-14 h-14 rounded-full transition-all flex items-center justify-center cursor-pointer group shadow-md hover:shadow-lg ${
                  isPlaying 
                    ? "bg-[#E8C5C8] text-wood animate-pulse shadow-softpink/40 scale-102" 
                    : "bg-softpink hover:bg-[#DEB0B3] active:scale-95 text-wood hover:shadow-softpink/20"
                }`}
                title={isPlaying ? "暂停播放" : "播放原音频"}
              >
                {isPlaying ? (
                  <Pause className="w-6 h-6 text-wood fill-transparent stroke-wood stroke-[2.5px]" />
                ) : (
                  <Play className="w-6 h-6 text-wood fill-wood group-hover:scale-105 transition-transform" />
                )}
              </button>
              
              <div className="flex-1 space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-wood font-semibold flex items-center gap-1">
                    <Sliders className="w-3.5 h-3.5 text-khaki" />
                    调节特训语速
                  </span>
                  {/* Large dark accent number label for current speed as requested */}
                  <span className="text-base font-bold font-mono text-wood">
                    {speed.toFixed(1)}x
                  </span>
                </div>
                
                {/* Horizontal custom input range slider as specified in guidlines */}
                <input
                  type="range"
                  min="0.7"
                  max="1.3"
                  step="0.1"
                  value={speed}
                  onChange={(e) => setSpeed(parseFloat(e.target.value))}
                  className="w-full h-2 bg-[#E6DCD2] rounded-lg appearance-none cursor-pointer accent-[#E8C5C8]
                    [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6
                    [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#E8C5C8]
                    [&::-webkit-slider-thumb]:shadow-md hover:[&::-webkit-slider-thumb]:scale-110 
                    hover:[&::-webkit-slider-thumb]:shadow-[0_0_12px_rgba(232,197,200,0.8)]
                    active:[&::-webkit-slider-thumb]:shadow-[0_0_18px_rgba(232,197,200,1)]
                    transition-all duration-300"
                />
                
                <div className="flex justify-between text-[10px] text-wood/40 font-mono">
                  <span>0.7x 极简吞音细节</span>
                  <span>1.0x 标准语速</span>
                  <span>1.3x 极限搞压训练</span>
                </div>
              </div>
            </div>

            {/* Playback progress tracker */}
            <div className="mb-4 bg-[#E6DCD2]/25 border border-[#E6DCD2]/45 rounded-xl p-3.5 space-y-1.5 font-sans">
              <div className="flex justify-between items-center text-xs text-wood/80">
                <span className="flex items-center gap-1.5 font-semibold text-wood">
                  <span className={`w-2 h-2 rounded-full ${isPlaying ? "bg-[#B93A3E] animate-pulse" : "bg-wood/40"}`} />
                  {isPlaying ? "正在播放听力原声..." : "原声未播放 / 播放已结束"}
                </span>
                <span className="font-mono font-bold text-wood">
                  {isPlaying ? Math.round(playProgress) : 0}%
                </span>
              </div>
              <div className="w-full bg-[#E6DCD2]/50 rounded-full h-2 overflow-hidden shadow-inner relative">
                <div
                  className="bg-softpink h-full rounded-full transition-all duration-150 ease-out"
                  style={{ width: `${isPlaying ? playProgress : 0}%` }}
                />
              </div>
            </div>

            {step === 1 && (
              <button
                type="button"
                onClick={handleStartWriting}
                className="w-full py-2.5 bg-wood hover:bg-wood/90 text-cream rounded-xl text-xs font-semibold font-sans transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>盲听充分：进入听写阶段</span>
                <ChevronRight className="w-4 h-4 text-softpink" />
              </button>
            )}
          </div>

          {/* STEP 2 Block */}
          <div className={`p-4 rounded-2xl border transition-all ${
            step === 2 
              ? "bg-[#FDFBF7] border-softpink shadow-md shadow-softpink/5" 
              : step === 3
                ? "bg-white border-[#E6DCD2]/60 filter grayscale-30"
                : "bg-[#E6DCD2]/10 border-[#E6DCD2]/30 opacity-60 pointer-events-none"
          }`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-bold text-wood uppercase tracking-wide flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#A78B8D]" />
                [步骤 2: 键盘听写敲入]
              </span>
              {step === 2 && (
                <span className="text-[10px] bg-khaki/30 text-wood px-2 py-0.5 rounded-full font-semibold">
                  听写草稿输入
                </span>
              )}
            </div>

            <textarea
              disabled={step === 1}
              value={userDictation}
              onChange={(e) => setUserDictation(e.target.value)}
              placeholder="请在这里凭双耳印象，敲入你刚听到的完整英文句子..."
              className="w-full min-h-[90px] text-sm p-3.5 rounded-xl border border-[#E6DCD2] bg-white focus-ring font-mono text-wood placeholder:text-wood/30 mb-3"
            />

            {step === 2 && (
              <button
                type="button"
                onClick={handleCheckDictation}
                disabled={!userDictation.trim()}
                className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  userDictation.trim()
                    ? "bg-softpink hover:bg-[#DEB0B3] text-wood cursor-pointer"
                    : "bg-[#E6DCD2]/50 text-wood/30 cursor-not-allowed"
                }`}
              >
                <Send className="w-4 h-4" />
                <span>递交核对诊断结果 [步骤 3]</span>
              </button>
            )}
          </div>
        </div>

        {/* Right pane: Diagnosis & Pitfalls Display */}
        <div className="lg:col-span-6 space-y-6">
          {step === 3 ? (
            <div className="space-y-4">
              
              {/* Diff Result Card */}
              <div className="p-4 bg-[#F2F4F2] border border-[#CDE0CD] rounded-2xl">
                <h4 className="text-sm font-bold text-[#2E4D2E] mb-2 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#437A43]" />
                  听写差异逐词定位核对：
                </h4>
                
                <div className="text-sm font-mono leading-relaxed p-3 bg-white rounded-lg border border-[#CDE0CD]/40 flex flex-wrap gap-x-2 gap-y-1">
                  {diffResult.map((part, pIdx) => {
                    if (part.type === 'correct') {
                      return (
                        <span key={pIdx} className="text-[#215E21] bg-[#E2F0E2] px-1 py-0.5 rounded font-bold" title="正确拼写">
                          {part.text}
                        </span>
                      );
                    } else if (part.type === 'missing') {
                      return (
                        <span key={pIdx} className="text-[#B93A3E] bg-[#FDE8E9] px-1 py-0.5 rounded line-through border border-[#F5C2C4]" title="漏听单词">
                          {part.text}
                        </span>
                      );
                    } else if (part.type === 'extra') {
                      return (
                        <span key={pIdx} className="text-[#7A5B18] bg-[#FDF5E1] px-1 py-0.5 rounded border border-[#F3E2BD]" title="多听乱入单词">
                          {part.text}
                        </span>
                      );
                    } else { // Wrong word substitutions
                      return (
                        <span key={pIdx} className="text-[#3E45B9] bg-[#E6E8FD] px-1 py-0.5 rounded font-bold border border-[#C5CAFA]" title="拼错对照">
                          {part.text}
                        </span>
                      );
                    }
                  })}
                </div>
                
                <div className="mt-3 flex flex-wrap gap-3 text-[10px] text-wood/60 leading-relaxed font-sans">
                  <div className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-[#E2F0E2] border border-[#CDE0CD]" /><span>正确匹配</span></div>
                  <div className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-[#FDE8E9] border border-[#F5C2C4]" /><span>遗漏跳过</span></div>
                  <div className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-[#FDF5E1] border border-[#F3E2BD]" /><span>生造/幻听词</span></div>
                  <div className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-[#E6E8FD] border border-[#C5CAFA]" /><span>连读拼错对照</span></div>
                </div>
              </div>

              {/* Hardcore Mimicry Card */}
              <div className="p-4 bg-[#FDFBF7] border border-[#E8C5C8] rounded-2xl shadow-xs">
                <span className="text-[10px] font-bold text-[#8A5A5C] bg-[#F4E0E2] px-2.5 py-1 rounded-md uppercase tracking-wider">
                  🔊 人话级硬核中文拟音
                </span>
                <p className="mt-3 text-lg font-bold text-[#4A3E3D] font-mono tracking-wide border-l-4 border-softpink pl-3 py-1">
                  {sentence.mimicry}
                </p>
                <p className="mt-2 text-xs text-[#4A3E3D]/60 leading-relaxed">
                  脑海中尝试用最地道的中文重组上面这种中式发音连读，让舌头形成肌肉联结。
                </p>
              </div>

              {/* Sound Phenonema Card list */}
              <div className="p-4 bg-white border border-[#E6DCD2] rounded-2xl">
                <h4 className="text-sm font-bold text-wood mb-2.5 uppercase tracking-wider">
                  🔍 句中发音/弱读现象拆解：
                </h4>
                <div className="space-y-2.5">
                  {sentence.phenomena.map((item, phIdx) => (
                    <div key={phIdx} className="bg-cream/40 p-2.5 rounded-xl border border-[#E6DCD2]/40 text-xs">
                      <span className="inline-block px-1.5 py-0.5 rounded font-bold font-sans text-[10px] bg-softpink text-[#8A5A5C] mr-2">
                        {item.type}
                      </span>
                      <span className="text-wood font-sans">{item.detail}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-3 bg-cream p-3 rounded-xl border border-[#E6DCD2]/70 text-xs leading-relaxed">
                  <span className="font-bold text-khaki-dark block mb-1">💡 考点命题设坑防线：</span>
                  <p className="text-wood/90">{sentence.pitfalls}</p>
                </div>
              </div>

              {/* Interactive AI deep advisor */}
              <div className="bg-[#4A3E3D]/5 border-2 border-dashed border-[#E6DCD2] rounded-2xl p-4 transition-all">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <h5 className="text-sm font-bold text-wood flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-khaki" />
                      毒舌诊断专家一对一深度门诊
                    </h5>
                    <p className="text-[10px] text-wood/60 mt-0.5">
                      将你的听写原稿提交给严苛的大学英语听力诊断专家，看看为何一听类似单词你就翻车。
                    </p>
                  </div>
                  <span className="text-[9px] bg-softpink-light text-[#8A5A5C] px-2 py-0.5 rounded-full font-bold whitespace-nowrap">
                    一针见血 🚨
                  </span>
                </div>

                {!expertReview && !isGettingExpertReview && (
                  <button
                    type="button"
                    onClick={fetchDeepExpertReview}
                    className="w-full py-2 bg-wood hover:bg-wood/95 text-cream hover:bg-opacity-90 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>诊断专家会诊：深度剖析我的死穴</span>
                  </button>
                )}

                {isGettingExpertReview && (
                  <div className="flex flex-col items-center justify-center py-4 space-y-2 text-xs text-wood/70">
                    <svg className="animate-spin h-5 w-5 text-wood" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>专家正在放大镜下挑剔你的拼写草稿...</span>
                  </div>
                )}

                {errorReview && (
                  <div className="bg-[#FAEBE6] border border-[#E9D9D5] text-xs text-[#B93A3E] p-2.5 rounded-lg flex items-center gap-1">
                    <AlertCircle className="w-4 h-4 text-[#B93A3E]" />
                    <span>{errorReview}</span>
                  </div>
                )}

                {expertReview && (
                  <div className="mt-3 space-y-3 animation-fade-in">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-khaki-dark">诊断得分:</span>
                      <span className={`text-xl font-black font-mono ${
                        expertReview.score >= 90 ? "text-green-700" : expertReview.score >= 60 ? "text-amber-700" : "text-[#B93A3E]"
                      }`}>
                        {expertReview.score} 分
                      </span>
                    </div>

                    <div className="bg-[#FDFBF7] border-l-4 border-wood p-3 rounded-r-xl text-xs leading-relaxed italic text-wood">
                      "{expertReview.assessment}"
                    </div>

                    {expertReview.mistakes && expertReview.mistakes.length > 0 ? (
                      <div className="space-y-2">
                        <span className="text-[10px] font-bold text-wood/60 block">致命错听点病历单：</span>
                        {expertReview.mistakes.map((mis, mKey) => (
                          <div key={mKey} className="bg-white p-2.5 rounded-lg border border-[#E6DCD2] text-xs space-y-1">
                            <div className="flex justify-between">
                              <span className="font-mono text-[#2E4D2E] bg-green-50 px-1 rounded">原文: {mis.originalWord}</span>
                              <span className="font-mono text-[#B93A3E] bg-[#FAEBE6] px-1 rounded">你听成了: {mis.userWord}</span>
                            </div>
                            <p className="text-wood/80 text-[11px] leading-normal">{mis.reason}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-[11px] text-green-700 bg-green-50 p-2.5 rounded border border-green-200">
                        🎉 一字不差！毒辣的听力专家也挑不出你的任何拼写软肋。你可以直接点击『下一句』。
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full bg-cream/30 border border-dashed border-[#E6DCD2]/70 rounded-2xl flex flex-col items-center justify-center p-8 text-center text-wood/50">
              <HelpCircle className="w-12 h-12 text-[#C3A380]/60 mb-2" />
              <p className="text-sm font-semibold">诊断数据等待检验中</p>
              <p className="text-xs max-w-xs mt-1">
                请先完成【盲听】并点击【进入听写】，写下听到的内容后点击【递交核对诊断结果】即可释放专家特训报告。
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Slide Navigation and Restart Controls */}
      <div className="flex items-center justify-between pt-4 border-t border-[#E6DCD2]/50 mt-4 text-xs font-semibold">
        <button
          type="button"
          onClick={onPrev}
          disabled={index === 0}
          className={`px-4 py-2 rounded-xl border border-[#E6DCD2] transition-colors ${
            index === 0 
              ? "text-wood/30 bg-cream/30 cursor-not-allowed border-transparent"
              : "text-wood hover:bg-cream active:scale-98 cursor-pointer"
          }`}
        >
          上一句
        </button>

        <div className="flex items-center gap-2">
          {step === 3 && (
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setUserDictation("");
                setExpertReview(null);
              }}
              className="px-4 py-2 rounded-xl text-[#8A5A5C] bg-[#F4E0E2] hover:bg-[#E8C5C8] transition-colors flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>重新特训</span>
            </button>
          )}

          <button
            type="button"
            onClick={onNext}
            disabled={index === total - 1}
            className={`px-4 py-2 rounded-xl border transition-colors ${
              index === total - 1 
                ? "text-wood/30 bg-cream/30 cursor-not-allowed border-transparent"
                : "bg-softpink hover:bg-[#DEB0B3] text-wood hover:border-softpink active:scale-98 cursor-pointer"
            }`}
          >
            下一句
          </button>
        </div>
      </div>
    </div>
  );
}
