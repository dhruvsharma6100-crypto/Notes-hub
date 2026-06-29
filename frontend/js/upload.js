import { auth, onAuthStateChanged } from './firebase-init.js';

class UploadController {
  constructor() {
    this.file = null;
    this.init();
  }

  init() {
    // Check auth
    onAuthStateChanged(auth, (user) => {
      if (!user) {
        window.location.href = 'login.html';
      } else {
        this.setupSidebar();
        this.setupDragAndDrop();
        this.setupForm();
      }
    });
  }

  setupSidebar() {
    // Handle hamburger
    const hamburger = document.getElementById('sidebar-toggle');
    if (hamburger) {
      hamburger.addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('open');
      });
    }
  }

  setupDragAndDrop() {
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');

    dropZone.addEventListener('click', () => fileInput.click());

    dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      
      if (e.dataTransfer.files.length) {
        this.handleFileSelection(e.dataTransfer.files[0]);
      }
    });

    fileInput.addEventListener('change', (e) => {
      if (e.target.files.length) {
        this.handleFileSelection(e.target.files[0]);
      }
    });
  }

  handleFileSelection(file) {
    // Validate File Size (50MB)
    if (file.size > 50 * 1024 * 1024) {
      return UI.showToast('File is too large. Maximum size is 50MB.', 'error');
    }

    // Validate File Type
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    if (!allowedTypes.includes(file.type)) {
       return UI.showToast('Invalid file type. Only PDF, DOC, and DOCX are allowed.', 'error');
    }

    this.file = file;

    // Display File Info
    document.getElementById('file-info').classList.add('active');
    document.getElementById('file-name').innerText = `Name: ${file.name}`;
    document.getElementById('file-size').innerText = `Size: ${(file.size / (1024 * 1024)).toFixed(2)} MB`;
    
    let typeName = 'Unknown';
    if(file.type.includes('pdf')) typeName = 'PDF Document';
    else if(file.type.includes('word')) typeName = 'Word Document';
    document.getElementById('file-type').innerText = `Type: ${typeName}`;
  }

  setupForm() {
    const form = document.getElementById('upload-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!this.file) {
        return UI.showToast('Please select a file to upload.', 'error');
      }
      this.uploadFile();
    });
  }

  uploadFile() {
    const formData = new FormData();
    formData.append('file', this.file);
    formData.append('title', document.getElementById('title').value);
    formData.append('description', document.getElementById('description').value);
    formData.append('subject', document.getElementById('subject').value);
    formData.append('class', document.getElementById('class').value);
    formData.append('semester', document.getElementById('semester').value || '');
    formData.append('tags', document.getElementById('tags').value || '');

    const token = localStorage.getItem('notes-hub-token');
    if (!token) return UI.showToast('Authentication error. Please login again.', 'error');

    // Setup UI for upload
    const submitBtn = document.querySelector('#upload-form button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.innerText = 'Uploading...';
    
    const progressContainer = document.getElementById('progress-container');
    const progressBarFill = document.getElementById('progress-bar-fill');
    const progressText = document.getElementById('progress-text');
    progressContainer.classList.add('active');

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/notes/upload', true);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        const percentComplete = Math.round((e.loaded / e.total) * 100);
        progressBarFill.style.width = percentComplete + '%';
        progressText.innerText = percentComplete + '% Uploaded';
      }
    };

    xhr.onload = () => {
      submitBtn.disabled = false;
      submitBtn.innerText = 'Upload Note';
      
      try {
        const res = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && res.success) {
          UI.showToast('Note uploaded successfully!', 'success');
          // Reset form
          document.getElementById('upload-form').reset();
          this.file = null;
          document.getElementById('file-info').classList.remove('active');
          progressContainer.classList.remove('active');
          progressBarFill.style.width = '0%';
        } else {
          UI.showToast(res.message || 'Upload failed.', 'error');
        }
      } catch (err) {
        UI.showToast('An unexpected error occurred.', 'error');
      }
    };

    xhr.onerror = () => {
      submitBtn.disabled = false;
      submitBtn.innerText = 'Upload Note';
      UI.showToast('Network error occurred during upload.', 'error');
    };

    xhr.send(formData);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new UploadController();
});
