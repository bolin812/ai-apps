import { useState, FormEvent } from "react";
import { ListRestart, HelpCircle, AlertCircle } from "lucide-react";

interface InputSectionProps {
  onDiagnose: (text: string) => void;
  isLoading: boolean;
}

export default function InputSection({ onDiagnose, isLoading }: InputSectionProps) {
  const [inputText, setInputText] = useState("");
  const [showTips, setShowTips] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onDiagnose(inputText.trim());
  };

  return (
    <div className="bg-white border border-[#E6DCD2] rounded-2xl p-6 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-wood font-sans flex items-center gap-2">
          <span>第一步：载入听力诊断素材</span>
        </h2>
        <button
          type="button"
          onClick={() => setShowTips(!showTips)}
          className="text-xs text-khaki-dark hover:text-wood flex items-center gap-1 transition-colors"
        >
          <HelpCircle className="w-4 h-4" />
          <span>四六级吞音常识</span>
        </button>
      </div>

      {showTips && (
        <div className="mb-4 bg-cream border border-[#D2B48C]/40 p-4 rounded-xl text-xs text-wood leading-relaxed">
          <p className="font-semibold mb-1 flex items-center gap-1">
            <AlertCircle className="w-4 h-4 text-khaki" /> 英语听力翻车之三大天坑：
          </p>
          <ol className="list-decimal list-inside space-y-1 text-wood/80">
            <li><strong>连读 (Linking)：</strong>前词以辅音结尾，后词以元音开头，声音融为一体。如 <em>won the overall</em>。</li>
            <li><strong>失去爆破 (Loss of Plosion)：</strong>两个爆破音 /p, t, k, b, d, g/ 相遇，前者只做口型不吐气。如 <em>assignment last</em>。</li>
            <li><strong>同化现象 (Assimilation)：</strong>/d/+/j/ 拼为 /dʒ/。如 <em>Could you</em> 读作“库局”。否定词尾 <em>/t/</em> 极易弱读消失。</li>
          </ol>
        </div>
      )}

      {/* Custom Textarea submit */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="article-input" className="block text-xs font-semibold text-[#4A3E3D]/70 mb-1.5">
            直接粘贴你想透设诊断的连贯英文长句/段落：
          </label>
          <textarea
            id="article-input"
            rows={4}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="粘贴历年真题听力原文或你想诊断的文章片段（建议 1 到 5 句话，拆解诊断效果最精准）..."
            className="w-full text-sm p-3.5 rounded-xl border border-[#E6DCD2] bg-cream/30 focus-ring font-mono placeholder:text-wood/40 text-wood"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isLoading || !inputText.trim()}
            className={`px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              !inputText.trim()
                ? "bg-[#E6DCD2] text-wood/40 cursor-not-allowed"
                : "bg-softpink hover:bg-[#DEB0B3] active:scale-98 text-wood shadow-sm font-sans cursor-pointer"
            }`}
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-wood" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>正在以单句微距拆解中...</span>
              </>
            ) : (
              <>
                <ListRestart className="w-4 h-4" />
                <span>递交 AI 拆解并透视发音</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
