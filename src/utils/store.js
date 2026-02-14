const fs = require('fs');
const path = require('path');
const { app } = require('electron');

class SimpleStore {
    constructor() {
        const userDataPath = app.getPath('userData');
        this.filePath = path.join(userDataPath, 'ip-manager-data.json');
        this.data = {};
        this._load();
    }

    _load() {
        try {
            if (fs.existsSync(this.filePath)) {
                const raw = fs.readFileSync(this.filePath, 'utf8');
                this.data = JSON.parse(raw);
            }
        } catch (e) {
            console.error('Failed to load store:', e);
            this.data = {};
        }
    }

    _save() {
        try {
            const dir = path.dirname(this.filePath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf8');
        } catch (e) {
            console.error('Failed to save store:', e);
        }
    }

    get(key, defaultValue) {
        return this.data[key] !== undefined ? this.data[key] : defaultValue;
    }

    set(key, value) {
        this.data[key] = value;
        this._save();
    }

    delete(key) {
        delete this.data[key];
        this._save();
    }
}

module.exports = SimpleStore;
