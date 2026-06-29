import { auth, onAuthStateChanged, signOut } from './firebase-init.js';

class DashboardController {
  constructor() {
    this.user = null;
    this.init();
  }

  init() {
    UI.showLoader();
    // Protect route: Listen for auth state changes
    onAuthStateChanged(auth, async (user) => {
      if (user) {
        // if (!user.emailVerified) {
        //   UI.hideLoader();
        //   window.location.href = 'login.html';
        //   return;
        // }
        
        this.user = user;
        const token = await user.getIdToken();
        localStorage.setItem('notes-hub-token', token);
        
        await this.fetchUserProfile();
        this.setupEventListeners();
        UI.hideLoader();
      } else {
        // User is signed out
        localStorage.removeItem('notes-hub-token');
        window.location.href = 'login.html';
      }
    });
  }

  async fetchUserProfile() {
    try {
      const token = localStorage.getItem('notes-hub-token');
      const res = await fetch('/api/users/profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      if (data.success) {
        this.updateUIWithUserData(data.data);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      UI.showToast('Failed to load profile data', 'error');
    }
  }

  async updateUIWithUserData(userData) {
    const safeName = userData.name || 'Student';
    
    const nameEls = document.querySelectorAll('.user-name');
    nameEls.forEach(el => el.innerText = safeName);
    
    const avatar = document.querySelector('.avatar');
    if (avatar) {
      avatar.innerText = safeName.charAt(0).toUpperCase();
    }

    const titleEl = document.getElementById('page-title');
    if (titleEl) {
      titleEl.innerText = `Hello ${safeName.split(' ')[0]}, Welcome back!`;
    }
    
    // Update dashboard widgets if on dashboard page
    const uploadsEl = document.getElementById('stat-uploads');
    if (uploadsEl) {
      const token = localStorage.getItem('notes-hub-token');
      try {
        const [uploadsRes, downloadsRes, favRes] = await Promise.all([
          fetch('/api/notes/my-uploads', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/notes/my-downloads', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/users/favorites', { headers: { 'Authorization': `Bearer ${token}` } })
        ]);
        
        const uploadsData = await uploadsRes.json();
        const downloadsData = await downloadsRes.json();
        const favData = await favRes.json();
        
        const uploads = uploadsData.success ? uploadsData.data : [];
        const downloads = downloadsData.success ? downloadsData.data : [];
        const favorites = favData.success ? favData.data : [];

        document.getElementById('stat-uploads').innerText = uploads.length;
        document.getElementById('stat-downloads').innerText = downloads.length;
        document.getElementById('stat-favorites').innerText = favorites.length;

        // Populate Recent Activity
        this.populateRecentActivity(uploads, downloads);
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
      }
    }
  }

  populateRecentActivity(uploads, downloads) {
    const listEl = document.getElementById('recent-activity-list');
    if (!listEl) return;

    // Combine and format
    let activities = [];
    
    uploads.forEach(u => {
      activities.push({
        type: 'upload',
        title: `Uploaded note: ${u.title}`,
        date: new Date(u.uploadDate),
        icon: 'fa-file-upload'
      });
    });

    downloads.forEach(d => {
      activities.push({
        type: 'download',
        title: `Downloaded note: ${d.title}`,
        date: new Date(d.downloadDate),
        icon: 'fa-file-download'
      });
    });

    // Sort by date descending
    activities.sort((a, b) => b.date - a.date);
    
    // Take top 5
    activities = activities.slice(0, 5);

    if (activities.length === 0) {
      listEl.innerHTML = `<p style="color: var(--text-muted); text-align: center; padding: 2rem;">No recent activity found.</p>`;
      return;
    }

    let html = '<div class="list-view" style="margin-top: 1rem;">';
    activities.forEach(act => {
      html += `
        <div class="list-item" style="padding: 1rem; border-bottom: 1px solid var(--border-color); display: flex; align-items: center; gap: 1rem;">
          <div style="background: var(--primary-color); color: white; width: 40px; height: 40px; border-radius: 8px; display: flex; align-items: center; justify-content: center;">
            <i class="fas ${act.icon}"></i>
          </div>
          <div>
            <div style="font-weight: 500;">${act.title}</div>
            <div style="font-size: 0.8rem; color: var(--text-muted);">${act.date.toLocaleDateString()} at ${act.date.toLocaleTimeString()}</div>
          </div>
        </div>
      `;
    });
    html += '</div>';
    listEl.innerHTML = html;
  }

  setupEventListeners() {
    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        UI.showLoader();
        await signOut(auth);
      });
    }

    const hamburger = document.getElementById('sidebar-toggle');
    if (hamburger) {
      hamburger.addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('open');
      });
    }

    // Close sidebar when clicking outside on mobile
    const mainContent = document.querySelector('.main-content');
    if (mainContent) {
      mainContent.addEventListener('click', () => {
        const sidebar = document.getElementById('sidebar');
        if (window.innerWidth <= 992 && sidebar.classList.contains('open')) {
          sidebar.classList.remove('open');
        }
      });
    }
  }
}

// Initialize dashboard controller
document.addEventListener('DOMContentLoaded', () => {
  window.dashboard = new DashboardController();
});
