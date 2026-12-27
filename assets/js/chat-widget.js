/* chat-widget.js — شات الويدجت الحقيقي على n8n (نفس الويب هوك والمنطق من الموقع الأصلي بالحرف)
   الويب هوك: n8n مستضاف على Railway — مصدر الحقيقة الوحيد للرابط ومنطق الطلب */
(function () {
  'use strict';

  // ─── مصدر واحد لرابط الويب هوك ───────────────
  var AI_WEBHOOK_URL = 'https://primary-production-1bce9.up.railway.app/webhook/0e84b357-6b6f-481b-8212-0fac0156e779';
  var AI_WEBHOOK_TIMEOUT_MS = 20000;

  var chatBackdrop = document.getElementById('chatBackdrop');
  var chatFloatingBtn = document.getElementById('chatFloatingBtn');
  var chatWindow = document.getElementById('chatWindow');
  var chatCloseBtn = document.getElementById('chatCloseBtn');
  var chatMessages = document.getElementById('chatMessages');
  var chatInput = document.getElementById('chatInput');
  var chatSendBtn = document.getElementById('chatSendBtn');

  var chatOpen = false;
  var isChatLoading = false;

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
      // غالبا حجب CORS أو انقطاع شبكة — سجل تشخيصي كامل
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

  // ─── فتح وإغلاق الشات ────────────────────────
  function openChat() {
    chatOpen = true;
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
    var welcomeMsg = 'أهلا! أنا مساعد أحمد عبد الناصر الذكي. إزاي أقدر أساعدك النهاردة؟\n\nاسألني عن:\n• الخدمات المتاحة\n• تفاصيل المشاريع\n• طرق التواصل';
    addChatMessage('support', welcomeMsg);
  }

  function addChatMessage(type, text) {
    var msgDiv = document.createElement('div');
    msgDiv.className = 'chat-msg ' + type;
    var now = new Date();
    var timeStr = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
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

  // ─── إرسال ───────────────────────────────────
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
      addChatMessage('support', 'عذرا، حصل خطأ في الاتصال. جرب تاني أو كلمني على الواتساب مباشرة.');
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

  loadChatHistory();
})();
