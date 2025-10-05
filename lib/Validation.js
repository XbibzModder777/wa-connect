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
class Validation {
    static validateOptions(options) {
        const defaults = {
            headless: true,
            logLevel: 'info',
            maxRetries: 3,
            pairingTimeout: 300000,
            maxInactiveTime: 300000,
            maxConnectionAge: 3600000,
            debug: false,
            userDataDir: './sessions'
        };

        const validated = { ...defaults, ...options };

        if (typeof validated.headless !== 'boolean') {
            throw new Error('headless must be a boolean');
        }

        if (!['error', 'warn', 'info', 'debug', 'system'].includes(validated.logLevel)) {
            throw new Error('Invalid log level');
        }

        if (!Number.isInteger(validated.maxRetries) || validated.maxRetries < 0) {
            throw new Error('maxRetries must be a non-negative integer');
        }

        if (!Number.isInteger(validated.pairingTimeout) || validated.pairingTimeout < 60000) {
            throw new Error('pairingTimeout must be at least 60000 ms');
        }

        return validated;
    }

    static validatePhoneNumber(phoneNumber) {
        if (typeof phoneNumber !== 'string') {
            throw new Error('Phone number must be a string');
        }

        const cleaned = phoneNumber.replace(/[\s\-\(\)]/g, '');
        
        if (!cleaned) {
            throw new Error('Phone number cannot be empty');
        }

        if (cleaned.length < 10 || cleaned.length > 20) {
            throw new Error('Phone number must be between 10 and 20 digits');
        }

        if (!/^\+?[\d]+$/.test(cleaned)) {
            throw new Error('Phone number can only contain digits and optional + prefix');
        }

        return true;
    }

    static validatePairingCode(pairingCode) {
        if (typeof pairingCode !== 'string') {
            throw new Error('Pairing code must be a string');
        }

        if (pairingCode.length !== 8) {
            throw new Error('Pairing code must be exactly 8 digits');
        }

        if (!/^\d{8}$/.test(pairingCode)) {
            throw new Error('Pairing code must contain only digits');
        }

        return true;
    }

    static validateSessionId(sessionId) {
        if (typeof sessionId !== 'string') {
            throw new Error('Session ID must be a string');
        }

        if (sessionId.length !== 32) {
            throw new Error('Session ID must be 32 characters long');
        }

        if (!/^[a-f0-9]{32}$/.test(sessionId)) {
            throw new Error('Session ID must be a valid hexadecimal string');
        }

        return true;
    }

    static validateMessageParams(to, message) {
        this.validatePhoneNumber(to);

        if (typeof message !== 'string') {
            throw new Error('Message must be a string');
        }

        if (!message.trim()) {
            throw new Error('Message cannot be empty');
        }

        if (message.length > 4096) {
            throw new Error('Message too long (max 4096 characters)');
        }

        return true;
    }

    static validateCallback(callback, type = 'function') {
        if (typeof callback !== 'function') {
            throw new Error(`Callback must be a ${type}`);
        }

        return true;
    }

    static validateNumber(value, name, min = null, max = null) {
        if (typeof value !== 'number' || !Number.isFinite(value)) {
            throw new Error(`${name} must be a finite number`);
        }

        if (min !== null && value < min) {
            throw new Error(`${name} must be at least ${min}`);
        }

        if (max !== null && value > max) {
            throw new Error(`${name} must be at most ${max}`);
        }

        return true;
    }

    static validateString(value, name, minLength = 1, maxLength = null) {
        if (typeof value !== 'string') {
            throw new Error(`${name} must be a string`);
        }

        if (value.length < minLength) {
            throw new Error(`${name} must be at least ${minLength} characters long`);
        }

        if (maxLength !== null && value.length > maxLength) {
            throw new Error(`${name} must be at most ${maxLength} characters long`);
        }

        return true;
    }

    static validateObject(obj, name, requiredProps = []) {
        if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
            throw new Error(`${name} must be a non-null object`);
        }

        for (const prop of requiredProps) {
            if (!(prop in obj)) {
                throw new Error(`${name} must have property: ${prop}`);
            }
        }

        return true;
    }

    static validateArray(arr, name, minLength = 0, maxLength = null) {
        if (!Array.isArray(arr)) {
            throw new Error(`${name} must be an array`);
        }

        if (arr.length < minLength) {
            throw new Error(`${name} must contain at least ${minLength} elements`);
        }

        if (maxLength !== null && arr.length > maxLength) {
            throw new Error(`${name} must contain at most ${maxLength} elements`);
        }

        return true;
    }

    static validateBoolean(value, name) {
        if (typeof value !== 'boolean') {
            throw new Error(`${name} must be a boolean`);
        }

        return true;
    }

    static validateEnum(value, name, allowedValues) {
        if (!allowedValues.includes(value)) {
            throw new Error(`${name} must be one of: ${allowedValues.join(', ')}`);
        }

        return true;
    }

    static sanitizeInput(input) {
        if (typeof input === 'string') {
            return input.replace(/[<>]/g, '').trim();
        }

        return input;
    }

    static validateFilepath(path, mustExist = false) {
        if (typeof path !== 'string') {
            throw new Error('File path must be a string');
        }

        if (!path.trim()) {
            throw new Error('File path cannot be empty');
        }

        if (mustExist && !require('fs').existsSync(path)) {
            throw new Error(`File does not exist: ${path}`);
        }

        return true;
    }

    static validateTimeout(timeout) {
        return this.validateNumber(timeout, 'Timeout', 1000, 300000);
    }

    static validateRetryConfig(config) {
        if (config) {
            this.validateObject(config, 'Retry config');
            
            if (config.maxAttempts !== undefined) {
                this.validateNumber(config.maxAttempts, 'maxAttempts', 1, 10);
            }
            
            if (config.delay !== undefined) {
                this.validateNumber(config.delay, 'delay', 0, 60000);
            }
            
            if (config.backoff !== undefined) {
                this.validateBoolean(config.backoff, 'backoff');
            }
        }

        return true;
    }
}

module.exports = Validation;
