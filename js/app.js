(function () {
  const STORE_KEY = "claudeTools.edits.v1";

  const listEl = document.getElementById("tool-list");
  const searchEl = document.getElementById("search");
  const filtersEl = document.getElementById("filters");
  const countEl = document.getElementById("count");
  const emptyEl = document.getElementById("empty");
  const editBtn = document.getElementById("edit-toggle");
  const exportBtn = document.getElementById("export-btn");
  const resetBtn = document.getElementById("reset-btn");
  const exportPanel = document.getElementById("export-panel");
  const exportText = document.getElementById("export-text");
  const copyBtn = document.getElementById("copy-btn");

  const ALL = "すべて";
  // ツールのジャンルの選択肢（編集モードで選ぶ）。増やす・減らすときはここを書き換える
  const GENRES = ["仕事・タスク", "計算・変換", "学習", "生活", "クリエイティブ", "音楽・動画", "その他"];
  let currentCategory = ALL;
  let editMode = false;
  let resetArmed = false;
  let tools = loadTools();

  // ---------- 保存・読み込み（このブラウザの中だけに保存されます） ----------
  function loadTools() {
    try {
      const saved = localStorage.getItem(STORE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      // 保存領域が使えない場合は、tools-data.js の内容をそのまま使う
    }
    return TOOLS.map((t) => ({ ...t, tags: [...(t.tags || [])] }));
  }

  function saveTools() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(tools));
    } catch (e) {
      // 保存できなくても、画面上の編集は続けられる
    }
  }

  function categoryList() {
    return [ALL, ...new Set(tools.map((t) => t.category))];
  }

  // ---------- カテゴリボタン ----------
  function renderFilters() {
    if (!categoryList().includes(currentCategory)) currentCategory = ALL;
    filtersEl.innerHTML = "";
    categoryList().forEach((cat) => {
      const btn = document.createElement("button");
      const active = cat === currentCategory;
      btn.type = "button";
      btn.className = "chip" + (active ? " is-active" : "");
      btn.textContent = cat;
      btn.setAttribute("aria-pressed", String(active));
      btn.addEventListener("click", () => {
        currentCategory = cat;
        renderFilters();
        render();
      });
      filtersEl.appendChild(btn);
    });
  }

  function matches(tool, keyword) {
    if (currentCategory !== ALL && tool.category !== currentCategory) return false;
    if (!keyword) return true;
    const text = [tool.name, tool.description, tool.category, ...(tool.tags || [])]
      .join(" ")
      .toLowerCase();
    return text.includes(keyword);
  }

  // ---------- 編集できる文字欄 ----------
  // 1行の文字を編集する。Enterで確定、変更があれば保存する
  function makeEditable(el, field, tool, img) {
    el.contentEditable = "true";
    el.spellcheck = false;
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        el.blur();
      }
    });
    el.addEventListener("blur", () => {
      const value = el.textContent.trim();
      if (!value) {
        el.textContent = tool[field]; // 空にはできないので元に戻す
        return;
      }
      if (value === tool[field]) return;
      tool[field] = value;
      if (field === "name" && img) img.alt = value + "のサムネイル";
      saveTools();
    });
  }

  // ジャンルを選ぶプルダウン（編集モード用）
  function createGenreSelect(tool) {
    const select = document.createElement("select");
    select.className = "card-category genre-select";
    select.setAttribute("aria-label", "ジャンル");
    const options = [...GENRES];
    if (!options.includes(tool.category)) options.unshift(tool.category);
    options.forEach((genre) => {
      const opt = document.createElement("option");
      opt.value = genre;
      opt.textContent = genre;
      opt.selected = genre === tool.category;
      select.appendChild(opt);
    });
    select.addEventListener("change", () => {
      tool.category = select.value;
      saveTools();
      renderFilters(); // カテゴリボタンも新しいジャンルに合わせて更新
    });
    return select;
  }

  function createCard(tool) {
    const card = document.createElement("article");
    card.className = "card" + (editMode ? " is-editing" : "");

    // 編集中はカードを押してもツールが開かないように、リンクにしない
    const link = document.createElement(editMode ? "div" : "a");
    link.className = "card-link";
    if (!editMode) {
      link.href = tool.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }

    const img = document.createElement("img");
    img.className = "card-img";
    img.src = tool.image;
    img.alt = tool.name + "のサムネイル";
    img.loading = "lazy";

    const body = document.createElement("div");
    body.className = "card-body";

    // 編集モードではジャンルを選択式にし、通常表示では文字として表示する
    const category = editMode ? createGenreSelect(tool) : document.createElement("span");
    if (!editMode) {
      category.className = "card-category";
      category.textContent = tool.category;
    }

    const title = document.createElement("h3");
    title.textContent = tool.name;

    const desc = document.createElement("p");
    desc.textContent = tool.description;

    if (editMode) {
      makeEditable(title, "name", tool, img);
      makeEditable(desc, "description", tool);
    }

    body.append(category, title, desc);

    if (editMode) {
      // タグはカンマ（,）区切りの入力欄で編集する
      const input = document.createElement("input");
      input.type = "text";
      input.className = "tag-input";
      input.value = (tool.tags || []).join(", ");
      input.placeholder = "タグ（カンマ区切り）";
      input.setAttribute("aria-label", "タグ（カンマ区切り）");
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") input.blur();
      });
      input.addEventListener("change", () => {
        tool.tags = input.value
          .split(/[,、]/)
          .map((s) => s.trim())
          .filter(Boolean);
        saveTools();
      });
      body.appendChild(input);
    } else {
      const tags = document.createElement("ul");
      tags.className = "tags";
      (tool.tags || []).forEach((text) => {
        const li = document.createElement("li");
        li.textContent = text;
        tags.appendChild(li);
      });
      body.appendChild(tags);
    }

    link.append(img, body);
    card.appendChild(link);
    return card;
  }

  function render() {
    const keyword = searchEl.value.trim().toLowerCase();
    const result = tools.filter((tool) => matches(tool, keyword));

    listEl.innerHTML = "";
    result.forEach((tool) => listEl.appendChild(createCard(tool)));

    countEl.textContent = result.length + " 件のツール";
    emptyEl.hidden = result.length > 0;
  }

  // ---------- 編集モードの切り替え ----------
  function setEditMode(on) {
    editMode = on;
    editBtn.textContent = on ? "編集を終える" : "編集モード";
    editBtn.setAttribute("aria-pressed", String(on));
    exportBtn.hidden = !on;
    resetBtn.hidden = !on;
    if (!on) {
      exportPanel.hidden = true;
      renderFilters(); // カテゴリ名の変更を反映
    }
    render();
  }

  editBtn.addEventListener("click", () => setEditMode(!editMode));

  // ---------- JSONの書き出し（tools-data.js に貼り戻すため） ----------
  exportBtn.addEventListener("click", () => {
    exportText.value = "const TOOLS = " + JSON.stringify(tools, null, 2) + ";";
    exportPanel.hidden = false;
    exportText.focus();
    exportText.select();
  });

  copyBtn.addEventListener("click", async () => {
    exportText.select();
    try {
      await navigator.clipboard.writeText(exportText.value);
      copyBtn.textContent = "コピーしました";
    } catch (e) {
      copyBtn.textContent = "選択した文字をコピーしてください";
    }
    setTimeout(() => (copyBtn.textContent = "コピー"), 2000);
  });

  // ---------- 編集のリセット（2回押すと実行） ----------
  resetBtn.addEventListener("click", () => {
    if (!resetArmed) {
      resetArmed = true;
      resetBtn.textContent = "もう一度押すとリセット";
      setTimeout(() => {
        resetArmed = false;
        resetBtn.textContent = "編集をリセット";
      }, 3000);
      return;
    }
    resetArmed = false;
    try {
      localStorage.removeItem(STORE_KEY);
    } catch (e) {}
    tools = TOOLS.map((t) => ({ ...t, tags: [...(t.tags || [])] }));
    resetBtn.textContent = "編集をリセット";
    exportPanel.hidden = true;
    currentCategory = ALL;
    renderFilters();
    render();
  });

  searchEl.addEventListener("input", render);

  // ---------- 公開用（GitHub Pages）では編集ボタンを隠す ----------
  // 編集はアーティファクト内だけで行い、公開用には書き出したJSONを反映する
  const IS_PUBLIC_SITE = /\.github\.io$/i.test(location.hostname);
  if (IS_PUBLIC_SITE) {
    document.querySelector(".edit-bar").hidden = true;
  }

  renderFilters();
  render();
})();
