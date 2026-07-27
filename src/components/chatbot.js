/**
 * RESQ AI – AI Chatbot Interface & Speech Renderer
 */

import { askGeminiFirstAid } from '../api/gemini.js';

let isSpeechSynthesisActive = true;
let currentSpeechUtterance = null;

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
  chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = chatInput.value.trim();
    if (!query) return;
    
    chatInput.value = '';
    await processUserMessage(query);
  });

  // Handle Hero Section Search Bar Submit
  if (heroAiSubmit && heroAiInput) {
    heroAiSubmit.addEventListener('click', async () => {
      const query = heroAiInput.value.trim();
      if (!query) return;
      heroAiInput.value = '';
      
      // Scroll to chatbot section
      const chatbotSection = document.getElementById('chatbot-section');
      if (chatbotSection) {
        chatbotSection.scrollIntoView({ behavior: 'smooth' });
      }
      
      await processUserMessage(query);
    });

    heroAiInput.addEventListener('keypress', async (e) => {
      if (e.key === 'Enter') {
        const query = heroAiInput.value.trim();
        if (!query) return;
        heroAiInput.value = '';
        
        const chatbotSection = document.getElementById('chatbot-section');
        if (chatbotSection) {
          chatbotSection.scrollIntoView({ behavior: 'smooth' });
        }
        
        await processUserMessage(query);
      }
    });
  }

  // Suggestion Chips (Hero & Chatbar)
  document.querySelectorAll('.chat-chip, .hero-chip').forEach(chip => {
    chip.addEventListener('click', async () => {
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
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      stopSpeech();
      chatMessages.innerHTML = `
        <div class="chat-bubble ai-bubble flex gap-3">
          <div class="w-8 h-8 rounded-full bg-blue-600 shrink-0 flex items-center justify-center text-white text-xs font-bold mt-1">
            <i data-lucide="bot" class="w-4 h-4"></i>
          </div>
          <div class="chat-content bg-slate-800 border border-slate-700/80 rounded-2xl rounded-tl-none p-4 max-w-[85%] text-slate-200 text-sm leading-relaxed shadow-sm">
            <div class="font-bold text-blue-400 mb-1 flex items-center gap-1.5">
              <i data-lucide="heart-handshake" class="w-4 h-4"></i> Chat Cleared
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
        chatInput.value = transcript;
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
  if (!chatMessages) return;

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

  // Fetch AI Response
  const responseText = await askGeminiFirstAid(userText);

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
          <button class="speak-msg-btn text-slate-400 hover:text-emerald-400 p-1" title="Read Aloud">
            <i data-lucide="volume-2" class="w-4 h-4"></i>
          </button>
        </div>
      </div>
    </div>
  `;

  chatMessages.insertAdjacentHTML('beforeend', aiBubbleHtml);
  scrollToBottom();
  if (window.lucide) window.lucide.createIcons();

  // Attach audio button event
  const lastBubble = chatMessages.lastElementChild;
  const speakBtn = lastBubble.querySelector('.speak-msg-btn');
  if (speakBtn) {
    speakBtn.addEventListener('click', () => {
      speakText(cleanTextForSpeech(responseText));
    });
  }

  // Read aloud automatically if speech is enabled
  if (isSpeechSynthesisActive) {
    speakText(cleanTextForSpeech(responseText));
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
  let html = text
    .replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-bold">$1</strong>')
    .replace(/🚨 (.*?)\n/g, '<div class="p-2.5 rounded-lg bg-red-950/80 border border-red-800 text-red-200 font-bold mb-3 flex items-start gap-2 text-xs"><span>🚨</span><div>$1</div></div>')
    .replace(/- (.*?)\n/g, '<li class="ml-4 list-disc text-slate-200 mb-1">$1</li>')
    .replace(/\n/g, '<br>');

  return html;
}

function cleanTextForSpeech(text) {
  return text.replace(/[*#_🚨]/g, '').replace(/<[^>]*>?/gm, '');
}

function speakText(text) {
  if (!('speechSynthesis' in window)) return;
  stopSpeech();

  currentSpeechUtterance = new SpeechSynthesisUtterance(text);
  currentSpeechUtterance.rate = 1.0;
  currentSpeechUtterance.pitch = 1.0;
  window.speechSynthesis.speak(currentSpeechUtterance);
}

function stopSpeech() {
  if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
  }
}
