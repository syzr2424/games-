/* ==========================================================================
   أوراق الجلسة - games.js
   محرك المنصة + الأوراق التفاعلية + الألعاب + منطق التثبيت (PWA)
   ========================================================================== */

(() => {
  "use strict";

  const STORAGE_KEYS = {
    skipRules: "royal_cards_skip_rules_v1",
    soundEnabled: "royal_cards_sound_v1",
    installDismissed: "royal_cards_install_dismissed_v1"
  };

  /* ------------------------------------------------------------------------
     1. حزم الكلمات والأوراق المتغيرة (عربية ويمنية)
     ------------------------------------------------------------------------ */
  const DECKS = {
    barra: {
      "أكلات يمنية وعربية": [
        "السلتة", "الفحسة", "المندي", "الشفوت", "الكبسة",
        "البنت الصحن", "الكنافة", "الشاورما", "المطبق", "العصيدة"
      ],
      "أماكن الجلسة": [
        "مقهى ليلي", "كورنيش البحر", "مزرعة", "مطار", "سوق شعبي",
        "سينما", "سطح منزل", "ملعب حارة", "فندق", "محطة وقود"
      ],
      "شخصيات ومواقف": [
        "حكم مباراة", "ضيف شرف", "مذيع نشرة", "طباخ متوتر", "زبون عنيد",
        "مسافر نسي جوازه", "حارس مرمى", "مصور فرح"
      ]
    },
    barraModifiers: [
      "ورقة عادية: اسأل بذكاء دون كشف الكلمة.",
      "ورقة الصمت: ممنوع تقول (نعم أو لا) في سؤالك.",
      "ورقة التدبيل: نقاط هذه الجولة مضاعفة ×2.",
      "ورقة العميل: حاول إقناع البقية أنك لست خارج السالفة."
    ],
    spyfallLocations: [
      { place: "مستشفى", roles: ["طبيب", "ممرض", "مراجع", "صيدلي", "حارس أمن"] },
      { place: "مطار", roles: ["طيار", "مضيف", "مسافر", "مفتش حقائب", "عامل شحن"] },
      { place: "مقهى جلسات", roles: ["باريستا", "زبون دائم", "محاسب", "نادل", "مصور"] },
      { place: "سفينة صيد", roles: ["قبطان", "بحار", "طباخ", "مراقب رادار", "مبتدئ"] },
      { place: "ملعب كرة", roles: ["مدرب", "مهاجم", "حكم", "معلق", "مشجع"] },
      { place: "محكمة", roles: ["قاضٍ", "محامٍ", "شاهد", "كاتب جلسة", "صحفي"] }
    ],
    fiveSecPrompts: [
      "اذكر 3 أكلات تبدأ بحرف الميم",
      "اذكر 3 أشياء لا تشتريها من البقالة",
      "اذكر 3 مدن عربية ساحلية",
      "اذكر 3 أعذار مشهورة للتأخر",
      "اذكر 3 أشياء موجودة في كل سيارة",
      "اذكر 3 مشروبات باردة للصيف"
    ],
    fiveSecCards: [
      "بطاقة عادية: أجب خلال 5 ثوانٍ.",
      "ورقة العكس: حوّل السؤال لأقرب لاعب على يمينك!",
      "ورقة الضغط: الوقت صار 3 ثوانٍ فقط!",
      "ورقة الحصانة: يحق لك استبدال البطاقة مرة واحدة."
    ],
    funnyPrompts: [
      "أغرب شيء ممكن تقوله في مقابلة عمل هو ____.",
      "الشيء الوحيد الذي ينقذك في طابور طويل هو ____.",
      "لو صرت رئيس الجلسة لدقيقة، أول قرار هو ____.",
      "أسرع طريقة تخرب بها مفاجأة عيد ميلاد هي ____."
    ],
    funnyAnswers: [
      "أتفاهم معهم بالعيون",
      "أطلب شاي عدني وأنسحب",
      "أقول إن النت فصل فجأة",
      "أرفع صوتي كأني واثق",
      "أوزّع أوراق جوكر على الجميع",
      "أعمل نفسي نايم",
      "أحوّل السالفة على اللي جنبي",
      "أدفع بالابتسامة فقط"
    ]
  };

  /* ------------------------------------------------------------------------
     2. تعريف الألعاب وقواعدها السريعة
     ------------------------------------------------------------------------ */
  const GAMES = [
    {
      id: "barra",
      title: "برا السالفة (أوراق سرية)",
      category: "deception",
      badge: "خداع وتصويت",
      emoji: "🎭",
      desc: "الكل يعرف الكلمة إلا واحد، مع أوراق أحداث تقلب الجولة.",
      rules: [
        "<strong>الهدف:</strong> كشف من هو خارج السالفة أو التمويه حتى النهاية.",
        "<strong>الخطوات:</strong> حدد عدد اللاعبين واختر الفئة، ثم يقلب كل لاعب بطاقته سراً قبل تمرير الجوال.",
        "<strong>الأوراق الخاصة:</strong> قد تظهر ورقة الصمت أو التدبيل لتغيير قواعد النقاش."
      ],
      render: renderBarraGame
    },
    {
      id: "spyfall",
      title: "مين الجاسوس",
      category: "deception",
      badge: "خداع وتصويت",
      emoji: "🕵️",
      desc: "بطاقات أماكن وأدوار متطابقة إلا الجاسوس يكتشف المكان بالأسئلة.",
      rules: [
        "<strong>الهدف:</strong> معرفة الجاسوس للمكان أو صيد الجاسوس بالتصويت.",
        "<strong>الخطوات:</strong> وزّع البطاقات على الجوال، ثم اسألوا أسئلة مباشرة وقصيرة.",
        "<strong>نصيحة:</strong> لا تبالغ في التلميح حتى لا يستنتج الجاسوس المكان."
      ],
      render: renderSpyfallGame
    },
    {
      id: "five-seconds",
      title: "تحدي الـ 5 ثواني",
      category: "speed",
      badge: "سرعة وضغط",
      emoji: "⚡",
      desc: "3 إجابات تحت العداد مع أوراق عكس السؤال وتقليص الوقت.",
      rules: [
        "<strong>الهدف:</strong> ذكر 3 أشياء مطلوبة قبل انتهاء المؤقت.",
        "<strong>الخطوات:</strong> اسحب بطاقة التحدي واضغط بدء العداد.",
        "<strong>الأوراق الخاصة:</strong> بطاقات العكس والضغط تزيد التوتر والضحك."
      ],
      render: renderFiveSecondsGame
    },
    {
      id: "funny-card",
      title: "أطرف ورقة",
      category: "party",
      badge: "مواقف وأوراق",
      emoji: "🃏",
      desc: "أكمل الموقف بأطرف بطاقة رد أو ورقة جوكر وصوّت للأفضل.",
      rules: [
        "<strong>الهدف:</strong> جمع أكبر عدد من الأصوات بأطرف رد.",
        "<strong>الخطوات:</strong> اسحب موقفاً، اختر رداً من الأوراق أو اكتب جوكر خاصاً، ثم صوّت.",
        "<strong>المشاركة:</strong> انسخ أفضل جملة للجلسة وشاركها في واتساب."
      ],
      render: renderFunnyCardGame
    }
  ];

  /* ------------------------------------------------------------------------
     3. حالة المنصة والصوت والتنبيهات
     ------------------------------------------------------------------------ */
  const state = {
    category: "all",
    activeGame: null,
    pendingGame: null,
    soundEnabled: loadBool(STORAGE_KEYS.soundEnabled, true),
    deferredPrompt: null,
    activeTimerId: null,
    lastShareText: "أوراق الجلسة — منصة ألعاب بطاقات تفاعلية لجوال واحد."
  };

  const dom = {};

  function loadBool(key, fallback) {
    try {
      const val = localStorage.getItem(key);
      return val === null ? fallback : val === "true";
    } catch {
      return fallback;
    }
  }

  function saveBool(key, val) {
    try {
      localStorage.setItem(key, String(val));
    } catch {
      // تجاهل أخطاء التخزين في الجلسات الخاصة
    }
  }

  function playTone(freq = 520, duration = 0.08, type = "triangle") {
    if (!state.soundEnabled) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
      setTimeout(() => ctx.close().catch(() => {}), 200);
    } catch {
      // تجاهل القيود الصوتية للمتصفح
    }
  }

  function showToast(message) {
    if (!dom.toast) return;
    dom.toast.textContent = message;
    dom.toast.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => dom.toast.classList.add("hidden"), 2400);
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function clearActiveTimer() {
    if (state.activeTimerId) {
      clearInterval(state.activeTimerId);
      state.activeTimerId = null;
    }
  }

  /* ------------------------------------------------------------------------
     4. تهيئة الواجهة والأحداث
     ------------------------------------------------------------------------ */
  function cacheDom() {
    const ids = [
      "install-banner", "install-btn", "install-dismiss-btn",
      "sound-toggle-btn", "home-btn", "hub-view", "game-view",
      "category-filters", "games-grid", "active-game-badge",
      "active-game-title", "rules-btn", "share-btn", "game-stage",
      "rules-modal", "rules-title", "rules-body", "skip-rules-checkbox",
      "start-after-rules-btn", "ios-install-modal", "toast"
    ];
    ids.forEach((id) => {
      dom[id] = document.getElementById(id);
    });

    if (!dom.gamesGrid && dom.hubView) {
      const grid = document.createElement("section");
      grid.id = "games-grid";
      grid.className = "games-grid";
      grid.setAttribute("aria-label", "قائمة الألعاب");
      dom.hubView.appendChild(grid);
      dom.gamesGrid = grid;
    }
  }

  function init() {
    cacheDom();
    bindGlobalEvents();
    updateSoundButton();
    renderGamesGrid();
    initPwa();
    registerServiceWorker();
  }

  function bindGlobalEvents() {
    dom.categoryFilters?.addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      state.category = chip.dataset.category || "all";
      dom.categoryFilters.querySelectorAll(".chip").forEach((el) => {
        el.classList.toggle("active", el === chip);
      });
      playTone(440, 0.05);
      renderGamesGrid();
    });

    dom.gamesGrid?.addEventListener("click", (e) => {
      const tile = e.target.closest(".game-tile");
      if (!tile) return;
      const game = GAMES.find((g) => g.id === tile.dataset.gameId);
      if (game) openGameWithRulesCheck(game);
    });

    dom.homeBtn?.addEventListener("click", () => {
      clearActiveTimer();
      state.activeGame = null;
      dom.gameView?.classList.remove("active");
      dom.hubView?.classList.add("active");
      dom.homeBtn?.classList.add("hidden");
      playTone(390, 0.06);
    });

    dom.rulesBtn?.addEventListener("click", () => {
      if (state.activeGame) openRulesModal(state.activeGame, false);
    });

    dom.startAfterRulesBtn?.addEventListener("click", () => {
      const target = state.pendingGame || state.activeGame;
      if (target && dom.skipRulesCheckbox) {
        const skipMap = getSkipRulesMap();
        skipMap[target.id] = Boolean(dom.skipRulesCheckbox.checked);
        try {
          localStorage.setItem(STORAGE_KEYS.skipRules, JSON.stringify(skipMap));
        } catch {}
      }
      closeModal("rules-modal");
      if (state.pendingGame) {
        const gameToLaunch = state.pendingGame;
        state.pendingGame = null;
        launchGame(gameToLaunch);
      }
    });

    dom.shareBtn?.addEventListener("click", async () => {
      const text = `${state.lastShareText}\n${window.location.href}`;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          showToast("تم نسخ ملخص الجولة للمشاركة");
        } else if (navigator.share) {
          await navigator.share({ title: "أوراق الجلسة", text });
        }
        playTone(660, 0.09);
      } catch {
        showToast("تعذر النسخ التلقائي");
      }
    });

    dom.soundToggleBtn?.addEventListener("click", () => {
      state.soundEnabled = !state.soundEnabled;
      saveBool(STORAGE_KEYS.soundEnabled, state.soundEnabled);
      updateSoundButton();
      if (state.soundEnabled) playTone(580, 0.08);
    });

    document.addEventListener("click", (e) => {
      const closeTarget = e.target.closest("[data-close-modal]");
      if (closeTarget) closeModal(closeTarget.dataset.closeModal);
    });
  }

  function updateSoundButton() {
    if (!dom.soundToggleBtn) return;
    dom.soundToggleBtn.textContent = state.soundEnabled ? "🔊" : "🔇";
    dom.soundToggleBtn.setAttribute("aria-pressed", String(state.soundEnabled));
  }

  function renderGamesGrid() {
    if (!dom.gamesGrid) return;
    const filtered = state.category === "all"
      ? GAMES
      : GAMES.filter((g) => g.category === state.category);

    dom.gamesGrid.innerHTML = filtered.map((game) => `
      <button type="button" class="game-tile" data-game-id="${game.id}">
        <div>
          <div class="game-tile-top">
            <span class="game-emoji" aria-hidden="true">${game.emoji}</span>
            <span class="mini-badge">${game.badge}</span>
          </div>
          <h3>${game.title}</h3>
          <p>${game.desc}</p>
        </div>
        <div class="game-tile-footer">
          <span>ابدأ اللعب</span>
          <span>◀</span>
        </div>
      </button>
    `).join("");
  }

  function getSkipRulesMap() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.skipRules) || "{}");
    } catch {
      return {};
    }
  }

  function openGameWithRulesCheck(game) {
    const skipMap = getSkipRulesMap();
    if (skipMap[game.id]) {
      launchGame(game);
    } else {
      state.pendingGame = game;
      openRulesModal(game, true);
    }
  }

  function openRulesModal(game, isLaunching) {
    if (!dom.rulesModal) {
      if (isLaunching) launchGame(game);
      return;
    }
    if (dom.rulesTitle) dom.rulesTitle.textContent = `كيف تلعب: ${game.title}`;
    if (dom.rulesBody) {
      dom.rulesBody.innerHTML = `<ol class="steps-list">${game.rules.map((r) => `<li>${r}</li>`).join("")}</ol>`;
    }
    if (dom.skipRulesCheckbox) dom.skipRulesCheckbox.checked = Boolean(getSkipRulesMap()[game.id]);
    if (dom.startAfterRulesBtn) dom.startAfterRulesBtn.textContent = isLaunching ? "فهمت، ابدأ اللعب" : "إغلاق";
    dom.rulesModal.classList.remove("hidden");
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add("hidden");
    if (modalId === "rules-modal") state.pendingGame = null;
  }

  function launchGame(game) {
    clearActiveTimer();
    state.activeGame = game;
    if (dom.activeGameBadge) dom.activeGameBadge.textContent = game.badge;
    if (dom.activeGameTitle) dom.activeGameTitle.textContent = game.title;
    dom.hubView?.classList.remove("active");
    dom.gameView?.classList.add("active");
    dom.homeBtn?.classList.remove("hidden");
    if (dom.gameStage) {
      dom.gameStage.innerHTML = "";
      playTone(520, 0.08);
      game.render(dom.gameStage);
    }
  }

  function buildFlipCardHtml(backTitle, backSub, frontTag, frontValue, modText = "") {
    return `
      <div class="card-3d-scene" data-flip-card>
        <div class="card-3d">
          <div class="card-face card-back">
            <span class="mini-badge">${backTitle}</span>
            <div class="card-value">♠ ♥ ♦ ♣</div>
            <p class="modal-body">${backSub}</p>
          </div>
          <div class="card-face card-front">
            <span class="mini-badge">${frontTag}</span>
            <div class="card-value">${frontValue}</div>
            ${modText ? `<div class="card-mod">${modText}</div>` : ""}
          </div>
        </div>
      </div>
    `;
  }

  function wireFlipCard(container) {
    const scene = container.querySelector("[data-flip-card]");
    const card = scene?.querySelector(".card-3d");
    if (!scene || !card) return;
    scene.addEventListener("click", () => {
      card.classList.toggle("is-flipped");
      playTone(card.classList.contains("is-flipped") ? 640 : 420, 0.07);
    });
  }

  /* ------------------------------------------------------------------------
     5. الألعاب الأربع التفاعلية
     ------------------------------------------------------------------------ */
  function renderBarraGame(stage) {
    const categories = Object.keys(DECKS.barra);
    let players = 4;
    let currentIdx = 0;
    let impostorIdx = 0;
    let word = "";
    let mod = "";
    let started = false;

    function setupRound() {
      const cat = stage.querySelector("#barra-cat")?.value || categories[0];
      players = Math.min(12, Math.max(3, Number(stage.querySelector("#barra-count")?.value || 4)));
      word = pickRandom(DECKS.barra[cat]);
      mod = pickRandom(DECKS.barraModifiers);
      impostorIdx = Math.floor(Math.random() * players);
      currentIdx = 0;
      started = true;
      state.lastShareText = `لعبة برا السالفة — فئة: ${cat} (${players} لاعبين)`;
      paint();
    }

    function paint() {
      if (!started) {
        stage.innerHTML = `
          <div class="controls-row" style="flex-direction:column;max-width:360px;margin:0 auto;">
            <label>الفئة</label>
            <select id="barra-cat">${categories.map((c) => `<option value="${c}">${c}</option>`).join("")}</select>
            <label style="margin-top:8px;">عدد اللاعبين (3 - 12)</label>
            <input id="barra-count" class="input" type="number" min="3" max="12" value="${players}" />
            <button id="barra-start" type="button" class="btn btn-gold btn-block" style="margin-top:12px;">توزيع الأوراق السرية</button>
          </div>
        `;
        stage.querySelector("#barra-start")?.addEventListener("click", setupRound);
        return;
      }

      const isImpostor = currentIdx === impostorIdx;
      const secretText = isImpostor ? "أنت برا السالفة!" : word;
      const tagText = isImpostor ? "تمويه" : "الكلمة السرية";

      stage.innerHTML = `
        <div style="text-align:center;">
          <span class="mini-badge">اللاعب ${currentIdx + 1} من ${players}</span>
          ${buildFlipCardHtml("اضغط لقلب ورقتك", "أخفِ الشاشة عن البقية", tagText, secretText, mod)}
          <div class="controls-row">
            <button id="barra-next" type="button" class="btn btn-gold">${currentIdx + 1 < players ? "اللاعب التالي" : "بدء النقاش والتصويت"}</button>
            <button id="barra-reset" type="button" class="btn btn-ghost">جولة جديدة</button>
          </div>
        </div>
      `;
      wireFlipCard(stage);
      stage.querySelector("#barra-next")?.addEventListener("click", () => {
        if (currentIdx + 1 < players) {
          currentIdx += 1;
          paint();
        } else {
          stage.innerHTML = `
            <div style="text-align:center;padding:24px 8px;">
              <span class="mini-badge">وقت النقاش</span>
              <h3 class="card-value">من هو خارج السالفة؟</h3>
              <p class="modal-body">اسألوا بعضكم، ثم اكشفوا البطاقة الأخيرة للتأكد.</p>
              <div class="controls-row">
                <button id="barra-reveal" type="button" class="btn btn-gold">كشف هوية الجاسوس</button>
                <button id="barra-reset" type="button" class="btn btn-ghost">جولة جديدة</button>
              </div>
            </div>
          `;
          stage.querySelector("#barra-reveal")?.addEventListener("click", () => {
            showToast(`كان خارج السالفة: اللاعب ${impostorIdx + 1} — الكلمة: ${word}`);
          });
          stage.querySelector("#barra-reset")?.addEventListener("click", () => { started = false; paint(); });
        }
      });
      stage.querySelector("#barra-reset")?.addEventListener("click", () => { started = false; paint(); });
    }
    paint();
  }

  function renderSpyfallGame(stage) {
    let players = 4;
    let idx = 0;
    let spyIdx = 0;
    let pack = DECKS.spyfallLocations[0];
    let active = false;

    function paint() {
      if (!active) {
        stage.innerHTML = `
          <div class="controls-row" style="flex-direction:column;max-width:340px;margin:0 auto;">
            <label>عدد اللاعبين (3 - 10)</label>
            <input id="spy-count" class="input" type="number" min="3" max="10" value="${players}" />
            <button id="spy-start" type="button" class="btn btn-gold btn-block" style="margin-top:12px;">سحب بطاقات المكان</button>
          </div>
        `;
        stage.querySelector("#spy-start")?.addEventListener("click", () => {
          players = Math.min(10, Math.max(3, Number(stage.querySelector("#spy-count")?.value || 4)));
          pack = pickRandom(DECKS.spyfallLocations);
          spyIdx = Math.floor(Math.random() * players);
          idx = 0;
          active = true;
          state.lastShareText = `لعبة مين الجاسوس — ${players} لاعبين`;
          paint();
        });
        return;
      }

      const isSpy = idx === spyIdx;
      const role = isSpy ? "حاول معرفة المكان بالأسئلة" : `دورك: ${pickRandom(pack.roles)}`;
      stage.innerHTML = `
        <div style="text-align:center;">
          <span class="mini-badge">اللاعب ${idx + 1} من ${players}</span>
          ${buildFlipCardHtml("بطاقة الموقع", "انقر للكشف ثم اقلبها", isSpy ? "الجاسوس" : "المكان", isSpy ? "؟؟؟" : pack.place, role)}
          <div class="controls-row">
            <button id="spy-next" type="button" class="btn btn-gold">${idx + 1 < players ? "اللاعب التالي" : "جولة جديدة"}</button>
          </div>
        </div>
      `;
      wireFlipCard(stage);
      stage.querySelector("#spy-next")?.addEventListener("click", () => {
        if (idx + 1 < players) idx += 1;
        else active = false;
        paint();
      });
    }
    paint();
  }

  function renderFiveSecondsGame(stage) {
    let promptText = pickRandom(DECKS.fiveSecPrompts);
    let cardMod = pickRandom(DECKS.fiveSecCards);
    let seconds = cardMod.includes("3 ثوانٍ") ? 3 : 5;

    function paint() {
      clearActiveTimer();
      stage.innerHTML = `
        <div style="text-align:center;">
          <div id="five-timer" class="timer-pill">${seconds}s</div>
          ${buildFlipCardHtml("ورقة التحدي", "اسحب واقرأ السؤال بسرعة", "التحدي", promptText, cardMod)}
          <div class="controls-row">
            <button id="five-go" type="button" class="btn btn-gold">ابدأ العد</button>
            <button id="five-draw" type="button" class="btn btn-ghost">ورقة جديدة</button>
          </div>
        </div>
      `;
      wireFlipCard(stage);
      const pill = stage.querySelector("#five-timer");
      stage.querySelector("#five-go")?.addEventListener("click", () => {
        clearActiveTimer();
        let left = cardMod.includes("3 ثوانٍ") ? 3 : 5;
        if (pill) {
          pill.textContent = `${left}s`;
          pill.classList.add("danger");
        }
        playTone(760, 0.12);
        state.activeTimerId = setInterval(() => {
          left -= 1;
          if (pill) pill.textContent = `${Math.max(0, left)}s`;
          playTone(left === 0 ? 240 : 620, 0.12);
          if (left <= 0) {
            clearActiveTimer();
            pill?.classList.remove("danger");
            showToast("انتهى الوقت!");
          }
        }, 1000);
      });
      stage.querySelector("#five-draw")?.addEventListener("click", () => {
        promptText = pickRandom(DECKS.fiveSecPrompts);
        cardMod = pickRandom(DECKS.fiveSecCards);
        seconds = cardMod.includes("3 ثوانٍ") ? 3 : 5;
        state.lastShareText = `تحدي الـ 5 ثواني — ${promptText}`;
        paint();
      });
    }
    paint();
  }

  function renderFunnyCardGame(stage) {
    let prompt = pickRandom(DECKS.funnyPrompts);
    let hand = [pickRandom(DECKS.funnyAnswers), pickRandom(DECKS.funnyAnswers), pickRandom(DECKS.funnyAnswers)];
    let selected = hand[0];

    function paint() {
      stage.innerHTML = `
        <div style="text-align:center;">
          <span class="mini-badge">موقف الجولة</span>
          <h3 class="card-value" style="font-size:1.25rem;">${prompt}</h3>
          <div class="controls-row">
            ${hand.map((ans) => `<button type="button" class="chip ${ans === selected ? "active" : ""}" data-ans="${ans}">${ans}</button>`).join("")}
          </div>
          <div class="controls-row" style="max-width:360px;margin:14px auto 0;">
            <input id="joker-input" class="input" type="text" placeholder="أو اكتب ورقة جوكر من عندك..." />
          </div>
          <div class="controls-row">
            <button id="funny-vote" type="button" class="btn btn-gold">تثبيت أطرف رد</button>
            <button id="funny-next" type="button" class="btn btn-ghost">موقف جديد</button>
          </div>
        </div>
      `;
      stage.querySelectorAll("[data-ans]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selected = btn.dataset.ans;
          playTone(540, 0.06);
          paint();
        });
      });
      stage.querySelector("#funny-vote")?.addEventListener("click", () => {
        const custom = stage.querySelector("#joker-input")?.value.trim();
        const finalAns = custom || selected;
        const completed = prompt.replace("____", `«${finalAns}»`);
        state.lastShareText = `أطرف ورقة في الجلسة: ${completed}`;
        showToast("تم حفظ الجملة لزر المشاركة");
        playTone(720, 0.1);
      });
      stage.querySelector("#funny-next")?.addEventListener("click", () => {
        prompt = pickRandom(DECKS.funnyPrompts);
        hand = [pickRandom(DECKS.funnyAnswers), pickRandom(DECKS.funnyAnswers), pickRandom(DECKS.funnyAnswers)];
        selected = hand[0];
        paint();
      });
    }
    paint();
  }

  /* ------------------------------------------------------------------------
     6. منطق التثبيت (PWA) و Service Worker
     ------------------------------------------------------------------------ */
  function isStandaloneMode() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  }

  function isIosSafari() {
    const ua = window.navigator.userAgent.toLowerCase();
    return /iphone|ipad|ipod/.test(ua) && !window.MSStream;
  }

  function initPwa() {
    if (isStandaloneMode()) {
      dom.installBanner?.classList.add("hidden");
      return;
    }

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      state.deferredPrompt = e;
      if (!loadBool(STORAGE_KEYS.installDismissed, false)) {
        dom.installBanner?.classList.remove("hidden");
      }
    });

    window.addEventListener("appinstalled", () => {
      state.deferredPrompt = null;
      saveBool(STORAGE_KEYS.installDismissed, false);
      dom.installBanner?.classList.add("hidden");
      showToast("تم تثبيت التطبيق بنجاح");
    });

    dom.installBtn?.addEventListener("click", async () => {
      if (state.deferredPrompt) {
        state.deferredPrompt.prompt();
        const choice = await state.deferredPrompt.userChoice;
        if (choice?.outcome === "accepted") {
          dom.installBanner?.classList.add("hidden");
        }
        state.deferredPrompt = null;
      } else if (isIosSafari()) {
        dom.iosInstallModal?.classList.remove("hidden");
      }
    });

    dom.installDismissBtn?.addEventListener("click", () => {
      saveBool(STORAGE_KEYS.installDismissed, true);
      dom.installBanner?.classList.add("hidden");
    });

    if (isIosSafari() && !loadBool(STORAGE_KEYS.installDismissed, false)) {
      dom.installBanner?.classList.remove("hidden");
    }
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("sw.js").catch(() => {
          // يتطلب HTTPS أو localhost للعمل
        });
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
