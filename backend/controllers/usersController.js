const { addDocument, getDocument, updateDocument, queryDocuments } = require('../services/firestoreService');

const createUserProfile = async (req, res, next) => {
  try {
    // req.user comes from authMiddleware
    const uid = req.user.uid;
    const { name, age, phone, email, profilePhoto } = req.body;

    const userData = {
      uid,
      name,
      age: parseInt(age),
      phone,
      email,
      profilePhoto: profilePhoto || '',
      createdDate: new Date().toISOString(),
      updatedDate: new Date().toISOString(),
    };

    await addDocument('users', userData, uid);
    res.status(201).json({ success: true, message: 'User profile created successfully', data: userData });
  } catch (error) {
    next(error);
  }
};

const getUserProfile = async (req, res, next) => {
  try {
    const uid = req.user.uid;
    const user = await getDocument('users', uid);
    
    if (user) {
      res.status(200).json({ success: true, data: user });
    } else {
      const fallbackData = {
        uid,
        name: req.user.name || (req.user.email ? req.user.email.split('@')[0] : 'User'),
        email: req.user.email || '',
        age: 18,
        phone: '',
        profilePhoto: '',
        createdDate: new Date().toISOString(),
        updatedDate: new Date().toISOString(),
        favorites: []
      };
      await addDocument('users', fallbackData, uid);
      res.status(200).json({ success: true, data: fallbackData });
    }
  } catch (error) {
    next(error);
  }
};

const updateUserProfile = async (req, res, next) => {
  try {
    const uid = req.user.uid;
    const { name, university, major, gradYear } = req.body;
    
    const userDoc = await getDocument('users', uid);
    if (!userDoc) return res.status(404).json({ success: false, message: 'User not found' });
    
    await updateDocument('users', uid, { name, university, major, gradYear });
    res.status(200).json({ success: true, message: 'Profile updated successfully' });
  } catch (error) {
    next(error);
  }
};

const toggleFavorite = async (req, res, next) => {
  try {
    const uid = req.user.uid;
    const { noteId } = req.body;
    
    const userDoc = await getDocument('users', uid);
    if (!userDoc) return res.status(404).json({ success: false, message: 'User not found' });
    
    let favorites = userDoc.favorites || [];
    let isFavorite = false;
    
    if (favorites.includes(noteId)) {
      // Remove
      favorites = favorites.filter(id => id !== noteId);
    } else {
      // Add
      favorites.push(noteId);
      isFavorite = true;
    }
    
    await updateDocument('users', uid, { favorites });
    res.status(200).json({ success: true, isFavorite, message: isFavorite ? 'Added to favorites' : 'Removed from favorites' });
  } catch (error) {
    next(error);
  }
};

const getFavorites = async (req, res, next) => {
  try {
    const uid = req.user.uid;
    const userDoc = await getDocument('users', uid);
    if (!userDoc) return res.status(404).json({ success: false, message: 'User not found' });
    
    const favoritesIds = userDoc.favorites || [];
    const favoritedNotes = [];
    
    for (const noteId of favoritesIds) {
      const note = await getDocument('notes', noteId);
      if (note) favoritedNotes.push(note);
    }
    
    res.status(200).json({ success: true, data: favoritedNotes });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createUserProfile,
  getUserProfile,
  updateUserProfile,
  toggleFavorite,
  getFavorites,
};
