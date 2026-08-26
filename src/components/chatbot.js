/**
 * RESQ AI – AI Chatbot Interface & Speech Renderer
 */

import { askGeminiFirstAid } from '../api/gemini.js';

let isSpeechSynthesisActive = true;
let currentSpeechUtterance = null;
let isProcessingMessage = false;
let conversationHistory = [];

export function initChatbot() {
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const chatMessages = document.getElementById('chat-messages');
  const clearBtn = document.getElementById('clear-chat-btn');
  const audioToggle = document.getElementById('chat-audio-toggle');
  const voiceInputBtn = document.getElementById('voice-input-btn');
  const heroAiInput = document.getElementById('hero-ai-input');
  const heroAiSubmit = document.getElementById('hero-ai-submit');

  // Handle Chat Form Submit
  if (chatForm) {
    chatForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const query = chatInput ? chatInput.value.trim() : '';
      if (!query || isProcessingMessage) return;
      
      if (chatInput) chatInput.value = '';
      await processUserMessage(query);
    });
  }

  // Handle Hero Section Search Bar Submit
  if (heroAiSubmit && heroAiInput) {
    const triggerHeroSearch = async () => {
      const query = heroAiInput.value.trim();
      if (!query || isProcessingMessage) return;
      heroAiInput.value = '';
      
      const chatbotSection = document.getElementById('chatbot-section');
      if (chatbotSection) {
        chatbotSection.scrollIntoView({ behavior: 'smooth' });
      }
      
      await processUserMessage(query);
    };

    heroAiSubmit.addEventListener('click', triggerHeroSearch);

    heroAiInput.addEventListener('keypress', async (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        await triggerHeroSearch();
      }
    });
  }

  // Suggestion Chips (Hero & Chatbar)
  document.querySelectorAll('.chat-chip, .hero-chip').forEach(chip => {
    chip.addEventListener('click', async () => {
      if (isProcessingMessage) return;
      const prompt = chip.getAttribute('data-prompt');
      if (prompt) {
        const chatbotSection = document.getElementById('chatbot-section');
        if (chatbotSection) {
          chatbotSection.scrollIntoView({ behavior: 'smooth' });
        }
        await processUserMessage(prompt);
      }
    });
  });

  // Clear Chat History
  if (clearBtn && chatMessages) {
    clearBtn.addEventListener('click', () => {
      stopSpeech();
      conversationHistory = [];
      chatMessages.innerHTML = `
        <div class="chat-bubble ai-bubble flex gap-3">
          <div class="w-8 h-8 rounded-full bg-blue-600 shrink-0 flex items-center justify-center text-white text-xs font-bold mt-1">
            <i data-lucide="bot" class="w-4 h-4"></i>
          </div>
          <div class="chat-content bg-slate-800 border border-slate-700/80 rounded-2xl rounded-tl-none p-4 max-w-[85%] text-slate-200 text-sm leading-relaxed shadow-sm">
            <div class="font-bold text-blue-400 mb-1 flex items-center gap-1.5">
              <i data-lucide="heart-handshake" class="w-4 h-4"></i> Chat History Cleared
            </div>
            <p>Describe your emergency or ask a first-aid question to get step-by-step guidance.</p>
          </div>
        </div>
      `;
      if (window.lucide) window.lucide.createIcons();
    });
  }

  // Audio Readout Toggle Button
  if (audioToggle) {
    audioToggle.addEventListener('click', () => {
      isSpeechSynthesisActive = !isSpeechSynthesisActive;
      if (isSpeechSynthesisActive) {
        audioToggle.classList.add('text-emerald-400');
        audioToggle.classList.remove('text-slate-500');
        audioToggle.title = "Audio Readout Enabled";
      } else {
        stopSpeech();
        audioToggle.classList.remove('text-emerald-400');
        audioToggle.classList.add('text-slate-500');
        audioToggle.title = "Audio Readout Disabled";
      }
    });
  }

  // Speech-to-text Voice Input (Web Speech API)
  if (voiceInputBtn) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.lang = 'en-US';

      voiceInputBtn.addEventListener('click', () => {
        voiceInputBtn.classList.add('text-red-500', 'animate-pulse');
        recognition.start();
      });

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        if (chatInput) chatInput.value = transcript;
        voiceInputBtn.classList.remove('text-red-500', 'animate-pulse');
      };

      recognition.onerror = () => {
        voiceInputBtn.classList.remove('text-red-500', 'animate-pulse');
      };

      recognition.onend = () => {
        voiceInputBtn.classList.remove('text-red-500', 'animate-pulse');
      };
    } else {
      voiceInputBtn.style.display = 'none';
    }
  }
}

/**
 * Handle message flow
 */
export async function processUserMessage(userText) {
  const chatMessages = document.getElementById('chat-messages');
  const chatSubmitBtn = document.getElementById('chat-submit-btn');
  const chatInput = document.getElementById('chat-input');
  if (!chatMessages || isProcessingMessage) return;

  isProcessingMessage = true;
  if (chatSubmitBtn) chatSubmitBtn.disabled = true;
  if (chatInput) chatInput.disabled = true;

  stopSpeech();

  // Render User Bubble
  const userBubbleHtml = `
    <div class="chat-bubble user-bubble flex justify-end gap-3">
      <div class="chat-content bg-blue-600 text-white rounded-2xl rounded-tr-none p-4 max-w-[85%] text-sm leading-relaxed shadow-md">
        <p>${escapeHtml(userText)}</p>
      </div>
    </div>
  `;
  chatMessages.insertAdjacentHTML('beforeend', userBubbleHtml);
  scrollToBottom();

  // Render Typing Indicator
  const typingId = 'typing-' + Date.now();
  const typingHtml = `
    <div id="${typingId}" class="chat-bubble ai-bubble flex gap-3">
      <div class="w-8 h-8 rounded-full bg-blue-600 shrink-0 flex items-center justify-center text-white text-xs font-bold mt-1">
        <i data-lucide="bot" class="w-4 h-4"></i>
      </div>
      <div class="chat-content bg-slate-800 border border-slate-700/80 rounded-2xl rounded-tl-none p-4 max-w-[85%] text-slate-300 text-sm flex items-center gap-2">
        <span class="w-2 h-2 rounded-full bg-blue-400 animate-ping"></span>
        <span>RESQ AI is generating step-by-step first-aid guidance...</span>
      </div>
    </div>
  `;
  chatMessages.insertAdjacentHTML('beforeend', typingHtml);
  scrollToBottom();
  if (window.lucide) window.lucide.createIcons();

  const conversationContext = conversationHistory
    .slice(-6)
    .map(message => `${message.role.toUpperCase()}: ${message.text}`)
    .join('\n');

  // Fetch AI Response with recent conversation context
  let responseText;
  try {
    responseText = await askGeminiFirstAid(userText, conversationContext);
  } catch (error) {
    console.error('Chatbot response failed:', error);
    responseText = 'I could not generate a response right now. Please check your internet connection or Gemini API key, then try again.';
  }

  conversationHistory.push({ role: 'user', text: userText });
  conversationHistory.push({ role: 'assistant', text: responseText });

  // Remove typing indicator
  const typingElem = document.getElementById(typingId);
  if (typingElem) typingElem.remove();

  // Render AI Response Bubble
  const formattedHtml = formatMarkdownText(responseText);
  const aiBubbleHtml = `
    <div class="chat-bubble ai-bubble flex gap-3">
      <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 shrink-0 flex items-center justify-center text-white text-xs font-bold mt-1 shadow-md">
        <i data-lucide="bot" class="w-4 h-4"></i>
      </div>
      <div class="chat-content bg-slate-800 border border-slate-700/80 rounded-2xl rounded-tl-none p-4 max-w-[85%] text-slate-200 text-sm leading-relaxed shadow-sm">
        ${formattedHtml}
        
        <div class="mt-3 pt-2 border-t border-slate-700/60 flex items-center justify-between text-xs text-slate-400">
          <span class="flex items-center gap-1 text-[11px] text-amber-400">
            <i data-lucide="shield-alert" class="w-3.5 h-3.5"></i> First-Aid Only • Call 108/911 for emergency
          </span>
          <button class="speak-msg-btn text-slate-400 hover:text-emerald-400 p-1 transition-colors" title="Read Aloud">
            <i data-lucide="volume-2" class="w-4 h-4"></i>
          </button>
        </div>
      </div>
    </div>
  `;

  chatMessages.insertAdjacentHTML('beforeend', aiBubbleHtml);
  scrollToBottom();
  if (window.lucide) window.lucide.createIcons();

  // Unlock Input Controls
  isProcessingMessage = false;
  if (chatSubmitBtn) chatSubmitBtn.disabled = false;
  if (chatInput) {
    chatInput.disabled = false;
    chatInput.focus();
  }

  // Attach audio button event
  const lastBubble = chatMessages.lastElementChild;
  const speakBtn = lastBubble.querySelector('.speak-msg-btn');
  if (speakBtn) {
    speakBtn.addEventListener('click', () => {
      speakText(cleanTextForSpeech(responseText), speakBtn);
    });
  }

  // Read aloud automatically if speech is enabled
  if (isSpeechSynthesisActive) {
    speakText(cleanTextForSpeech(responseText), speakBtn);
  }
}

function scrollToBottom() {
  const chatMessages = document.getElementById('chat-messages');
  if (chatMessages) {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.innerText = text;
  return div.innerHTML;
}

function formatMarkdownText(text) {
  if (!text) return '';
  const lines = text.split('\n');
  const result = [];
  let inList = false;

  lines.forEach(line => {
    const trimmed = line.trim();
    if (!trimmed) {
      if (inList) {
        result.push('</ul>');
        inList = false;
      }
      return;
    }

    // Format bold text (**bold**)
    const formattedLine = trimmed.replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-bold">$1</strong>');

    // Emergency alert line (🚨)
    if (trimmed.startsWith('🚨')) {
      if (inList) { result.push('</ul>'); inList = false; }
      result.push(`
        <div class="p-3 rounded-xl bg-red-950/80 border border-red-800 text-red-200 font-bold mb-3 flex items-start gap-2.5 text-xs shadow-inner">
          <span class="text-base shrink-0">🚨</span>
          <div class="leading-relaxed">${formattedLine.replace(/^🚨\s*/, '')}</div>
        </div>
      `);
    } 
    // Bullet point list (- or *)
    else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (!inList) {
        result.push('<ul class="space-y-1.5 my-2">');
        inList = true;
      }
      const itemContent = formattedLine.replace(/^[-*]\s*/, '');
      result.push(`
        <li class="flex items-start gap-2 text-slate-200 text-sm">
          <span class="text-blue-400 font-bold text-xs mt-1">•</span>
          <span>${itemContent}</span>
        </li>
      `);
    } 
    // Italics line (*text*)
    else if (trimmed.startsWith('*') && trimmed.endsWith('*')) {
      if (inList) { result.push('</ul>'); inList = false; }
      result.push(`<p class="text-xs text-slate-400 italic mt-3 pt-2 border-t border-slate-700/50">${formattedLine.replace(/^\*|\*$/g, '')}</p>`);
    }
    // General text paragraph
    else {
      if (inList) { result.push('</ul>'); inList = false; }
      result.push(`<p class="mb-2 text-slate-200 text-sm leading-relaxed">${formattedLine}</p>`);
    }
  });

  if (inList) {
    result.push('</ul>');
  }

  return result.join('');
}

function cleanTextForSpeech(text) {
  return text.replace(/[*#_🚨]/g, '').replace(/<[^>]*>?/gm, '').trim();
}

function speakText(text, buttonElem) {
  if (!('speechSynthesis' in window)) return;
  stopSpeech();

  currentSpeechUtterance = new SpeechSynthesisUtterance(text);
  currentSpeechUtterance.rate = 1.0;
  currentSpeechUtterance.pitch = 1.0;

  if (buttonElem) {
    buttonElem.classList.add('text-emerald-400', 'animate-pulse');
  }

  currentSpeechUtterance.onend = () => {
    if (buttonElem) {
      buttonElem.classList.remove('text-emerald-400', 'animate-pulse');
    }
    currentSpeechUtterance = null;
  };

  currentSpeechUtterance.onerror = () => {
    if (buttonElem) {
      buttonElem.classList.remove('text-emerald-400', 'animate-pulse');
    }
    currentSpeechUtterance = null;
  };

  window.speechSynthesis.speak(currentSpeechUtterance);
}

function stopSpeech() {
  if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
  }
  document.querySelectorAll('.speak-msg-btn').forEach(btn => {
    btn.classList.remove('text-emerald-400', 'animate-pulse');
  });
  currentSpeechUtterance = null;
}
