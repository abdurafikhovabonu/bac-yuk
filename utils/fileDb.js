const fs = require('fs');
const path = require('path');

class FileDb {
  constructor(filename) {
    this.path = path.join(__dirname, '..', 'data', filename);
    this.ensureFile();
  }

  ensureFile() {
    if (!fs.existsSync(this.path)) {
      fs.writeFileSync(this.path, JSON.stringify([], null, 2));
    }
  }

  read() {
    const data = fs.readFileSync(this.path, 'utf8');
    return JSON.parse(data);
  }

  write(data) {
    fs.writeFileSync(this.path, JSON.stringify(data, null, 2));
  }

  findAll() {
    return this.read();
  }

  findById(id) {
    const items = this.read();
    return items.find(item => item.id === parseInt(id));
  }

  findOne(predicate) {
    const items = this.read();
    return items.find(predicate);
  }

  create(item) {
    const items = this.read();
    const newId = items.length > 0 ? Math.max(...items.map(i => i.id)) + 1 : 1;
    const newItem = { ...item, id: newId, createdAt: new Date().toISOString() };
    items.push(newItem);
    this.write(items);
    return newItem;
  }

  update(id, updates) {
    const items = this.read();
    const index = items.findIndex(item => item.id === parseInt(id));
    if (index === -1) return null;
    items[index] = { ...items[index], ...updates, updatedAt: new Date().toISOString() };
    this.write(items);
    return items[index];
  }

  delete(id) {
    const items = this.read();
    const filtered = items.filter(item => item.id !== parseInt(id));
    this.write(filtered);
    return true;
  }

  filter(predicate) {
    const items = this.read();
    return items.filter(predicate);
  }
}

module.exports = FileDb;