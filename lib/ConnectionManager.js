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

const WebSocket = require('ws');
const EventEmitter = require('events');

class ConnectionManager extends EventEmitter {
    constructor(options, logger) {
        super();
        this.options = options;
        this.logger = logger;
        this.connections = new Map();
        this.heartbeatInterval = null;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = options.maxReconnectAttempts || 5;
    }

    async establishConnection(sessionId, connectionData) {
        try {
            this.logger.debug(`Establishing connection for session: ${sessionId}`);
            
            const connection = {
                id: sessionId,
                data: connectionData,
                status: 'connecting',
                createdAt: new Date().toISOString(),
                lastActivity: Date.now()
            };

            this.connections.set(sessionId, connection);
            
            await this.performConnectionHandshake(connection);
            
            connection.status = 'connected';
            this.connections.set(sessionId, connection);
            
            this.startHeartbeat();
            this.emit('connection_established', connection);
            
            this.logger.info(`Connection established for session: ${sessionId}`);
            return connection;
            
        } catch (error) {
            this.logger.error(`Connection establishment failed: ${error.message}`);
            throw error;
        }
    }

    async performConnectionHandshake(connection) {
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error('Connection handshake timeout'));
            }, 10000);

            setTimeout(() => {
                clearTimeout(timeout);
                resolve();
            }, 2000);
        });
    }

    startHeartbeat() {
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
        }

        this.heartbeatInterval = setInterval(() => {
            this.performHeartbeat();
        }, 30000);
    }

    performHeartbeat() {
        const now = Date.now();
        
        for (const [sessionId, connection] of this.connections.entries()) {
            if (connection.status === 'connected') {
                connection.lastActivity = now;
                this.connections.set(sessionId, connection);
                
                this.emit('heartbeat', {
                    sessionId,
                    timestamp: now
                });
            }
        }
        
        this.logger.debug('Heartbeat performed');
    }

    validateConnection(sessionId) {
        const connection = this.connections.get(sessionId);
        
        if (!connection) {
            return false;
        }

        const inactiveTime = Date.now() - connection.lastActivity;
        const maxInactiveTime = this.options.maxInactiveTime || 300000;

        if (inactiveTime > maxInactiveTime) {
            connection.status = 'inactive';
            this.connections.set(sessionId, connection);
            this.emit('connection_inactive', connection);
            return false;
        }

        return connection.status === 'connected';
    }

    async reconnect(sessionId) {
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            throw new Error('Maximum reconnection attempts reached');
        }

        const connection = this.connections.get(sessionId);
        if (!connection) {
            throw new Error('Connection not found');
        }

        try {
            this.logger.debug(`Attempting reconnect for session: ${sessionId}`);
            
            connection.status = 'reconnecting';
            this.connections.set(sessionId, connection);
            
            this.reconnectAttempts++;
            
            await this.performReconnection(connection);
            
            connection.status = 'connected';
            connection.lastActivity = Date.now();
            this.connections.set(sessionId, connection);
            
            this.reconnectAttempts = 0;
            this.emit('connection_reestablished', connection);
            
            this.logger.info(`Reconnection successful for session: ${sessionId}`);
            return true;
            
        } catch (error) {
            this.logger.error(`Reconnection failed for session ${sessionId}: ${error.message}`);
            connection.status = 'disconnected';
            this.connections.set(sessionId, connection);
            throw error;
        }
    }

    async performReconnection(connection) {
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error('Reconnection timeout'));
            }, 15000);

            setTimeout(() => {
                clearTimeout(timeout);
                resolve();
            }, 3000);
        });
    }

    terminateConnection(sessionId) {
        const connection = this.connections.get(sessionId);
        
        if (connection) {
            connection.status = 'terminated';
            connection.terminatedAt = new Date().toISOString();
            this.connections.set(sessionId, connection);
            
            this.emit('connection_terminated', connection);
            this.logger.info(`Connection terminated for session: ${sessionId}`);
        }
        
        this.connections.delete(sessionId);
        
        if (this.connections.size === 0 && this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = null;
        }
    }

    getConnectionStatus(sessionId) {
        const connection = this.connections.get(sessionId);
        
        if (!connection) {
            return 'not_found';
        }

        return {
            status: connection.status,
            createdAt: connection.createdAt,
            lastActivity: new Date(connection.lastActivity).toISOString(),
            inactive: Date.now() - connection.lastActivity > 60000
        };
    }

    getAllConnections() {
        const result = {};
        
        for (const [sessionId, connection] of this.connections.entries()) {
            result[sessionId] = this.getConnectionStatus(sessionId);
        }
        
        return result;
    }

    cleanupInactiveConnections() {
        const now = Date.now();
        const maxAge = this.options.maxConnectionAge || 3600000;
        
        for (const [sessionId, connection] of this.connections.entries()) {
            const connectionAge = now - new Date(connection.createdAt).getTime();
            
            if (connectionAge > maxAge) {
                this.terminateConnection(sessionId);
                this.logger.debug(`Cleaned up inactive connection: ${sessionId}`);
            }
        }
    }

    async gracefulShutdown() {
        this.logger.system('Initiating graceful shutdown of connection manager');
        
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = null;
        }
        
        for (const sessionId of this.connections.keys()) {
            this.terminateConnection(sessionId);
        }
        
        this.logger.system('Connection manager shutdown completed');
    }
}

module.exports = ConnectionManager;
