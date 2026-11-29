(function () {
"use strict";
window.__rbBooted = true;
window.addEventListener("error", function (e) {
  var b = document.getElementById("err-bar");
  if (b) { b.textContent = "خطأ في الصفحة: " + (e.message || "غير معروف"); b.style.display = "block"; }
});

    /* قواعد Firestore المطلوبة (ضعها في Firebase Console > Firestore > Rules):
       rules_version = '2';
       service cloud.firestore { match /databases/{db}/documents {
         match /users/{uid} { allow read, write: if request.auth != null && request.auth.uid == uid; }
       } }                                                                              */

    const $ = id => document.getElementById(id);
    const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const store = {
      get(k) { try { const v = JSON.parse(localStorage.getItem(k) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } },
      set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
      del(k) { try { localStorage.removeItem(k); } catch {} }
    };
    const timeNow = () => new Date().toLocaleTimeString("en-GB");

    /* ساعة UTC تعمل فوراً */
    function tickClock() { $("utc-clock").textContent = `UTC ${new Date().toISOString().slice(11, 19)}`; }
    tickClock(); setInterval(tickClock, 1000);

    /* Firebase */
    const firebaseConfig = {
      apiKey: "AIzaSyA5e1BVQqfUsAswCYGJTHkGODYD7S06MlM",
      authDomain: "robotics-pro.firebaseapp.com",
      projectId: "robotics-pro",
      storageBucket: "robotics-pro.firebasestorage.app",
      messagingSenderId: "443400809218",
      appId: "1:443400809218:web:60d023647bce6988d9f01b"
    };
    let db = null, auth = null, user = null;

    const tradingBots = [
      { id: "SCALPER", name: "بوت السكالبينج السريع", tag: "Scalper Pro", risk: "متوسط - مرتفع", desc: "اقتناص الحركات السعرية السريعة على أطر 1m و 5m مع وقف خسارة ضيق." },
      { id: "GRID", name: "بوت الشبكة الذكية", tag: "Grid Bot", risk: "منخفض - متوسط", desc: "توزيع أوامر شراء وبيع متدرجة للاستفادة من التذبذب العرضي المستمر." },
      { id: "DCA", name: "بوت الشراء المنتظم", tag: "DCA Bot", risk: "منخفض", desc: "تعزيز الدخول على مراحل عند التصحيحات السعرية لتحسين متوسط السعر." },
      { id: "TREND", name: "بوت تتبع الاتجاه", tag: "Trend Rider", risk: "متوسط", desc: "الدخول مع اختراقات الزخم والسيولة وملاحقة الأرباح تلقائياً." }
    ];
    let selectedBot = tradingBots[0];
    let runningBots = store.get("rb_running_bots");
    let tradeLogs = store.get("rb_trade_logs");
    let connectedExchanges = store.get("rb_exchanges");

    /* واجهة مساعدة */
    let toastTimer;
    function toast(msg, isError) {
      const t = $("toast");
      t.textContent = msg;
      t.className = `fixed bottom-4 inset-x-4 sm:inset-x-auto sm:left-4 z-[60] max-w-sm px-4 py-3 rounded-xl text-sm font-bold shadow-lg ${isError ? "bg-rose-500 text-white" : "bg-emerald-500 text-slate-950"}`;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => t.classList.add("hidden"), 4000);
    }
    function setStatus(text, ok) {
      $("cloud-status").textContent = `حالة المزامنة: ${text}`;
      $("status-dot").className = `w-2.5 h-2.5 rounded-full ${ok === true ? "bg-emerald-500" : ok === false ? "bg-rose-500" : "bg-slate-500"}`;
    }

    /* النوافذ: Esc والنقر خارجها وإعادة التركيز */
    let lastFocus = null;
    function openModal(id) {
      lastFocus = document.activeElement;
      const m = $(id);
      m.classList.replace("hidden", "flex");
      const first = m.querySelector("input, select, button");
      if (first) first.focus();
    }
    function closeModal(id) {
      $(id).classList.replace("flex", "hidden");
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    document.addEventListener("keydown", e => {
      if (e.key === "Escape") ["auth-modal", "api-modal"].forEach(id => { if (!$(id).classList.contains("hidden")) closeModal(id); });
    });
    ["auth-modal", "api-modal"].forEach(id => $(id).addEventListener("click", e => { if (e.target === $(id)) closeModal(id); }));

    /* المزامنة: للمستخدم المسجّل فقط وبمعرّف uid */
    let syncOk = true, cloudReady = false, pendingSync = Promise.resolve();
    function syncCloud() {
      store.set("rb_running_bots", runningBots);
      store.set("rb_trade_logs", tradeLogs);
      store.set("rb_exchanges", connectedExchanges);
      if (!user || !db) return pendingSync;
      if (!cloudReady) { syncOk = false; setStatus("لم يكتمل تحميل حسابك، لم يُحفظ التغيير. أعد تحميل الصفحة.", false); return pendingSync; }
      const uid = user.uid;
      const snapshot = JSON.parse(JSON.stringify({ runningBots, tradeLogs, connectedExchanges }));
      pendingSync = pendingSync.then(async () => {
        setStatus("جاري الحفظ في حسابك…", null);
        try {
          const write = db.collection("users").doc(uid).set({ ...snapshot, updatedAt: new Date().toISOString() }, { merge: true });
          await Promise.race([write, new Promise((_, rej) => setTimeout(() => rej({ code: "timeout" }), 20000))]);
          syncOk = true;
          setStatus(`متصل • تم الحفظ ${timeNow()} (روبوتات: ${snapshot.runningBots.length})`, true);
        } catch (err) {
          syncOk = false;
          setStatus(`لم يتأكد الحفظ (${err.code || err.message}) — تحقق من الشبكة`, false);
        }
      });
      return pendingSync;
    }

    async function loadCloud() {
      if (!db || !user) return;
      cloudReady = false;
      try {
        /* قراءة من الخادم فقط: لا نثق بنسخة مخبأة قد تبدو فارغة */
        const snap = await db.collection("users").doc(user.uid).get({ source: "server" });
        if (snap.exists) {
          const d = snap.data();
          runningBots = Array.isArray(d.runningBots) ? d.runningBots : [];
          tradeLogs = Array.isArray(d.tradeLogs) ? d.tradeLogs : [];
          connectedExchanges = Array.isArray(d.connectedExchanges) ? d.connectedExchanges : [];
          setStatus(`متصل • تم تحميل حسابك (روبوتات: ${runningBots.length}، سجلات: ${tradeLogs.length})`, true);
        } else {
          setStatus("حساب جديد: لا توجد بيانات محفوظة بعد", true);
        }
        cloudReady = true;
      } catch (err) {
        setStatus(`تعذّر تحميل حسابك (${err.code || err.message}) — لن يُكتب شيء حتى ينجح التحميل`, false);
      }
      renderAll();
    }

    /* الحساب */
    let forceLogout = false;
    async function onAuthBtn() {
      if (user && auth) {
        setStatus("جاري التأكد من حفظ بياناتك…", null);
        await syncCloud();
        if (!syncOk && !forceLogout) { forceLogout = true; toast("لم يتأكد حفظ بياناتك. اضغط خروج مرة أخرى للخروج رغم ذلك.", true); return; }
        forceLogout = false;
        auth.signOut();
        return;
      }
      $("auth-msg").textContent = "";
      openModal("auth-modal");
    }
    const authErrors = {
      "auth/invalid-email": "البريد الإلكتروني غير صحيح.",
      "auth/invalid-credential": "البريد أو كلمة المرور غير صحيحة.",
      "auth/user-not-found": "لا يوجد حساب بهذا البريد.",
      "auth/wrong-password": "كلمة المرور غير صحيحة.",
      "auth/email-already-in-use": "هذا البريد مسجَّل مسبقاً، جرّب تسجيل الدخول.",
      "auth/weak-password": "كلمة المرور ضعيفة، استخدم 8 أحرف أو أكثر.",
      "auth/too-many-requests": "محاولات كثيرة، حاول لاحقاً.",
      "auth/network-request-failed": "تعذّر الاتصال بالشبكة.",
      "auth/operation-not-allowed": "تسجيل البريد وكلمة المرور غير مفعّل في Firebase Console.",
      "auth/unauthorized-domain": "هذا النطاق غير مضاف في Authorized domains في Firebase."
    };
    async function authSubmit(mode) {
      const msg = $("auth-msg");
      const email = $("email-input").value.trim().toLowerCase();
      const pass = $("pass-input").value;
      if (!/^\S+@\S+\.\S+$/.test(email)) { msg.textContent = "أدخل بريداً إلكترونياً صحيحاً."; return; }
      if (pass.length < 8) { msg.textContent = "كلمة المرور 8 أحرف على الأقل."; return; }
      if (!auth) { msg.textContent = "خدمة الحسابات ما زالت قيد التحميل، انتظر قليلاً ثم أعد المحاولة."; return; }
      msg.textContent = "";
      try {
        if (mode === "register") await auth.createUserWithEmailAndPassword(email, pass);
        else await auth.signInWithEmailAndPassword(email, pass);
        $("pass-input").value = "";
        closeModal("auth-modal");
        toast(mode === "register" ? "تم إنشاء الحساب." : "تم تسجيل الدخول.");
      } catch (e) {
        msg.textContent = authErrors[e.code] || `تعذّر تنفيذ الطلب (${e.code || "خطأ"}).`;
      }
    }

    function applyAuthUI() {
      $("user-badge").textContent = user ? user.email : "وضع الضيف (محلي فقط)";
      $("auth-btn").textContent = user ? "تسجيل الخروج" : "تسجيل الدخول / حسابي";
    }
    function loadScript(src) {
      return new Promise((res, rej) => {
        const s = document.createElement("script");
        s.src = src; s.onload = res; s.onerror = () => rej(new Error("load failed: " + src));
        document.head.appendChild(s);
      });
    }
    /* يُحمَّل Firebase في الخلفية حتى لا يعطّل الواجهة على الشبكات البطيئة */
    async function initFirebase() {
      setStatus("جاري الاتصال بالخدمة السحابية…", null);
      try {
        const base = "https://www.gstatic.com/firebasejs/10.12.2/";
        await loadScript(base + "firebase-app-compat.js");
        await Promise.all([loadScript(base + "firebase-auth-compat.js"), loadScript(base + "firebase-firestore-compat.js")]);
        if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();
        auth = firebase.auth();
        auth.onAuthStateChanged(async u => {
          const wasUser = !!user;
          user = u;
          applyAuthUI();
          if (u) {
            await loadCloud();
          } else {
            if (wasUser) {
              cloudReady = false;
              runningBots = []; tradeLogs = []; connectedExchanges = [];
              ["rb_running_bots", "rb_trade_logs", "rb_exchanges"].forEach(store.del);
            }
            setStatus("وضع الضيف: البيانات محفوظة على جهازك فقط", null);
            renderAll();
          }
        });
      } catch (e) {
        console.error("Firebase load error:", e);
        setStatus("تعذّر تحميل الخدمة السحابية، يعمل الموقع محلياً", false);
      }
    }

    /* العرض: كل المدخلات تمر عبر esc() */
    function renderBotsGrid() {
      $("bots-grid").innerHTML = tradingBots.map((bot, i) => `
        <button type="button" data-act="chooseBot" data-arg="${i}" aria-pressed="${bot.id === selectedBot.id}" class="text-right p-4 rounded-2xl transition ${bot.id === selectedBot.id ? "bot-selected" : "card-panel hover:border-slate-600"}">
          <div class="flex items-center justify-between text-xs">
            <span class="font-mono text-amber-400 font-bold">${esc(bot.tag)}</span>
            <span class="text-slate-300">المخاطرة: ${esc(bot.risk)}</span>
          </div>
          <div class="text-base font-black text-white mt-1.5">${esc(bot.name)}</div>
          <p class="text-xs text-slate-300 mt-1 line-clamp-2">${esc(bot.desc)}</p>
        </button>`).join("");
      $("config-bot-title").textContent = `${selectedBot.name} (${selectedBot.tag})`;
      $("config-bot-desc").textContent = selectedBot.desc;
    }
    function chooseBot(i) { selectedBot = tradingBots[i]; renderBotsGrid(); }

    function renderRunningBots() {
      const total = runningBots.reduce((s, b) => s + (Number(b.capital) || 0), 0);
      $("running-badge").textContent = `${runningBots.length} نشط`;
      $("stat-active-bots").textContent = runningBots.length;
      $("stat-allocated-capital").textContent = `${total} USDT`;
      $("stat-exchanges").textContent = connectedExchanges.length;
      const list = $("running-bots-list");
      if (!runningBots.length) {
        list.innerHTML = `<p class="text-center py-6">لا يوجد أي روبوت قيد التشغيل. اختر استراتيجية واضغط «تشغيل تجريبي».</p>`;
        return;
      }
      list.innerHTML = runningBots.map(b => `
        <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3">
          <div>
            <div class="font-bold text-white">${esc(b.botName)} • <span class="text-amber-400 font-mono">${esc(b.pair)}</span></div>
            <div class="text-xs text-slate-300 mt-0.5">رأس المال: ${esc(b.capital)} USDT | رافعة: ${esc(b.leverage)} | هدف: +${esc(b.tp)}% | وقف: -${esc(b.sl)}%</div>
          </div>
          <button type="button" data-act="stopBot" data-arg="${esc(b.uid)}" class="bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 text-xs font-bold px-3 py-1.5 rounded-lg">إيقاف</button>
        </div>`).join("");
    }
    function renderLogs() {
      const box = $("trade-logs");
      if (!tradeLogs.length) { box.innerHTML = `<div class="text-slate-400 text-center py-4">لا توجد سجلات بعد.</div>`; return; }
      box.innerHTML = tradeLogs.map(l => `<div class="bg-slate-900/80 border border-slate-800/80 rounded-lg px-3 py-2 text-slate-300">${esc(l)}</div>`).join("");
    }
    function renderAll() { renderBotsGrid(); renderRunningBots(); renderLogs(); }

    /* الإجراءات */
    function pushLog(message) {
      tradeLogs.unshift(`[${timeNow()}] ${message}`);
      tradeLogs = tradeLogs.slice(0, 25);
      renderLogs();
      syncCloud();
    }
    function deployTradingBot() {
      const capital = Number($("capital-input").value);
      const tp = Number($("tp-input").value);
      const sl = Number($("sl-input").value);
      const pair = $("pair-select").value;
      const leverage = $("leverage-select").value;
      if (!Number.isFinite(capital) || capital < 10 || capital > 1000000) return toast("رأس المال يجب أن يكون بين 10 و 1,000,000 USDT.", true);
      if (!(tp > 0 && tp <= 100)) return toast("نسبة جني الربح يجب أن تكون بين 0.1 و 100.", true);
      if (!(sl > 0 && sl <= 100)) return toast("نسبة وقف الخسارة يجب أن تكون بين 0.1 و 100.", true);
      if (!$("risk-ack").checked) return toast("أكّد فهمك للمخاطر قبل التشغيل.", true);
      runningBots.unshift({
        uid: Date.now().toString(), botName: selectedBot.name, tag: selectedBot.tag,
        pair, capital, leverage, tp, sl, status: "قيد المحاكاة", startedAt: new Date().toISOString()
      });
      pushLog(`تشغيل تجريبي: ${selectedBot.name} على ${pair} برأس مال ${capital} USDT (رافعة ${leverage} | TP ${tp}% | SL ${sl}%).`);
      renderAll();
      toast("بدأ التشغيل التجريبي (محاكاة).");
    }
    function stopBot(uid) {
      const t = runningBots.find(b => b.uid === uid);
      runningBots = runningBots.filter(b => b.uid !== uid);
      if (t) pushLog(`إيقاف ${t.botName} على ${t.pair}.`);
      renderAll();
    }
    function clearLogs() { tradeLogs = []; renderLogs(); syncCloud(); }

    function saveApiConnection() {
      const exchange = $("exchange-select").value;
      const key = $("api-key-input").value.trim();
      if (key.length < 16 || !/^[A-Za-z0-9_\-]+$/.test(key)) return toast("المفتاح غير صالح (16 حرفاً على الأقل، أحرف وأرقام فقط).", true);
      const masked = `${key.slice(0, 3)}***${key.slice(-3)}`;
      connectedExchanges = connectedExchanges.filter(x => x.exchange !== exchange);
      connectedExchanges.push({ exchange, masked, connectedAt: new Date().toISOString() });
      $("api-key-input").value = "";
      closeModal("api-modal");
      pushLog(`تم حفظ ربط ${exchange} بمفتاح [${masked}] (تجريبي، لم يُرسل لأي منصة).`);
      renderAll();
    }


    /* معالجة النقرات دون onclick مضمَّنة */
    const actions = { onAuthBtn, openModal, closeModal, authSubmit, chooseBot: i => chooseBot(Number(i)), stopBot, deployTradingBot, clearLogs, saveApiConnection };
    document.addEventListener("click", e => {
      const t = e.target.closest("[data-act]");
      if (!t) return;
      const f = actions[t.dataset.act];
      if (f) f(t.dataset.arg);
    });

    renderAll();
    setStatus("وضع الضيف: البيانات محفوظة على جهازك فقط", null);
    initFirebase();
  
})();
