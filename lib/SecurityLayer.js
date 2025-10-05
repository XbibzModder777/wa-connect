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

class SecurityLayer {
    constructor(options, logger) {
        this.options = options;
        this.logger = logger;
        this.encryptionKey = options.encryptionKey || this.generateEncryptionKey();
        this.securityTokens = new Map();
        this.rateLimiters = new Map();
    }

    generateEncryptionKey() {
        return crypto.randomBytes(32).toString('hex');
    }

    applyPageSecurity(page) {
        this.injectSecurityScripts(page);
        this.overrideSensitiveMethods(page);
        this.monitorSecurityEvents(page);
    }

    injectSecurityScripts(page) {
        page.evaluateOnNewDocument(() => {
            Object.defineProperty(navigator, 'webdriver', {
                get: () => false,
            });

            Object.defineProperty(navigator, 'plugins', {
                get: () => [1, 2, 3, 4, 5],
            });

            Object.defineProperty(navigator, 'languages', {
                get: () => ['en-US', 'en'],
            });

            const originalQuery = window.navigator.permissions.query;
            window.navigator.permissions.query = (parameters) => (
                parameters.name === 'notifications' ?
                    Promise.resolve({ state: Notification.permission }) :
                    originalQuery(parameters)
            );

            window.chrome = {
                runtime: {},
            };
        }).catch(error => {
            this.logger.error(`Security script injection failed: ${error.message}`);
        });
    }

    overrideSensitiveMethods(page) {
        page.evaluateOnNewDocument(() => {
            const originalSend = XMLHttpRequest.prototype.send;
            XMLHttpRequest.prototype.send = function(...args) {
                const url = this._url || '';
                if (url.includes('whatsapp.com')) {
                    this.setRequestHeader('X-Secure-Request', 'true');
                }
                return originalSend.apply(this, args);
            };
        });
    }

    monitorSecurityEvents(page) {
        page.on('console', message => {
            if (message.type() === 'warning' || message.text().includes('security')) {
                this.logger.security(`Browser Security: ${message.text()}`);
            }
        });

        page.on('request', request => {
            if (this.isSuspiciousRequest(request)) {
                this.logger.security(`Suspicious request detected: ${request.url()}`);
            }
        });
    }

    isSuspiciousRequest(request) {
        const suspiciousPatterns = [
            /webdriver/i,
            /automation/i,
            /headless/i,
            /puppeteer/i
        ];

        const url = request.url();
        const headers = request.headers();

        return suspiciousPatterns.some(pattern => 
            pattern.test(url) || 
            pattern.test(headers['user-agent']) ||
            pattern.test(headers['accept'])
        );
    }

    generateSecurityToken(sessionId, data) {
        const tokenData = {
            sessionId,
            timestamp: Date.now(),
            data: data,
            nonce: crypto.randomBytes(16).toString('hex')
        };

        const token = this.encryptToken(tokenData);
        this.securityTokens.set(sessionId, {
            token,
            createdAt: Date.now(),
            expiresAt: Date.now() + 3600000
        });

        return token;
    }

    encryptToken(tokenData) {
        const cipher = crypto.createCipher('aes-256-gcm', this.encryptionKey);
        let encrypted = cipher.update(JSON.stringify(tokenData), 'utf8', 'hex');
        encrypted += cipher.final('hex');
        return encrypted;
    }

    decryptToken(encryptedToken) {
        try {
            const decipher = crypto.createDecipher('aes-256-gcm', this.encryptionKey);
            let decrypted = decipher.update(encryptedToken, 'hex', 'utf8');
            decrypted += decipher.final('utf8');
            return JSON.parse(decrypted);
        } catch (error) {
            throw new Error('Invalid security token');
        }
    }

    validateSecurityToken(sessionId, token) {
        const storedToken = this.securityTokens.get(sessionId);
        
        if (!storedToken || storedToken.token !== token) {
            throw new Error('Invalid security token');
        }

        if (Date.now() > storedToken.expiresAt) {
            this.securityTokens.delete(sessionId);
            throw new Error('Security token expired');
        }

        return true;
    }

    checkRateLimit(sessionId, action, maxAttempts = 5, windowMs = 60000) {
        const key = `${sessionId}:${action}`;
        const now = Date.now();
        
        if (!this.rateLimiters.has(key)) {
            this.rateLimiters.set(key, []);
        }

        const attempts = this.rateLimiters.get(key);
        const recentAttempts = attempts.filter(timestamp => now - timestamp < windowMs);
        
        if (recentAttempts.length >= maxAttempts) {
            this.logger.security(`Rate limit exceeded for ${action} on session ${sessionId}`);
            throw new Error(`Rate limit exceeded for ${action}. Try again later.`);
        }

        recentAttempts.push(now);
        this.rateLimiters.set(key, recentAttempts);
        return true;
    }

    sanitizeInput(input) {
        if (typeof input !== 'string') {
            return input;
        }

        const dangerousPatterns = [
            /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
            /javascript:/gi,
            /on\w+\s*=/gi,
            /expression\s*\(/gi
        ];

        let sanitized = input;
        dangerousPatterns.forEach(pattern => {
            sanitized = sanitized.replace(pattern, '');
        });

        return sanitized.trim();
    }

    validatePhoneNumber(phoneNumber) {
        const phoneRegex = /^\+?[\d\s\-\(\)]{10,}$/;
        
        if (!phoneRegex.test(phoneNumber)) {
            throw new Error('Invalid phone number format');
        }

        if (phoneNumber.length < 10 || phoneNumber.length > 20) {
            throw new Error('Phone number length invalid');
        }

        return true;
    }

    generateSessionHash(sessionData) {
        const dataString = JSON.stringify(sessionData) + this.encryptionKey;
        return crypto.createHash('sha256').update(dataString).digest('hex');
    }

    cleanupExpiredTokens() {
        const now = Date.now();
        
        for (const [sessionId, tokenData] of this.securityTokens.entries()) {
            if (now > tokenData.expiresAt) {
                this.securityTokens.delete(sessionId);
            }
        }

        for (const [key, attempts] of this.rateLimiters.entries()) {
            const recentAttempts = attempts.filter(timestamp => now - timestamp < 60000);
            if (recentAttempts.length === 0) {
                this.rateLimiters.delete(key);
            } else {
                this.rateLimiters.set(key, recentAttempts);
            }
        }
    }

    getSecurityReport() {
        return {
            activeTokens: this.securityTokens.size,
            activeRateLimiters: this.rateLimiters.size,
            encryptionKeySet: !!this.encryptionKey
        };
    }
}

module.exports = SecurityLayer;
