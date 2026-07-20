import { auth, onAuthStateChanged } from './firebase-init.js';

class DownloadController {
  constructor() {
    this.notes = [];
    this.filteredNotes = [];
    this.favorites = [];
    this.init();
  }

  init() {
    onAuthStateChanged(auth, async (user) => {
      if (!user) {
        window.location.href = 'login.html';
      } else {
        this.setupSidebar();
        await this.fetchFavorites();
        this.fetchNotes();
        this.setupFilters();
      }
    });
  }

  async fetchFavorites() {
    try {
      const token = localStorage.getItem('notes-hub-token');
      const res = await fetch('/api/users/profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && data.data.favorites) {
        this.favorites = data.data.favorites;
      }
    } catch (e) {
      console.log('Error fetching favorites');
    }
  }

  setupSidebar() {
    const hamburger = document.getElementById('sidebar-toggle');
    if (hamburger) {
      hamburger.addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('open');
      });
    }
  }

  async fetchNotes() {
    UI.showLoader();
    try {
      const token = localStorage.getItem('notes-hub-token');
      const res = await fetch('/api/notes', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      if (data.success) {
        this.notes = data.data;
        this.filteredNotes = [...this.notes];
        this.renderNotes();
      } else {
        UI.showToast(data.message || 'Failed to fetch notes', 'error');
      }
    } catch (error) {
      UI.showToast('Network error while fetching notes', 'error');
    } finally {
      UI.hideLoader();
    }
  }

  setupFilters() {
    const searchInput = document.getElementById('search-input');
    const subjectFilter = document.getElementById('filter-subject');
    const classFilter = document.getElementById('filter-class');
    const sortSelect = document.getElementById('sort-select');

    const applyFilters = () => {
      const searchTerm = searchInput.value.toLowerCase();
      const subject = subjectFilter.value.toLowerCase();
      const className = classFilter.value.toLowerCase();
      const sortBy = sortSelect.value;

      this.filteredNotes = this.notes.filter(note => {
        const matchesSearch = note.title.toLowerCase().includes(searchTerm) || 
                              note.tags.some(tag => tag.toLowerCase().includes(searchTerm));
        const matchesSubject = subject ? note.subject.toLowerCase() === subject : true;
        const matchesClass = className ? note.class.toLowerCase() === className : true;
        return matchesSearch && matchesSubject && matchesClass;
      });

      // Sorting
      if (sortBy === 'latest') {
        this.filteredNotes.sort((a, b) => new Date(b.uploadDate) - new Date(a.uploadDate));
      } else if (sortBy === 'oldest') {
        this.filteredNotes.sort((a, b) => new Date(a.uploadDate) - new Date(b.uploadDate));
      } else if (sortBy === 'downloads') {
        this.filteredNotes.sort((a, b) => (b.downloads || 0) - (a.downloads || 0));
      }

      this.renderNotes();
    };

    searchInput.addEventListener('input', applyFilters);
    subjectFilter.addEventListener('input', applyFilters);
    classFilter.addEventListener('input', applyFilters);
    sortSelect.addEventListener('change', applyFilters);
  }

  renderNotes() {
    const grid = document.getElementById('notes-grid');
    grid.innerHTML = '';

    if (this.filteredNotes.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <i class="fas fa-search"></i>
          <h3>No notes found</h3>
          <p>Try adjusting your search or filters.</p>
        </div>
      `;
      return;
    }

    this.filteredNotes.forEach(note => {
      const isPdf = note.fileType.includes('pdf');
      const iconClass = isPdf ? 'pdf' : 'word';
      const iconFa = isPdf ? 'fa-file-pdf' : 'fa-file-word';
      const uploadDate = new Date(note.uploadDate).toLocaleDateString();
      const sizeMB = (note.fileSize / (1024*1024)).toFixed(2);

      const tagsHtml = note.tags.map(tag => `<span class="tag">${tag}</span>`).join('');

      const isFav = this.favorites.includes(note.id);
      const heartIcon = isFav ? 'fas fa-heart' : 'far fa-heart';
      const favClass = isFav ? 'favorite-active' : '';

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
          <button class="btn btn-secondary action-favorite ${favClass}" style="flex: 0.3;" title="${isFav ? 'Remove from Favorites' : 'Add to Favorites'}" data-id="${note.id}">
            <i class="${heartIcon}"></i>
          </button>
        </div>
      `;
      grid.appendChild(card);
    });

    // Attach event listeners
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
        // Trigger download natively
        const a = document.createElement('a');
        a.href = data.downloadUrl;
        a.target = '_blank';
        a.download = ''; 
        document.body.appendChild(a);
        a.click();
        a.remove();
        
        // Refresh notes list silently to update download count
        this.fetchNotesSilent();
      } else {
        UI.showToast(data.message, 'error');
      }
    } catch (error) {
      UI.showToast('Failed to download note', 'error');
    } finally {
      UI.hideLoader();
    }
  }

  async fetchNotesSilent() {
    try {
      const token = localStorage.getItem('notes-hub-token');
      const res = await fetch('/api/notes', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        this.notes = data.data;
        // Re-apply filters without loader
        const searchInput = document.getElementById('search-input');
        searchInput.dispatchEvent(new Event('input'));
      }
    } catch (e) {
      console.log('Silent refresh failed');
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
        
        // Update local state
        if (data.isFavorite) {
          this.favorites.push(noteId);
        } else {
          this.favorites = this.favorites.filter(id => id !== noteId);
        }
        
        // Dynamically update the heart icon color without full re-render
        const btn = document.querySelector(`.action-favorite[data-id="${noteId}"]`);
        if (btn) {
          if (data.isFavorite) {
            btn.classList.add('favorite-active');
            btn.title = "Remove from Favorites";
            btn.innerHTML = '<i class="fas fa-heart"></i>';
          } else {
            btn.classList.remove('favorite-active');
            btn.title = "Add to Favorites";
            btn.innerHTML = '<i class="far fa-heart"></i>';
          }
        }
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
  window.downloadCtrl = new DownloadController();
});
