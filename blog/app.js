(() => {
  const grid = document.getElementById("journal-grid");
  const filters = document.getElementById("journal-filters");
  const search = document.getElementById("journal-search");
  const count = document.getElementById("journal-result-count");
  const empty = document.getElementById("journal-empty");
  if (!grid || !filters || !search || !count || !empty) return;

  let posts = [];
  let activeFilter = "all";

  const dateLabel = (value) => {
    const date = new Date(`${value}T12:00:00+08:00`);
    return new Intl.DateTimeFormat("zh-TW", {
      timeZone: "Asia/Taipei",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date).replaceAll("/", ".");
  };

  const make = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };

  function renderFilters() {
    const fixed = [
      { key: "all", label: "全部文章" },
      { key: "daily", label: "每日心得" },
    ];
    const categories = [...new Set(posts.map((post) => post.category).filter(Boolean))]
      .filter((category) => !fixed.some((item) => item.key === category))
      .slice(0, 6)
      .map((category) => ({ key: category, label: category }));
    filters.replaceChildren();
    for (const item of [...fixed, ...categories]) {
      const button = make("button", `journal-filter${activeFilter === item.key ? " is-active" : ""}`, item.label);
      button.type = "button";
      button.dataset.filter = item.key;
      button.setAttribute("aria-pressed", String(activeFilter === item.key));
      filters.append(button);
    }
  }

  function makeCard(post, index) {
    const imagePath = typeof post.image === "string" ? post.image.trim() : "";
    const imageClass = imagePath ? " journal-card-with-image" : "";
    const article = make("article", `journal-card journal-card-${Number(post.theme ?? index) % 4}${imageClass}`);
    const link = make("a");
    link.href = post.url;
    const category = make("span", "card-category", post.category || "記憶練習");
    const number = make("span", "card-number", String(index + 1).padStart(2, "0"));
    const title = make("h3", "", post.title);
    const excerpt = make("p", "", post.excerpt);
    const footer = make("span", "card-footer");
    const time = make("time", "", dateLabel(post.date));
    time.dateTime = post.date;
    const read = make("span", "", "閱讀文章");
    const arrow = make("b", "", "↗");
    arrow.setAttribute("aria-hidden", "true");
    read.append(arrow);
    footer.append(time, read);
    link.append(category, number);
    if (post.kind === "daily") link.append(make("span", "daily-label", "每日心得"));
    if (imagePath) {
      const image = make("img", "journal-card-image");
      image.src = imagePath;
      image.alt = "";
      image.loading = "lazy";
      image.decoding = "async";
      link.append(image);
    }
    link.append(title, excerpt, footer);
    article.append(link);
    return article;
  }

  function renderPosts() {
    const query = search.value.trim().toLocaleLowerCase("zh-TW");
    const visible = posts.filter((post) => {
      const filterMatch = activeFilter === "all"
        || (activeFilter === "daily" ? post.kind === "daily" : post.category === activeFilter);
      const searchText = `${post.title} ${post.excerpt} ${post.category} ${post.strategy || ""}`.toLocaleLowerCase("zh-TW");
      return filterMatch && (!query || searchText.includes(query));
    });
    grid.replaceChildren(...visible.map(makeCard));
    grid.setAttribute("aria-busy", "false");
    empty.hidden = visible.length > 0;
    count.textContent = `共 ${visible.length} 篇${activeFilter === "daily" ? "每日心得" : "記憶練習"}`;
  }

  function updateFeature(post) {
    const title = document.getElementById("feature-title");
    const excerpt = document.getElementById("feature-excerpt");
    const date = document.getElementById("feature-date");
    const link = document.getElementById("feature-link");
    if (!title || !excerpt || !date || !link || !post) return;
    title.textContent = post.title;
    excerpt.textContent = post.excerpt;
    date.textContent = post.kind === "daily" ? `今日心得 · ${dateLabel(post.date)}` : `${dateLabel(post.date)} · 最新文章`;
    link.href = post.url;
  }

  filters.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-filter]");
    if (!button) return;
    activeFilter = button.dataset.filter;
    renderFilters();
    renderPosts();
  });
  search.addEventListener("input", renderPosts);
  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
      event.preventDefault();
      search.focus();
    }
    if (event.key === "Escape" && document.activeElement === search) {
      search.value = "";
      renderPosts();
      search.blur();
    }
  });

  fetch("./data/posts.json", { cache: "no-store" })
    .then((response) => {
      if (!response.ok) throw new Error(`Blog index request failed: ${response.status}`);
      return response.json();
    })
    .then((items) => {
      if (!Array.isArray(items)) throw new TypeError("Blog index must be a list of posts.");
      posts = items.toSorted((left, right) => right.date.localeCompare(left.date));
      updateFeature(posts[0]);
      renderFilters();
      renderPosts();
    })
    .catch((error) => {
      console.error("Could not load the latest memory journal:", error);
      grid.setAttribute("aria-busy", "false");
      count.textContent = "目前顯示精選文章；網路恢復後即可載入完整日誌。";
    });
})();
