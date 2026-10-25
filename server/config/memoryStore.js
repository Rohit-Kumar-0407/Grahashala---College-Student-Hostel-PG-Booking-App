/**
 * In-Memory Database Store for Probuy
 * Provides instant, zero-friction storage when a local MongoDB daemon is not running.
 */

class MemoryCollection {
  constructor(name) {
    this.name = name;
    this.data = [];
    this._idCounter = 1;
  }

  _generateId() {
    return (this._idCounter++).toString().padStart(24, '0');
  }

  async insertMany(docs) {
    const inserted = docs.map((doc) => {
      const item = { ...doc };
      if (!item._id) item._id = this._generateId();
      if (!item.createdAt) item.createdAt = new Date();
      if (!item.updatedAt) item.updatedAt = new Date();
      this.data.push(item);
      return item;
    });
    return inserted;
  }

  async create(doc) {
    const item = { ...doc };
    if (!item._id) item._id = this._generateId();
    if (!item.createdAt) item.createdAt = new Date();
    if (!item.updatedAt) item.updatedAt = new Date();
    this.data.push(item);
    return item;
  }

  async find(filter = {}) {
    let result = this.data.filter((item) => this._matches(item, filter));
    return result.map((i) => ({ ...i }));
  }

  async findOne(filter = {}) {
    const found = this.data.find((item) => this._matches(item, filter));
    return found ? { ...found } : null;
  }

  async findById(id) {
    const strId = id?.toString();
    const found = this.data.find((item) => item._id?.toString() === strId);
    return found ? { ...found } : null;
  }

  async findByIdAndUpdate(id, update, options = {}) {
    const strId = id?.toString();
    const index = this.data.findIndex((item) => item._id?.toString() === strId);
    if (index === -1) return null;

    let target = this.data[index];
    if (update.$inc) {
      for (const [k, v] of Object.entries(update.$inc)) {
        const parts = k.split('.');
        if (parts.length === 1) target[k] = (target[k] || 0) + v;
        else if (parts.length === 2) {
          if (!target[parts[0]]) target[parts[0]] = {};
          target[parts[0]][parts[1]] = (target[parts[0]][parts[1]] || 0) + v;
        }
      }
    }
    if (update.$set) {
      Object.assign(target, update.$set);
    } else {
      for (const [k, v] of Object.entries(update)) {
        if (!k.startsWith('$')) target[k] = v;
      }
    }
    target.updatedAt = new Date();
    this.data[index] = target;
    return { ...target };
  }

  async updateOne(filter, update) {
    const item = await this.findOne(filter);
    if (!item) return { matchedCount: 0, modifiedCount: 0 };
    await this.findByIdAndUpdate(item._id, update);
    return { matchedCount: 1, modifiedCount: 1 };
  }

  async deleteMany(filter = {}) {
    const countBefore = this.data.length;
    this.data = this.data.filter((item) => !this._matches(item, filter));
    return { deletedCount: countBefore - this.data.length };
  }

  async countDocuments(filter = {}) {
    const items = await this.find(filter);
    return items.length;
  }

  async distinct(field) {
    const set = new Set();
    for (const item of this.data) {
      if (item[field] !== undefined) set.add(item[field]);
    }
    return Array.from(set);
  }

  _matches(item, filter) {
    if (!filter || Object.keys(filter).length === 0) return true;
    for (const [key, condition] of Object.entries(filter)) {
      if (key === '$or') {
        const matchesOr = condition.some((cond) => this._matches(item, cond));
        if (!matchesOr) return false;
        continue;
      }

      // Handle nested keys like specs.ram or pricing.amazon.price
      const val = this._getNestedValue(item, key);

      if (condition instanceof RegExp) {
        if (typeof val !== 'string' || !condition.test(val)) return false;
      } else if (condition && typeof condition === 'object' && !Array.isArray(condition)) {
        if (condition.$regex) {
          const re = new RegExp(condition.$regex, condition.$options || 'i');
          if (typeof val !== 'string' || !re.test(val)) return false;
        }
        if (condition.$gte !== undefined && (val === undefined || val < condition.$gte)) return false;
        if (condition.$lte !== undefined && (val === undefined || val > condition.$lte)) return false;
        if (condition.$gt !== undefined && (val === undefined || val <= condition.$gt)) return false;
        if (condition.$lt !== undefined && (val === undefined || val >= condition.$lt)) return false;
        if (condition.$in && Array.isArray(condition.$in)) {
          if (!condition.$in.includes(val)) return false;
        }
      } else {
        if (val?.toString() !== condition?.toString()) return false;
      }
    }
    return true;
  }

  _getNestedValue(obj, path) {
    return path.split('.').reduce((prev, curr) => prev && prev[curr], obj);
  }
}

const memoryStore = {
  categories: new MemoryCollection('categories'),
  products: new MemoryCollection('products'),
  users: new MemoryCollection('users'),
  submissions: new MemoryCollection('submissions'),
  messages: new MemoryCollection('messages'),
  clickLogs: new MemoryCollection('clickLogs'),
  reset() {
    this.categories = new MemoryCollection('categories');
    this.products = new MemoryCollection('products');
    this.users = new MemoryCollection('users');
    this.submissions = new MemoryCollection('submissions');
    this.messages = new MemoryCollection('messages');
    this.clickLogs = new MemoryCollection('clickLogs');
    this.hydrateFromSeed();
  },

  hydrateFromSeed() {
    try {
      const fs = require('fs');
      const path = require('path');
      const seedFile = path.join(__dirname, '../seeds/seedData.json');
      if (fs.existsSync(seedFile)) {
        const raw = fs.readFileSync(seedFile, 'utf-8');
        const data = JSON.parse(raw);
        if (data.categories?.length && this.categories.data.length === 0) {
          this.categories.data = data.categories.map((c) => ({ ...c }));
        }
        if (data.products?.length && this.products.data.length === 0) {
          this.products.data = data.products.map((p) => ({ ...p }));
        }
        if (data.users?.length && this.users.data.length === 0) {
          this.users.data = data.users.map((u) => ({ ...u }));
        }
      }
    } catch (e) {
      // Ignore hydration errors
    }
  },
};

memoryStore.hydrateFromSeed();

module.exports = memoryStore;
