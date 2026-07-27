/**
 * RESQ AI – 7 Quick Emergency Protocol Cards Handler
 */

import { processUserMessage } from './chatbot.js';

export const QUICK_EMERGENCY_PROTOCOLS = [
  {
    id: "burns",
    title: "Burns & Scalds",
    icon: "🔥",
    desc: "Cool water treatment, wound coverage & blister care.",
    prompt: "Give me step by step first aid for burns and scalds."
  },
  {
    id: "bleeding",
    title: "Severe Bleeding",
    icon: "🩸",
    desc: "Direct pressure application, elevation & tourniquet safety.",
    prompt: "What is the emergency first aid for severe bleeding?"
  },
  {
    id: "choking",
    title: "Choking Emergency",
    icon: "🫁",
    desc: "Back blows, Heimlich maneuver & infant choking steps.",
    prompt: "How to perform first aid for a choking victim?"
  },
  {
    id: "fracture",
    title: "Fracture & Bone Injury",
    icon: "🦴",
    desc: "Immobilization techniques, splinting & pain management.",
    prompt: "What are the first aid steps for a broken bone or fracture?"
  },
  {
    id: "electric",
    title: "Electric Shock",
    icon: "⚡",
    desc: "Power disconnect, victim safety & electrical burn care.",
    prompt: "What is the immediate first aid for electric shock?"
  },
  {
    id: "snake",
    title: "Snake Bite",
    icon: "🐍",
    desc: "Immobilization, bite care & critical DOs/DONTs.",
    prompt: "What to do immediately after a snake bite?"
  },
  {
    id: "poisoning",
    title: "Poisoning & Ingestion",
    icon: "🧪",
    desc: "Substance identification, poison control & airway protection.",
    prompt: "What is the first aid procedure for poisoning?"
  }
];

export function initQuickCards() {
  const container = document.getElementById('quick-cards-container');
  if (!container) return;

  container.innerHTML = QUICK_EMERGENCY_PROTOCOLS.map(card => `
    <div class="quick-card bg-white rounded-2xl p-5 border border-slate-200 hover:border-red-400 transition-all shadow-sm group" data-prompt="${card.prompt}">
      <div class="quick-card-badge"></div>
      <div class="quick-card-icon text-3xl mb-3">${card.icon}</div>
      <h3 class="quick-card-title text-slate-900 font-extrabold text-lg group-hover:text-red-600 transition-colors">${card.title}</h3>
      <p class="quick-card-desc text-slate-600 text-xs mb-4 leading-relaxed">${card.desc}</p>
      <div class="quick-card-action text-red-600 font-bold text-xs flex items-center gap-1 group-hover:translate-x-1 transition-transform">
        <span>Consult AI Assistant</span>
        <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
      </div>
    </div>
  `).join('');

  if (window.lucide) window.lucide.createIcons();

  // Attach click listener
  container.querySelectorAll('.quick-card').forEach(cardElem => {
    cardElem.addEventListener('click', async () => {
      const prompt = cardElem.getAttribute('data-prompt');
      if (prompt) {
        const chatbotSection = document.getElementById('chatbot-section');
        if (chatbotSection) {
          chatbotSection.scrollIntoView({ behavior: 'smooth' });
        }
        await processUserMessage(prompt);
      }
    });
  });
}
