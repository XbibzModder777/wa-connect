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

class PairingSystem {
    constructor(options, logger) {
        this.options = options;
        this.logger = logger;
        this.activePairings = new Map();
        this.sessions = new Map();
        this.pairingTimeout = options.pairingTimeout || 300000; // 5 minutes
    }

    generatePairingCode() {
        const code = crypto.randomInt(10000000, 99999999).toString();
        this.logger.debug(`Generated pairing code: ${code}`);
        return code;
    }

    generateSessionId() {
        return crypto.randomBytes(16).toString('hex');
    }

    async startPairing(page, phoneNumber) {
        const sessionId = this.generateSessionId();
        const pairingCode = this.generatePairingCode();
        const expiresAt = Date.now() + this.pairingTimeout;

        const pairingData = {
            sessionId,
            pairingCode,
            phoneNumber,
            expiresAt,
            status: 'pending',
            page: page,
            createdAt: Date.now()
        };

        this.activePairings.set(sessionId, pairingData);

        this.logger.info(`Pairing session started: ${sessionId} for ${phoneNumber}`);

        try {
            await this.performWhatsAppPairing(page, phoneNumber, pairingCode);
            
            this.startPairingExpirationTimer(sessionId);
            
            return {
                sessionId,
                pairingCode,
                expiresAt: new Date(expiresAt).toISOString()
            };
        } catch (error) {
            this.activePairings.delete(sessionId);
            this.logger.error(`Pairing process failed: ${error.message}`);
            throw error;
        }
    }

    async performWhatsAppPairing(page, phoneNumber, pairingCode) {
        this.logger.debug('Starting WhatsApp pairing process...');

        try {
            await page.waitForSelector('body', { timeout: 10000 });
            
            const isLoggedIn = await this.checkIfLoggedIn(page);
            if (isLoggedIn) {
                await this.logoutExistingSession(page);
            }

            await this.initiateNewPairing(page, phoneNumber, pairingCode);
            
            this.logger.debug('WhatsApp pairing process initiated successfully');
        } catch (error) {
            this.logger.error(`WhatsApp pairing process failed: ${error.message}`);
            throw new Error(`Pairing process failed: ${error.message}`);
        }
    }

    async checkIfLoggedIn(page) {
        try {
            await page.waitForSelector('[data-testid="chat-list"]', { timeout: 5000 });
            return true;
        } catch {
            return false;
        }
    }

    async logoutExistingSession(page) {
        this.logger.debug('Logging out existing session...');
        
        try {
            await page.click('[data-testid="menu"]');
            await page.waitForTimeout(1000);
            await page.click('[data-testid="logout"]');
            await page.waitForTimeout(2000);
            await page.click('[data-testid="popup-controls-ok"]');
            await page.waitForTimeout(5000);
            
            this.logger.debug('Existing session logged out successfully');
        } catch (error) {
            this.logger.warn('Could not logout existing session, continuing...');
        }
    }

    async initiateNewPairing(page, phoneNumber, pairingCode) {
        this.logger.debug('Initiating new pairing sequence...');

        try {
            const phoneInputSelector = 'input[type="tel"]';
            await page.waitForSelector(phoneInputSelector, { timeout: 10000 });
            
            await page.click(phoneInputSelector);
            await page.keyboard.down('Control');
            await page.keyboard.press('A');
            await page.keyboard.up('Control');
            await page.keyboard.press('Backspace');
            
            await page.type(phoneInputSelector, phoneNumber, { delay: 100 });
            await page.waitForTimeout(2000);

            const nextButtonSelector = 'div[role="button"] >> text=/next|berikutnya/i';
            await page.click(nextButtonSelector);
            
            await this.handlePairingCodeInput(page, pairingCode);
            
        } catch (error) {
            this.logger.error(`Pairing initiation failed: ${error.message}`);
            throw error;
        }
    }

    async handlePairingCodeInput(page, pairingCode) {
        this.logger.debug('Waiting for pairing code input...');

        try {
            const codeInputSelector = 'input[type="text"][inputmode="numeric"]';
            await page.waitForSelector(codeInputSelector, { timeout: 30000 });

            for (let i = 0; i < pairingCode.length; i++) {
                await page.type(codeInputSelector, pairingCode[i], { delay: 200 });
                await page.waitForTimeout(100);
            }

            this.logger.debug('Pairing code input completed');
            
            await page.waitForTimeout(5000);
            
        } catch (error) {
            this.logger.error(`Pairing code input failed: ${error.message}`);
            throw error;
        }
    }

    async verifyPairing(sessionId, pairingCode) {
        const pairingData = this.activePairings.get(sessionId);
        
        if (!pairingData) {
            throw new Error('Invalid session ID or pairing session expired');
        }

        if (pairingData.status !== 'pending') {
            throw new Error('Pairing session already processed');
        }

        if (Date.now() > pairingData.expiresAt) {
            this.activePairings.delete(sessionId);
            throw new Error('Pairing code expired');
        }

        if (pairingData.pairingCode !== pairingCode) {
            throw new Error('Invalid pairing code');
        }

        try {
            const isVerified = await this.checkWhatsAppVerification(pairingData.page);
            
            if (isVerified) {
                pairingData.status = 'verified';
                pairingData.verifiedAt = Date.now();
                
                const sessionData = this.createSessionData(pairingData);
                this.sessions.set(sessionId, sessionData);
                this.activePairings.delete(sessionId);
                
                this.logger.info(`Pairing verified successfully for session: ${sessionId}`);
                
                return {
                    success: true,
                    sessionData: sessionData,
                    message: 'Pairing verified successfully'
                };
            } else {
                throw new Error('WhatsApp verification failed');
            }
        } catch (error) {
            this.logger.error(`Pairing verification failed: ${error.message}`);
            throw error;
        }
    }

    async checkWhatsAppVerification(page) {
        try {
            await page.waitForSelector('[data-testid="chat-list"]', { timeout: 30000 });
            this.logger.debug('WhatsApp verification confirmed');
            return true;
        } catch (error) {
            const errorElement = await page.$('div >> text=/error|invalid|gagal/i');
            if (errorElement) {
                throw new Error('WhatsApp rejected the pairing');
            }
            return false;
        }
    }

    createSessionData(pairingData) {
        return {
            sessionId: pairingData.sessionId,
            phoneNumber: pairingData.phoneNumber,
            pairedAt: new Date().toISOString(),
            userAgent: pairingData.page ? pairingData.page._client.send('Network.getUserAgent').then(r => r.userAgent) : 'unknown',
            metadata: {
                pairingMethod: '8-digit-code',
                securityLevel: 'high'
            }
        };
    }

    startPairingExpirationTimer(sessionId) {
        setTimeout(() => {
            const pairing = this.activePairings.get(sessionId);
            if (pairing && pairing.status === 'pending') {
                this.activePairings.delete(sessionId);
                this.logger.debug(`Pairing session expired: ${sessionId}`);
            }
        }, this.pairingTimeout);
    }

    getActivePairing(sessionId) {
        return this.activePairings.get(sessionId);
    }

    getSession(sessionId) {
        return this.sessions.get(sessionId);
    }

    invalidateSession(sessionId) {
        this.sessions.delete(sessionId);
        this.logger.debug(`Session invalidated: ${sessionId}`);
    }

    cleanupExpiredPairings() {
        const now = Date.now();
        for (const [sessionId, pairing] of this.activePairings.entries()) {
            if (now > pairing.expiresAt) {
                this.activePairings.delete(sessionId);
                this.logger.debug(`Cleaned up expired pairing: ${sessionId}`);
            }
        }
    }
}

module.exports = PairingSystem;
