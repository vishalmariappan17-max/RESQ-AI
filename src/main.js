/**
 * RESQ AI – Intelligent Emergency First Aid Assistant Main Entry Point
 */

import './style.css';
import { initChatbot } from './components/chatbot.js';
import { initEmergencyModal } from './components/emergencyModal.js';
import { initHospitalSection } from './components/hospitalCards.js';
import { initQuickCards } from './components/quickCards.js';
import { initAboutSection } from './components/aboutSection.js';
import { toggleEmergencySiren, isSirenActive } from './components/audioSiren.js';
import { getSavedApiKey, saveApiKey } from './api/gemini.js';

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
  initAboutSection();

  // Navigation Links & Mobile Drawer
  setupNavigation();

  // Emergency Siren Alarm Buttons
  setupSirenButtons();

  // API Key Settings Modal
  setupApiKeyModal();
});

function setupNavigation() {
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const navLinks = document.querySelectorAll('.nav-link, .mobile-nav-link');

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
      if (targetId) {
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
