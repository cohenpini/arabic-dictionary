const $ = (id) => document.getElementById(id);
let allRoots = [];
let currentResults = [];

function setStatus(message, error=false) {
  $("status").textContent = message;
  $("status").classList.toggle("error", error);
}
function norm(s) { return String(s ?? "").toLocaleLowerCase("he").trim(); }

async function loadRoots() {
  try {
    const r = await fetch("/api/roots");
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "שגיאה בטעינת המאגר");
    const hebrewRoots = Array.isArray(data.roots?.hebrew) ? data.roots.hebrew : [];
    const transliterations = Array.isArray(data.roots?.taatik) ? data.roots.taatik : [];
    allRoots = hebrewRoots.map((hebrew, index) => ({
      id: hebrew,
      transliteration: transliterations[index] || ""
    }));
    $("connection").textContent = `מחובר · ${allRoots.length.toLocaleString("he-IL")} ערכים`;
    setStatus(`המאגר נטען. נמצאו ${allRoots.length.toLocaleString("he-IL")} ערכים. אפשר לחפש פועל.`);
  } catch (e) {
    $("connection").textContent = "אין חיבור למאגר";
    setStatus(`${e.message}. בדוק חיבור לאינטרנט ונסה לרענן.`, true);
  }
}

function searchRoots() {
  const q = norm($("search").value);
  if (!q) { setStatus("נא להקליד פועל לחיפוש."); return; }
  const matches = allRoots.filter(x => norm(x.id).includes(q) || norm(x.transliteration).includes(q));
  currentResults = matches.slice(0, 100);
  $("results").replaceChildren();
  $("resultCount").textContent = `${matches.length} תוצאות`;
  $("resultsSection").classList.remove("hidden");
  $("detailSection").classList.add("hidden");
  if (!matches.length) {
    $("results").textContent = "לא נמצאו תוצאות. נסה ניסוח אחר או חלק מהמילה.";
    return;
  }
  currentResults.forEach(root => {
    const b = document.createElement("button");
    b.className = "result";
    b.textContent = root.transliteration ? `${root.id}  ·  ${root.transliteration}` : root.id;
    b.addEventListener("click", () => loadConjugation(root.id));
    $("results").append(b);
  });
  setStatus(matches.length > 100 ? "מוצגות 100 התוצאות הראשונות." : `נמצאו ${matches.length} תוצאות.`);
}

function addCell(row, value, cls="") {
  const td = document.createElement("td");
  td.textContent = value || "—";
  if (cls) td.className = cls;
  row.append(td);
}
function addPill(parent, text) {
  if (!text) return;
  const el = document.createElement("span");
  el.className = "pill";
  el.textContent = text;
  parent.append(el);
}
async function loadConjugation(rootId) {
  setStatus("טוען את טבלת ההטיות…");
  try {
    const r = await fetch(`/api/conjugation?root_id=${encodeURIComponent(rootId)}`);
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "לא ניתן לקבל הטיות");
    renderConjugation(data, rootId);
    $("resultsSection").classList.add("hidden");
    $("detailSection").classList.remove("hidden");
    setStatus("טבלת ההטיות נטענה.");
    window.scrollTo({top: $("detailSection").offsetTop - 15, behavior:"smooth"});
  } catch (e) { setStatus(e.message, true); }
}

function renderConjugation(data, fallbackTitle) {
  const root = data.root || {};
  $("detailTitle").textContent = (root.mashmaut || [fallbackTitle]).join(" · ");
  $("rootMeta").textContent = [root.idArb, root.id].filter(Boolean).join(" · ");
  $("rootInfo").replaceChildren();
  [root.shoresh && `שורש: ${root.shoresh}`, root.shoreshArabic && `בערבית: ${root.shoreshArabic}`,
   root.binian && `בניין: ${root.binian}`, root.gizra && `גזרה: ${root.gizra}`,
   root.peula && `שם פעולה: ${root.peula}`].forEach(x => addPill($("rootInfo"), x));
  if (root.heaarot) addPill($("rootInfo"), `הערות: ${root.heaarot}`);

  const rows = Array.isArray(root.hataiot) ? root.hataiot : [];
  const keys = ["who","avar","hoveh","atid","zivoi","poel","paul"];
  const labels = ["גוף","עבר","הווה","עתיד","ציווי","בינוני פועל","בינוני פעול"];
  $("tableHead").replaceChildren();
  labels.forEach(label => { const th=document.createElement("th"); th.textContent=label; $("tableHead").append(th); });
  $("tableBody").replaceChildren();
  rows.forEach(item => {
    const tr=document.createElement("tr");
    keys.forEach((key,i) => addCell(tr,item[key],i===0?"":"arabic"));
    $("tableBody").append(tr);
  });
  if (!rows.length) {
    const tr=document.createElement("tr"), td=document.createElement("td");
    td.colSpan=labels.length; td.textContent="לא נמצאו נתוני הטיה עבור הערך הזה."; tr.append(td); $("tableBody").append(tr);
  }

  const examples = data.sentences?.sentences || [];
  $("examples").replaceChildren();
  $("examplesSection").classList.toggle("hidden", !examples.length);
  examples.forEach(ex => {
    const box=document.createElement("div"); box.className="example";
    const ar=document.createElement("div"); ar.className="ar"; ar.textContent=ex.exmpla || ex.usea || "";
    const he=document.createElement("div"); he.className="he"; he.textContent=ex.exmplh || ex.useh || "";
    box.append(ar,he); $("examples").append(box);
  });
  const audio=data.audio || {};
  $("audioInfo").textContent = Object.keys(audio).length
    ? `מידע שמע: ${Object.entries(audio).map(([k,v])=>`${k}: ${v}`).join(" · ")}`
    : "";
}
$("searchBtn").addEventListener("click", searchRoots);
$("search").addEventListener("keydown", e => { if(e.key==="Enter") searchRoots(); });
$("backBtn").addEventListener("click", () => { $("detailSection").classList.add("hidden"); $("resultsSection").classList.remove("hidden"); });
loadRoots();
