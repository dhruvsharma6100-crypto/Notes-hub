import { auth, onAuthStateChanged, updatePassword } from './firebase-init.js';

class AccountController {
  constructor() {
    this.user = null;
    this.init();
  }

  init() {
    onAuthStateChanged(auth, (user) => {
      if (!user) {
        window.location.href = 'login.html';
      } else {
        this.user = user;
        this.setupSidebar();
        this.fetchProfile();
        this.fetchStats();
        this.setupForms();
      }
    });
  }

  setupSidebar() {
    const hamburger = document.getElementById('sidebar-toggle');
    if (hamburger) {
      hamburger.addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('open');
      });
    }
  }

  async fetchProfile() {
    UI.showLoader();
    try {
      const token = await this.user.getIdToken();
      localStorage.setItem('notes-hub-token', token); // Update storage just in case
      const res = await fetch('/api/users/profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      if (data.success) {
        this.populateProfile(data.data);
      } else {
        UI.showToast('Failed to load profile', 'error');
      }
    } catch (error) {
      UI.showToast('Network error loading profile', 'error');
    } finally {
      UI.hideLoader();
    }
  }

  async fetchStats() {
    try {
      const token = await this.user.getIdToken();
      // Fetch uploads count
      const uploadsRes = await fetch('/api/notes/my-uploads', { headers: { 'Authorization': `Bearer ${token}` }});
      const uploadsData = await uploadsRes.json();
      if(uploadsData.success) {
        document.getElementById('stat-uploads').innerText = uploadsData.data.length;
      }

      // Fetch downloads count
      const downloadsRes = await fetch('/api/notes/my-downloads', { headers: { 'Authorization': `Bearer ${token}` }});
      const downloadsData = await downloadsRes.json();
      if(downloadsData.success) {
        document.getElementById('stat-downloads').innerText = downloadsData.data.length;
      }
    } catch (error) {
      console.log('Error fetching stats');
    }
  }

  populateProfile(data) {
    const safeName = data.name || 'Unknown User';
    const safeEmail = data.email || 'No email provided';

    document.getElementById('profile-name').innerText = safeName;
    document.getElementById('profile-email').innerText = safeEmail;
    
    const initial = safeName.charAt(0).toUpperCase();
    document.getElementById('profile-avatar-initial').innerText = initial;

    document.getElementById('input-name').value = data.name || '';
    document.getElementById('input-university').value = data.university || '';
    document.getElementById('input-major').value = data.major || '';
    document.getElementById('input-gradYear').value = data.gradYear || '';
  }

  setupForms() {
    // Profile Update Form
    const profileForm = document.getElementById('profile-form');
    profileForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      UI.showLoader();
      
      const payload = {
        name: document.getElementById('input-name').value,
        university: document.getElementById('input-university').value,
        major: document.getElementById('input-major').value,
        gradYear: document.getElementById('input-gradYear').value
      };

      try {
        const token = await this.user.getIdToken();
        const res = await fetch('/api/users/profile', {
          method: 'PUT',
          headers: { 
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        
        if (data.success) {
          UI.showToast('Profile updated successfully', 'success');
          this.fetchProfile(); // refresh sidebar/header name if needed
        } else {
          UI.showToast(data.message, 'error');
        }
      } catch (error) {
        UI.showToast('Failed to update profile', 'error');
      } finally {
        UI.hideLoader();
      }
    });

    // Password Change Form
    const passwordForm = document.getElementById('password-form');
    passwordForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const newPass = document.getElementById('input-new-password').value;
      const confirmPass = document.getElementById('input-confirm-password').value;

      if (newPass !== confirmPass) {
        return UI.showToast('New passwords do not match', 'error');
      }

      if (newPass.length < 6) {
        return UI.showToast('Password must be at least 6 characters', 'error');
      }

      UI.showLoader();
      try {
        await updatePassword(this.user, newPass);
        UI.showToast('Password updated successfully', 'success');
        passwordForm.reset();
      } catch (error) {
        // Handle specific Firebase re-authentication error
        if (error.code === 'auth/requires-recent-login') {
          UI.showToast('For security, please logout and login again to change password.', 'error');
        } else {
          UI.showToast(error.message, 'error');
        }
      } finally {
        UI.hideLoader();
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new AccountController();
});
