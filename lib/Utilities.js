/*
                —————————————————————————————————————
                — Library Created By Xbibz Official —
                —————————————————————————————————————
                • TikTok: tiktok.com/@xbibzofficiall
                • YouTube: youtube.com/@XbibzOfficial
                • Telegram: t.me/XbibzOfficial
                • Github: github.com/XbibzOfficial777
                • npmJS: www.npmjs.com/~xbibzbackup
                —————————————————————————————————————
                Donate? : 
                Ko-Fi : ko-fi.com/XbibzOfficial
                Saweria : https://saweria.co/XbibzOfficial
                —————————————————————————————————————
                ============== THANK YOU ============
                
                
*/
const crypto = require('crypto');
const fs = require('fs-extra');
const path = require('path');

class Utilities {
    constructor(options, logger) {
        this.options = options;
        this.logger = logger;
    }

    generateUserAgent() {
        const userAgents = [
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/119.0',
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15'
        ];

        return userAgents[Math.floor(Math.random() * userAgents.length)];
    }

    generateUniqueId() {
        return crypto.randomBytes(16).toString('hex');
    }

    generateFilename(prefix = 'file', extension = 'txt') {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        return `${prefix}_${timestamp}.${extension}`;
    }

    async ensureDirectory(dirPath) {
        try {
            await fs.ensureDir(dirPath);
            return true;
        } catch (error) {
            this.logger.error(`Failed to create directory ${dirPath}: ${error.message}`);
            return false;
        }
    }

    async readJSONFile(filePath) {
        try {
            if (await fs.pathExists(filePath)) {
                const data = await fs.readJson(filePath);
                return data;
            }
            return null;
        } catch (error) {
            this.logger.error(`Failed to read JSON file ${filePath}: ${error.message}`);
            return null;
        }
    }

    async writeJSONFile(filePath, data) {
        try {
            await fs.ensureDir(path.dirname(filePath));
            await fs.writeJson(filePath, data, { spaces: 2 });
            return true;
        } catch (error) {
            this.logger.error(`Failed to write JSON file ${filePath}: ${error.message}`);
            return false;
        }
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    randomDelay(min, max) {
        const delay = Math.floor(Math.random() * (max - min + 1)) + min;
        return this.delay(delay);
    }

    formatPhoneNumber(phoneNumber) {
        let cleaned = phoneNumber.replace(/\D/g, '');
        
        if (cleaned.startsWith('0')) {
            cleaned = '62' + cleaned.substring(1);
        } else if (!cleaned.startsWith('+') && !cleaned.startsWith('62')) {
            cleaned = '62' + cleaned;
        }
        
        return cleaned;
    }

    validateEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    truncateText(text, maxLength = 100) {
        if (text.length <= maxLength) {
            return text;
        }
        return text.substring(0, maxLength - 3) + '...';
    }

    capitalizeFirst(str) {
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    }

    sanitizeFilename(filename) {
        return filename.replace(/[^a-z0-9.-]/gi, '_').toLowerCase();
    }

    getFileSize(filePath) {
        try {
            const stats = fs.statSync(filePath);
            return stats.size;
        } catch (error) {
            return 0;
        }
    }

    formatFileSize(bytes) {
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        if (bytes === 0) return '0 Bytes';
        const i = Math.floor(Math.log(bytes) / Math.log(1024));
        return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
    }

    getCurrentTimestamp() {
        return new Date().toISOString();
    }

    formatDate(date, format = 'iso') {
        const d = new Date(date);
        
        switch (format) {
            case 'iso':
                return d.toISOString();
            case 'human':
                return d.toLocaleString();
            case 'date':
                return d.toLocaleDateString();
            case 'time':
                return d.toLocaleTimeString();
            default:
                return d.toISOString();
        }
    }

    deepClone(obj) {
        if (obj === null || typeof obj !== 'object') {
            return obj;
        }

        if (obj instanceof Date) {
            return new Date(obj.getTime());
        }

        if (obj instanceof Array) {
            return obj.reduce((arr, item, i) => {
                arr[i] = this.deepClone(item);
                return arr;
            }, []);
        }

        if (obj instanceof Object) {
            return Object.keys(obj).reduce((newObj, key) => {
                newObj[key] = this.deepClone(obj[key]);
                return newObj;
            }, {});
        }
    }

    mergeObjects(target, source) {
        const result = this.deepClone(target);
        
        for (const key in source) {
            if (source.hasOwnProperty(key)) {
                if (this.isObject(source[key]) && this.isObject(result[key])) {
                    result[key] = this.mergeObjects(result[key], source[key]);
                } else {
                    result[key] = this.deepClone(source[key]);
                }
            }
        }
        
        return result;
    }

    isObject(item) {
        return item && typeof item === 'object' && !Array.isArray(item);
    }

    isEmpty(value) {
        if (value === null || value === undefined) {
            return true;
        }

        if (typeof value === 'string') {
            return value.trim().length === 0;
        }

        if (Array.isArray(value)) {
            return value.length === 0;
        }

        if (typeof value === 'object') {
            return Object.keys(value).length === 0;
        }

        return false;
    }

    generateRandomString(length = 8) {
        return crypto.randomBytes(Math.ceil(length / 2))
            .toString('hex')
            .slice(0, length);
    }

    hashString(str, algorithm = 'sha256') {
        return crypto.createHash(algorithm).update(str).digest('hex');
    }

    encryptText(text, password) {
        const cipher = crypto.createCipher('aes-256-gcm', password);
        let encrypted = cipher.update(text, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        return encrypted;
    }

    decryptText(encryptedText, password) {
        try {
            const decipher = crypto.createDecipher('aes-256-gcm', password);
            let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
            decrypted += decipher.final('utf8');
            return decrypted;
        } catch (error) {
            throw new Error('Decryption failed');
        }
    }

    validateURL(url) {
        try {
            new URL(url);
            return true;
        } catch {
            return false;
        }
    }

    getOSInfo() {
        return {
            platform: process.platform,
            arch: process.arch,
            nodeVersion: process.version,
            versions: process.versions
        };
    }

    getMemoryUsage() {
        const usage = process.memoryUsage();
        return {
            rss: this.formatFileSize(usage.rss),
            heapTotal: this.formatFileSize(usage.heapTotal),
            heapUsed: this.formatFileSize(usage.heapUsed),
            external: this.formatFileSize(usage.external)
        };
    }

    async measurePerformance(fn, ...args) {
        const start = process.hrtime.bigint();
        const result = await fn(...args);
        const end = process.hrtime.bigint();
        
        const duration = Number(end - start) / 1000000;
        
        return {
            result,
            duration: duration.toFixed(2) + 'ms'
        };
    }

    createQueue() {
        const queue = [];
        let processing = false;

        const processQueue = async () => {
            if (processing || queue.length === 0) {
                return;
            }

            processing = true;
            const item = queue.shift();

            try {
                await item.fn();
            } catch (error) {
                this.logger.error(`Queue item failed: ${error.message}`);
            } finally {
                processing = false;
                processQueue();
            }
        };

        return {
            add: (fn) => {
                queue.push({ fn });
                processQueue();
            },
            clear: () => {
                queue.length = 0;
            },
            size: () => queue.length
        };
    }
}

module.exports = Utilities;
