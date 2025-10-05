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


const puppeteer = require('puppeteer-extra');
const stealthPlugin = require('puppeteer-extra-plugin-stealth')();
const PairingSystem = require('./PairingSystem');
const MessageHandler = require('./MessageHandler');
const ConnectionManager = require('./ConnectionManager');
const SecurityLayer = require('./SecurityLayer');
const ErrorHandler = require('./ErrorHandler');
const Utilities = require('./Utilities');

puppeteer.use(stealthPlugin);

class Core {
    constructor(options, logger) {
        this.options = options;
        this.logger = logger;
        this.browser = null;
        this.page = null;
        this.isConnected = false;
        
        this.pairingSystem = new PairingSystem(options, logger);
        this.messageHandler = new MessageHandler(options, logger);
        this.connectionManager = new ConnectionManager(options, logger);
        this.securityLayer = new SecurityLayer(options, logger);
        this.errorHandler = new ErrorHandler(options, logger);
        this.utilities = new Utilities(options, logger);

        this.messageCallbacks = new Set();
        this.eventCallbacks = new Map();
        this.sessionData = null;
    }

    async initialize() {
        try {
            this.logger.debug('Initializing core components...');
            
            await this.initializeBrowser();
            await this.initializePage();
            await this.initializeEventHandlers();
            
            this.logger.debug('Core components initialized successfully');
        } catch (error) {
            await this.errorHandler.handleCriticalError(error, 'Core initialization');
            throw error;
        }
    }

    async initializeBrowser() {
        const browserOptions = {
            headless: this.options.headless !== false,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-accelerated-2d-canvas',
                '--no-first-run',
                '--no-zygote',
                '--disable-gpu',
                '--disable-web-security',
                '--disable-features=site-per-process',
                '--disable-background-timer-throttling',
                '--disable-backgrounding-occluded-windows',
                '--disable-renderer-backgrounding',
                '--window-size=1920,1080'
            ],
            ignoreHTTPSErrors: true,
            userDataDir: this.options.userDataDir || './sessions'
        };

        this.browser = await puppeteer.launch(browserOptions);
        this.logger.debug('Browser initialized successfully');
    }

    async initializePage() {
        this.page = await this.browser.newPage();
        
        await this.page.setUserAgent(this.utilities.generateUserAgent());
        await this.page.setViewport({ width: 1920, height: 1080 });
        
        this.securityLayer.applyPageSecurity(this.page);
        this.logger.debug('Page initialized successfully');
    }

    async initializeEventHandlers() {
        this.page.on('load', () => {
            this.logger.debug('Page loaded');
            this.triggerEvent('page_loaded');
        });

        this.page.on('console', msg => {
            if (this.options.debug) {
                this.logger.debug(`Browser Console: ${msg.text()}`);
            }
        });

        this.page.on('error', error => {
            this.logger.error(`Page error: ${error.message}`);
            this.triggerEvent('page_error', error);
        });

        this.logger.debug('Event handlers initialized');
    }

    async startPairingProcess(phoneNumber) {
        try {
            await this.navigateToWhatsApp();
            return await this.pairingSystem.startPairing(this.page, phoneNumber);
        } catch (error) {
            await this.errorHandler.handlePairingError(error);
            throw error;
        }
    }

    async navigateToWhatsApp() {
        this.logger.debug('Navigating to WhatsApp Web...');
        await this.page.goto('https://web.whatsapp.com', {
            waitUntil: 'networkidle2',
            timeout: 60000
        });
        
        await this.page.waitForTimeout(5000);
        this.logger.debug('WhatsApp Web navigation completed');
    }

    async verifyPairingCode(sessionId, pairingCode) {
        try {
            const result = await this.pairingSystem.verifyPairing(sessionId, pairingCode);
            
            if (result.success) {
                this.sessionData = result.sessionData;
                this.isConnected = true;
                await this.startMessageListening();
            }
            
            return result;
        } catch (error) {
            await this.errorHandler.handleVerificationError(error);
            throw error;
        }
    }

    async startMessageListening() {
        this.messageHandler.startListening(this.page, (message) => {
            this.messageCallbacks.forEach(callback => {
                try {
                    callback(message);
                } catch (error) {
                    this.logger.error(`Message callback error: ${error.message}`);
                }
            });
        });
        
        this.logger.debug('Message listening started');
    }

    async sendMessage(to, message, options = {}) {
        if (!this.isConnected) {
            throw new Error('Not connected to WhatsApp');
        }

        try {
            return await this.messageHandler.sendMessage(this.page, to, message, options);
        } catch (error) {
            await this.errorHandler.handleMessageError(error);
            throw error;
        }
    }

    async getChatList() {
        if (!this.isConnected) {
            throw new Error('Not connected to WhatsApp');
        }

        try {
            return await this.messageHandler.getChatList(this.page);
        } catch (error) {
            await this.errorHandler.handleChatError(error);
            throw error;
        }
    }

    setMessageHandler(callback) {
        this.messageCallbacks.add(callback);
    }

    setEventHandler(event, callback) {
        if (!this.eventCallbacks.has(event)) {
            this.eventCallbacks.set(event, new Set());
        }
        this.eventCallbacks.get(event).add(callback);
    }

    triggerEvent(event, data = null) {
        if (this.eventCallbacks.has(event)) {
            this.eventCallbacks.get(event).forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    this.logger.error(`Event callback error for ${event}: ${error.message}`);
                }
            });
        }
    }

    getConnectionStatus() {
        return {
            connected: this.isConnected,
            browser: !!this.browser,
            page: !!this.page,
            session: !!this.sessionData
        };
    }

    async destroy() {
        this.logger.debug('Destroying core...');
        
        this.messageCallbacks.clear();
        this.eventCallbacks.clear();
        
        if (this.page && !this.page.isClosed()) {
            await this.page.close().catch(() => {});
        }
        
        if (this.browser) {
            await this.browser.close().catch(() => {});
        }
        
        this.isConnected = false;
        this.sessionData = null;
        
        this.logger.debug('Core destroyed successfully');
    }
}

module.exports = Core;
