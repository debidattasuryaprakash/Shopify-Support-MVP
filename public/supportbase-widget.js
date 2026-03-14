(function () {
  const currentScript = document.currentScript;

  if (!currentScript) {
    return;
  }

  const organizationSlug = currentScript.dataset.org;
  const themeColor = currentScript.dataset.themeColor || "#1D4ED8";
  const welcomeText = currentScript.dataset.welcomeText || "Hi there. How can we help?";
  const apiBase = currentScript.dataset.apiBase || new URL(currentScript.src).origin;
  const storageKey = `supportbase_widget_${organizationSlug}`;
  const headingFont = '"Montserrat", "Avenir Next", sans-serif';
  const bodyFont = '"Source Sans 3", "Source Sans Pro", "Segoe UI", sans-serif';

  if (!organizationSlug) {
    console.error("Supportbase widget requires data-org.");
    return;
  }

  const state = {
    open: false,
    loading: false,
    token: null,
    conversationId: null,
    messages: []
  };

  const root = document.createElement("div");
  root.style.position = "fixed";
  root.style.right = "20px";
  root.style.bottom = "20px";
  root.style.zIndex = "99999";
  document.body.appendChild(root);

  if (!document.getElementById("supportbase-widget-fonts")) {
    const fontLink = document.createElement("link");
    fontLink.id = "supportbase-widget-fonts";
    fontLink.rel = "stylesheet";
    fontLink.href = "https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700;800&family=Source+Sans+3:wght@400;600;700&display=swap";
    document.head.appendChild(fontLink);
  }

  function loadPersisted() {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      state.token = parsed.token || null;
      state.conversationId = parsed.conversationId || null;
    } catch (error) {
      console.warn("Supportbase widget persistence failed", error);
    }
  }

  function persist() {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify({
        token: state.token,
        conversationId: state.conversationId
      })
    );
  }

  async function bootstrapSession() {
    if (state.token && state.conversationId) {
      return;
    }

    const response = await fetch(`${apiBase}/api/widget/session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ organizationSlug })
    });
    const payload = await response.json();
    state.token = payload.data.token;
    state.conversationId = payload.data.conversationId;
    state.messages = [
      {
        senderType: "AI_AGENT",
        content: payload.data.welcomeText || welcomeText,
        createdAt: new Date().toISOString()
      }
    ];
    persist();
  }

  async function refreshConversation() {
    if (!state.token || !state.conversationId) return;
    const response = await fetch(`${apiBase}/api/widget/conversation/${state.conversationId}?token=${encodeURIComponent(state.token)}`);
    const payload = await response.json();
    state.messages = payload.data.messages || [];
  }

  async function sendMessage(text) {
    if (!text.trim()) return;
    state.loading = true;
    render();

    const response = await fetch(`${apiBase}/api/widget/message`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: state.token,
        conversationId: state.conversationId,
        message: text
      })
    });

    const payload = await response.json();
    state.loading = false;

    if (!response.ok) {
      state.messages.push({
        senderType: "SYSTEM",
        content: "We hit a temporary issue. Please try again in a moment.",
        createdAt: new Date().toISOString()
      });
      render();
      return;
    }

    state.messages = payload.data.conversation.messages || [];
    persist();
    render();
  }

  function render() {
    root.innerHTML = "";

    const launcher = document.createElement("button");
    launcher.innerText = state.open ? "Close support" : "Chat with support";
    launcher.style.background = themeColor;
    launcher.style.color = "white";
    launcher.style.border = "0";
    launcher.style.borderRadius = "999px";
    launcher.style.padding = "14px 18px";
    launcher.style.font = "600 14px/1.2 sans-serif";
    launcher.style.fontFamily = headingFont;
    launcher.style.boxShadow = "0 18px 42px rgba(15,23,42,0.18)";
    launcher.style.cursor = "pointer";
    launcher.onclick = async function () {
      state.open = !state.open;
      if (state.open) {
        await bootstrapSession();
        await refreshConversation();
      }
      render();
    };

    if (!state.open) {
      root.appendChild(launcher);
      return;
    }

    const panel = document.createElement("div");
    panel.style.width = "360px";
    panel.style.maxWidth = "calc(100vw - 24px)";
    panel.style.height = "520px";
    panel.style.background = "white";
    panel.style.borderRadius = "24px";
    panel.style.boxShadow = "0 24px 80px rgba(15,23,42,0.18)";
    panel.style.overflow = "hidden";
    panel.style.display = "flex";
    panel.style.flexDirection = "column";
    panel.style.marginBottom = "12px";
    panel.style.fontFamily = bodyFont;

    const header = document.createElement("div");
    header.style.padding = "18px 18px 14px";
    header.style.background = themeColor;
    header.style.color = "white";
    header.innerHTML = `<div style="font:600 16px/1.2 ${headingFont};">Supportbase</div><div style="font:400 13px/1.5 ${bodyFont};opacity:0.88;margin-top:6px;">Ask about shipping, returns, or order help.</div>`;

    const messages = document.createElement("div");
    messages.style.flex = "1";
    messages.style.padding = "16px";
    messages.style.overflowY = "auto";
    messages.style.background = "#f8fafc";

    state.messages.forEach(function (message) {
      const bubble = document.createElement("div");
      bubble.style.maxWidth = "85%";
      bubble.style.padding = "12px 14px";
      bubble.style.borderRadius = "18px";
      bubble.style.marginBottom = "12px";
      bubble.style.font = `400 14px/1.55 ${bodyFont}`;
      bubble.style.whiteSpace = "pre-wrap";

      const outbound = message.senderType !== "CUSTOMER";
      bubble.style.marginLeft = outbound ? "auto" : "0";
      bubble.style.background = outbound ? themeColor : "white";
      bubble.style.color = outbound ? "white" : "#0f172a";
      bubble.textContent = message.content;
      messages.appendChild(bubble);
    });

    if (state.loading) {
      const typing = document.createElement("div");
      typing.style.font = `400 13px/1.5 ${bodyFont}`;
      typing.style.color = "#64748b";
      typing.style.padding = "0 16px 12px";
      typing.textContent = "Supportbase is typing...";
      messages.appendChild(typing);
    }

    const composer = document.createElement("form");
    composer.style.display = "flex";
    composer.style.gap = "10px";
    composer.style.padding = "16px";
    composer.style.borderTop = "1px solid #e2e8f0";

    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = "Type your message...";
    input.style.flex = "1";
    input.style.border = "1px solid #cbd5e1";
    input.style.borderRadius = "16px";
    input.style.padding = "12px 14px";
    input.style.font = `400 14px/1.4 ${bodyFont}`;

    const submit = document.createElement("button");
    submit.type = "submit";
    submit.textContent = "Send";
    submit.style.background = themeColor;
    submit.style.color = "white";
    submit.style.border = "0";
    submit.style.borderRadius = "16px";
    submit.style.padding = "0 16px";
    submit.style.font = `600 14px/1.2 ${headingFont}`;

    composer.onsubmit = async function (event) {
      event.preventDefault();
      const text = input.value;
      input.value = "";
      state.messages.push({ senderType: "CUSTOMER", content: text, createdAt: new Date().toISOString() });
      render();
      await sendMessage(text);
    };

    composer.appendChild(input);
    composer.appendChild(submit);
    panel.appendChild(header);
    panel.appendChild(messages);
    panel.appendChild(composer);
    root.appendChild(panel);
    root.appendChild(launcher);
  }

  loadPersisted();
  render();
})();
