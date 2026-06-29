import { auth, onAuthStateChanged } from './firebase-init.js';

class FavoritesController {
  constructor() {
    this.favorites = [];
    this.init();
  }

  init() {
    onAuthStateChanged(auth, (user) => {
      if (!user) {
        window.location.href = 'login.html';
      } else {
        this.setupSidebar();
        this.fetchFavorites();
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

  async fetchFavorites() {
    UI.showLoader();
    try {
      const token = localStorage.getItem('notes-hub-token');
      const res = await fetch('/api/users/favorites', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      if (data.success) {
        this.favorites = data.data;
        this.renderFavorites();
      } else {
        UI.showToast(data.message || 'Failed to fetch favorites', 'error');
      }
    } catch (error) {
      UI.showToast('Network error while fetching favorites', 'error');
    } finally {
      UI.hideLoader();
    }
  }

  renderFavorites() {
    const grid = document.getElementById('notes-grid');
    grid.innerHTML = '';

    if (this.favorites.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <i class="far fa-heart"></i>
          <h3>No Favorites Yet</h3>
          <p>Explore notes and add them to your favorites to see them here.</p>
          <a href="download.html" class="btn btn-primary" style="display:inline-block; margin-top: 1rem;">Explore Notes</a>
        </div>
      `;
      return;
    }

    this.favorites.forEach(note => {
      const isPdf = note.fileType.includes('pdf');
      const iconClass = isPdf ? 'pdf' : 'word';
      const iconFa = isPdf ? 'fa-file-pdf' : 'fa-file-word';
      const uploadDate = new Date(note.uploadDate).toLocaleDateString();
      const sizeMB = (note.fileSize / (1024*1024)).toFixed(2);

      const tagsHtml = note.tags.map(tag => `<span class="tag">${tag}</span>`).join('');

      const card = document.createElement('div');
      card.className = 'card note-card';
      card.innerHTML = `
        <div class="note-header">
          <div class="note-icon ${iconClass}">
            <i class="fas ${iconFa}"></i>
          </div>
          <div>
            <div class="note-title">${note.title}</div>
            <div class="note-meta">${note.subject} &bull; ${note.class}</div>
            <div class="note-meta" style="font-size: 0.75rem; margin-top: 0.2rem;">By ${note.uploaderName} on ${uploadDate}</div>
          </div>
        </div>
        <p style="font-size: 0.9rem; margin-bottom: 1rem; color: var(--text-main); flex: 1;">${note.description}</p>
        <div class="note-tags">${tagsHtml}</div>
        <div style="display: flex; justify-content: space-between; font-size: 0.8rem; color: var(--text-muted);">
          <span><i class="fas fa-download"></i> ${note.downloads || 0} Downloads</span>
          <span>${sizeMB} MB</span>
        </div>
        <div class="note-actions">
          <button class="btn btn-secondary action-download" data-id="${note.id}">
            <i class="fas fa-cloud-download-alt"></i> Download
          </button>
          <button class="btn btn-secondary favorite-active action-favorite" style="flex: 0.3;" title="Remove from Favorites" data-id="${note.id}">
            <i class="fas fa-heart"></i>
          </button>
        </div>
      `;
      grid.appendChild(card);
    });

    grid.querySelectorAll('.action-download').forEach(btn => {
      btn.addEventListener('click', (e) => this.downloadNote(e.currentTarget.dataset.id));
    });
    grid.querySelectorAll('.action-favorite').forEach(btn => {
      btn.addEventListener('click', (e) => this.toggleFavorite(e.currentTarget.dataset.id));
    });
  }

  async downloadNote(noteId) {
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

  async toggleFavorite(noteId) {
    UI.showLoader();
    try {
      const token = localStorage.getItem('notes-hub-token');
      const res = await fetch('/api/users/favorites', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ noteId })
      });
      const data = await res.json();
      
      if (data.success) {
        UI.showToast(data.message, 'success');
        this.fetchFavorites(); // Refresh list to remove it
      } else {
        UI.showToast(data.message, 'error');
      }
    } catch (error) {
      UI.showToast('Failed to update favorites', 'error');
    } finally {
      UI.hideLoader();
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.favoritesCtrl = new FavoritesController();
});
