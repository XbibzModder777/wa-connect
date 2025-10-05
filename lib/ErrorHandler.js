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

class ErrorHandler {
    constructor(options, logger) {
        this.options = options;
        this.logger = logger;
        this.errorCounts = new Map();
        this.lastErrors = new Map();
        this.recoveryStrategies = new Map();
    }

    async handleCriticalError(error, context) {
        const errorId = this.generateErrorId();
        const errorData = {
            id: errorId,
            context: context,
            error: error,
            timestamp: new Date().toISOString(),
            stack: error.stack
        };

        this.logger.error(`CRITICAL ERROR [${errorId}] in ${context}: ${error.message}`);
        
        this.trackError(error, context);
        await this.executeRecoveryStrategy(context, error);
        
        throw this.enhanceError(error, context, errorId);
    }

    async handlePairingError(error) {
        const context = 'pairing_process';
        const errorId = this.generateErrorId();
        
        this.logger.error(`PAIRING ERROR [${errorId}]: ${error.message}`);
        this.trackError(error, context);
        
        const enhancedError = this.enhanceError(error, context, errorId);
        
        if (this.shouldRetry(error)) {
            this.logger.debug(`Retrying pairing after error: ${error.message}`);
            return await this.retryOperation(() => {
                throw enhancedError;
            }, context);
        }
        
        throw enhancedError;
    }

    async handleVerificationError(error) {
        const context = 'verification_process';
        const errorId = this.generateErrorId();
        
        this.logger.error(`VERIFICATION ERROR [${errorId}]: ${error.message}`);
        this.trackError(error, context);
        
        throw this.enhanceError(error, context, errorId);
    }

    async handleMessageError(error) {
        const context = 'message_processing';
        const errorId = this.generateErrorId();
        
        this.logger.error(`MESSAGE ERROR [${errorId}]: ${error.message}`);
        this.trackError(error, context);
        
        if (this.isNetworkError(error)) {
            this.logger.debug('Network error detected, attempting recovery...');
            await this.executeRecoveryStrategy('network', error);
        }
        
        throw this.enhanceError(error, context, errorId);
    }

    async handleChatError(error) {
        const context = 'chat_operations';
        const errorId = this.generateErrorId();
        
        this.logger.error(`CHAT ERROR [${errorId}]: ${error.message}`);
        this.trackError(error, context);
        
        throw this.enhanceError(error, context, errorId);
    }

    trackError(error, context) {
        const errorKey = `${context}:${error.name}`;
        const count = this.errorCounts.get(errorKey) || 0;
        this.errorCounts.set(errorKey, count + 1);
        
        this.lastErrors.set(context, {
            error: error,
            timestamp: new Date().toISOString(),
            count: count + 1
        });
    }

    enhanceError(originalError, context, errorId) {
        const enhancedError = new Error(originalError.message);
        enhancedError.name = originalError.name || 'OperationError';
        enhancedError.stack = originalError.stack;
        enhancedError.context = context;
        enhancedError.errorId = errorId;
        enhancedError.timestamp = new Date().toISOString();
        enhancedError.isRecoverable = this.isRecoverableError(originalError);
        
        return enhancedError;
    }

    isRecoverableError(error) {
        const recoverableErrors = [
            'NetworkError',
            'TimeoutError',
            'TemporaryServiceError'
        ];
        
        return recoverableErrors.some(type => 
            error.name.includes(type) || 
            error.message.includes('timeout') ||
            error.message.includes('network')
        );
    }

    shouldRetry(error) {
        const maxRetries = this.options.maxRetries || 3;
        const errorKey = `retry:${error.message}`;
        const retryCount = this.errorCounts.get(errorKey) || 0;
        
        return retryCount < maxRetries && this.isRecoverableError(error);
    }

    isNetworkError(error) {
        return error.message.includes('network') ||
               error.message.includes('timeout') ||
               error.message.includes('ECONN') ||
               error.name.includes('Network');
    }

    async retryOperation(operation, context, maxRetries = 3) {
        let lastError;
        
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                this.logger.debug(`Retry attempt ${attempt}/${maxRetries} for ${context}`);
                return await operation();
            } catch (error) {
                lastError = error;
                this.logger.debug(`Retry attempt ${attempt} failed: ${error.message}`);
                
                if (attempt < maxRetries) {
                    await this.delay(Math.pow(2, attempt) * 1000);
                }
            }
        }
        
        throw this.enhanceError(lastError, `${context}_retry_exhausted`, this.generateErrorId());
    }

    async executeRecoveryStrategy(context, error) {
        const strategy = this.recoveryStrategies.get(context);
        
        if (strategy) {
            try {
                this.logger.debug(`Executing recovery strategy for: ${context}`);
                return await strategy(error);
            } catch (recoveryError) {
                this.logger.error(`Recovery strategy failed: ${recoveryError.message}`);
            }
        }
        
        return false;
    }

    registerRecoveryStrategy(context, strategy) {
        if (typeof strategy !== 'function') {
            throw new Error('Recovery strategy must be a function');
        }
        
        this.recoveryStrategies.set(context, strategy);
        this.logger.debug(`Recovery strategy registered for: ${context}`);
    }

    generateErrorId() {
        return `err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    getErrorStats() {
        const stats = {};
        
        for (const [errorKey, count] of this.errorCounts.entries()) {
            const [context, errorType] = errorKey.split(':');
            
            if (!stats[context]) {
                stats[context] = {};
            }
            
            stats[context][errorType] = count;
        }
        
        return stats;
    }

    resetErrorCounts() {
        this.errorCounts.clear();
        this.logger.debug('Error counts reset');
    }

    getLastError(context) {
        return this.lastErrors.get(context);
    }
}

module.exports = ErrorHandler;
