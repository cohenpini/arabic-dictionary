import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 4173);
const API = "https://amir-325409.oa.r.appspot.com";

app.use(express.static(path.join(__dirname, "public")));

async function apiGet(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { "Accept": "application/json", "User-Agent": "SpokenArabicLocalDictionary/1.0" }
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(`מקור הנתונים החזיר HTTP ${response.status}${detail ? `: ${detail.slice(0,180)}` : ""}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

app.get("/api/roots", async (_req, res) => {
  try {
    const data = await apiGet(`${API}/all`);
    res.json(data);
  } catch (error) {
    res.status(502).json({ error: error.message || "לא ניתן להתחבר למאגר הפעלים." });
  }
});

app.get("/api/conjugation", async (req, res) => {
  const rootId = String(req.query.root_id || "");
  if (!rootId.trim()) return res.status(400).json({ error: "חסר מזהה שורש." });
  try {
    const data = await apiGet(`${API}/hataiotv2/${encodeURIComponent(rootId)}`);
    res.json(data);
  } catch (error) {
    res.status(502).json({ error: error.message || "לא ניתן לקבל את ההטיות." });
  }
});

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(PORT, () => {
  console.log(`מילון ערבית מדוברת פועל: http://localhost:${PORT}`);
});
