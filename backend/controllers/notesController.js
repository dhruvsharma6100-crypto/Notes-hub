const { uploadFileToS3, getFileSignedUrl } = require('../services/s3Service');
const { addDocument, queryDocuments, getDocument, updateDocument, deleteDocument } = require('../services/firestoreService');
const { v4: uuidv4 } = require('uuid');

const uploadNote = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const { title, description, subject, class: className, semester, tags } = req.body;
    const uid = req.user.uid;
    
    // Fetch uploader name
    const uploader = await getDocument('users', uid);
    const uploaderName = uploader ? uploader.name : 'Unknown User';

    // Upload to S3
    const s3Key = await uploadFileToS3(req.file);

    // Save metadata to Firestore
    const noteId = uuidv4();
    const noteData = {
      noteId,
      title,
      description,
      subject,
      class: className,
      semester: semester || '',
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      fileKey: s3Key, // Store S3 key to generate signed URLs later
      fileSize: req.file.size,
      fileType: req.file.mimetype,
      uploadDate: new Date().toISOString(),
      uploaderUID: uid,
      uploaderName,
      downloads: 0,
      favorites: 0,
    };

    await addDocument('notes', noteData, noteId);

    res.status(201).json({ success: true, message: 'Note uploaded successfully', data: noteData });
  } catch (error) {
    // Check if error is from multer
    if (error.message.includes('Invalid file type')) {
        return res.status(400).json({ success: false, message: error.message });
    }
    next(error);
  }
};

const getNotes = async (req, res, next) => {
  try {
    // In a real scenario, handle pagination and filters here
    const notes = await queryDocuments('notes', [], 'uploadDate', 'desc', 50);
    res.status(200).json({ success: true, data: notes });
  } catch (error) {
    next(error);
  }
};

const getNoteDownloadUrl = async (req, res, next) => {
  try {
    const { id } = req.params;
    const note = await getDocument('notes', id);
    
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    const downloadUrl = await getFileSignedUrl(note.fileKey);
    
    // Increment download count
    await updateDocument('notes', id, { downloads: (note.downloads || 0) + 1 });
    
    // Record download history
    const downloadData = {
      noteId: id,
      uid: req.user.uid,
      downloadDate: new Date().toISOString(),
    };
    await addDocument('downloads', downloadData);

    res.status(200).json({ success: true, downloadUrl });
  } catch (error) {
    next(error);
  }
};

const getMyUploads = async (req, res, next) => {
  try {
    const uid = req.user.uid;
    const notes = await queryDocuments('notes', [{ field: 'uploaderUID', operator: '==', value: uid }]);
    notes.sort((a, b) => new Date(b.uploadDate) - new Date(a.uploadDate));
    res.status(200).json({ success: true, data: notes });
  } catch (error) {
    next(error);
  }
};

const getMyDownloads = async (req, res, next) => {
  try {
    const uid = req.user.uid;
    const history = await queryDocuments('downloads', [{ field: 'uid', operator: '==', value: uid }]);
    history.sort((a, b) => new Date(b.downloadDate) - new Date(a.downloadDate));
    
    // Fetch actual note details for each history record
    const detailedHistory = [];
    for (const record of history) {
      const note = await getDocument('notes', record.noteId);
      if (note) {
        detailedHistory.push({
          historyId: record.id,
          downloadDate: record.downloadDate,
          ...note
        });
      }
    }
    
    res.status(200).json({ success: true, data: detailedHistory });
  } catch (error) {
    next(error);
  }
};

const updateNote = async (req, res, next) => {
  try {
    const { id } = req.params;
    const uid = req.user.uid;
    const { title, description, subject, class: className, semester, tags } = req.body;

    const note = await getDocument('notes', id);
    if (!note) return res.status(404).json({ success: false, message: 'Note not found' });
    if (note.uploaderUID !== uid) return res.status(403).json({ success: false, message: 'Unauthorized' });

    let updates = {
      title, description, subject, class: className, semester, tags: tags ? tags.split(',').map(t=>t.trim()) : []
    };

    if (req.file) {
      const s3Key = await uploadFileToS3(req.file);
      updates.fileKey = s3Key;
      updates.fileSize = req.file.size;
      updates.fileType = req.file.mimetype;
    }

    await updateDocument('notes', id, updates);
    res.status(200).json({ success: true, message: 'Note updated successfully' });
  } catch (error) {
    next(error);
  }
};

const deleteNote = async (req, res, next) => {
  try {
    const { id } = req.params;
    const uid = req.user.uid;

    const note = await getDocument('notes', id);
    if (!note) return res.status(404).json({ success: false, message: 'Note not found' });
    if (note.uploaderUID !== uid) return res.status(403).json({ success: false, message: 'Unauthorized' });

    await deleteDocument('notes', id);
    // Note: We don't delete from S3 in this simplified version to save complexity, but in production we should.
    res.status(200).json({ success: true, message: 'Note deleted successfully' });
  } catch (error) {
    next(error);
  }
};

const removeDownloadHistory = async (req, res, next) => {
  try {
    const { historyId } = req.params;
    const uid = req.user.uid;

    const record = await getDocument('downloads', historyId);
    if (!record) return res.status(404).json({ success: false, message: 'Record not found' });
    if (record.uid !== uid) return res.status(403).json({ success: false, message: 'Unauthorized' });

    await deleteDocument('downloads', historyId);
    res.status(200).json({ success: true, message: 'Removed from history' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadNote,
  getNotes,
  getNoteDownloadUrl,
  getMyUploads,
  getMyDownloads,
  updateNote,
  deleteNote,
  removeDownloadHistory
};
