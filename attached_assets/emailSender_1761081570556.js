const nodemailer = require('nodemailer');
const fs = require('fs');
const readline = require('readline-sync');

class EmailSender {
    constructor() {
        this.config = this.loadConfig();
        this.smtpAccounts = [];
        this.emailList = [];
        this.currentSubject = '';
        this.currentSenderName = '';
        this.emailContent = '';
        this.usageFile = 'smtp-usage.json';
        this.smtpUsage = this.loadSmtpUsage();
        this.currentAccountIndex = 0;
        this.stats = {
            totalSent: 0,
            successful: 0,
            failed: 0,
            retries: 0
        };
    }

    loadConfig() {
        try {
            const configData = fs.readFileSync('config.json', 'utf8');
            return JSON.parse(configData);
        } catch (error) {
            console.log('❌ config.json not found or invalid.');
            console.log('📝 Please create config.json with your SMTP accounts.');
            process.exit(1);
        }
    }

    loadSmtpUsage() {
        try {
            if (fs.existsSync(this.usageFile)) {
                return JSON.parse(fs.readFileSync(this.usageFile, 'utf8'));
            }
        } catch (error) {
            console.log('⚠️  Starting fresh usage tracking.');
        }
        
        const usage = {};
        const now = new Date();
        const today = now.toISOString().split('T')[0];
        const currentHour = now.getHours();
        
        this.config.smtpAccounts.forEach(account => {
            usage[account.auth.user] = {
                daily: { date: today, count: 0 },
                hourly: { hour: currentHour, count: 0 },
                totalSent: 0
            };
        });
        
        return usage;
    }

    saveSmtpUsage() {
        try {
            fs.writeFileSync(this.usageFile, JSON.stringify(this.smtpUsage, null, 2));
        } catch (error) {
            console.log('⚠️  Could not save usage data.');
        }
    }

    async initialize() {
        console.log('📧 Gmail Bulk Email Sender - Multi-Account System\n');
        console.log('='.repeat(60));
        console.log('⚡ Speed: 1.0s delay | 600 emails/hour | 5 accounts');
        console.log('='.repeat(60));
        
        await this.initializeSmtpAccounts();
        await this.getUserInput();
        await this.loadEmailContent();
        await this.loadEmailList();
        await this.sendEmails();
    }

    async initializeSmtpAccounts() {
        console.log('\n🔐 Initializing SMTP Accounts...\n');
        
        for (let i = 0; i < this.config.smtpAccounts.length; i++) {
            const account = this.config.smtpAccounts[i];
            
            if (!this.smtpUsage[account.auth.user]) {
                const now = new Date();
                const today = now.toISOString().split('T')[0];
                const currentHour = now.getHours();
                
                this.smtpUsage[account.auth.user] = {
                    daily: { date: today, count: 0 },
                    hourly: { hour: currentHour, count: 0 },
                    totalSent: 0
                };
            }

            try {
                console.log(`   Testing ${account.name}...`);
                
                const transporter = nodemailer.createTransport({
                    host: account.host,
                    port: account.port,
                    secure: account.secure,
                    auth: {
                        user: account.auth.user,
                        pass: account.auth.pass
                    },
                    tls: {
                        rejectUnauthorized: false
                    }
                });

                await transporter.verify();
                
                this.smtpAccounts.push({
                    ...account,
                    transporter: transporter,
                    index: i
                });
                
                console.log(`✅ ${account.name} - READY`);
                
            } catch (error) {
                console.log(`❌ ${account.name} - FAILED: ${error.message}`);
                console.log(`   💡 Check: 2FA enabled? Correct app password?`);
            }
        }

        if (this.smtpAccounts.length === 0) {
            console.log('\n🚨 TROUBLESHOOTING:');
            console.log('1. ✅ Enable 2-Factor Authentication in Google Account');
            console.log('2. ✅ Generate NEW App Password: Google Account → Security → App passwords');
            console.log('3. ✅ Use correct Gmail address and NEW App Password');
            console.log('4. ✅ Ensure account is not locked or restricted');
            process.exit(1);
        }

        console.log(`\n✅ ${this.smtpAccounts.length} SMTP accounts ready to use`);
    }

    async getUserInput() {
        console.log('\n📝 Email Configuration:');
        
        const defaultSender = this.config.defaults.senderName;
        this.currentSenderName = readline.question(`📛 Sender Name [${defaultSender}]: `) || defaultSender;

        const defaultSubject = this.config.defaults.subject;
        this.currentSubject = readline.question(`📋 Subject [${defaultSubject}]: `) || defaultSubject;

        console.log('');
    }

    async loadEmailContent() {
        try {
            if (fs.existsSync('index.html')) {
                this.emailContent = fs.readFileSync('index.html', 'utf8');
                console.log('✅ Email template loaded from index.html');
            } else {
                console.log('❌ index.html not found. Using default template.');
                this.emailContent = this.createDefaultTemplate();
            }
        } catch (error) {
            console.log('❌ Error loading email template.');
            this.emailContent = this.createDefaultTemplate();
        }
    }

    createDefaultTemplate() {
        return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 30px; text-align: center; border-radius: 8px; margin-bottom: 20px; }
        .content { padding: 20px; }
        .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; border-top: 1px solid #eee; margin-top: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Welcome to Dropweb! 🚀</h1>
        </div>
        <div class="content">
            <h2>Hello Valued Customer,</h2>
            <p>Thank you for your interest in our services. This is a test email from our new multi-account system.</p>
            <p><strong>Subject:</strong> ${this.currentSubject}</p>
            <p>If you received this email, everything is working perfectly with our high-speed delivery system!</p>
            <p>We're sending at optimized speeds while maintaining account safety and deliverability.</p>
        </div>
        <div class="footer">
            <p>&copy; 2024 ${this.currentSenderName}. All rights reserved.</p>
            <p>High-Speed Multi-Account System | 600 emails/hour capacity</p>
        </div>
    </div>
</body>
</html>
        `;
    }

    async loadEmailList() {
        try {
            if (fs.existsSync('emailList.txt')) {
                const data = fs.readFileSync('emailList.txt', 'utf8');
                this.emailList = data.split('\n')
                    .map(email => email.trim())
                    .filter(email => email && this.isValidEmail(email));
                
                console.log(`✅ Loaded ${this.emailList.length} valid email addresses`);
                
                if (this.emailList.length === 0) {
                    console.log('❌ No valid emails in emailList.txt');
                    process.exit(1);
                }
            } else {
                console.log('❌ emailList.txt not found. Creating sample file.');
                this.createSampleEmailList();
                console.log('📧 Please add emails to emailList.txt and run again.');
                process.exit(1);
            }
        } catch (error) {
            console.log('❌ Error loading email list.');
            process.exit(1);
        }
    }

    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    createSampleEmailList() {
        const sampleEmails = [
            'test1@example.com',
            'test2@example.com',
            'test3@example.com',
            'test4@example.com',
            'test5@example.com'
        ].join('\n');
        fs.writeFileSync('emailList.txt', sampleEmails);
    }

    getNextAvailableAccount() {
        const now = new Date();
        const today = now.toISOString().split('T')[0];
        const currentHour = now.getHours();

        for (let i = 0; i < this.smtpAccounts.length; i++) {
            const accountIndex = (this.currentAccountIndex + i) % this.smtpAccounts.length;
            const account = this.smtpAccounts[accountIndex];
            const usage = this.smtpUsage[account.auth.user];

            if (usage.daily.date !== today) {
                usage.daily = { date: today, count: 0 };
            }

            if (usage.hourly.hour !== currentHour) {
                usage.hourly = { hour: currentHour, count: 0 };
            }

            if (usage.daily.count < account.dailyLimit && 
                usage.hourly.count < account.hourlyLimit) {
                this.currentAccountIndex = accountIndex;
                return account;
            }
        }

        return null;
    }

    updateAccountUsage(account, success = true) {
        const usage = this.smtpUsage[account.auth.user];
        
        if (success) {
            usage.daily.count++;
            usage.hourly.count++;
            usage.totalSent++;
        }
        
        this.saveSmtpUsage();
    }

    async sendEmails() {
        console.log('\n🚀 Ready to send emails:');
        console.log(`📛 Sender: ${this.currentSenderName}`);
        console.log(`📋 Subject: ${this.currentSubject}`);
        console.log(`📧 Recipients: ${this.emailList.length} emails`);
        console.log(`🔐 SMTP Accounts: ${this.smtpAccounts.length} ready`);
        console.log(`⚡ Speed: ${this.config.sending.delayBetweenEmails}ms delay`);
        
        this.displayAccountStatus();

        const confirm = readline.question('\n⚠️  Start sending? (y/n): ').toLowerCase();
        
        if (confirm !== 'y' && confirm !== 'yes') {
            console.log('❌ Cancelled.');
            return;
        }

        console.log('\n📤 Starting HIGH-SPEED email sending...\n');
        console.log('⚡ Expected speed: ~600 emails per hour');
        console.log('⏱️  Estimated time for 2,500 emails: ~3.5 hours\n');

        const startTime = new Date();
        const batchSize = this.config.sending.emailsPerBatch;
        const batchDelay = this.config.sending.batchDelay;

        for (let i = 0; i < this.emailList.length; i++) {
            const email = this.emailList[i];
            this.stats.totalSent++;

            const account = this.getNextAvailableAccount();
            
            if (!account) {
                console.log('❌ All accounts reached their limits!');
                break;
            }

            try {
                await this.sendSingleEmail(email, account);
                this.stats.successful++;
                this.updateAccountUsage(account, true);
                
                console.log(`✅ [${i + 1}/${this.emailList.length}] ${account.name} → ${email}`);

            } catch (error) {
                this.stats.failed++;
                this.updateAccountUsage(account, false);
                
                console.log(`❌ [${i + 1}/${this.emailList.length}] ${account.name} → ${email}`);
                console.log(`   Error: ${error.message}`);
                
                // Retry logic
                if (this.config.sending.maxRetries > 0) {
                    await this.retryEmail(email, account);
                }
            }

            // Progress tracking
            if ((i + 1) % 10 === 0) {
                const elapsed = Math.floor((new Date() - startTime) / 1000 / 60);
                const rate = Math.floor((i + 1) / (elapsed / 60));
                console.log(`   📊 Progress: ${i + 1}/${this.emailList.length} | ${elapsed}min elapsed | ~${rate} emails/hour`);
            }

            if ((i + 1) % batchSize === 0 && i < this.emailList.length - 1) {
                console.log(`\n⏳ Sent ${batchSize} emails. Waiting ${batchDelay/1000} seconds...\n`);
                await this.delay(batchDelay);
                this.displayAccountStatus();
            } else {
                await this.delay(this.config.sending.delayBetweenEmails);
            }
        }

        const endTime = new Date();
        const totalMinutes = Math.floor((endTime - startTime) / 1000 / 60);
        this.displayFinalSummary(totalMinutes);
    }

    async retryEmail(email, account) {
        for (let retry = 1; retry <= this.config.sending.maxRetries; retry++) {
            try {
                console.log(`   🔄 Retry ${retry}/${this.config.sending.maxRetries} for ${email}`);
                await this.delay(this.config.sending.retryDelay);
                await this.sendSingleEmail(email, account);
                this.stats.successful++;
                this.stats.retries++;
                this.updateAccountUsage(account, true);
                console.log(`   ✅ Retry successful for ${email}`);
                return;
            } catch (retryError) {
                console.log(`   ❌ Retry ${retry} failed: ${retryError.message}`);
            }
        }
    }

    displayAccountStatus() {
        console.log('\n📊 SMTP Account Status:');
        console.log('-'.repeat(50));
        
        this.smtpAccounts.forEach(account => {
            const usage = this.smtpUsage[account.auth.user];
            const dailyRemaining = account.dailyLimit - usage.daily.count;
            const hourlyRemaining = account.hourlyLimit - usage.hourly.count;
            const dailyPercent = Math.floor((usage.daily.count / account.dailyLimit) * 100);
            const hourlyPercent = Math.floor((usage.hourly.count / account.hourlyLimit) * 100);
            
            console.log(`🔸 ${account.name}:`);
            console.log(`   Daily: ${usage.daily.count}/${account.dailyLimit} (${dailyRemaining} left) [${dailyPercent}%]`);
            console.log(`   Hourly: ${usage.hourly.count}/${account.hourlyLimit} (${hourlyRemaining} left) [${hourlyPercent}%]`);
        });
        console.log('-'.repeat(50));
    }

    async sendSingleEmail(toEmail, account) {
        const mailOptions = {
            from: `"${this.currentSenderName}" <${account.auth.user}>`,
            to: toEmail,
            subject: this.currentSubject,
            html: this.emailContent,
            text: this.generateTextVersion()
        };

        await account.transporter.sendMail(mailOptions);
    }

    generateTextVersion() {
        return `
Hello!

This is a test email from ${this.currentSenderName}.

Subject: ${this.currentSubject}

If you received this email, our high-speed multi-account system is working perfectly!

We're sending at optimized speeds while maintaining account safety.

Best regards,
${this.currentSenderName}
        `.trim();
    }

    displayFinalSummary(totalMinutes) {
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        const rate = Math.floor(this.stats.totalSent / (totalMinutes / 60));
        
        console.log('\n🎯 FINAL SUMMARY:');
        console.log('='.repeat(40));
        console.log(`✅ Successful: ${this.stats.successful}`);
        console.log(`❌ Failed: ${this.stats.failed}`);
        console.log(`🔄 Retries: ${this.stats.retries}`);
        console.log(`📧 Total Processed: ${this.stats.totalSent}`);
        console.log(`⏱️  Total Time: ${hours}h ${minutes}m`);
        console.log(`⚡ Average Speed: ~${rate} emails/hour`);
        
        console.log('\n📊 Account Performance:');
        console.log('-'.repeat(40));
        this.smtpAccounts.forEach(account => {
            const usage = this.smtpUsage[account.auth.user];
            const utilization = Math.floor((usage.totalSent / account.dailyLimit) * 100);
            console.log(`🔸 ${account.name}: ${usage.totalSent} emails [${utilization}% utilized]`);
        });
        
        console.log('\n💡 Tip: Limits reset at midnight (00:00)');
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Start the application
const emailSender = new EmailSender();
emailSender.initialize().catch(console.error);