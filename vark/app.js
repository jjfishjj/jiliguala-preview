import { firebaseConfig, isFirebaseConfigured } from "../methods/firebase-config.js";
import { QUESTIONS, MODALITIES, dominantModalityKeys, isValidScores, parseSharedScores, scoreAnswers } from "./assessment.mjs";

const productionHost = window.location.hostname === "jiliguala-methods.vercel.app";
const localSubmissionKey = "jiliguala-vark-aggregate-shared-v1";
const testPanel = document.querySelector("#test-panel");
const questionForm = document.querySelector("#question-form");
const questionTitle = document.querySelector("#question-title");
const questionOptions = document.querySelector("#question-options");
const progress = document.querySelector("#question-progress");
const progressLabel = document.querySelector("#progress-label");
const previousButton = document.querySelector("#previous-question");
const nextButton = document.querySelector("#next-question");
const questionMessage = document.querySelector("#question-message");
const resultsPanel = document.querySelector("#results-panel");
const resultSummary = document.querySelector("#result-summary");
const scoreBars = document.querySelector("#score-bars");
const resultShareButton = document.querySelector("#share-result");
const shareUrl = document.querySelector("#share-url");
const shareMessage = document.querySelector("#share-message");
const analyticsConsent = document.querySelector("#analytics-consent");
const submitAnalyticsButton = document.querySelector("#submit-analytics");
const analyticsMessage = document.querySelector("#analytics-message");
const analyticsPreviewNote = document.querySelector("#analytics-preview-note");
const analyticsBox = document.querySelector("#analytics-box");
const restartButton = document.querySelector("#restart-test");

let currentIndex = 0;
const answers = Array(QUESTIONS.length).fill(null);
let currentScores = null;
let sharedResult = false;

function buildShareUrl(scores) {
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("scores", MODALITIES.map(modality => scores[modality.key]).join("-"));
  url.hash = "results-panel";
  return url.href;
}

function renderQuestion() {
  const question = QUESTIONS[currentIndex];
  questionTitle.textContent = question.prompt;
  progress.value = currentIndex + 1;
  progressLabel.textContent = `第 ${currentIndex + 1} 題，共 ${QUESTIONS.length} 題`;
  questionOptions.replaceChildren(...question.options.map((option, optionIndex) => {
    const label = document.createElement("label");
    label.className = "vark-option";
    const input = document.createElement("input");
    input.type = "radio";
    input.name = `question-${currentIndex}`;
    input.value = option.modality;
    input.checked = answers[currentIndex] === option.modality;
    input.setAttribute("aria-label", `${option.modality}：${option.label}`);
    const badge = document.createElement("span");
    badge.className = `vark-option-badge ${MODALITIES.find(item => item.key === option.modality).color}`;
    badge.textContent = MODALITIES.find(item => item.key === option.modality).letter;
    const text = document.createElement("span");
    text.className = "vark-option-text";
    text.textContent = option.label;
    label.append(input, badge, text);
    input.addEventListener("change", () => {
      answers[currentIndex] = option.modality;
      nextButton.disabled = false;
      questionMessage.textContent = "已選擇；可以繼續。";
    });
    label.dataset.optionIndex = String(optionIndex);
    return label;
  }));
  previousButton.disabled = currentIndex === 0;
  nextButton.disabled = !answers[currentIndex];
  nextButton.textContent = currentIndex === QUESTIONS.length - 1 ? "看我的結果" : "下一題 →";
  questionMessage.textContent = answers[currentIndex] ? "已選擇；可以繼續。" : "請選一個最接近你平常做法的答案。";
}

function renderScores(scores, isShared = false) {
  if (!isValidScores(scores)) return;
  currentScores = scores;
  sharedResult = isShared;
  testPanel.hidden = true;
  resultsPanel.hidden = false;
  const leaders = dominantModalityKeys(scores).map(key => MODALITIES.find(item => item.key === key));
  const leaderText = leaders.map(item => `${item.name}（${item.letter}）`).join("、");
  resultSummary.textContent = leaders.length > 1
    ? `目前並列較常使用的入口：${leaderText}。四個分數只用來觀察偏好，不是排名。`
    : `目前較常使用的入口：${leaderText}。分數是偏好線索，不代表能力高低。`;
  scoreBars.replaceChildren(...MODALITIES.map(modality => {
    const row = document.createElement("div");
    row.className = `vark-score-row ${modality.color}`;
    const label = document.createElement("span");
    label.className = "vark-score-label";
    label.textContent = `${modality.letter} · ${modality.name}`;
    const track = document.createElement("div");
    track.className = "vark-score-track";
    track.setAttribute("role", "img");
    track.setAttribute("aria-label", `${modality.name} ${scores[modality.key]} 分，共 12 分`);
    const fill = document.createElement("i");
    fill.style.width = `${(scores[modality.key] / QUESTIONS.length) * 100}%`;
    track.append(fill);
    const value = document.createElement("strong");
    value.textContent = `${scores[modality.key]} / 12`;
    row.append(label, track, value);
    return row;
  }));
  shareUrl.value = buildShareUrl(scores);
  analyticsBox.hidden = isShared;
  if (isShared) {
    analyticsMessage.textContent = "這是透過分享連結開啟的結果；不會把他人的分數送進統計。";
  } else if (!productionHost) {
    analyticsPreviewNote.hidden = false;
    analyticsConsent.closest("label").hidden = true;
    submitAnalyticsButton.hidden = true;
    analyticsMessage.textContent = "預覽環境不會連到正式統計資料；結果分享功能可正常使用。";
  } else {
    analyticsPreviewNote.hidden = true;
    analyticsConsent.closest("label").hidden = false;
    submitAnalyticsButton.hidden = false;
    try {
      if (window.localStorage.getItem(localSubmissionKey) === "done") {
        analyticsMessage.textContent = "這個瀏覽器已分享過一次匿名分數；本機只保存是否分享，不保存你的答案。";
        submitAnalyticsButton.disabled = true;
      }
    } catch {
      analyticsMessage.textContent = "瀏覽器目前無法保存分享狀態；你仍可選擇是否分享。";
    }
  }
}

async function shareResult() {
  const url = shareUrl.value;
  const title = "我的 VARK 學習偏好結果";
  try {
    if (navigator.share) {
      await navigator.share({ title, text: "這是我的 VARK 學習偏好分數；它是自我觀察線索，不是能力評量。", url });
      shareMessage.textContent = "已開啟分享選項。";
      return;
    }
    await navigator.clipboard.writeText(url);
    shareMessage.textContent = "分享連結已複製。";
  } catch (error) {
    if (error?.name === "AbortError") return;
    shareUrl.focus();
    shareUrl.select();
    shareMessage.textContent = "無法自動複製；已選取上方連結，請手動複製。";
  }
}

async function submitAnonymousAggregate() {
  if (!productionHost || sharedResult || !isFirebaseConfigured || !currentScores) {
    analyticsMessage.textContent = "此環境目前不會提交統計資料。";
    return;
  }
  if (!analyticsConsent.checked) {
    analyticsMessage.textContent = "請先勾選同意，才會分享匿名分數。";
    analyticsConsent.focus();
    return;
  }
  submitAnalyticsButton.disabled = true;
  analyticsMessage.textContent = "正在安全送出四個總分，不含身分資料……";
  try {
    const [{ getApps, initializeApp, getApp }, firestore] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js")
    ]);
    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    const db = firestore.getFirestore(app);
    const resultRef = firestore.doc(firestore.collection(db, "varkResults"));
    await firestore.setDoc(resultRef, {
      scores: currentScores,
      createdAt: firestore.serverTimestamp()
    });
    try { window.localStorage.setItem(localSubmissionKey, "done"); } catch {}
    analyticsMessage.textContent = "已匿名分享本次四向度總分；沒有送出姓名、Email、使用者 ID 或逐題答案。";
  } catch (error) {
    submitAnalyticsButton.disabled = false;
    analyticsMessage.textContent = error?.code === "permission-denied"
      ? "匿名統計權限尚未啟用；結果仍可分享，這次分數沒有提交。"
      : "目前無法連線，分數沒有提交；結果仍可使用分享連結。";
  }
}

previousButton.addEventListener("click", () => {
  if (currentIndex > 0) {
    currentIndex -= 1;
    renderQuestion();
  }
});

questionForm.addEventListener("submit", event => {
  event.preventDefault();
  if (!answers[currentIndex]) return;
  if (currentIndex < QUESTIONS.length - 1) {
    currentIndex += 1;
    renderQuestion();
    questionTitle.focus?.();
    return;
  }
  renderScores(scoreAnswers(answers));
});

resultShareButton.addEventListener("click", shareResult);
submitAnalyticsButton.addEventListener("click", submitAnonymousAggregate);
restartButton.addEventListener("click", () => {
  window.location.href = window.location.pathname;
});

const sharedScores = parseSharedScores(new URLSearchParams(window.location.search).get("scores"));
if (sharedScores) renderScores(sharedScores, true);
else renderQuestion();
