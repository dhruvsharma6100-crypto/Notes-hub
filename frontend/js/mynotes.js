import { auth, onAuthStateChanged } from './firebase-init.js';

class MyNotesController {
  constructor() {
    this.uploads = [];
    this.downloads = [];
    this.init();
  }

  init() {
    onAuthStateChanged(auth, (user) => {
      if (!user) {
        window.location.href = 'login.html';
      } else {
        this.setupSidebar();
        this.setupTabs();
        this.fetchMyUploads();
        this.fetchMyDownloads();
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

  setupTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        // Remove active class from all
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        // Add active class to clicked
        btn.classList.add('active');
        document.getElementById(btn.dataset.target).classList.add('active');
      });
    });
  }

  async fetchMyUploads() {
    try {
      const token = localStorage.getItem('notes-hub-token');
      const res = await fetch('/api/notes/my-uploads', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        this.uploads = data.data;
        this.renderUploads();
      }
    } catch (error) {
      UI.showToast('Failed to load uploads', 'error');
    }
  }

  async fetchMyDownloads() {
    try {
      const token = localStorage.getItem('notes-hub-token');
      const res = await fetch('/api/notes/my-downloads', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        this.downloads = data.data;
        this.renderDownloads();
      }
    } catch (error) {
      UI.showToast('Failed to load downloads', 'error');
    }
  }

  renderUploads() {
    const list = document.getElementById('uploads-list');
    list.innerHTML = '';
    
    if (this.uploads.length === 0) {
      list.innerHTML = `<div style="text-align:center; padding: 2rem; color: var(--text-muted);">You haven't uploaded any notes yet.</div>`;
      return;
    }

    this.uploads.forEach(note => {
      const date = new Date(note.uploadDate).toLocaleDateString();
      const el = document.createElement('div');
      el.className = 'list-item';
      el.innerHTML = `
        <div class="list-item-left">
          <div class="list-item-icon"><i class="fas fa-file-alt"></i></div>
          <div>
            <div class="list-item-title">${note.title}</div>
            <div class="list-item-meta">${note.subject} &bull; Uploaded on ${date} &bull; ${note.downloads || 0} Downloads</div>
          </div>
        </div>
        <div class="list-item-actions">
          <button class="btn-icon action-edit" title="Edit" data-id="${note.id}"><i class="fas fa-edit"></i></button>
          <button class="btn-icon delete action-delete" title="Delete" data-id="${note.id}"><i class="fas fa-trash-alt"></i></button>
        </div>
      `;
      list.appendChild(el);
    });

    list.querySelectorAll('.action-edit').forEach(btn => {
      btn.addEventListener('click', () => UI.showToast('Edit mode coming soon', 'info'));
    });
    list.querySelectorAll('.action-delete').forEach(btn => {
      btn.addEventListener('click', (e) => this.deleteNote(e.currentTarget.dataset.id));
    });
  }

  renderDownloads() {
    const list = document.getElementById('downloads-list');
    list.innerHTML = '';
    
    if (this.downloads.length === 0) {
      list.innerHTML = `<div style="text-align:center; padding: 2rem; color: var(--text-muted);">You haven't downloaded any notes yet.</div>`;
      return;
    }

    this.downloads.forEach(record => {
      const date = new Date(record.downloadDate).toLocaleDateString();
      const el = document.createElement('div');
      el.className = 'list-item';
      el.innerHTML = `
        <div class="list-item-left">
          <div class="list-item-icon"><i class="fas fa-cloud-download-alt"></i></div>
          <div>
            <div class="list-item-title">${record.title}</div>
            <div class="list-item-meta">${record.subject} &bull; Downloaded on ${date}</div>
          </div>
        </div>
        <div class="list-item-actions">
          <button class="btn-icon action-download-again" title="Download Again" data-id="${record.id}"><i class="fas fa-download"></i></button>
          <button class="btn-icon delete action-remove-history" title="Remove from history" data-id="${record.historyId}"><i class="fas fa-times"></i></button>
        </div>
      `;
      list.appendChild(el);
    });

    list.querySelectorAll('.action-download-again').forEach(btn => {
      btn.addEventListener('click', (e) => this.downloadAgain(e.currentTarget.dataset.id));
    });
    list.querySelectorAll('.action-remove-history').forEach(btn => {
      btn.addEventListener('click', (e) => this.removeHistory(e.currentTarget.dataset.id));
    });
  }

  async deleteNote(noteId) {
    if (!confirm('Are you sure you want to delete this note? This action cannot be undone.')) return;
    
    UI.showLoader();
    try {
      const token = localStorage.getItem('notes-hub-token');
      const res = await fetch(`/api/notes/${noteId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        UI.showToast('Note deleted successfully', 'success');
        this.fetchMyUploads(); // Refresh list
      } else {
        UI.showToast(data.message, 'error');
      }
    } catch (error) {
      UI.showToast('Failed to delete note', 'error');
    } finally {
      UI.hideLoader();
    }
  }

  async removeHistory(historyId) {
    if (!confirm('Remove this download from your history?')) return;
    
    UI.showLoader();
    try {
      const token = localStorage.getItem('notes-hub-token');
      const res = await fetch(`/api/notes/history/${historyId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        UI.showToast('Removed from history', 'success');
        this.fetchMyDownloads();
      } else {
        UI.showToast(data.message, 'error');
      }
    } catch (error) {
      UI.showToast('Failed to remove history record', 'error');
    } finally {
      UI.hideLoader();
    }
  }

  async downloadAgain(noteId) {
    UI.showLoader();
    try {
      const token = localStorage.getItem('notes-hub-token');
      const res = await fetch(`/api/notes/${noteId}/download`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        const a = document.createElement('a');
        a.href = data.downloadUrl;
        a.target = '_blank';
        a.download = '';
        document.body.appendChild(a);
        a.click();
        a.remove();
      } else {
        UI.showToast(data.message, 'error');
      }
    } catch (error) {
      UI.showToast('Failed to download note', 'error');
    } finally {
      UI.hideLoader();
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.myNotesCtrl = new MyNotesController();
});
