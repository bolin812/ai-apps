import express, { Request, Response } from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Lazy initialized Gemini SDK. Gracefully handles missing key.
let aiClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY holds no value. Please go to Settings > Secrets inside the AI Studio console and verify your keys.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// REST Route to break down paragraph into sentences and perform expert auditory evaluation
app.post("/api/diagnose", async (req: Request, res: Response) => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ error: "请输入一段用以分析诊断的英文文章或听力原文。" });
    }

    const ai = getGenAI();
    const cleanText = text.trim();

    // Query Gemini 3.5 Flash for audio disassembly with strict structured JSON output
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: cleanText,
      config: {
        systemInstruction: `你是一个极其严厉、眼神毒辣的大学英语听力诊断专家。你的任务是将用户输入的英文文章进行科学的单句拆解，并像拿着放大镜一样，指出每一句在四六级听力中可能导致学生大面积翻车的发音现象。如果你收到的输入不是英语单词或没有句子结构，请依旧返回JSON但包含友好的提示性伪句子。

必须严格返回一个 JSON 数组。数组中每一个对象严格包含以下属性：
- id: 递增的整数 id
- sentence: 对应段落中剥离拆分出的标准英文句子
- mimicry: 极其硬核、接地气的“中文人声发音拟音说明”。将单词之间的连读、吞音、失去爆破和弱读用中文拟音形式表现出来，利用连字符（-）链接，非常逼真且好玩
- phenomena: 该单句涉及的具体发音规律拆解，每个规律包含两个要素 type（连读/弱读/失去爆破/闪音等）和 detail（指出句子中是什么单词遇到了这个情况）
- pitfalls: 四六级命题人在设置听力选择题时，在这里惯常设置的设坑点（如：相似音迷惑、由于连读造成的单复数判定错误、同音词混淆、否定吞音等）`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.INTEGER, description: "句子编号，递增" },
              sentence: { type: Type.STRING, description: "分解出的标准英文原句" },
              mimicry: { type: Type.STRING, description: "用汉语字词相接的听力拼读拟音，辅以连字符，用来模拟连读弱读及爆破丢音" },
              phenomena: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    type: { type: Type.STRING, description: "发音规律的大类型名称" },
                    detail: { type: Type.STRING, description: "具体的发音现象位置及说明" }
                  },
                  required: ["type", "detail"]
                }
              },
              pitfalls: { type: Type.STRING, description: "考点命题设坑陷阱剖析" }
            },
            required: ["id", "sentence", "mimicry", "phenomena", "pitfalls"]
          }
        }
      }
    });

    const outputText = response.text;
    if (!outputText) {
      return res.status(500).json({ error: "AI 诊断模型返回了空结果，请稍后重试。" });
    }

    try {
      const parsedData = JSON.parse(outputText);
      res.json({ success: true, data: parsedData });
    } catch (parseErr) {
      console.error("Failed to parse output JSON:", outputText);
      res.json({ success: true, data: [{
        id: 1,
        sentence: cleanText,
        mimicry: "解析异常-请重新点击",
        phenomena: [{ type: "系统通知", detail: "未能正确将输出转化成标准拆分包。" }],
        pitfalls: "可能是由于原文过于简短。请尝试输入一句更完整的段落。"
      }] });
    }
  } catch (error: any) {
    console.error("Error diagnosing audio text:", error);
    res.status(500).json({ error: error.message || "内部服务器遇到配置异常" });
  }
});

// REST Route to diagnose a specific user dictation vs the original sentence
app.post("/api/expert-correction", async (req: Request, res: Response) => {
  try {
    const { sentence, userDraft } = req.body;
    if (!sentence) {
      return res.status(400).json({ error: "缺少对比原句参数" });
    }

    const ai = getGenAI();
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `【标准原句为】: "${sentence}"\n【学生听写的草稿为】: "${userDraft || ""}"`,
      config: {
        systemInstruction: `你是一个极其严厉、眼神毒辣、说话一针见血的大学英语听力诊断专家。你的任务是严密对比学生的听书草稿（userDraft）与原本正确的原句（sentence）的误差。
请指出学生拼错、听漏或在特定单词上“翻车”的细节。
分析为何特定听力发音（如连读、弱读、失去爆破、辅音吞音、闪音）会导致学生误听成草稿中的不合理词语。
用一种非常严厉、甚至有点“毒舌”、但同时极其专业靠谱的口吻对他进行纠偏点评，让他真正意识到自己在发音机理上的软肋！
必须强制返回一个 JSON 对象，结构指定如下：`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER, description: "基于听写精准度的最终评分 (0-100)，错字、漏字、多字都要扣除对应分值" },
            assessment: { type: Type.STRING, description: "极富个性、严厉辛辣、深度专业的耳背听力死穴点评（说明他为什么听错该句）" },
            mistakes: {
              type: Type.ARRAY,
              description: "错误细节列表（完美拼写时可为空列表）",
              items: {
                type: Type.OBJECT,
                properties: {
                  originalWord: { type: Type.STRING, description: "听力原文中正确的单词、词组或介词" },
                  userWord: { type: Type.STRING, description: "用户草稿中的拼写，如果是听漏跳过则标为 'Missing'" },
                  reason: { type: Type.STRING, description: "发音关联性分析，例如该单词吞了辅音导致拼写连字或混淆" }
                },
                required: ["originalWord", "userWord", "reason"]
              }
            }
          },
          required: ["score", "assessment", "mistakes"]
        }
      }
    });

    const outputText = response.text;
    if (!outputText) {
      return res.status(500).json({ error: "AI 纠偏点评返回了空结果，请重试。" });
    }

    res.json({ success: true, data: JSON.parse(outputText) });
  } catch (error: any) {
    console.error("Error expert feedback:", error);
    res.status(500).json({ error: error.message || "纠偏模块异常" });
  }
});

// Configure Vite integration for dev vs prod files serving
async function initializeServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Joined Vite middlewares inside Express.");
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server actively running on port ${PORT}`);
  });
}

initializeServer().catch((error) => {
  console.error("Failed starting the unified full-stack server:", error);
});
