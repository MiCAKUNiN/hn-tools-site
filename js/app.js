(function () {
  const DOC_PATH = "site/tools"; // 編集内容の保存先（artifact の db）
  const ALL = "すべて";
  // ツールのジャンルの選択肢。増やす・減らすときはここを書き換える
  const GENRES = ["仕事・タスク", "計算・変換", "学習", "生活", "クリエイティブ", "音楽・動画", "その他"];

  const $ = (id) => document.getElementById(id);
  const listEl = $("tool-list");
  const searchEl = $("search");
  const filtersEl = $("filters");
  const countEl = $("count");
  const emptyEl = $("empty");
  const editBtn = $("edit-toggle");
  const addBtn = $("add-btn");
  const resetBtn = $("reset-btn");

  const copyTools = (list) => list.map((t) => ({ ...t, tags: [...(t.tags || [])] }));

  let currentCategory = ALL;
  let editMode = false;
  let tools = copyTools(TOOLS); // まず tools-data.js で表示し、保存データがあれば置き換える
  let db = null;

  // ---------- 保存・読み込み（artifact の db。公開版では使わない） ----------
  async function loadTools() {
    try {
      if (window.claude && window.claude.use) db = await window.claude.use("db");
    } catch (e) {
      db = null;
    }
    if (!db) return;
    try {
      const snap = await db.doc(DOC_PATH).get();
      const data = snap && (typeof snap.data === "function" ? snap.data() : snap);
      if (data && Array.isArray(data.tools)) {
        tools = data.tools;
        refresh();
      } else {
        saveTools();
      }
    } catch (e) {
      // 読み込めなくても tools-data.js の内容で表示を続ける
    }
  }

  function saveTools() {
    if (!db) return;
    db.doc(DOC_PATH).set({ tools }).catch(() => {});
  }

  // リンクや画像に使ってよいアドレスか（https か、サイト内の相対パスだけ許可）
  function safeUrl(value) {
    const v = String(value || "").trim();
    if (/^https:\/\//i.test(v)) return v;
    if (v && !/^[a-z][a-z0-9+.-]*:/i.test(v) && !v.startsWith("//")) return v;
    return "";
  }

  // ---------- カテゴリボタン ----------
  function renderFilters() {
    const cats = [ALL, ...new Set(tools.map((t) => t.category))];
    if (!cats.includes(currentCategory)) currentCategory = ALL;
    filtersEl.innerHTML = "";
    cats.forEach((cat) => {
      const btn = document.createElement("button");
      const active = cat === currentCategory;
      btn.type = "button";
      btn.className = "chip" + (active ? " is-active" : "");
      btn.textContent = cat;
      btn.setAttribute("aria-pressed", String(active));
      btn.addEventListener("click", () => {
        currentCategory = cat;
        refresh();
      });
      filtersEl.appendChild(btn);
    });
  }

  function matches(tool, keyword) {
    if (currentCategory !== ALL && tool.category !== currentCategory) return false;
    if (!keyword) return true;
    return [tool.name, tool.description, tool.category, ...(tool.tags || [])]
      .join(" ")
      .toLowerCase()
      .includes(keyword);
  }

  // ---------- 編集用の部品 ----------
  // 文字を直接編集する。Enterで確定、変更があれば保存
  function makeEditable(el, field, tool, after) {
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
        el.textContent = tool[field];
        return;
      }
      if (value === tool[field]) return;
      tool[field] = value;
      if (after) after(value);
      saveTools();
    });
  }

  // 1行の入力欄（ラベル付き）
  function field(label, value, placeholder, onChange) {
    const wrap = document.createElement("label");
    wrap.className = "edit-field";
    const span = document.createElement("span");
    span.textContent = label;
    const input = document.createElement("input");
    input.type = "text";
    input.value = value || "";
    input.placeholder = placeholder;
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") input.blur();
    });
    input.addEventListener("change", () => onChange(input.value.trim()));
    wrap.append(span, input);
    return wrap;
  }

  function genreSelect(tool) {
    const select = document.createElement("select");
    select.className = "card-category genre-select";
    select.setAttribute("aria-label", "ジャンル");
    const options = GENRES.includes(tool.category) ? GENRES : [tool.category, ...GENRES];
    options.forEach((g) => {
      const opt = document.createElement("option");
      opt.value = g;
      opt.textContent = g;
      opt.selected = g === tool.category;
      select.appendChild(opt);
    });
    select.addEventListener("change", () => {
      tool.category = select.value;
      saveTools();
      renderFilters();
    });
    return select;
  }

  // 2回押すと実行するボタン（押し間違い防止）
  function twoStepButton(label, confirmLabel, action) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip chip-danger";
    btn.textContent = label;
    let armed = false;
    btn.addEventListener("click", () => {
      if (!armed) {
        armed = true;
        btn.textContent = confirmLabel;
        setTimeout(() => {
          armed = false;
          btn.textContent = label;
        }, 3000);
        return;
      }
      action();
    });
    return btn;
  }

  // ---------- カード ----------
  function createCard(tool) {
    const card = document.createElement("article");
    card.className = "card" + (editMode ? " is-editing" : "");

    // 編集中はリンクにしない（押してもツールが開かない）
    const url = safeUrl(tool.url);
    const link = document.createElement(editMode || !url ? "div" : "a");
    link.className = "card-link";
    if (!editMode && url) link.href = url;

    const img = document.createElement("img");
    img.className = "card-img";
    const src = safeUrl(tool.image);
    if (src) img.src = src;
    img.alt = tool.name + "のサムネイル";
    img.loading = "lazy";

    const body = document.createElement("div");
    body.className = "card-body";

    const title = document.createElement("h3");
    title.textContent = tool.name;
    const desc = document.createElement("p");
    desc.textContent = tool.description;

    if (editMode) {
      makeEditable(title, "name", tool, (v) => (img.alt = v + "のサムネイル"));
      makeEditable(desc, "description", tool);
      body.append(
        genreSelect(tool),
        title,
        desc,
        field("タグ", (tool.tags || []).join(", "), "カンマ区切り", (v) => {
          tool.tags = v.split(/[,、]/).map((s) => s.trim()).filter(Boolean);
          saveTools();
        }),
        field("画像", tool.image, "images/○○.png または https://…", (v) => {
          tool.image = v;
          saveTools();
          render();
        }),
        field("URL", tool.url, "tools/○○/index.html または https://…", (v) => {
          tool.url = v;
          saveTools();
        }),
        twoStepButton("このツールを削除", "もう一度押すと削除", () => {
          tools = tools.filter((t) => t !== tool);
          saveTools();
          refresh();
        })
      );
    } else {
      const category = document.createElement("span");
      category.className = "card-category";
      category.textContent = tool.category;
      const tags = document.createElement("ul");
      tags.className = "tags";
      (tool.tags || []).forEach((text) => {
        const li = document.createElement("li");
        li.textContent = text;
        tags.appendChild(li);
      });
      body.append(category, title, desc, tags);
    }

    link.append(img, body);
    card.appendChild(link);
    return card;
  }

  function render() {
    const keyword = searchEl.value.trim().toLowerCase();
    const result = tools.filter((t) => matches(t, keyword));
    listEl.innerHTML = "";
    result.forEach((t) => listEl.appendChild(createCard(t)));
    countEl.textContent = result.length + " 件のツール";
    emptyEl.hidden = result.length > 0;
  }

  function refresh() {
    renderFilters();
    render();
  }

  // ---------- 編集モード ----------
  editBtn.addEventListener("click", () => {
    editMode = !editMode;
    editBtn.textContent = editMode ? "編集を終える" : "編集モード";
    editBtn.setAttribute("aria-pressed", String(editMode));
    addBtn.hidden = !editMode;
    resetBtn.hidden = !editMode;
    refresh();
  });

  addBtn.addEventListener("click", () => {
    tools.unshift({
      name: "新しいツール",
      description: "ツールの説明を書きます。",
      category: "その他",
      image: "",
      url: "",
      tags: [],
    });
    currentCategory = ALL;
    searchEl.value = "";
    saveTools();
    refresh();
  });

  // 編集をすべて取り消して tools-data.js の内容に戻す（2回押しで実行）
  let resetArmed = false;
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
    resetBtn.textContent = "編集をリセット";
    tools = copyTools(TOOLS);
    saveTools();
    currentCategory = ALL;
    refresh();
  });

  searchEl.addEventListener("input", render);

  // 公開版（GitHub Pages）では編集ボタンを出さない
  if (/\.github\.io$/i.test(location.hostname)) {
    document.querySelector(".edit-bar").hidden = true;
  }

  refresh();
  loadTools();
})();
