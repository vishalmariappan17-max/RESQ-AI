/**
 * RESQ AI – About Page & Future Scope Showcase Component
 */

export function initAboutSection() {
  const container = document.getElementById('about-content-area');
  if (!container) return;

  container.innerHTML = `
    <!-- Project Overview & Problem Statement Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
      
      <!-- Project Overview -->
      <div class="p-8 rounded-2xl bg-slate-800/80 border border-slate-700/80 backdrop-blur-md">
        <div class="w-12 h-12 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center mb-5 border border-blue-500/30">
          <i data-lucide="target" class="w-6 h-6"></i>
        </div>
        <h3 class="text-xl font-bold text-white mb-3">Project Overview</h3>
        <p class="text-slate-300 text-sm leading-relaxed mb-4">
          <strong>RESQ AI</strong> is a emergency healthcare application designed to bridge the critical gap between panic during medical emergencies and the arrival of professional paramedics or hospital admission.
        </p>
        <p class="text-slate-400 text-xs leading-relaxed">
          By combining real-time Google Gemini AI first-aid reasoning with GPS-based hospital and ambulance location, RESQ AI equips anyone to deliver life-saving interventions within seconds.
        </p>
      </div>

      <!-- Problem Statement -->
      <div class="p-8 rounded-2xl bg-slate-800/80 border border-slate-700/80 backdrop-blur-md">
        <div class="w-12 h-12 rounded-xl bg-red-600/20 text-red-400 flex items-center justify-center mb-5 border border-red-500/30">
          <i data-lucide="alert-octagon" class="w-6 h-6"></i>
        </div>
        <h3 class="text-xl font-bold text-white mb-3">Problem Statement</h3>
        <p class="text-slate-300 text-sm leading-relaxed mb-4">
          During medical emergencies, victims or bystanders often panic and waste crucial time searching through complex articles, calling wrong numbers, or traveling to distant hospitals.
        </p>
        <p class="text-slate-400 text-xs leading-relaxed">
          RESQ AI solves this delay by providing immediate, simplified first-aid guidance and direct GPS navigation to the closest open medical facility.
        </p>
      </div>

    </div>

    <!-- Technologies Used -->
    <div class="p-8 rounded-2xl bg-slate-800/80 border border-slate-700/80 backdrop-blur-md">
      <h3 class="text-xl font-bold text-white mb-6 flex items-center gap-2">
        <i data-lucide="code" class="w-5 h-5 text-blue-400"></i> Technologies Used
      </h3>

      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-center">
        <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-700/60">
          <div class="text-2xl mb-1">🌐</div>
          <div class="font-bold text-sm text-white">HTML5</div>
          <div class="text-[11px] text-slate-400">Semantic UI</div>
        </div>

        <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-700/60">
          <div class="text-2xl mb-1">🎨</div>
          <div class="font-bold text-sm text-white">Vanilla CSS</div>
          <div class="text-[11px] text-slate-400">Custom Tokens</div>
        </div>

        <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-700/60">
          <div class="text-2xl mb-1">⚡</div>
          <div class="font-bold text-sm text-white">ES6 JavaScript</div>
          <div class="text-[11px] text-slate-400">Vite Bundler</div>
        </div>

        <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-700/60">
          <div class="text-2xl mb-1">🤖</div>
          <div class="font-bold text-sm text-white">Google Gemini API</div>
          <div class="text-[11px] text-slate-400">Medical AI</div>
        </div>

        <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-700/60">
          <div class="text-2xl mb-1">🗺️</div>
          <div class="font-bold text-sm text-white">Leaflet & OSM</div>
          <div class="text-[11px] text-slate-400">GPS Mapping</div>
        </div>

        <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-700/60">
          <div class="text-2xl mb-1">🔊</div>
          <div class="font-bold text-sm text-white">Web Audio API</div>
          <div class="text-[11px] text-slate-400">Siren & Speech</div>
        </div>
      </div>
    </div>

    <!-- Future Scope Showcase (Interactive Display) -->
    <div>
      <div class="text-center mb-8">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 text-xs font-bold uppercase tracking-wider mb-2 border border-purple-500/30">
          <i data-lucide="rocket" class="w-3.5 h-3.5"></i> Innovation Roadmap
        </div>
        <h3 class="text-2xl font-extrabold text-white">Future Scope & Roadmap</h3>
        <p class="text-slate-400 text-sm mt-1">Features planned for production deployment and healthcare integration.</p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        
        <div class="p-6 rounded-2xl bg-slate-800/80 border border-slate-700/80 hover:border-purple-500/50 transition-all">
          <div class="text-3xl mb-3">🎙️</div>
          <h4 class="font-bold text-white text-base mb-1">Voice Assistant</h4>
          <p class="text-xs text-slate-400 leading-relaxed">Complete voice-guided hands-free conversational interface for paramedics & victims during high-pressure panic situations.</p>
        </div>

        <div class="p-6 rounded-2xl bg-slate-800/80 border border-slate-700/80 hover:border-purple-500/50 transition-all">
          <div class="text-3xl mb-3">📸</div>
          <h4 class="font-bold text-white text-base mb-1">Image-Based First Aid</h4>
          <p class="text-xs text-slate-400 leading-relaxed">Computer vision AI model to scan wound severity, burn degree, or rash from camera photos and recommend immediate action.</p>
        </div>

        <div class="p-6 rounded-2xl bg-slate-800/80 border border-slate-700/80 hover:border-purple-500/50 transition-all">
          <div class="text-3xl mb-3">📶</div>
          <h4 class="font-bold text-white text-base mb-1">Offline Mode & PWA</h4>
          <p class="text-xs text-slate-400 leading-relaxed">Progressive Web App installation with local vector database for full offline first-aid protocol lookup in remote zero-network zones.</p>
        </div>

        <div class="p-6 rounded-2xl bg-slate-800/80 border border-slate-700/80 hover:border-purple-500/50 transition-all">
          <div class="text-3xl mb-3">👤</div>
          <h4 class="font-bold text-white text-base mb-1">User Medical Profile</h4>
          <p class="text-xs text-slate-400 leading-relaxed">Emergency medical ID storing blood group, severe allergies, chronic conditions, and emergency contact ice cards.</p>
        </div>

        <div class="p-6 rounded-2xl bg-slate-800/80 border border-slate-700/80 hover:border-purple-500/50 transition-all">
          <div class="text-3xl mb-3">📱</div>
          <h4 class="font-bold text-white text-base mb-1">Emergency Contact Auto-SMS</h4>
          <p class="text-xs text-slate-400 leading-relaxed">Automatic cellular SMS/WhatsApp broadcast to family members with live GPS tracking link when SOS button is triggered.</p>
        </div>

        <div class="p-6 rounded-2xl bg-slate-800/80 border border-slate-700/80 hover:border-purple-500/50 transition-all">
          <div class="text-3xl mb-3">⌚</div>
          <h4 class="font-bold text-white text-base mb-1">Wearable Integration</h4>
          <p class="text-xs text-slate-400 leading-relaxed">Smartwatch Bluetooth sync for automatic fall detection, cardiac arrhythmia alerts, and instant emergency dispatch.</p>
        </div>

      </div>
    </div>

    <!-- Team Information -->
    <div class="p-8 rounded-2xl bg-slate-800/80 border border-slate-700/80 backdrop-blur-md text-center">
      <h3 class="text-xl font-bold text-white mb-2">College Competition Project Team</h3>
      <p class="text-xs text-slate-400 mb-6">Designed & Developed for National Healthcare Innovation Hackathon</p>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl mx-auto">
        <div class="p-4 rounded-xl bg-slate-900/80 border border-slate-700/80">
          <div class="w-12 h-12 rounded-full bg-blue-600/30 text-blue-400 font-extrabold flex items-center justify-center mx-auto mb-2 text-base">
            TL
          </div>
          <div class="font-bold text-white text-sm">Team Lead</div>
          <div class="text-xs text-blue-400">System Architecture & AI</div>
        </div>

        <div class="p-4 rounded-xl bg-slate-900/80 border border-slate-700/80">
          <div class="w-12 h-12 rounded-full bg-emerald-600/30 text-emerald-400 font-extrabold flex items-center justify-center mx-auto mb-2 text-base">
            UX
          </div>
          <div class="font-bold text-white text-sm">UI/UX Designer</div>
          <div class="text-xs text-emerald-400">Healthcare Interface & Mobile</div>
        </div>

        <div class="p-4 rounded-xl bg-slate-900/80 border border-slate-700/80">
          <div class="w-12 h-12 rounded-full bg-purple-600/30 text-purple-400 font-extrabold flex items-center justify-center mx-auto mb-2 text-base">
            FE
          </div>
          <div class="font-bold text-white text-sm">Frontend Lead</div>
          <div class="text-xs text-purple-400">Leaflet Maps & Audio Engine</div>
        </div>
      </div>
    </div>
  `;

  if (window.lucide) window.lucide.createIcons();
}
