import express from "express";

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static("public"));

app.post("/api/chat", async (req, res) => {
  const message = String(req.body?.message || "").trim();
  if (!message) return res.status(400).json({ error: "اكتب رسالتك الأول." });

  // Keep the API key on the server, never in browser code.
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "الموقع جاهز، لكن لم يتم ربط محرك الذكاء الاصطناعي بعد. يلزم إضافة مفتاح API آمن في إعدادات الاستضافة."
    });
  }

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        instructions: "أنت ABDO AI، مساعد مفيد ولطيف. أجب بالعربية الواضحة، واستخدم اللهجة المصرية عندما يناسب السياق. كن دقيقاً ومختصراً ولا تدّع تنفيذ أشياء لم تنفذها.",
        input: message
      })
    });
    const data = await response.json();
    if (!response.ok) {
      return res.status(502).json({ error: "حصلت مشكلة في خدمة الذكاء الاصطناعي. راجع إعدادات الربط." });
    }
    const answer = (data.output || [])
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n").trim();
    return res.json({ answer: answer || "معلش، مفيش رد متاح دلوقتي." });
  } catch {
    return res.status(500).json({ error: "تعذر الاتصال بالخدمة حالياً. حاول مرة تانية." });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`ABDO AI running on port ${port}`));
