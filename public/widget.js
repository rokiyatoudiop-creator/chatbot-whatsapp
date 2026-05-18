(function() {
  const config = {
    serverUrl: window.CHATBOT_SERVER_URL || '',
    companyName: window.CHATBOT_COMPANY || 'Colweyz',
    primaryColor: window.CHATBOT_COLOR || '#7c3aed',
    welcomeMessage: window.CHATBOT_WELCOME || 'Bonjour ! Je suis votre assistant virtuel. Comment puis-je vous aider ?'
  };

  // Si pas d'URL configurée, utiliser l'URL actuelle
  if (!config.serverUrl) {
    config.serverUrl = window.location.origin;
  }

  // Bouton
  const button = document.createElement('div');
  button.innerHTML = '💬';
  button.style.cssText = `
    position: fixed; bottom: 20px; right: 20px; width: 60px; height: 60px;
    background: ${config.primaryColor}; color: white; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 28px; cursor: pointer; box-shadow: 0 4px 20px rgba(0,0,0,0.3);
    z-index: 999999; transition: transform 0.3s; border: none;
  `;
  button.onmouseover = () => button.style.transform = 'scale(1.1)';
  button.onmouseout = () => button.style.transform = 'scale(1)';

  // Fenêtre de chat
  const chatWindow = document.createElement('div');
  chatWindow.style.cssText = `
    position: fixed; bottom: 90px; right: 20px; width: 380px; height: 520px;
    background: #1a1a2e; border-radius: 16px; display: none; flex-direction: column;
    box-shadow: 0 10px 40px rgba(0,0,0,0.5); z-index: 999998; overflow: hidden;
    font-family: 'Segoe UI', system-ui, sans-serif;
  `;

  chatWindow.innerHTML = `
    <div style="background: ${config.primaryColor}; padding: 16px 20px; display: flex; justify-content: space-between; align-items: center;">
      <div style="display: flex; align-items: center; gap: 10px;">
        <div style="width: 12px; height: 12px; background: #22c55e; border-radius: 50%;"></div>
        <span style="color: white; font-weight: 600; font-size: 16px;">${config.companyName}</span>
      </div>
      <button id="chatbot-close" style="background: none; border: none; color: white; font-size: 22px; cursor: pointer;">✕</button>
    </div>
    <div id="chatbot-messages" style="flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px;">
      <div style="background: #16213e; color: #e0e0e0; padding: 12px 16px; border-radius: 12px; max-width: 85%; font-size: 14px; align-self: flex-start;">
        ${config.welcomeMessage}
      </div>
    </div>
    <div style="padding: 12px; display: flex; gap: 8px; border-top: 1px solid #1e2a4a;">
      <input id="chatbot-input" type="text" placeholder="Votre message..." style="flex: 1; padding: 12px 16px; border-radius: 25px; border: 2px solid #1e2a4a; background: #0f0f1a; color: white; font-size: 14px; outline: none;">
      <button id="chatbot-send" style="padding: 12px 20px; border-radius: 25px; background: ${config.primaryColor}; color: white; border: none; font-weight: 600; cursor: pointer; font-size: 14px;">➤</button>
    </div>
  `;

  document.body.appendChild(button);
  document.body.appendChild(chatWindow);

  let isOpen = false;

  button.addEventListener('click', () => {
    isOpen = !isOpen;
    chatWindow.style.display = isOpen ? 'flex' : 'none';
    button.innerHTML = isOpen ? '✕' : '💬';
  });

  document.getElementById('chatbot-close').addEventListener('click', () => {
    isOpen = false;
    chatWindow.style.display = 'none';
    button.innerHTML = '💬';
  });

  async function sendMessage() {
    const input = document.getElementById('chatbot-input');
    const messagesDiv = document.getElementById('chatbot-messages');
    const text = input.value.trim();
    if (!text) return;

    messagesDiv.innerHTML += `
      <div style="background: ${config.primaryColor}; color: white; padding: 12px 16px; border-radius: 12px; max-width: 85%; font-size: 14px; align-self: flex-end;">
        ${text}
      </div>
    `;
    input.value = '';
    messagesDiv.scrollTop = messagesDiv.scrollHeight;

    const typingDiv = document.createElement('div');
    typingDiv.style.cssText = 'background: #16213e; color: #94a3b8; padding: 12px 16px; border-radius: 12px; max-width: 85%; font-size: 14px; align-self: flex-start;';
    typingDiv.textContent = 'En train d\'écrire...';
    messagesDiv.appendChild(typingDiv);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;

    try {
      const res = await fetch(`${config.serverUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text })
      });
      const data = await res.json();
      typingDiv.remove();
      
      messagesDiv.innerHTML += `
        <div style="background: #16213e; color: #e0e0e0; padding: 12px 16px; border-radius: 12px; max-width: 85%; font-size: 14px; align-self: flex-start;">
          ${data.response || data.error || 'Désolé, une erreur est survenue.'}
        </div>
      `;
    } catch (e) {
      typingDiv.textContent = '❌ Erreur de connexion.';
    }
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  }

  document.getElementById('chatbot-send').addEventListener('click', sendMessage);
  document.getElementById('chatbot-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
  });
})();