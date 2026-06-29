const express = require('express');
const { createUserProfile, getUserProfile, updateUserProfile, toggleFavorite, getFavorites } = require('../controllers/usersController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/profile', verifyToken, createUserProfile);
router.get('/profile', verifyToken, getUserProfile);
router.put('/profile', verifyToken, updateUserProfile);
router.post('/favorites', verifyToken, toggleFavorite);
router.get('/favorites', verifyToken, getFavorites);

module.exports = router;
