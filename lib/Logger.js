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

const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');

class Logger {
    constructor(logLevel = 'info') {
        this.logLevel = logLevel;
        this.levels = {
            error: 0,
            warn: 1,
            info: 2,
            debug: 3,
            system: 4
        };
        
        this.colors = {
            error: chalk.red,
            warn: chalk.yellow,
            info: chalk.green,
            debug: chalk.blue,
            message: chalk.cyan,
            security: chalk.magenta,
            system: chalk.white,
            timestamp: chalk.gray
        };

        this.logFile = path.join(process.cwd(), 'whatsapp-connect.log');
        this.initializeLogFile();
    }

    initializeLogFile() {
        try {
            const logDir = path.dirname(this.logFile);
            fs.ensureDirSync(logDir);
            
            const header = `\n=== WhatsApp Connect Bot Log - ${new Date().toISOString()} ===\n`;
            fs.appendFileSync(this.logFile, header);
        } catch (error) {
            console.error('Failed to initialize log file:', error);
        }
    }

    shouldLog(level) {
        return this.levels[level] <= this.levels[this.logLevel];
    }

    formatMessage(level, message) {
        const timestamp = new Date().toISOString();
        const levelUpper = level.toUpperCase();
        
        return `[${timestamp}] [${levelUpper}] ${message}`;
    }

    writeToConsole(level, formattedMessage) {
        const colorFn = this.colors[level] || this.colors.info;
        console.log(colorFn(formattedMessage));
    }

    writeToFile(formattedMessage) {
        try {
            fs.appendFileSync(this.logFile, formattedMessage + '\n');
        } catch (error) {
            console.error('Failed to write to log file:', error);
        }
    }

    log(level, message) {
        if (!this.shouldLog(level)) {
            return;
        }

        const formattedMessage = this.formatMessage(level, message);
        this.writeToConsole(level, formattedMessage);
        this.writeToFile(formattedMessage);
    }

    error(message) {
        this.log('error', message);
    }

    warn(message) {
        this.log('warn', message);
    }

    info(message) {
        this.log('info', message);
    }

    debug(message) {
        this.log('debug', message);
    }

    system(message) {
        this.log('system', message);
    }

    message(message) {
        const formattedMessage = this.formatMessage('message', message);
        const coloredMessage = this.colors.message(formattedMessage);
        console.log(coloredMessage);
        this.writeToFile(formattedMessage);
    }

    security(message) {
        const formattedMessage = this.formatMessage('security', message);
        const coloredMessage = this.colors.security(formattedMessage);
        console.log(coloredMessage);
        this.writeToFile(formattedMessage);
    }

    divider() {
        const divider = '='.repeat(80);
        const formattedDivider = this.formatMessage('system', divider);
        console.log(this.colors.system(formattedDivider));
        this.writeToFile(formattedDivider);
    }

    section(title) {
        this.divider();
        this.system(`SECTION: ${title}`);
        this.divider();
    }

    object(level, obj, title = '') {
        if (!this.shouldLog(level)) {
            return;
        }

        const timestamp = new Date().toISOString();
        const levelUpper = level.toUpperCase();
        const header = title ? ` ${title}` : '';
        
        console.log(this.colors[level](`[${timestamp}] [${levelUpper}]${header}:`));
        console.dir(obj, { depth: null, colors: true });
        
        try {
            const objString = JSON.stringify(obj, null, 2);
            this.writeToFile(`[${timestamp}] [${levelUpper}]${header}: ${objString}`);
        } catch {
            this.writeToFile(`[${timestamp}] [${levelUpper}]${header}: [Circular or non-serializable object]`);
        }
    }

    table(level, data, columns) {
        if (!this.shouldLog(level)) {
            return;
        }

        console.log(this.colors[level]('TABLE DATA:'));
        console.table(data, columns);
    }

    setLogLevel(level) {
        if (this.levels[level] !== undefined) {
            this.logLevel = level;
            this.system(`Log level changed to: ${level}`);
        } else {
            this.error(`Invalid log level: ${level}`);
        }
    }

    getLogStats() {
        try {
            if (fs.existsSync(this.logFile)) {
                const stats = fs.statSync(this.logFile);
                return {
                    fileSize: stats.size,
                    filePath: this.logFile,
                    logLevel: this.logLevel
                };
            }
        } catch (error) {
            this.error(`Failed to get log stats: ${error.message}`);
        }
        
        return null;
    }

    async rotateLog(maxSize = 10485760) {
        try {
            if (!fs.existsSync(this.logFile)) {
                return;
            }

            const stats = await fs.stat(this.logFile);
            if (stats.size > maxSize) {
                const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
                const newPath = `${this.logFile}.${timestamp}.bak`;
                
                await fs.move(this.logFile, newPath);
                this.initializeLogFile();
                
                this.system(`Log file rotated: ${newPath}`);
            }
        } catch (error) {
            this.error(`Log rotation failed: ${error.message}`);
        }
    }

    clear() {
        try {
            if (fs.existsSync(this.logFile)) {
                fs.removeSync(this.logFile);
                this.initializeLogFile();
                this.system('Log file cleared');
            }
        } catch (error) {
            this.error(`Failed to clear log file: ${error.message}`);
        }
    }
}

module.exports = Logger;
