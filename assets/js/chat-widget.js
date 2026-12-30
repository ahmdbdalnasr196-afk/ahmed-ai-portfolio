/* chat-widget.js — الشات الحقيقي على n8n (Railway) + محرك الانتباه
   - نفس الويب هوك والمنطق الأصلي مع رسالة ترقية واضحة عند الفشل + تحويل للواتساب
   - محرك الانتباه: كل 30 ثانية توهج واهتزاز للأيقونة + رسالة قصيرة بتتكتب حرف حرف
   - ثنائي اللغة حسب data-lang على العنصر (ar / en) */
(function () {
  'use strict';

  var widget = document.getElementById('chatWidget');
  var PAGE_LANG = (widget && widget.getAttribute('data-lang')) === 'en' ? 'en' : 'ar';
  var WA_URL = (widget && widget.getAttribute('data-wa')) || 'https://wa.me/201112778217';

  var AI_WEBHOOK_URL = 'https://primary-production-1bce9.up.railway.app/webhook/0e84b357-6b6f-481b-8212-0fac0156e779';
  var AI_WEBHOOK_TIMEOUT_MS = 20000;

  // ─── نصوص الواجهة باللغتين ────────────────
  var T = {
    ar: {
      welcome: 'أنا هنا يمكنك سؤالي عن أي شيء يخطر ببالك أنا هنا لمساعدتك والإجابة عليك',
      fail: 'الميزة دي قيد التطوير والترقية دلوقتي — ابعتلي على واتساب ونرد عليك فورا.',
      failLink: 'كلمني على واتساب',
      teasers: [
        'عايز تعرف الأتمتة هتفيد شغلك إزاي؟ اسألني',
        'سؤال عن الأسعار أو مدة التنفيذ؟ أنا موجود',
        'شايف الأنظمة المنفذة؟ أقدر أعرضها عليك',
        'بيرد على عملائك وانت مش موجود… تحب تعرف أكثر؟',
        'في حاجة بتاخد من وقت فريقك كل يوم؟ قولي عليها',
        'اسألني عن أي خدمة وأنا أجاوبك فورا',
      ],
    },
    en: {
      welcome: 'I am here — ask me anything that crosses your mind. I am here to help you and answer you.',
      fail: 'This feature is being upgraded right now — message me on WhatsApp and I will reply instantly.',
      failLink: 'Message me on WhatsApp',
      teasers: [
        'Want to know how automation fits your business? Ask me',
        'Question about pricing or timeline? I am here',
        'Seen the delivered systems? I can walk you through them',
        'It replies to your customers even while you sleep — curious?',
        'Something eating your team’s time every day? Tell me',
        'Ask me anything about the services and I will answer now',
      ],
    },
  }[PAGE_LANG];

  var chatBackdrop = document.getElementById('chatBackdrop');
  var chatFloatingBtn = document.getElementById('chatFloatingBtn');
  var chatWindow = document.getElementById('chatWindow');
  var chatCloseBtn = document.getElementById('chatCloseBtn');
  var chatMessages = document.getElementById('chatMessages');
  var chatInput = document.getElementById('chatInput');
  var chatSendBtn = document.getElementById('chatSendBtn');

  var chatOpen = false;
  var isChatLoading = false;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ─── هوية الجلسة (نفس مفتاح الموقع الأصلي) ──
  var chatSessionId = (function getOrCreateSessionId() {
    try {
      var existing = localStorage.getItem('ahmed_ai_chat_session_id');
      if (existing) return existing;
      var fresh = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('ahmed_ai_chat_session_id', fresh);
      return fresh;
    } catch (e) {
      return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
  })();

  // ─── نداء الويب هوك ─────────────────
  async function callWebhook(message) {
    var controller = new AbortController();
    var timeoutId = setTimeout(function () { controller.abort(); }, AI_WEBHOOK_TIMEOUT_MS);

    var payload = {
      message: message,
      sessionId: chatSessionId,
      source: 'website_chat',
      timestamp: new Date().toISOString()
    };

    var response;
    try {
      response = await fetch(AI_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json, text/plain, */*'
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
    } catch (networkErr) {
      clearTimeout(timeoutId);
      if (networkErr.name === 'AbortError') {
        console.error('[AI Assistant] Request timed out after', AI_WEBHOOK_TIMEOUT_MS, 'ms');
        throw new Error('TIMEOUT');
      }
      console.error('[AI Assistant] fetch() rejected before receiving any HTTP response — غالبا CORS. URL:', AI_WEBHOOK_URL, networkErr);
      throw new Error('NETWORK_ERROR');
    }
    clearTimeout(timeoutId);

    if (!response.ok) {
      var hint = response.status === 404
        ? 'HTTP 404 من n8n غالبا يعني الـ workflow مش Activated أو المسار غلط.'
        : response.status >= 500
        ? 'HTTP 5xx يعني الطلب وصل n8n لكن الـ workflow نفسه رمى خطأ — راجع سجل التنفيذ.'
        : 'HTTP status غير متوقع من الويب هوك.';
      console.error('[AI Assistant] Webhook responded with HTTP', response.status, response.statusText, '—', hint);
      throw new Error('HTTP_' + response.status);
    }

    var rawText = await response.text();
    var parsed = null;
    try {
      parsed = rawText ? JSON.parse(rawText) : null;
    } catch (parseErr) {
      console.warn('[AI Assistant] Response is not JSON, treating as plain text.');
    }
    return extractReplyText(parsed, rawText);
  }

  // ─── توحيد أي شكل رد من n8n لنص واحد ────────
  function extractReplyText(parsed, rawText) {
    var FALLBACK = 'تم استلام رسالتك';
    var data = parsed;
    if (Array.isArray(data)) data = data[0];

    if (typeof data === 'string' && data.trim()) return data.trim();

    if (data && typeof data === 'object') {
      var candidateKeys = ['reply', 'output', 'message', 'text', 'answer', 'response', 'result'];
      for (var k = 0; k < candidateKeys.length; k++) {
        if (typeof data[candidateKeys[k]] === 'string' && data[candidateKeys[k]].trim()) {
          return data[candidateKeys[k]].trim();
        }
      }
    }

    if (typeof rawText === 'string' && rawText.trim() && !parsed) return rawText.trim();

    console.warn('[AI Assistant] Could not find a known reply field, using fallback.');
    return FALLBACK;
  }

  // ─── فتح وإغلاق الشات ────────────────────
  function openChat() {
    chatOpen = true;
    hideTeaser();
    chatWindow.classList.add('open');
    chatBackdrop.classList.add('active');
    chatFloatingBtn.style.display = 'none';
    chatInput.focus();
    if (chatMessages.children.length === 0) showWelcomeMessage();
    scrollChatToBottom();
  }

  function closeChat() {
    chatOpen = false;
    chatWindow.classList.remove('open');
    chatBackdrop.classList.remove('active');
    chatFloatingBtn.style.display = 'flex';
  }

  chatFloatingBtn.addEventListener('click', openChat);
  chatCloseBtn.addEventListener('click', closeChat);
  chatBackdrop.addEventListener('click', function (e) {
    if (e.target === chatBackdrop) closeChat();
  });

  function showWelcomeMessage() {
    addChatMessage('support', T.welcome);
  }

  function addChatMessage(type, text) {
    var msgDiv = document.createElement('div');
    msgDiv.className = 'chat-msg ' + type;
    var now = new Date();
    var timeStr = now.toLocaleTimeString(PAGE_LANG === 'en' ? 'en-GB' : 'ar-EG', { hour: '2-digit', minute: '2-digit' });
    msgDiv.innerHTML = text + '<span class="time">' + timeStr + '</span>';
    chatMessages.appendChild(msgDiv);
    scrollChatToBottom();
    saveChatHistory();
  }

  function addTypingIndicator() {
    var typingDiv = document.createElement('div');
    typingDiv.className = 'typing-indicator';
    typingDiv.id = 'typingIndicator';
    typingDiv.innerHTML = '<span></span><span></span><span></span>';
    chatMessages.appendChild(typingDiv);
    scrollChatToBottom();
  }

  function removeTypingIndicator() {
    var typing = document.getElementById('typingIndicator');
    if (typing) typing.remove();
  }

  function scrollChatToBottom() {
    setTimeout(function () {
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }, 50);
  }

  // ─── إرسال ───────────────────────────
  async function handleChatSend() {
    var message = chatInput.value.trim();
    if (!message || isChatLoading) return;

    isChatLoading = true;
    chatSendBtn.disabled = true;
    addChatMessage('user', message);
    chatInput.value = '';
    addTypingIndicator();

    try {
      var replyText = await callWebhook(message);
      removeTypingIndicator();
      addChatMessage('support', replyText);
    } catch (error) {
      console.error('[AI Assistant] Failed to get a response:', error.message || error);
      removeTypingIndicator();
      // الميزة قيد التطوير/الترقية + التحويل المباشر للواتساب
      addChatMessage('support', T.fail + ' <a href="' + WA_URL + '" target="_blank" rel="noopener">' + T.failLink + '</a>');
    } finally {
      isChatLoading = false;
      chatSendBtn.disabled = false;
      chatInput.focus();
    }
  }

  chatSendBtn.addEventListener('click', handleChatSend);
  chatInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') handleChatSend();
  });

  // ─── سجل المحادثة (نفس مفتاح الموقع الأصلي) ──
  function saveChatHistory() {
    try {
      var messages = [];
      chatMessages.querySelectorAll('.chat-msg').forEach(function (msg) {
        messages.push({
          type: msg.classList.contains('user') ? 'user' : 'support',
          html: msg.innerHTML
        });
      });
      localStorage.setItem('ahmed_ai_chat_history', JSON.stringify(messages));
    } catch (e) { /* localStorage ممكن يكون مليان */ }
  }

  function loadChatHistory() {
    try {
      var saved = localStorage.getItem('ahmed_ai_chat_history');
      if (saved) {
        var messages = JSON.parse(saved);
        messages.forEach(function (m) {
          var msgDiv = document.createElement('div');
          msgDiv.className = 'chat-msg ' + m.type;
          msgDiv.innerHTML = m.html;
          chatMessages.appendChild(msgDiv);
        });
        if (messages.length > 0) scrollChatToBottom();
      }
    } catch (e) { /* ignore */ }
  }

  // ═══ محرك الانتباه: توهج + اهتزاز + رسالة بتتكتب حرف حرف ═══
  var teaserEl = null;
  var teaserTimer = null;
  var teaserIdx = 0;
  var ATTENTION_INTERVAL_MS = 30000; // كل نص دقيقة تقريبا
  var FIRST_DELAY_MS = 8000;

  function ensureTeaserEl() {
    if (teaserEl) return teaserEl;
    teaserEl = document.createElement('button');
    teaserEl.type = 'button';
    teaserEl.className = 'chat-teaser';
    teaserEl.id = 'chatTeaser';
    teaserEl.innerHTML = '<span class="chat-teaser-txt"></span><span class="chat-teaser-caret" aria-hidden="true"></span>';
    teaserEl.addEventListener('click', openChat);
    widget.appendChild(teaserEl);
    return teaserEl;
  }

  function hideTeaser() {
    if (!teaserEl) return;
    if (teaserTimer) { clearTimeout(teaserTimer); teaserTimer = null; }
    teaserEl.classList.remove('show');
    setTimeout(function () {
      if (teaserEl && !teaserEl.classList.contains('show') && teaserEl.parentNode) teaserEl.remove();
      teaserEl = null;
    }, 400);
  }

  function showTeaserCycle() {
    // مفيش أنيميشن لو الزائر طلب تقليل الحركة، أو الشات مفتوح، أو التاب مخفي
    if (reduceMotion || chatOpen || document.hidden) return;
    var msg = T.teasers[teaserIdx % T.teasers.length];
    teaserIdx++;
    var el = ensureTeaserEl();
    var txtEl = el.querySelector('.chat-teaser-txt');
    txtEl.textContent = '';
    el.classList.add('show');

    // توهج واهتزاز الأيقونة
    chatFloatingBtn.classList.add('chat-alert');
    setTimeout(function () { chatFloatingBtn.classList.remove('chat-alert'); }, 2200);

    // الكتابة حرف حرف
    var i = 0;
    (function typeStep() {
      if (!teaserEl) return; // اتقفل في نص الكتابة
      if (i <= msg.length) {
        txtEl.textContent = msg.slice(0, i);
        i++;
        teaserTimer = setTimeout(typeStep, 34);
      } else {
        // يقعد شوية وبعدين يختفي لوحده
        teaserTimer = setTimeout(function () { hideTeaser(); }, 4800);
      }
    })();
  }

  function startAttention() {
    if (reduceMotion) return;
    setTimeout(function () {
      showTeaserCycle();
      setInterval(function () { showTeaserCycle(); }, ATTENTION_INTERVAL_MS);
    }, FIRST_DELAY_MS);
  }

  loadChatHistory();
  startAttention();
})();
