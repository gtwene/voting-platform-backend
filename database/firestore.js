// ============================================
// database/firestore.js
// Firestore Client for Firebase
// ============================================

const admin = require('firebase-admin');
const config = require('../config/env');

class FirestoreService {
  constructor() {
    this.db = null;
    this.isInitialized = false;
  }

  initialize() {
    if (this.isInitialized) {
      return;
    }

    try {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: config.firebase.projectId,
          privateKey: config.firebase.privateKey,
          clientEmail: config.firebase.clientEmail,
        }),
        databaseURL: config.firebase.databaseURL,
      });

      this.db = admin.firestore();
      this.isInitialized = true;
      console.log('✅ Firebase Firestore connected');
    } catch (error) {
      console.error('❌ Failed to initialize Firebase:', error.message);
      process.exit(1);
    }
  }

  getDb() {
    if (!this.isInitialized) {
      this.initialize();
    }
    return this.db;
  }

  // Collection helper
  collection(name) {
    return this.getDb().collection(name);
  }

  // Get single document
  async getDocument(collectionName, id) {
    try {
      const doc = await this.collection(collectionName).doc(id).get();
      if (!doc.exists) {
        return null;
      }
      return { id: doc.id, ...doc.data() };
    } catch (error) {
      throw new Error(`Error getting document: ${error.message}`);
    }
  }

  // Add document
  async addDocument(collectionName, data) {
    try {
      const docRef = await this.collection(collectionName).add({
        ...data,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      return { id: docRef.id, ...data };
    } catch (error) {
      throw new Error(`Error adding document: ${error.message}`);
    }
  }

  // Update document
  async updateDocument(collectionName, id, data) {
    try {
      await this.collection(collectionName).doc(id).update({
        ...data,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      return this.getDocument(collectionName, id);
    } catch (error) {
      throw new Error(`Error updating document: ${error.message}`);
    }
  }

  // Delete document
  async deleteDocument(collectionName, id) {
    try {
      await this.collection(collectionName).doc(id).delete();
    } catch (error) {
      throw new Error(`Error deleting document: ${error.message}`);
    }
  }

  // Query documents with filters
  async queryDocuments(collectionName, filters = {}) {
    try {
      let query = this.collection(collectionName);

      // Apply filters
      Object.keys(filters).forEach((key) => {
        if (filters[key] !== undefined && filters[key] !== null) {
          query = query.where(key, '==', filters[key]);
        }
      });

      const snapshot = await query.get();
      return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      throw new Error(`Error querying documents: ${error.message}`);
    }
  }

  // Query with custom where clause
  async queryWhere(collectionName, field, operator, value) {
    try {
      const snapshot = await this.collection(collectionName)
        .where(field, operator, value)
        .get();
      return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      throw new Error(`Error querying where: ${error.message}`);
    }
  }

  // Get all documents in collection
  async getAllDocuments(collectionName) {
    try {
      const snapshot = await this.collection(collectionName).get();
      return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      throw new Error(`Error getting all documents: ${error.message}`);
    }
  }

  // Batch operations
  batch() {
    return this.getDb().batch();
  }

  // Transaction
  async runTransaction(updateFunction) {
    return this.getDb().runTransaction(updateFunction);
  }

  // Health check
  async healthCheck() {
    try {
      await this.collection('_health').limit(1).get();
      return { status: 'healthy', database: 'firebase' };
    } catch (error) {
      return { status: 'unhealthy', database: 'firebase', error: error.message };
    }
  }

  // Disconnect (for graceful shutdown)
  async disconnect() {
    if (this.isInitialized) {
      await admin.app().delete();
      console.log('🔌 Firebase disconnected');
    }
  }
}

module.exports = new FirestoreService();