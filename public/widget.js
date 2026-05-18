(function() {
  const config = {
    serverUrl: window.CHATBOT_SERVER_URL || window.location.origin,
    companyName: window.CHATBOT_COMPANY || 'Assistant',
    primaryColor: window.CHATBOT_COLOR || '#7c3aed',
    welcomeMessage: window.CHATBOT_WELCOME || 'Bonjour ! Comment puis-je vous aider ?'
  };

  // Créer le bouton
  const button = document.createElement('button');
  button.id = 'chatbot-widget-btn';
  button.innerHTML = `
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
    </svg>
  `;
  button.style.cssText = `
    position: fixed;
    bottom: 24px;
    right: 24px;
    width: 62px;
    height: 62px;
    background: ${config.primaryColor};
    border: none;
    border-radius: 18px;
    cursor: pointer;
    box-shadow: 0 8px 24px rgba(124, 58, 237, 0.35);
    z-index: 999999;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    display: flex;
    align-items: center;
    justify-content: center;
  `;
  button.onmouseover = () => {
    button.style.transform = 'scale(1.05)';
    button.style.boxShadow = '0 12px 32px rgba(124, 58, 237, 0.45)';
  };
  button.onmouseout = () => {
    button.style.transform = 'scale(1)';
    button.style.boxShadow = '0 8px 24px rgba(124, 58, 237, 0.35)';
  };

  // Créer la fenêtre de chat
  const chatWindow = document.createElement('div');
  chatWindow.id = 'chatbot-widget-window';
  chatWindow.style.cssText = `
    position: fixed;
    bottom: 100px;
    right: 24px;
    width: 400px;
    height: 560px;
    background: white;
    border-radius: 20px;
    display: none;
    flex-direction: column;
    box-shadow: 0 20px 60px rgba(0,0,0,0.15);
    z-index: 999998;
    overflow: hidden;
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    animation: slideUp 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  `;

  // Ajouter l'animation
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
    #chatbot-widget-window * {
      box-sizing: border-box;
    }
    .chatbot-msg {
      animation: fadeIn 0.3s ease;
    }
    .chatbot-typing {
      display: flex;
      gap: 4px;
      padding: 12px 16px;
    }
    .chatbot-typing span {
      width: 8px;
      height: 8px;
      background: #94a3b8;
      border-radius: 50%;
      animation: bounce 1.4s infinite ease-in-out;
    }
    .chatbot-typing span:nth-child(1) { animation-delay: -0.32s; }
    .chatbot-typing span:nth-child(2) { animation-delay: -0.16s; }
    @keyframes bounce {
      0%, 80%, 100% { transform: scale(0); }
      40% { transform: scale(1); }
    }
  `;
  document.head.appendChild(style);

  chatWindow.innerHTML = `
    <!-- Header -->
    <div style="background: ${config.primaryColor}; padding: 18px 20px; display: flex; justify-content: space-between; align-items: center;">
      <div style="display: flex; align-items: center; gap: 12px;">
        <div style="width: 42px; height: 42px; background: rgba(255,255,255,0.2); border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 20px;">
          💬
        </div>
        <div>
          <div style="color: white; font-weight: 600; font-size: 15px;">${config.companyName}</div>
          <div style="color: rgba(255,255,255,0.8); font-size: 12px; display: flex; align-items: center; gap: 5px;">
            <span style="width: 7px; height: 7px; background: #22c55e; border-radius: 50%; display: inline-block;"></span>
            En ligne
          </div>
        </div>
      </div>
      <button id="chatbot-close" style="background: rgba(255,255,255,0.15); border: none; color: white; width: 32px; height: 32px; border-radius: 50%; font-size: 16px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background 0.2s;">✕</button>
    </div>

    <!-- Messages -->
    <div id="chatbot-messages" style="flex: 1; overflow-y: auto; padding: 20px; background: #f8fafc; display: flex; flex-direction: column; gap: 12px;">
      <div class="chatbot-msg" style="display: flex; gap: 10px; align-items: flex-end;">
        <div style="width: 32px; height: 32px; background: ${config.primaryColor}; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; flex-shrink: 0;">💬</div>
        <div style="background: white; padding: 12px 16px; border-radius: 18px 18px 18px 4px; font-size: 14px; color: #1a1a2e; line-height: 1.5; box-shadow: 0 1px 2px rgba(0,0,0,0.05); max-width: 80%;">
          ${config.welcomeMessage}
        </div>
      </div>
    </div>

    <!-- Input -->
    <div style="padding: 14px 16px; background: white; border-top: 1px solid #f1f5f9; display: flex; gap: 10px; align-items: center;">
      <input 
        id="chatbot-input" 
        type="text" 
        placeholder="Écrivez votre message..." 
        style="flex: 1; padding: 12px 16px; border-radius: 25px; border: 2px solid #e5e7eb; background: #f8fafc; font-size: 14px; outline: none; transition: border 0.2s;"
        onfocus="this.style.borderColor='${config.primaryColor}'; this.style.background='white';"
        onblur="this.style.borderColor='#e5e7eb'; this.style.background='#f8fafc';"
      />
      <button 
        id="chatbot-send" 
        style="width: 44px; height: 44px; border-radius: 50%; background: ${config.primaryColor}; color: white; border: none; font-size: 18px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background 0.2s;"
        onmouseover="this.style.background='${config.primaryColor}dd';"
        onmouseout="this.style.background='${config.primaryColor}';"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="22" y1="2" x2="11" y2="13"></line>
          <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
        </svg>
      </button>
    </div>
  `;

  document.body.appendChild(button);
  document.body.appendChild(chatWindow);

  let isOpen = false;

  button.addEventListener('click', () => {
    isOpen = !isOpen;
    chatWindow.style.display = isOpen ? 'flex' : 'none';
    if (isOpen) {
      button.style.transform = 'scale(0)';
      setTimeout(() => {
        button.innerHTML = `
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        `;
        button.style.transform = 'scale(1)';
      }, 150);
    } else {
      button.style.transform = 'scale(0)';
      setTimeout(() => {
        button.innerHTML = `
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
        `;
        button.style.transform = 'scale(1)';
      }, 150);
    }
  });

  document.getElementById('chatbot-close').addEventListener('click', () => {
    isOpen = false;
    chatWindow.style.display = 'none';
    button.style.transform = 'scale(0)';
    setTimeout(() => {
      button.innerHTML = `
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
      `;
      button.style.transform = 'scale(1)';
    }, 150);
  });

  // Envoyer un message
  async function sendMessage() {
    const input = document.getElementById('chatbot-input');
    const messagesDiv = document.getElementById('chatbot-messages');
    const text = input.value.trim();
    if (!text) return;

    // Message utilisateur
    messagesDiv.innerHTML += `
      <div class="chatbot-msg" style="display: flex; gap: 10px; align-items: flex-end; justify-content: flex-end;">
        <div style="background: ${config.primaryColor}; color: white; padding: 12px 16px; border-radius: 18px 18px 4px 18px; font-size: 14px; line-height: 1.5; max-width: 80%;">
          ${text}
        </div>
      </div>
    `;
    input.value = '';
    messagesDiv.scrollTop = messagesDiv.scrollHeight;

    // Animation "typing"
    const typingId = 'typing-' + Date.now();
    messagesDiv.innerHTML += `
      <div class="chatbot-msg chatbot-typing" id="${typingId}" style="display: flex; gap: 10px; align-items: flex-end;">
        <div style="width: 32px; height: 32px; background: ${config.primaryColor}; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; flex-shrink: 0;">💬</div>
        <div style="background: white; padding: 14px 18px; border-radius: 18px 18px 18px 4px; display: flex; gap: 4px; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">
          <span></span><span></span><span></span>
        </div>
      </div>
    `;
    messagesDiv.scrollTop = messagesDiv.scrollHeight;

    try {
      const res = await fetch(`${config.serverUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text })
      });
      const data = await res.json();
      
      // Supprimer l'animation typing
      document.getElementById(typingId)?.remove();

      // Afficher la réponse
      messagesDiv.innerHTML += `
        <div class="chatbot-msg" style="display: flex; gap: 10px; align-items: flex-end;">
          <div style="width: 32px; height: 32px; background: ${config.primaryColor}; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; flex-shrink: 0;">💬</div>
          <div style="background: white; padding: 12px 16px; border-radius: 18px 18px 18px 4px; font-size: 14px; color: #1a1a2e; line-height: 1.5; box-shadow: 0 1px 2px rgba(0,0,0,0.05); max-width: 80%;">
            ${data.response || data.error || 'Désolé, une erreur est survenue.'}
          </div>
        </div>
      `;
    } catch (e) {
      document.getElementById(typingId)?.remove();
      messagesDiv.innerHTML += `
        <div class="chatbot-msg" style="display: flex; gap: 10px; align-items: flex-end;">
          <div style="width: 32px; height: 32px; background: ${config.primaryColor}; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; flex-shrink: 0;">💬</div>
          <div style="background: white; padding: 12px 16px; border-radius: 18px 18px 18px 4px; font-size: 14px; color: #ef4444; line-height: 1.5; max-width: 80%;">
            ❌ Erreur de connexion. Veuillez réessayer.
          </div>
        </div>
      `;
    }
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  }

  document.getElementById('chatbot-send').addEventListener('click', sendMessage);
  document.getElementById('chatbot-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
  });
})();