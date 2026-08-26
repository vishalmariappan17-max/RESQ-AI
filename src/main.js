/**
 * RESQ AI – Intelligent Emergency First Aid Assistant Main Entry Point
 */

import './style.css';
import { initChatbot } from './components/chatbot.js';
import { initEmergencyModal } from './components/emergencyModal.js';
import { initHospitalSection, refreshHospitals } from './components/hospitalCards.js';
import { initQuickCards } from './components/quickCards.js';
import { toggleEmergencySiren, isSirenActive } from './components/audioSiren.js';
import { getSavedApiKey, saveApiKey } from './api/gemini.js';
import { initEmergencyNetwork, openEmergencyPortal } from './components/emergencyNetwork.js';
import { submitComplaint } from './api/complaints.js';

document.addEventListener('DOMContentLoaded', () => {
  // Initialize Lucide Icons
  if (window.lucide) {
    window.lucide.createIcons();
  }

  // Initialize Modules
  initQuickCards();
  initChatbot();
  initEmergencyModal();
  initHospitalSection();
  initEmergencyNetwork();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch((error) => {
      console.warn('Notification service worker unavailable:', error.message);
    });
  }

  // Navigation Links & Mobile Drawer
  setupNavigation();

  // Hero action buttons
  setupHeroActions();

  // Emergency Siren Alarm Buttons
  setupSirenButtons();

  // API Key Settings Modal
  setupApiKeyModal();

  // Complaint Submission Modal
  setupComplaintModal();
});

function setupNavigation() {
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const navLinks = document.querySelectorAll('.nav-link, .mobile-nav-link, .mobile-nav-chip');

  // Toggle Mobile Menu
  if (mobileMenuBtn && mobileDrawer) {
    mobileMenuBtn.addEventListener('click', () => {
      mobileDrawer.classList.toggle('hidden');
    });
  }

  // Active Section Highlighter & Smooth Scroll
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const targetId = link.getAttribute('data-target');
      const networkRole = link.getAttribute('data-network-role');

      if (networkRole) {
        e.preventDefault();
        openEmergencyPortal(networkRole);
        if (mobileDrawer) mobileDrawer.classList.add('hidden');
        return;
      }

      if (targetId && targetId !== 'emergency-network-section') {
        e.preventDefault();
        const targetSection = document.getElementById(targetId);
        if (targetSection) {
          targetSection.scrollIntoView({ behavior: 'smooth' });
        }

        // Close mobile menu if open
        if (mobileDrawer) mobileDrawer.classList.add('hidden');

        // Update active class
        navLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
      }
    });
  });

  // Intersection Observer for Navbar Active Link Highlight on Scroll
  const sections = document.querySelectorAll('section[id]');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        navLinks.forEach(link => {
          if (link.getAttribute('data-target') === id) {
            link.classList.add('active');
          } else {
            link.classList.remove('active');
          }
        });
      }
    });
  }, { threshold: 0.3 });

  sections.forEach(sec => observer.observe(sec));
}

function setupHeroActions() {
  const launchAiBtn = document.querySelector('[data-action="launch-ai"]');
  const locateHospitalsBtn = document.querySelector('[data-action="locate-hospitals"]');

  if (launchAiBtn) {
    launchAiBtn.addEventListener('click', (event) => {
      event.preventDefault();
      const chatbotSection = document.getElementById('chatbot-section');
      const chatInput = document.getElementById('chat-input');

      if (chatbotSection) chatbotSection.scrollIntoView({ behavior: 'smooth' });
      if (chatInput) setTimeout(() => chatInput.focus(), 500);
    });
  }

  if (locateHospitalsBtn) {
    locateHospitalsBtn.addEventListener('click', async (event) => {
      event.preventDefault();
      const hospitalsSection = document.getElementById('hospitals-section');

      if (hospitalsSection) hospitalsSection.scrollIntoView({ behavior: 'smooth' });
      await refreshHospitals();
    });
  }
}

function setupSirenButtons() {
  const sirenToggleBtn = document.getElementById('siren-toggle-btn');
  const sirenBtnText = document.getElementById('siren-btn-text');
  const mobileSirenBtn = document.getElementById('mobile-siren-btn');

  const handleSirenToggle = () => {
    const active = toggleEmergencySiren();
    if (active) {
      if (sirenBtnText) sirenBtnText.innerText = 'STOP Siren';
      if (sirenToggleBtn) {
        sirenToggleBtn.classList.remove('btn-outline-danger');
        sirenToggleBtn.classList.add('btn-danger', 'animate-bounce-subtle');
      }
    } else {
      if (sirenBtnText) sirenBtnText.innerText = 'Siren Alarm';
      if (sirenToggleBtn) {
        sirenToggleBtn.classList.remove('btn-danger', 'animate-bounce-subtle');
        sirenToggleBtn.classList.add('btn-outline-danger');
      }
    }
  };

  if (sirenToggleBtn) sirenToggleBtn.addEventListener('click', handleSirenToggle);
  if (mobileSirenBtn) mobileSirenBtn.addEventListener('click', handleSirenToggle);
}

function setupApiKeyModal() {
  const modalBtn = document.getElementById('api-key-modal-btn');
  const modal = document.getElementById('api-key-modal');
  const closeBtn = document.getElementById('close-api-key-modal');
  const saveBtn = document.getElementById('save-api-key-btn');
  const clearBtn = document.getElementById('clear-api-key-btn');
  const keyInput = document.getElementById('gemini-api-key-input');

  if (!modal) return;

  const closeModal = () => {
    modal.classList.add('hidden');
    modal.style.display = 'none';
  };

  const openModal = () => {
    keyInput.value = getSavedApiKey();
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
  };

  if (modalBtn) {
    modalBtn.addEventListener('click', openModal);
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', closeModal);
  }

  // Backdrop click to close
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  const handleSave = () => {
    const key = keyInput.value.trim();
    saveApiKey(key);
    closeModal();
  };

  if (saveBtn) {
    saveBtn.addEventListener('click', handleSave);
  }

  if (keyInput) {
    keyInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSave();
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      saveApiKey('');
      keyInput.value = '';
      closeModal();
    });
  }
}

function setupComplaintModal() {
  const modal = document.getElementById('complaint-modal');
  const openBtn = document.getElementById('open-complaint-modal-btn');
  const mobileOpenBtn = document.getElementById('mobile-complaint-btn');
  const closeBtn = document.getElementById('close-complaint-modal');
  const cancelBtn = document.getElementById('cancel-complaint-btn');
  const form = document.getElementById('complaint-form');
  const statusMsg = document.getElementById('complaint-status-msg');

  if (!modal) return;

  const openModal = () => {
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
    if (statusMsg) statusMsg.innerHTML = '';
    if (form) form.reset();
  };

  const closeModal = () => {
    modal.classList.add('hidden');
    modal.style.display = 'none';
  };

  if (openBtn) openBtn.addEventListener('click', openModal);
  if (mobileOpenBtn) mobileOpenBtn.addEventListener('click', openModal);
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(form);
      const data = {
        name: formData.get('name'),
        email: formData.get('contact'),
        category: formData.get('category'),
        priority: formData.get('priority'),
        subject: formData.get('subject'),
        description: formData.get('description')
      };

      const result = submitComplaint(data);
      if (result.ok) {
        if (statusMsg) {
          statusMsg.className = 'text-xs font-bold text-emerald-600 bg-emerald-50 p-2 rounded border border-emerald-200 mb-2';
          statusMsg.innerText = `Complaint ${result.complaint.id} submitted successfully. An administrator will review it.`;
        }
        setTimeout(() => {
          closeModal();
        }, 1800);
      }
    });
  }
}
