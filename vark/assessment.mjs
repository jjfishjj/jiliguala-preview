export const MODALITIES = Object.freeze([
  { key: "visual", letter: "V", name: "視覺", detail: "圖像、位置與關係", color: "visual" },
  { key: "auditory", letter: "A", name: "聽覺／口語", detail: "聽說、討論與節奏", color: "auditory" },
  { key: "readWrite", letter: "R", name: "讀寫", detail: "文字、清單與筆記", color: "readwrite" },
  { key: "kinesthetic", letter: "K", name: "動作／實作", detail: "操作、示範與情境", color: "kinesthetic" }
]);

export const QUESTIONS = Object.freeze([
  {
    prompt: "在陌生城市找路時，你比較喜歡：",
    options: [
      { modality: "visual", label: "看地圖、路線圖或地標照片。" },
      { modality: "auditory", label: "聽別人一步一步說明方向。" },
      { modality: "readWrite", label: "讀地址、路名與文字指示。" },
      { modality: "kinesthetic", label: "自己走一次，靠實際路程熟悉。" }
    ]
  },
  {
    prompt: "開始使用一個新工具時，你通常會先：",
    options: [
      { modality: "visual", label: "看示意圖或介面截圖，先掌握整體。" },
      { modality: "auditory", label: "聽人示範並邊聽邊問問題。" },
      { modality: "readWrite", label: "讀快速指南、步驟清單或文字說明。" },
      { modality: "kinesthetic", label: "直接動手試，從操作中找出規則。" }
    ]
  },
  {
    prompt: "要記住一個流程時，下列哪種做法最自然？",
    options: [
      { modality: "visual", label: "把流程畫成圖或用箭頭標出先後。" },
      { modality: "auditory", label: "把步驟念出來，或聽一段口頭解說。" },
      { modality: "readWrite", label: "寫成編號清單，再用自己的話摘要。" },
      { modality: "kinesthetic", label: "照著流程操作一次或演練一遍。" }
    ]
  },
  {
    prompt: "和別人討論一個新概念時，你最常：",
    options: [
      { modality: "visual", label: "在紙上畫圖，指出概念之間的關係。" },
      { modality: "auditory", label: "多聽幾種說法，再用對話釐清。" },
      { modality: "readWrite", label: "先寫下關鍵詞與疑問，再逐項整理。" },
      { modality: "kinesthetic", label: "用具體物件、例子或情境示範。" }
    ]
  },
  {
    prompt: "回想一場活動時，你最容易先想起：",
    options: [
      { modality: "visual", label: "現場的畫面、顏色、位置或表情。" },
      { modality: "auditory", label: "當時說過的話、聲音或語氣。" },
      { modality: "readWrite", label: "活動流程、訊息內容或自己寫的紀錄。" },
      { modality: "kinesthetic", label: "自己做過的動作、走過的路或實際感受。" }
    ]
  },
  {
    prompt: "準備一場短分享時，你偏好先準備：",
    options: [
      { modality: "visual", label: "幾張圖表或關鍵畫面。" },
      { modality: "auditory", label: "口頭講述的順序與練習錄音。" },
      { modality: "readWrite", label: "逐點大綱、關鍵字或講稿。" },
      { modality: "kinesthetic", label: "現場示範、道具或互動活動。" }
    ]
  },
  {
    prompt: "學一個新詞或新名詞時，哪種提示最能幫你開始？",
    options: [
      { modality: "visual", label: "一張圖、顏色標記或字形線索。" },
      { modality: "auditory", label: "發音、重音或聽別人把它說進句子。" },
      { modality: "readWrite", label: "拼寫、定義與一個文字例句。" },
      { modality: "kinesthetic", label: "搭配手勢、動作或實際情境使用。" }
    ]
  },
  {
    prompt: "你需要理解一個複雜的步驟時，最想要：",
    options: [
      { modality: "visual", label: "分解圖、流程圖或前後對照。" },
      { modality: "auditory", label: "有人逐步說明，並留時間提問。" },
      { modality: "readWrite", label: "清楚的文字步驟和注意事項。" },
      { modality: "kinesthetic", label: "拿範例照做，遇到問題再調整。" }
    ]
  },
  {
    prompt: "複習一段內容時，哪一種方式最容易讓你開始？",
    options: [
      { modality: "visual", label: "重看圖表、位置安排或標記過的頁面。" },
      { modality: "auditory", label: "聽錄音、口頭解說或和人聊一遍。" },
      { modality: "readWrite", label: "整理筆記、重寫重點或讀一份清單。" },
      { modality: "kinesthetic", label: "做題、操作或把內容用在一個實例裡。" }
    ]
  },
  {
    prompt: "要向朋友說明一個地方怎麼走，你會先：",
    options: [
      { modality: "visual", label: "畫簡圖並圈出轉彎或明顯地標。" },
      { modality: "auditory", label: "直接口頭說明方向與距離。" },
      { modality: "readWrite", label: "傳地址、路名和編號步驟。" },
      { modality: "kinesthetic", label: "陪對方走一次，或用動作示範。" }
    ]
  },
  {
    prompt: "做一個需要記住多個重點的小專案時，你會想：",
    options: [
      { modality: "visual", label: "把重點放進一張版面或心智圖。" },
      { modality: "auditory", label: "把重點錄成語音，或找人討論。" },
      { modality: "readWrite", label: "建立文字清單、標題和檢查欄位。" },
      { modality: "kinesthetic", label: "分段完成，並用實際產出檢查進度。" }
    ]
  },
  {
    prompt: "如果一種方法第一次用起來不順，你比較願意：",
    options: [
      { modality: "visual", label: "換一張圖或重新安排資訊位置。" },
      { modality: "auditory", label: "換個說法、聽另一種解釋再試。" },
      { modality: "readWrite", label: "改寫步驟或把規則整理成文字。" },
      { modality: "kinesthetic", label: "改用不同例子再操作或演練一次。" }
    ]
  }
]);

const modalityKeys = MODALITIES.map(modality => modality.key);

export function scoreAnswers(answers) {
  if (!Array.isArray(answers) || answers.length !== QUESTIONS.length) {
    throw new RangeError(`Expected exactly ${QUESTIONS.length} answers.`);
  }
  const scores = Object.fromEntries(modalityKeys.map(key => [key, 0]));
  for (const answer of answers) {
    if (!modalityKeys.includes(answer)) throw new TypeError("Unknown VARK answer.");
    scores[answer] += 1;
  }
  return scores;
}

export function isValidScores(scores) {
  if (!scores || typeof scores !== "object" || Array.isArray(scores)) return false;
  if (Object.keys(scores).length !== modalityKeys.length) return false;
  if (!modalityKeys.every(key => Number.isInteger(scores[key]) && scores[key] >= 0 && scores[key] <= QUESTIONS.length)) return false;
  return modalityKeys.reduce((sum, key) => sum + scores[key], 0) === QUESTIONS.length;
}

export function parseSharedScores(value) {
  if (typeof value !== "string") return null;
  const parts = value.split("-");
  if (parts.length !== modalityKeys.length || parts.some(part => !/^\d+$/.test(part))) return null;
  const scores = Object.fromEntries(modalityKeys.map((key, index) => [key, Number(parts[index])]));
  return isValidScores(scores) ? scores : null;
}

export function dominantModalityKeys(scores) {
  if (!isValidScores(scores)) return [];
  const highest = Math.max(...modalityKeys.map(key => scores[key]));
  return modalityKeys.filter(key => scores[key] === highest);
}
