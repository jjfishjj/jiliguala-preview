import { initializeApp } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";
import { collection, doc, getDoc, getDocs, getFirestore, limit, orderBy, query, runTransaction, serverTimestamp, writeBatch } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";
import { firebaseConfig } from "../methods/firebase-config.js";
import { aggregateVarkResults } from "./vark-statistics.mjs";
import { MODALITIES } from "../vark/assessment.mjs";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const bootstrapEmail = "guocheju@gmail.com";
const loginView = document.querySelector("#login-view");
const adminView = document.querySelector("#admin-view");
const form = document.querySelector("#method-form");
const courseForm = document.querySelector("#course-form");
const message = document.querySelector("#form-message");
let methods = [];
let courses = [];
let defaultIds = new Set();
let defaultMethodsCache = null;

function setMessage(element, text, success = false) {
  element.textContent = text;
  element.classList.toggle("success", success);
}

function values(id) { return document.querySelector(id); }

function auditEntryData(user, { action, targetType, targetId, targetLabel, summary, affectedIds }) {
  if (!user) throw new Error("admin-auth-required");
  const entry = {
    action,
    targetType,
    targetId: String(targetId).slice(0, 128),
    targetLabel: String(targetLabel || "").slice(0, 120),
    summary: String(summary || "").slice(0, 240),
    actorUid: user.uid,
    actorEmail: user.email || "",
    createdAt: serverTimestamp()
  };
  if (Array.isArray(affectedIds)) entry.affectedIds = affectedIds;
  return entry;
}

function addAuditEntry(batch, entry, { auditId = null, includeNext = true } = {}) {
  const id = auditId || doc(collection(db, "adminAudit")).id;
  batch.set(doc(db, "adminAudit", id), auditEntryData(auth.currentUser, entry));
  return includeNext
    ? { auditId: id, nextAuditId: doc(collection(db, "adminAudit")).id }
    : { auditId: id };
}

function createAuditLink() {
  return {
    auditId: doc(collection(db, "adminAudit")).id,
    nextAuditId: doc(collection(db, "adminAudit")).id
  };
}

function legacyDeleteAuditId(targetType, targetId) {
  return `legacy_${targetType}_delete__${targetId}`;
}

async function loadAuditLog() {
  const list = values("#audit-list");
  const status = values("#audit-status");
  status.textContent = "正在讀取操作紀錄…";
  try {
    const snapshot = await getDocs(query(collection(db, "adminAudit"), orderBy("createdAt", "desc"), limit(40)));
    list.replaceChildren();
    if (snapshot.empty) {
      const empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = "目前沒有操作紀錄。";
      list.append(empty);
    } else {
      snapshot.docs.forEach(item => {
        const entry = item.data();
        const row = document.createElement("li");
        const heading = document.createElement("strong");
        const actionLabels = {
          "method.create": "新增方法", "method.update": "更新方法", "method.publish": "上架方法",
          "method.unpublish": "下架方法", "method.delete": "刪除方法", "catalog.import": "匯入方法目錄",
          "course.create": "新增課程", "course.update": "更新課程", "course.publish": "上架課程",
          "course.unpublish": "下架課程", "admin.add": "授予管理權", "admin.remove": "移除管理權"
        };
        heading.textContent = `${entry.targetLabel || entry.targetId} · ${actionLabels[entry.action] || entry.action}`;
        const detail = document.createElement("span");
        detail.textContent = `${entry.summary || ""} · ${entry.actorEmail || entry.actorUid}`;
        const time = document.createElement("time");
        const date = entry.createdAt?.toDate?.();
        if (date) {
          time.dateTime = date.toISOString();
          time.textContent = new Intl.DateTimeFormat("zh-TW", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Taipei" }).format(date);
        } else time.textContent = "時間載入中";
        row.append(heading, detail, time);
        list.append(row);
      });
    }
    status.textContent = `最近 ${snapshot.size} 筆紀錄（最多顯示 40 筆）`;
  } catch {
    status.textContent = "操作紀錄無法讀取，請確認 Firestore 管理員規則已部署。";
  }
}

function renderVarkBars(container, items, maximum, unit) {
  container.replaceChildren();
  items.forEach(({ label, value }) => {
    const row = document.createElement("div");
    row.className = "analytics-bar";
    row.setAttribute("role", "img");
    row.setAttribute("aria-label", `${label}：${value} ${unit}`);
    const name = document.createElement("span");
    name.textContent = label;
    const track = document.createElement("div");
    track.className = "analytics-track";
    track.setAttribute("aria-hidden", "true");
    const fill = document.createElement("i");
    fill.style.width = maximum ? `${Math.min(100, (value / maximum) * 100)}%` : "0%";
    track.append(fill);
    const amount = document.createElement("strong");
    amount.textContent = `${value} ${unit}`;
    row.append(name, track, amount);
    container.append(row);
  });
}

function renderVarkSummary(stats) {
  const leaders = stats.total
    ? MODALITIES.filter(modality => stats.averages[modality.key] === Math.max(...Object.values(stats.averages)))
    : [];
  const recentCount = stats.lastSevenDays.reduce((sum, day) => sum + day.count, 0);
  const cards = [
    { label: "匿名提交樣本", value: stats.total, note: "最近最多 1,000 份" },
    { label: "平均分較高入口", value: leaders.length ? leaders.map(item => item.letter).join("／") : "—", note: leaders.length ? leaders.map(item => item.name).join("、") : "尚無資料" },
    { label: "最高分並列", value: stats.ties, note: "不歸入單一入口" },
    { label: "近 7 日提交", value: recentCount, note: "依台灣時間統計" }
  ];
  const summary = values("#vark-summary-stats");
  summary.replaceChildren(...cards.map(card => {
    const item = document.createElement("article");
    const label = document.createElement("small");
    label.textContent = card.label;
    const value = document.createElement("strong");
    value.textContent = String(card.value);
    const note = document.createElement("span");
    note.textContent = card.note;
    item.append(label, value, note);
    return item;
  }));

  renderVarkBars(values("#vark-average-bars"), MODALITIES.map(modality => ({
    label: `${modality.letter} · ${modality.name}`,
    value: stats.averages[modality.key]
  })), 12, "分");
  renderVarkBars(values("#vark-dominant-bars"), MODALITIES.map(modality => ({
    label: `${modality.letter} · ${modality.name}`,
    value: stats.dominantCounts[modality.key]
  })), stats.total, "份");
  values("#vark-dominant-caption").textContent = `單一最高分 · ${stats.total} 份樣本`;

  const trend = values("#vark-trend-chart");
  const days = stats.lastSevenDays;
  const maximum = Math.max(1, ...days.map(day => day.count));
  trend.replaceChildren(...days.map(day => {
    const column = document.createElement("div");
    column.setAttribute("role", "img");
    column.setAttribute("aria-label", `${day.date}：${day.count} 份匿名提交`);
    const count = document.createElement("b");
    count.textContent = String(day.count);
    const bar = document.createElement("i");
    bar.setAttribute("aria-hidden", "true");
    bar.style.height = `${Math.max(4, (day.count / maximum) * 74)}%`;
    const date = document.createElement("span");
    date.textContent = day.date.slice(5).replace("-", "/");
    column.append(count, bar, date);
    return column;
  }));
}

async function loadVarkAnalytics() {
  const status = values("#vark-analytics-status");
  status.textContent = "正在讀取自願分享的匿名總分…";
  try {
    const snapshot = await getDocs(query(
      collection(db, "varkResults"), orderBy("createdAt", "desc"), limit(1000)
    ));
    const stats = aggregateVarkResults(snapshot.docs.map(item => item.data()));
    renderVarkSummary(stats);
    status.textContent = `已載入 ${snapshot.size} 份匿名提交；圖表只呈現整體彙總，不顯示個別紀錄。`;
  } catch {
    status.textContent = "匿名統計目前無法讀取；請確認管理員讀取規則已啟用，個別資料不會在此顯示。";
  }
}

function resetForm() {
  form.reset();
  values("#method-time").value = 7;
  values("#method-order").value = 100;
  values("#method-published").checked = true;
  values("#method-id").disabled = false;
  values("#form-heading").textContent = "新增方法";
  document.querySelectorAll('[name="method-course"]').forEach(input => { input.checked = false; });
  setMessage(message, "");
}

function methodFromForm() {
  return {
    title: values("#method-title").value.trim(),
    category: values("#method-category").value,
    time: Number(values("#method-time").value),
    sortOrder: Number(values("#method-order").value),
    desc: values("#method-desc").value.trim(),
    suitableFor: values("#method-suitable").value.trim(),
    selfTest: values("#method-self-test").value.trim(),
    tags: values("#method-tags").value.split(/[,，]/).map(value => value.trim()).filter(Boolean),
    sense: [...document.querySelectorAll('[name="sense"]:checked')].map(input => input.value),
    output: values("#method-output").value.trim(),
    steps: values("#method-steps").value.split("\n").map(value => value.trim()).filter(Boolean),
    published: values("#method-published").checked,
    updatedAt: serverTimestamp()
  };
}

function fillForm(method) {
  values("#form-heading").textContent = `編輯：${method.title}`;
  values("#method-id").value = method.id;
  values("#method-id").disabled = true;
  values("#method-title").value = method.title || "";
  values("#method-category").value = method.category || "remember";
  values("#method-time").value = method.time || 7;
  values("#method-order").value = method.sortOrder ?? 100;
  values("#method-desc").value = method.desc || "";
  values("#method-suitable").value = method.suitableFor || "";
  values("#method-self-test").value = method.selfTest || "";
  values("#method-tags").value = (method.tags || []).join(", ");
  document.querySelectorAll('[name="sense"]').forEach(input => { input.checked = (method.sense || []).includes(input.value); });
  values("#method-output").value = method.output || "";
  values("#method-steps").value = (method.steps || []).join("\n");
  values("#method-published").checked = method.published !== false;
  document.querySelectorAll('[name="method-course"]').forEach(input => {
    input.checked = courses.some(course => course.id === input.value && course.methodIds.includes(method.id));
  });
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderMethodCourseOptions() {
  const fieldset = values("#method-courses");
  const legend = fieldset.querySelector("legend");
  fieldset.replaceChildren(legend);
  courses.filter(course => course.published !== false).forEach(course => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.name = "method-course";
    input.value = course.id;
    label.append(input, document.createTextNode(` ${course.title}`));
    fieldset.append(label);
  });
}

function renderMethods() {
  const list = values("#method-list");
  values("#method-total").textContent = `${methods.length} 種`;
  list.replaceChildren();
  if (!methods.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "尚未建立方法，可先匯入現有 23 種方法。";
    list.append(empty);
    return;
  }
  methods.forEach(method => {
    const article = document.createElement("article");
    article.className = "admin-method";
    const copy = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = method.title;
    const detail = document.createElement("p");
    detail.textContent = `${method.id} · ${method.time} 分鐘 · 排序 ${method.sortOrder ?? 100}`;
    copy.append(title, detail);
    const state = document.createElement("span");
    state.className = `method-state${method.published === false ? " off" : ""}`;
    state.textContent = method.published === false ? "已下架" : "上架中";
    const actions = document.createElement("div");
    actions.className = "method-actions";
    [["編輯", "edit"], [method.published === false ? "上架" : "下架", "toggle"], ["刪除", "delete"]].forEach(([label, action]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.dataset.action = action;
      button.dataset.id = method.id;
      if (action === "delete") button.className = "danger";
      actions.append(button);
    });
    article.append(copy, state, actions);
    list.append(article);
  });
}

async function loadMethods() {
  const defaults = await loadDefaultMethods();
  const snapshot = await getDocs(collection(db, "methods"));
  const merged = new Map(defaults.map(item => [item.id, item]));
  snapshot.docs.forEach(item => merged.set(item.id, { ...(merged.get(item.id) || {}), id: item.id, ...item.data() }));
  methods = [...merged.values()]
    .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
}

async function loadCourses() {
  const snapshot = await getDocs(collection(db, "courses"));
  const merged = new Map((window.JILIGUALA_DEFAULT_COURSES || []).map(course => [course.id, { ...course, methodIds: [...course.methodIds] }]));
  snapshot.docs.forEach(item => merged.set(item.id, { ...(merged.get(item.id) || {}), id: item.id, ...item.data() }));
  courses = [...merged.values()].sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
}

async function loadContent() {
  await Promise.all([loadMethods(), loadCourses()]);
  renderMethodCourseOptions();
  renderMethods();
  renderCourseMethodOptions();
  renderCourses();
  window.JILIGUALA_ADMIN_METHODS = methods;
  window.dispatchEvent(new CustomEvent("jiliguala:admin-methods-loaded", { detail: methods }));
}

function renderCourseMethodOptions() {
  const select = values("#course-methods");
  select.replaceChildren(...methods.filter(method => method.published !== false).map(method => {
    const option = document.createElement("option");
    option.value = method.id;
    option.textContent = `${method.title}（${method.id}）`;
    return option;
  }));
}

function resetCourseForm() {
  courseForm.reset();
  values("#course-id").disabled = false;
  values("#course-order").value = 100;
  values("#course-published").checked = true;
  setMessage(values("#course-message"), "");
}

function fillCourseForm(course) {
  values("#course-id").value = course.id;
  values("#course-id").disabled = true;
  values("#course-title").value = course.title || "";
  values("#course-description").value = course.description || "";
  values("#course-order").value = course.sortOrder ?? 100;
  values("#course-published").checked = course.published !== false;
  [...values("#course-methods").options].forEach(option => { option.selected = (course.methodIds || []).includes(option.value); });
  courseForm.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderCourses() {
  values("#course-total").textContent = `${courses.length} 門`;
  const list = values("#course-list");
  list.replaceChildren(...courses.map(course => {
    const article = document.createElement("article");
    article.className = "course-card-admin";
    const copy = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = course.title;
    const description = document.createElement("p");
    description.textContent = course.description || "";
    copy.append(title, description);
    const state = document.createElement("span");
    state.className = `method-state${course.published === false ? " off" : ""}`;
    state.textContent = course.published === false ? "已下架" : "上架中";
    const chips = document.createElement("div");
    chips.className = "course-method-chips";
    (course.methodIds || []).forEach(id => {
      const chip = document.createElement("span");
      chip.textContent = methods.find(method => method.id === id)?.title || id;
      chips.append(chip);
    });
    const actions = document.createElement("div");
    actions.className = "method-actions";
    [["編輯課程", "edit-course"], [course.published === false ? "上架" : "下架", "toggle-course"]].forEach(([label, action]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.dataset.action = action;
      button.dataset.id = course.id;
      actions.append(button);
    });
    article.append(copy, state, chips, actions);
    return article;
  }));
}

function updateMethodCourses(methodId, batch) {
  const selected = new Set([...document.querySelectorAll('[name="method-course"]:checked')].map(input => input.value));
  courses.forEach(course => {
    const previousIds = course.methodIds || [];
    const ids = previousIds.filter(id => id !== methodId);
    if (selected.has(course.id)) ids.push(methodId);
    if (ids.length === previousIds.length && ids.every((id, index) => id === previousIds[index])) return;
    const auditLink = addAuditEntry(batch, {
      action: "course.update", targetType: "course", targetId: course.id,
      targetLabel: course.title, summary: "同步方法與課程關聯"
    });
    batch.set(doc(db, "courses", course.id), {
      methodIds: ids, updatedAt: serverTimestamp(), ...auditLink
    }, { merge: true });
  });
}

async function loadDefaultMethods() {
  if (defaultMethodsCache) return defaultMethodsCache;
  const source = await fetch("../methods/app.js").then(response => response.text());
  const match = source.match(/let methods = (\[[\s\S]*?\]);\n\nconst categoryNames/);
  if (!match) throw new Error("catalog-not-found");
  defaultMethodsCache = Function(`"use strict"; return ${match[1]}`)()
    .map((method, index) => ({ ...method, sortOrder: index, published: true }));
  defaultIds = new Set(defaultMethodsCache.map(method => method.id));
  return defaultMethodsCache;
}

async function authorize(user) {
  const adminRef = doc(db, "admins", user.uid);
  if (user.email?.toLowerCase() === bootstrapEmail) {
    await runTransaction(db, async transaction => {
      const assigned = await transaction.get(adminRef);
      if (!assigned.exists()) {
        const auditLink = createAuditLink();
        transaction.set(adminRef, {
          email: user.email, createdAt: serverTimestamp(), createdBy: user.uid, ...auditLink
        });
        transaction.set(doc(db, "adminAudit", auditLink.auditId), auditEntryData(user, {
          action: "admin.add", targetType: "admin", targetId: user.uid,
          targetLabel: user.email, summary: "初始化初始管理員"
        }));
      }
    });
    return true;
  }
  try {
    const assigned = await getDoc(adminRef);
    return assigned.exists() && assigned.data().email === user.email;
  } catch (error) {
    if (error?.code === "permission-denied") return false;
    throw error;
  }
}

document.querySelector("#google-login").addEventListener("click", async () => {
  try { await signInWithPopup(auth, new GoogleAuthProvider()); }
  catch { setMessage(values("#login-message"), "Google 登入沒有完成，請再試一次。"); }
});

document.querySelector("#email-login").addEventListener("submit", async event => {
  event.preventDefault();
  try { await signInWithEmailAndPassword(auth, values("#email").value, values("#password").value); }
  catch { setMessage(values("#login-message"), "Email、密碼或管理員權限不正確。"); }
});

onAuthStateChanged(auth, async user => {
  if (!user) {
    window.JILIGUALA_ADMIN_AUTHORIZED = null;
    loginView.hidden = false;
    adminView.hidden = true;
    return;
  }
  try {
    if (!(await authorize(user))) {
      window.JILIGUALA_ADMIN_AUTHORIZED = null;
      await signOut(auth);
      setMessage(values("#login-message"), "這個帳號沒有管理員權限。");
      return;
    }
    loginView.hidden = true;
    adminView.hidden = false;
    values("#manager-admin").hidden = user.email?.toLowerCase() !== bootstrapEmail;
    values("#admin-identity").textContent = `目前登入：${user.email}`;
    await loadContent();
    await loadAuditLog();
    await loadVarkAnalytics();
    window.JILIGUALA_ADMIN_AUTHORIZED = user;
    window.dispatchEvent(new CustomEvent("jiliguala:admin-authorized", { detail: user }));
  } catch {
    window.JILIGUALA_ADMIN_AUTHORIZED = null;
    setMessage(values("#login-message"), "無法確認管理員權限，請稍後再試。");
  }
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  const id = values("#method-id").value.trim();
  try {
    const existing = methods.some(method => method.id === id);
    const data = methodFromForm();
    const batch = writeBatch(db);
    const auditLink = addAuditEntry(batch, {
      action: existing ? "method.update" : "method.create",
      targetType: "method", targetId: id, targetLabel: data.title,
      summary: existing ? "更新方法內容與課程關聯" : "新增學習方法"
    });
    batch.set(doc(db, "methods", id), { ...data, ...auditLink }, { merge: true });
    updateMethodCourses(id, batch);
    await batch.commit();
    setMessage(message, "方法已儲存並同步到網站。", true);
    await loadContent();
    await loadAuditLog();
  } catch { setMessage(message, "方法儲存失敗，請檢查管理員權限。"); }
});

values("#method-list").addEventListener("click", async event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const method = methods.find(item => item.id === button.dataset.id);
  if (!method) return;
  if (button.dataset.action === "edit") { fillForm(method); return; }
  if (button.dataset.action === "toggle") {
    const published = method.published === false;
    const batch = writeBatch(db);
    const auditLink = addAuditEntry(batch, {
      action: published ? "method.publish" : "method.unpublish", targetType: "method",
      targetId: method.id, targetLabel: method.title, summary: published ? "上架方法" : "下架方法"
    });
    batch.set(doc(db, "methods", method.id), {
      published, updatedAt: serverTimestamp(), ...auditLink
    }, { merge: true });
    await batch.commit();
    await loadContent();
    await loadAuditLog();
    return;
  }
  if (button.dataset.action === "delete" && window.confirm(`確定刪除「${method.title}」？`)) {
    const batch = writeBatch(db);
    if (defaultIds.has(method.id)) {
      const auditLink = addAuditEntry(batch, {
        action: "method.delete", targetType: "method", targetId: method.id,
        targetLabel: method.title, summary: "內建方法改為下架"
      });
      batch.set(doc(db, "methods", method.id), {
        published: false, updatedAt: serverTimestamp(), ...auditLink
      }, { merge: true });
    } else {
      addAuditEntry(batch, {
        action: "method.delete", targetType: "method", targetId: method.id,
        targetLabel: method.title, summary: "刪除自訂方法"
      }, { auditId: method.nextAuditId || legacyDeleteAuditId("method", method.id), includeNext: false });
      batch.delete(doc(db, "methods", method.id));
    }
    await batch.commit();
    await loadContent();
    await loadAuditLog();
  }
});

values("#seed-methods").addEventListener("click", async () => {
  setMessage(message, "正在匯入現有方法…", true);
  try {
    const defaults = await loadDefaultMethods();
    const batch = writeBatch(db);
    const catalogAudit = addAuditEntry(batch, {
      action: "catalog.import", targetType: "catalog", targetId: "built-in-methods",
      targetLabel: "內建方法目錄", summary: `匯入或更新 ${defaults.length} 種方法`,
      affectedIds: defaults.map(method => method.id)
    }, { includeNext: false });
    defaults.forEach((method, index) => {
      const { id, ...data } = method;
      batch.set(doc(db, "methods", id), {
        ...data, sortOrder: index, published: true, updatedAt: serverTimestamp(),
        auditId: catalogAudit.auditId,
        nextAuditId: doc(collection(db, "adminAudit")).id
      }, { merge: true });
    });
    await batch.commit();
    await loadContent();
    await loadAuditLog();
    setMessage(message, `已匯入 ${defaults.length} 種方法。`, true);
  } catch { setMessage(message, "匯入失敗，請稍後再試。"); }
});

values("#reset-form").addEventListener("click", resetForm);
courseForm.addEventListener("submit", async event => {
  event.preventDefault();
  const id = values("#course-id").value.trim();
  const methodIds = [...values("#course-methods").selectedOptions].map(option => option.value);
  try {
    const existing = courses.some(course => course.id === id);
    const data = {
      title: values("#course-title").value.trim(),
      description: values("#course-description").value.trim(),
      methodIds,
      sortOrder: Number(values("#course-order").value),
      published: values("#course-published").checked,
      updatedAt: serverTimestamp()
    };
    const batch = writeBatch(db);
    const auditLink = addAuditEntry(batch, {
      action: existing ? "course.update" : "course.create", targetType: "course",
      targetId: id, targetLabel: data.title,
      summary: existing ? "更新課程內容與方法順序" : "新增課程"
    });
    batch.set(doc(db, "courses", id), { ...data, ...auditLink }, { merge: true });
    await batch.commit();
    setMessage(values("#course-message"), "課程與方法順序已儲存。", true);
    await loadContent();
    await loadAuditLog();
  } catch { setMessage(values("#course-message"), "課程儲存失敗，請稍後再試。"); }
});

values("#course-list").addEventListener("click", async event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const course = courses.find(item => item.id === button.dataset.id);
  if (!course) return;
  if (button.dataset.action === "edit-course") { fillCourseForm(course); return; }
  if (button.dataset.action === "toggle-course") {
    const published = course.published === false;
    const batch = writeBatch(db);
    const auditLink = addAuditEntry(batch, {
      action: published ? "course.publish" : "course.unpublish", targetType: "course",
      targetId: course.id, targetLabel: course.title,
      summary: published ? "上架課程" : "下架課程"
    });
    batch.set(doc(db, "courses", course.id), {
      published, updatedAt: serverTimestamp(), ...auditLink
    }, { merge: true });
    await batch.commit();
    await loadContent();
    await loadAuditLog();
  }
});

values("#reset-course").addEventListener("click", resetCourseForm);
values("#refresh-audit").addEventListener("click", loadAuditLog);
values("#refresh-vark").addEventListener("click", loadVarkAnalytics);
values("#logout").addEventListener("click", () => signOut(auth));
