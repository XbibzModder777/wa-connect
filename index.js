const Core = require('./lib/Core');
const Logger = require('./lib/Logger');
const Validation = require('./lib/Validation');

class WhatsAppConnect {
    constructor(options = {}) {
        this.options = Validation.validateOptions(options);
        this.logger = new Logger(this.options.logLevel);
        this.core = new Core(this.options, this.logger);
        this.isInitialized = false;
        this.sessionData = null;
    }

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
    async initialize() {
        try {
            this.logger.system('Initializing WhatsApp Connect Bot...');
            
            await this.core.initialize();
            this.isInitialized = true;
            
            this.logger.system('WhatsApp Connect Bot initialized successfully');
            return { success: true, message: 'System initialized' };
        } catch (error) {
            this.logger.error(`Initialization failed: ${error.message}`);
            throw error;
        }
    }

    async startPairing(phoneNumber) {
        Validation.validatePhoneNumber(phoneNumber);
        
        if (!this.isInitialized) {
            throw new Error('System not initialized. Call initialize() first.');
        }

        try {
            this.logger.info(`Starting pairing process for: ${phoneNumber}`);
            const pairingResult = await this.core.startPairingProcess(phoneNumber);
            
            return {
                success: true,
                pairingCode: pairingResult.pairingCode,
                expiresAt: pairingResult.expiresAt,
                sessionId: pairingResult.sessionId
            };
        } catch (error) {
            this.logger.error(`Pairing failed: ${error.message}`);
            throw error;
        }
    }

    async verifyPairing(sessionId, pairingCode) {
        Validation.validatePairingCode(pairingCode);
        Validation.validateSessionId(sessionId);

        try {
            this.logger.info(`Verifying pairing code: ${pairingCode} for session: ${sessionId}`);
            const verificationResult = await this.core.verifyPairingCode(sessionId, pairingCode);
            
            if (verificationResult.success) {
                this.sessionData = verificationResult.sessionData;
                this.logger.system('Pairing verification successful');
            }
            
            return verificationResult;
        } catch (error) {
            this.logger.error(`Pairing verification failed: ${error.message}`);
            throw error;
        }
    }

    async sendMessage(to, message, options = {}) {
        Validation.validateMessageParams(to, message);
        
        if (!this.sessionData) {
            throw new Error('No active session. Complete pairing first.');
        }

        try {
            this.logger.info(`Sending message to: ${to}`);
            const result = await this.core.sendMessage(to, message, options);
            this.logger.system(`Message sent successfully to: ${to}`);
            return result;
        } catch (error) {
            this.logger.error(`Message sending failed: ${error.message}`);
            throw error;
        }
    }

    async getChatList() {
        if (!this.sessionData) {
            throw new Error('No active session. Complete pairing first.');
        }

        try {
            this.logger.debug('Fetching chat list');
            return await this.core.getChatList();
        } catch (error) {
            this.logger.error(`Failed to get chat list: ${error.message}`);
            throw error;
        }
    }

    async onMessage(callback) {
        if (typeof callback !== 'function') {
            throw new Error('Callback must be a function');
        }

        this.core.setMessageHandler(callback);
        this.logger.debug('Message handler registered');
    }

    async onEvent(event, callback) {
        if (typeof callback !== 'function') {
            throw new Error('Callback must be a function');
        }

        this.core.setEventHandler(event, callback);
        this.logger.debug(`Event handler registered for: ${event}`);
    }

    async destroy() {
        try {
            this.logger.system('Destroying WhatsApp Connect Bot...');
            await this.core.destroy();
            this.isInitialized = false;
            this.sessionData = null;
            this.logger.system('WhatsApp Connect Bot destroyed successfully');
        } catch (error) {
            this.logger.error(`Destruction failed: ${error.message}`);
            throw error;
        }
    }

    getStatus() {
        return {
            initialized: this.isInitialized,
            paired: !!this.sessionData,
            sessionId: this.sessionData?.sessionId,
            connectionStatus: this.core.getConnectionStatus()
        };
    }

    getSessionInfo() {
        return this.sessionData;
    }
}

module.exports = WhatsAppConnect;
