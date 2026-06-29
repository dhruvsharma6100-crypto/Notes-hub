const { db } = require('../config/firebase');

const addDocument = async (collection, data, docId = null) => {
  if (docId) {
    await db.collection(collection).doc(docId).set(data);
    return { id: docId, ...data };
  } else {
    const docRef = await db.collection(collection).add(data);
    return { id: docRef.id, ...data };
  }
};

const getDocument = async (collection, docId) => {
  const doc = await db.collection(collection).doc(docId).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
};

const updateDocument = async (collection, docId, data) => {
  await db.collection(collection).doc(docId).update(data);
  return { id: docId, ...data };
};

const deleteDocument = async (collection, docId) => {
  await db.collection(collection).doc(docId).delete();
  return true;
};

const queryDocuments = async (collection, conditions = [], orderByField = null, orderDirection = 'desc', limitCount = null) => {
  let query = db.collection(collection);
  
  conditions.forEach(cond => {
    query = query.where(cond.field, cond.operator, cond.value);
  });

  if (orderByField) {
    query = query.orderBy(orderByField, orderDirection);
  }
  
  if (limitCount) {
    query = query.limit(limitCount);
  }

  const snapshot = await query.get();
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

module.exports = {
  addDocument,
  getDocument,
  updateDocument,
  deleteDocument,
  queryDocuments,
};
