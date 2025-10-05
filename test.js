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
const WhatsAppConnect = require('./index');

async function testLibrary() {
    console.log('=== Testing WhatsApp Connect Bot Library ===\n');
    
    const bot = new WhatsAppConnect({
        headless: true,
        logLevel: 'debug',
        maxRetries: 3
    });

    try {
        console.log('1. Initializing bot...');
        await bot.initialize();
        console.log('✓ Bot initialized successfully\n');

        console.log('2. Testing pairing system...');
        const phoneNumber = '+1234567890'; // Replace with actual number
        const pairingResult = await bot.startPairing(phoneNumber);
        
        console.log('✓ Pairing process started');
        console.log(`  Pairing Code: ${pairingResult.pairingCode}`);
        console.log(`  Session ID: ${pairingResult.sessionId}`);
        console.log(`  Expires: ${pairingResult.expiresAt}\n`);

        console.log('3. Simulating pairing verification...');
        // In real usage, you would wait for user to input the code
        console.log('⚠️  Please complete pairing in the browser window\n');
        
        // For testing, we'll simulate waiting
        await new Promise(resolve => setTimeout(resolve, 30000));

        console.log('4. Checking bot status...');
        const status = bot.getStatus();
        console.log('Bot Status:', status);
        
        if (status.paired) {
            console.log('✓ Bot is successfully paired!\n');
            
            console.log('5. Testing message sending...');
            await bot.sendMessage('+1234567890', 'Hello from WhatsApp Connect Bot!');
            console.log('✓ Test message sent\n');
            
            console.log('6. Setting up message listener...');
            bot.onMessage((message) => {
                console.log('📨 Received message:', message);
            });
            console.log('✓ Message listener activated\n');
            
            console.log('7. Testing chat list retrieval...');
            const chats = await bot.getChatList();
            console.log(`✓ Retrieved ${chats.length} chats\n`);
        }

        console.log('8. Testing event system...');
        bot.onEvent('connection_established', (data) => {
            console.log('✓ Connection established event received');
        });
        
        console.log('9. Final status check...');
        const finalStatus = bot.getStatus();
        console.log('Final Status:', finalStatus);

    } catch (error) {
        console.error('✗ Test failed:', error.message);
        console.error('Error details:', error);
    } finally {
        console.log('\n10. Cleaning up...');
        await bot.destroy();
        console.log('✓ Bot destroyed successfully');
    }
}

// Run the test
testLibrary().catch(console.error);
