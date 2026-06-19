import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_FILE = path.join(__dirname, '../data/db.json');

// Ensure data folder exists
const dataDir = path.dirname(DB_FILE);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initial DB structure
const initialDb = {
  users: [],
  chats: [],
  messages: [],
  groups: [],
  calls: [],
  notifications: [],
  aiinsights: [],
  tasks: [],
  notes: [],
  polls: []
};

// Thread-safe read/write helper
class JsonDatabase {
  constructor() {
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const data = fs.readFileSync(DB_FILE, 'utf8');
        this.data = { ...initialDb, ...JSON.parse(data) };
      } else {
        this.data = { ...initialDb };
        this.save();
      }
    } catch (err) {
      console.error('Error reading local JSON database, resetting:', err);
      this.data = { ...initialDb };
    }
  }

  save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (err) {
      console.error('Error writing to local JSON database:', err);
    }
  }

  // Generic query matcher matching basic Mongo operators: $in, $all
  match(item, query) {
    if (!query) return true;
    return Object.entries(query).every(([key, val]) => {
      const itemVal = item[key];
      
      // If querying ID
      if (key === '_id' && itemVal !== val) {
        return false;
      }

      if (val && typeof val === 'object') {
        if ('$in' in val) {
          return Array.isArray(val.$in) && val.$in.includes(itemVal);
        }
        if ('$all' in val) {
          if (!Array.isArray(itemVal)) return false;
          return Array.isArray(val.$all) && val.$all.every(v => itemVal.includes(v));
        }
      }

      if (Array.isArray(itemVal)) {
        return itemVal.includes(val);
      }

      return itemVal === val;
    });
  }

  // Model class constructor
  createModel(collectionName) {
    const db = this;
    return {
      name: collectionName,

      async find(query = {}) {
        db.load();
        const results = db.data[collectionName].filter(item => db.match(item, query));
        return results;
      },

      async findOne(query = {}) {
        db.load();
        const item = db.data[collectionName].find(item => db.match(item, query));
        return item || null;
      },

      async findById(id) {
        db.load();
        const item = db.data[collectionName].find(item => item._id === id);
        return item || null;
      },

      async create(docData) {
        db.load();
        const newDoc = {
          _id: uuidv4(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          ...docData
        };
        db.data[collectionName].push(newDoc);
        db.save();
        return newDoc;
      },

      async findByIdAndUpdate(id, update, options = { new: true }) {
        db.load();
        const index = db.data[collectionName].findIndex(item => item._id === id);
        if (index === -1) return null;

        const current = db.data[collectionName][index];
        const updated = {
          ...current,
          ...(update.$set || update),
          updatedAt: new Date().toISOString()
        };

        db.data[collectionName][index] = updated;
        db.save();
        return updated;
      },

      async updateOne(query, update) {
        db.load();
        const index = db.data[collectionName].findIndex(item => db.match(item, query));
        if (index === -1) return { nModified: 0 };

        const current = db.data[collectionName][index];
        const updated = {
          ...current,
          ...(update.$set || update),
          updatedAt: new Date().toISOString()
        };

        db.data[collectionName][index] = updated;
        db.save();
        return { nModified: 1 };
      },

      async deleteOne(query) {
        db.load();
        const index = db.data[collectionName].findIndex(item => db.match(item, query));
        if (index === -1) return { deletedCount: 0 };

        db.data[collectionName].splice(index, 1);
        db.save();
        return { deletedCount: 1 };
      },

      async deleteMany(query) {
        db.load();
        const initialLength = db.data[collectionName].length;
        db.data[collectionName] = db.data[collectionName].filter(item => !db.match(item, query));
        db.save();
        return { deletedCount: initialLength - db.data[collectionName].length };
      }
    };
  }
}

export const localDb = new JsonDatabase();
