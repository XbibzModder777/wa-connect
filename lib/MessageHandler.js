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

const ErrorHandler = require('./ErrorHandler');

class MessageHandler {
    constructor(options, logger) {
        this.options = options;
        this.logger = logger;
        this.errorHandler = new ErrorHandler(options, logger);
        this.isListening = false;
        this.messageQueue = [];
        this.processingQueue = false;
    }

    startListening(page, callback) {
        if (this.isListening) {
            this.logger.warn('Message listening already started');
            return;
        }

        this.isListening = true;
        this.setupMessageListeners(page, callback);
        this.logger.system('Message listening activated');
    }

    setupMessageListeners(page, callback) {
        page.exposeFunction('onNewMessage', (message) => {
            this.logger.message(`Received message from ${message.from}: ${message.body}`);
            callback(message);
        });

        page.evaluate(() => {
            const originalSend = XMLHttpRequest.prototype.send;
            const originalFetch = window.fetch;

            function monitorMessages() {
                const messageElements = document.querySelectorAll('[data-testid="msg-container"]');
                
                messageElements.forEach(element => {
                    if (!element.hasAttribute('data-processed')) {
                        const messageText = element.querySelector('[data-testid="message-text"]');
                        const senderElement = element.closest('[data-testid="msg-container"]');
                        
                        if (messageText && senderElement) {
                            const message = {
                                from: senderElement.getAttribute('data-id') || 'unknown',
                                body: messageText.innerText,
                                timestamp: new Date().toISOString(),
                                type: 'received'
                            };
                            
                            window.onNewMessage(message);
                            element.setAttribute('data-processed', 'true');
                        }
                    }
                });
            }

            setInterval(monitorMessages, 1000);

            XMLHttpRequest.prototype.send = function(...args) {
                console.log('XHR intercepted:', this);
                return originalSend.apply(this, args);
            };

            window.fetch = function(...args) {
                console.log('Fetch intercepted:', args);
                return originalFetch.apply(this, args);
            };
        }).catch(error => {
            this.logger.error(`Message listener setup failed: ${error.message}`);
        });
    }

    async sendMessage(page, to, message, options = {}) {
        try {
            this.logger.debug(`Preparing to send message to: ${to}`);
            
            await this.ensureChatIsOpen(page, to);
            await this.typeMessage(page, message, options);
            await this.sendMessageFromInput(page);
            
            const messageData = {
                to: to,
                message: message,
                timestamp: new Date().toISOString(),
                status: 'sent',
                messageId: this.generateMessageId()
            };

            this.logger.message(`Message sent to ${to}: ${message}`);
            return messageData;
            
        } catch (error) {
            await this.errorHandler.handleMessageError(error);
            throw error;
        }
    }

    async ensureChatIsOpen(page, to) {
        try {
            const searchSelector = 'div[data-testid="chat-list-search"]';
            await page.waitForSelector(searchSelector, { timeout: 10000 });
            await page.click(searchSelector);
            
            await page.keyboard.down('Control');
            await page.keyboard.press('A');
            await page.keyboard.up('Control');
            await page.keyboard.press('Backspace');
            
            await page.type(searchSelector, to, { delay: 100 });
            await page.waitForTimeout(2000);

            const contactSelector = `span[title="${to}"]`;
            await page.waitForSelector(contactSelector, { timeout: 10000 });
            await page.click(contactSelector);
            
            await page.waitForTimeout(3000);
            this.logger.debug(`Chat opened for: ${to}`);
            
        } catch (error) {
            this.logger.error(`Failed to open chat for ${to}: ${error.message}`);
            throw new Error(`Contact ${to} not found or chat cannot be opened`);
        }
    }

    async typeMessage(page, message, options) {
        const inputSelector = 'div[data-testid="conversation-compose-box-input"][contenteditable="true"]';
        
        await page.waitForSelector(inputSelector, { timeout: 10000 });
        await page.click(inputSelector);
        
        await page.keyboard.down('Control');
        await page.keyboard.press('A');
        await page.keyboard.up('Control');
        await page.keyboard.press('Backspace');
        
        if (options.delay) {
            for (let char of message) {
                await page.type(inputSelector, char, { delay: options.delay });
            }
        } else {
            await page.type(inputSelector, message, { delay: 50 });
        }
        
        await page.waitForTimeout(1000);
        this.logger.debug('Message typed successfully');
    }

    async sendMessageFromInput(page) {
        const sendButtonSelector = 'button[data-testid="compose-btn-send"]';
        
        await page.waitForSelector(sendButtonSelector, { timeout: 10000 });
        await page.click(sendButtonSelector);
        
        await page.waitForTimeout(2000);
        this.logger.debug('Message sent via send button');
    }

    async getChatList(page) {
        try {
            this.logger.debug('Fetching chat list...');
            
            return await page.evaluate(() => {
                const chats = [];
                const chatElements = document.querySelectorAll('[data-testid="cell-frame-container"]');
                
                chatElements.forEach(chatElement => {
                    try {
                        const titleElement = chatElement.querySelector('[data-testid="cell-frame-title"]');
                        const lastMessageElement = chatElement.querySelector('[data-testid="last-msg-status"]');
                        const timeElement = chatElement.querySelector('[data-testid="cell-frame-secondary"]');
                        
                        if (titleElement) {
                            chats.push({
                                name: titleElement.innerText,
                                lastMessage: lastMessageElement ? lastMessageElement.innerText : '',
                                timestamp: timeElement ? timeElement.innerText : '',
                                unread: chatElement.querySelector('[data-testid="icon-unread-count"]') !== null
                            });
                        }
                    } catch (error) {
                        console.error('Error parsing chat element:', error);
                    }
                });
                
                return chats;
            });
            
        } catch (error) {
            this.logger.error(`Failed to get chat list: ${error.message}`);
            throw error;
        }
    }

    generateMessageId() {
        return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    stopListening() {
        this.isListening = false;
        this.logger.system('Message listening stopped');
    }

    async processMessageQueue() {
        if (this.processingQueue || this.messageQueue.length === 0) {
            return;
        }

        this.processingQueue = true;
        
        while (this.messageQueue.length > 0) {
            const messageTask = this.messageQueue.shift();
            try {
                await this.sendMessage(messageTask.page, messageTask.to, messageTask.message, messageTask.options);
                messageTask.resolve();
            } catch (error) {
                messageTask.reject(error);
            }
        }
        
        this.processingQueue = false;
    }

    queueMessage(page, to, message, options = {}) {
        return new Promise((resolve, reject) => {
            this.messageQueue.push({
                page,
                to,
                message,
                options,
                resolve,
                reject
            });
            
            this.processMessageQueue();
        });
    }
}

module.exports = MessageHandler;
