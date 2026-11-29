<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="description" content="روبوتيكس برو: منصة تجريبية لمحاكاة روبوتات التداول وإدارة المخاطر." />
  <meta name="theme-color" content="#090d16" />
  <title>روبوتيكس برو | منصة التداول الآلي بالروبوتات</title>
  <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🤖</text></svg>">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Cairo', sans-serif; background-color: #090d16; color: #e2e8f0; }
    .card-panel { background: linear-gradient(145deg, #111827 0%, #0b1120 100%); border: 1px solid rgba(255,255,255,.08); }
    .bot-selected { border: 1.5px solid #f59e0b; background: linear-gradient(145deg, #1f1a14 0%, #111827 100%); box-shadow: 0 0 20px rgba(245,158,11,.15); }
    .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    :focus-visible { outline: 2px solid #38bdf8; outline-offset: 2px; }
    button, select, input { min-height: 40px; }
  </style>
</head>
<body class="min-h-screen flex flex-col">
  <div id="err-bar" role="alert" style="display:none" class="fixed top-0 inset-x-0 z-[70] bg-rose-600 text-white text-xs p-2 text-center" dir="auto"></div>
  <noscript><p class="p-4 text-center text-amber-400">يلزم تفعيل JavaScript لتشغيل هذه الصفحة.</p></noscript>

  <header class="border-b border-slate-800 bg-[#0b1120]/95 backdrop-blur sticky top-0 z-40">
    <div class="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 font-black flex items-center justify-center text-lg" aria-hidden="true">RB</div>
        <div>
          <h1 class="text-lg font-black text-white leading-tight">روبوتيكس برو للتداول الآلي</h1>
          <span class="text-xs text-slate-300">منصة تجريبية لمحاكاة روبوتات التداول</span>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <span id="user-badge" class="text-xs bg-slate-800/90 text-amber-300 px-3 py-1.5 rounded-full border border-slate-700 max-w-[11rem] truncate" dir="auto">وضع الضيف (محلي فقط)</span>
        <button id="auth-btn" type="button" data-act="onAuthBtn" class="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm px-4 py-2 rounded-lg transition">تسجيل الدخول / حسابي</button>
      </div>
    </div>
  </header>

  <main class="max-w-7xl mx-auto w-full px-4 py-6 flex-1 space-y-6">

    <div role="note" class="text-xs sm:text-sm text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3 leading-relaxed">
      <strong>نسخة تجريبية:</strong> الروبوتات هنا محاكاة ولا تُنفَّذ أي صفقات فعلية ولا يُرسل أي مفتاح API إلى منصة تداول. التداول بالرافعة ينطوي على مخاطر عالية وقد تخسر كامل رأس المال.
    </div>

    <div class="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-900/80 border border-slate-800 px-4 py-2.5 rounded-xl">
      <div class="flex items-center gap-2">
        <span id="status-dot" class="w-2.5 h-2.5 rounded-full bg-slate-500" aria-hidden="true"></span>
        <span id="cloud-status" class="text-slate-300" role="status">حالة المزامنة: جاري التحميل…</span>
      </div>
      <div id="utc-clock" class="font-mono text-amber-400 font-bold" dir="ltr">UTC --:--:--</div>
    </div>

    <section class="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="إحصائيات سريعة">
      <div class="card-panel rounded-2xl p-4">
        <div class="text-xs text-slate-300">الروبوتات النشطة</div>
        <div id="stat-active-bots" class="text-2xl font-black text-emerald-400 mt-1">0</div>
      </div>
      <div class="card-panel rounded-2xl p-4">
        <div class="text-xs text-slate-300">رأس المال المخصص</div>
        <div id="stat-allocated-capital" class="text-2xl font-black text-white mt-1">0 USDT</div>
      </div>
      <div class="card-panel rounded-2xl p-4">
        <div class="text-xs text-slate-300">المنصات المربوطة</div>
        <div id="stat-exchanges" class="text-2xl font-black text-sky-400 mt-1">0</div>
      </div>
      <div class="card-panel rounded-2xl p-4">
        <div class="text-xs text-slate-300">وضع المحرك</div>
        <div class="text-lg font-black text-amber-400 mt-1">محاكاة</div>
      </div>
    </section>

    <section class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-7 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 class="text-base sm:text-lg font-black text-white">1. اختر استراتيجية روبوت التداول</h2>
          <button type="button" data-act="openModal" data-arg="api-modal" class="text-xs bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 px-3 py-1.5 rounded-lg font-bold self-start sm:self-auto">+ ربط مفتاح API للمنصة</button>
        </div>
        <div id="bots-grid" class="grid grid-cols-1 sm:grid-cols-2 gap-4"></div>
      </div>

      <div class="lg:col-span-5 card-panel rounded-2xl p-5 space-y-4">
        <div class="border-b border-slate-800 pb-3">
          <span class="text-xs text-amber-400 font-bold">2. إعدادات التداول وإدارة المخاطر</span>
          <h3 id="config-bot-title" class="text-xl font-black text-white mt-0.5"></h3>
          <p id="config-bot-desc" class="text-xs text-slate-300 mt-1"></p>
        </div>

        <div class="grid grid-cols-2 gap-3 text-sm">
          <div>
            <label for="pair-select" class="block text-xs text-slate-300 mb-1">زوج التداول</label>
            <select id="pair-select" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white">
              <option>BTC/USDT</option><option>ETH/USDT</option><option>SOL/USDT</option><option>XRP/USDT</option><option>BNB/USDT</option>
            </select>
          </div>
          <div>
            <label for="capital-input" class="block text-xs text-slate-300 mb-1">رأس المال (USDT)</label>
            <input id="capital-input" type="number" inputmode="decimal" value="100" min="10" max="1000000" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono">
          </div>
          <div>
            <label for="leverage-select" class="block text-xs text-slate-300 mb-1">الرافعة المالية</label>
            <select id="leverage-select" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono">
              <option value="1x">1x (سبوت بدون رافعة)</option><option value="3x">3x</option><option value="5x">5x</option><option value="10x">10x</option>
            </select>
          </div>
          <div>
            <span class="block text-xs text-slate-300 mb-1">جني الأرباح / وقف الخسارة</span>
            <div class="grid grid-cols-2 gap-1.5">
              <input id="tp-input" type="number" inputmode="decimal" value="3" step="0.5" min="0.1" max="100" aria-label="نسبة جني الربح %" placeholder="TP%" class="w-full bg-slate-900 border border-emerald-800/60 rounded-lg px-2 py-2 text-emerald-400 text-xs font-mono">
              <input id="sl-input" type="number" inputmode="decimal" value="1.5" step="0.5" min="0.1" max="100" aria-label="نسبة وقف الخسارة %" placeholder="SL%" class="w-full bg-slate-900 border border-rose-800/60 rounded-lg px-2 py-2 text-rose-400 text-xs font-mono">
            </div>
          </div>
        </div>

        <label class="flex items-start gap-2 text-xs text-slate-300 leading-relaxed">
          <input id="risk-ack" type="checkbox" class="mt-1 w-4 h-4 accent-amber-500" style="min-height:0">
          <span>أفهم أن التداول، خصوصاً بالرافعة، قد يؤدي إلى خسارة كامل رأس المال، وأن هذه النسخة محاكاة.</span>
        </label>

        <button type="button" data-act="deployTradingBot" class="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-3 rounded-xl text-sm transition">تشغيل تجريبي (محاكاة)</button>
      </div>
    </section>

    <section class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-6 card-panel rounded-2xl p-5 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 class="font-bold text-white">الروبوتات العاملة حالياً</h3>
          <span id="running-badge" class="text-xs bg-emerald-500/15 text-emerald-400 px-2.5 py-1 rounded-full font-bold">0 نشط</span>
        </div>
        <div id="running-bots-list" class="space-y-3 text-sm text-slate-300"></div>
      </div>
      <div class="lg:col-span-6 card-panel rounded-2xl p-5 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 class="font-bold text-white">سجل العمليات (محاكاة)</h3>
          <button type="button" data-act="clearLogs" class="text-xs text-slate-300 hover:text-white">مسح السجل</button>
        </div>
        <div id="trade-logs" class="space-y-2 max-h-64 overflow-y-auto text-xs font-mono" dir="auto"></div>
      </div>
    </section>
  </main>

  <footer class="border-t border-slate-800 px-4 py-5 text-xs text-slate-400">
    <div class="max-w-7xl mx-auto space-y-2">
      <details>
        <summary class="cursor-pointer text-slate-300">تنبيه المخاطر والشروط والخصوصية</summary>
        <div class="mt-2 space-y-1 leading-relaxed">
          <p>هذه المنصة تجريبية ولا تقدم نصيحة مالية أو استثمارية، ولا تنفّذ صفقات حقيقية. أداء المحاكاة لا يضمن نتائج مستقبلية.</p>
          <p>الخصوصية: عند إنشاء حساب نخزّن بريدك الإلكتروني وإعداداتك وسجل المحاكاة في Firebase. لا تُحفظ مفاتيح API كاملة، بل نسخة مقنّعة منها فقط. يمكنك طلب حذف بياناتك بالتواصل معنا.</p>
          <p>للتواصل: أضف هنا بريد الدعم الخاص بك.</p>
        </div>
      </details>
      <p>© روبوتيكس برو</p>
    </div>
  </footer>

  <!-- نافذة الحساب -->
  <div id="auth-modal" class="fixed inset-0 bg-black/80 hidden items-center justify-center p-4 z-50" role="dialog" aria-modal="true" aria-labelledby="auth-title">
    <div class="card-panel rounded-2xl max-w-md w-full p-6 space-y-4">
      <div class="flex items-center justify-between">
        <h3 id="auth-title" class="text-lg font-bold text-white">تسجيل الدخول أو إنشاء حساب</h3>
        <button type="button" data-act="closeModal" data-arg="auth-modal" aria-label="إغلاق" class="text-slate-300 hover:text-white text-2xl leading-none">&times;</button>
      </div>
      <p class="text-xs text-slate-300">يُحفظ إعدادك وروبوتاتك التجريبية في حسابك بعد تسجيل الدخول.</p>
      <div>
        <label for="email-input" class="block text-xs text-slate-300 mb-1">البريد الإلكتروني</label>
        <input id="email-input" type="email" autocomplete="email" placeholder="example@gmail.com" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white text-left" dir="ltr">
      </div>
      <div>
        <label for="pass-input" class="block text-xs text-slate-300 mb-1">كلمة المرور (8 أحرف على الأقل)</label>
        <input id="pass-input" type="password" autocomplete="current-password" minlength="8" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white text-left" dir="ltr">
      </div>
      <p id="auth-msg" role="alert" class="text-xs text-rose-400 min-h-[1rem]"></p>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" data-act="authSubmit" data-arg="login" class="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black py-2.5 rounded-lg text-sm">تسجيل الدخول</button>
        <button type="button" data-act="authSubmit" data-arg="register" class="bg-slate-800 hover:bg-slate-700 text-white font-bold py-2.5 rounded-lg text-sm border border-slate-700">إنشاء حساب</button>
      </div>
    </div>
  </div>

  <!-- نافذة API -->
  <div id="api-modal" class="fixed inset-0 bg-black/80 hidden items-center justify-center p-4 z-50" role="dialog" aria-modal="true" aria-labelledby="api-title">
    <div class="card-panel rounded-2xl max-w-md w-full p-6 space-y-4">
      <div class="flex items-center justify-between">
        <h3 id="api-title" class="text-lg font-bold text-white">ربط منصة تداول (API)</h3>
        <button type="button" data-act="closeModal" data-arg="api-modal" aria-label="إغلاق" class="text-slate-300 hover:text-white text-2xl leading-none">&times;</button>
      </div>
      <p class="text-xs text-amber-300 bg-amber-500/10 p-2.5 rounded-lg border border-amber-500/20 leading-relaxed">
        في هذه النسخة التجريبية لا يُرسل المفتاح لأي خادم، وتُحفظ نسخة مقنّعة منه فقط. عند الربط الفعلي مستقبلاً: فعّل القراءة والتداول فقط، وعطّل السحب، وقيّد المفتاح بعنوان IP.
      </p>
      <div>
        <label for="exchange-select" class="block text-xs text-slate-300 mb-1">المنصة</label>
        <select id="exchange-select" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white">
          <option>Binance</option><option>Bybit</option><option>OKX</option><option>Bitget</option>
        </select>
      </div>
      <div>
        <label for="api-key-input" class="block text-xs text-slate-300 mb-1">API Key</label>
        <input id="api-key-input" type="password" autocomplete="off" spellcheck="false" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white font-mono text-left" dir="ltr">
      </div>
      <button type="button" data-act="saveApiConnection" class="w-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-black py-2.5 rounded-lg text-sm">حفظ ربط المنصة</button>
    </div>
  </div>

  <div id="toast" role="status" aria-live="polite" class="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:left-4 z-[60] hidden max-w-sm px-4 py-3 rounded-xl text-sm font-bold shadow-lg"></div>


  <script src="app.js?v=5" defer></script>
  <script>setTimeout(function(){if(!window.__rbBooted){var b=document.getElementById("err-bar");if(b){b.textContent="لم يعمل ملف app.js: ارفعه بجانب index.html وبنفس الاسم ثم حدّث الصفحة.";b.style.display="block";}}},8000);</script>
</body>
</html>
