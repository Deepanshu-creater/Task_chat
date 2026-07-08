const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/task_chat';
const DATA_DIR = path.join(__dirname, 'data');

let isMongo = false;
let db = {};

// Mongoose Schemas (used if MongoDB is available)
const UserSchema = new mongoose.Schema({
  username: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  avatarColor: { type: String, default: '#6B4CFF' }
}, { timestamps: true });

const MessageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true }
}, { timestamps: true });

let MongooseUser;
let MongooseMessage;

// Fallback JSON DB Implementation
class JsonModel {
  constructor(filename) {
    this.filePath = path.join(DATA_DIR, filename);
    this.init();
  }

  init() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(this.filePath)) {
      fs.writeFileSync(this.filePath, JSON.stringify([], null, 2));
    }
  }

  read() {
    try {
      const data = fs.readFileSync(this.filePath, 'utf8');
      return JSON.parse(data);
    } catch (e) {
      return [];
    }
  }

  write(data) {
    fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2));
  }

  async findOne(query) {
    const items = this.read();
    return items.find(item => this._matches(item, query)) || null;
  }

  async findById(id) {
    if (!id) return null;
    const items = this.read();
    return items.find(item => item._id === id.toString()) || null;
  }

  async find(query = {}) {
    let items = this.read();
    if (Object.keys(query).length === 0) return items;
    return items.filter(item => this._matches(item, query));
  }

  async create(doc) {
    const items = this.read();
    const newDoc = {
      _id: crypto.randomBytes(12).toString('hex'),
      ...doc,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    items.push(newDoc);
    this.write(items);
    return newDoc;
  }

  _matches(item, query) {
    for (let key in query) {
      const queryVal = query[key];
      
      // Support $or
      if (key === '$or' && Array.isArray(queryVal)) {
        const matchesOr = queryVal.some(subQuery => this._matches(item, subQuery));
        if (!matchesOr) return false;
        continue;
      }
      
      // Support regex search
      if (queryVal && queryVal instanceof RegExp) {
        if (!queryVal.test(item[key])) return false;
        continue;
      }
      
      // Support $regex object query
      if (queryVal && typeof queryVal === 'object' && !Array.isArray(queryVal)) {
        if (queryVal.$regex) {
          const opt = queryVal.$options || '';
          const re = new RegExp(queryVal.$regex, opt);
          if (!re.test(item[key])) return false;
          continue;
        }
      }

      // Exact match or stringified comparison for IDs
      if (item[key] !== queryVal) {
        if (item[key] && queryVal && (item[key].toString() === queryVal.toString())) {
          continue;
        }
        return false;
      }
    }
    return true;
  }
}

const JsonUser = new JsonModel('users.json');
const JsonMessage = new JsonModel('messages.json');

async function connectDB() {
  try {
    console.log('[Database] Connecting to MongoDB...');
    // We set a 3-second timeout for fast local fallback
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 3000
    });
    console.log('[Database] Connected to MongoDB successfully.');
    isMongo = true;
    MongooseUser = mongoose.model('User', UserSchema);
    MongooseMessage = mongoose.model('Message', MessageSchema);
  } catch (err) {
    console.warn(`[Database] MongoDB connection failed: ${err.message}`);
    console.warn('[Database] Falling back to local JSON database storage.');
    isMongo = false;
  }
}

db = {
  isMongo: () => isMongo,
  connect: connectDB,
  User: {
    findOne: async (query) => {
      if (isMongo) return MongooseUser.findOne(query);
      return JsonUser.findOne(query);
    },
    findById: async (id) => {
      if (isMongo) return MongooseUser.findById(id);
      return JsonUser.findById(id);
    },
    find: async (query = {}) => {
      if (isMongo) return MongooseUser.find(query);
      return JsonUser.find(query);
    },
    create: async (doc) => {
      if (isMongo) return MongooseUser.create(doc);
      return JsonUser.create(doc);
    }
  },
  Message: {
    find: async (query = {}) => {
      if (isMongo) {
        // Find messages and populate the sender and recipient
        return MongooseMessage.find(query).sort({ createdAt: 1 });
      }
      const msgs = await JsonMessage.find(query);
      return msgs.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    },
    create: async (doc) => {
      if (isMongo) return MongooseMessage.create(doc);
      return JsonMessage.create(doc);
    }
  }
};

module.exports = db;
