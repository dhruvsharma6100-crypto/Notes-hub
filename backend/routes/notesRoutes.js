const express = require('express');
const { uploadNote, getNotes, getNoteDownloadUrl, getMyUploads, getMyDownloads, updateNote, deleteNote, removeDownloadHistory } = require('../controllers/notesController');
const { verifyToken } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

router.post('/upload', verifyToken, upload.single('file'), uploadNote);
router.get('/', verifyToken, getNotes);
router.get('/my-uploads', verifyToken, getMyUploads);
router.get('/my-downloads', verifyToken, getMyDownloads);
router.get('/:id/download', verifyToken, getNoteDownloadUrl);
router.put('/:id', verifyToken, upload.single('file'), updateNote);
router.delete('/:id', verifyToken, deleteNote);
router.delete('/history/:historyId', verifyToken, removeDownloadHistory);

module.exports = router;
