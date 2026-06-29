// ==========================================
// Base UI Functionality (Theme, Toast, Loader)
// ==========================================

const UI = {
  // --- Theme Toggling ---
  initTheme() {
    const savedTheme = localStorage.getItem('notes-hub-theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
  },

  toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('notes-hub-theme', newTheme);
    return newTheme;
  },

  // --- Toast Notifications ---
  showToast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    // Icon based on type
    let icon = 'info-circle';
    if (type === 'success') icon = 'check-circle';
    if (type === 'error') icon = 'exclamation-circle';

    toast.innerHTML = `<i class="fas fa-${icon}"></i> <span>${message}</span>`;
    container.appendChild(toast);

    // Remove toast after animation completes (3s total)
    setTimeout(() => {
      if (toast.parentElement) {
        toast.remove();
      }
    }, 3000);
  },

  // --- Loading Spinner ---
  showLoader() {
    let loader = document.getElementById('global-loader');
    if (!loader) {
      loader = document.createElement('div');
      loader.id = 'global-loader';
      loader.className = 'loader-overlay';
      loader.innerHTML = '<div class="spinner"></div>';
      document.body.appendChild(loader);
    }
    loader.classList.add('active');
  },

  hideLoader() {
    const loader = document.getElementById('global-loader');
    if (loader) {
      loader.classList.remove('active');
    }
  }
};

// Initialize theme on load
UI.initTheme();

// Expose UI to global scope for easy access across pages
window.UI = UI;

document.addEventListener('DOMContentLoaded', () => {
  // Attach event listeners to all theme toggle buttons to avoid CSP inline-handler blocks
  const themeBtns = document.querySelectorAll('button[onclick="UI.toggleTheme()"], .theme-toggle-btn');
  
  themeBtns.forEach(btn => {
    // Remove the inline onclick attribute if it exists
    if(btn.hasAttribute('onclick')) {
      btn.removeAttribute('onclick');
    }
    
    // Set initial icon based on current theme
    const icon = btn.querySelector('i');
    if (icon) {
      icon.className = document.documentElement.getAttribute('data-theme') === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const newTheme = UI.toggleTheme();
      
      // Update the icon
      if (icon) {
        icon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
      }
    });
  });
});
