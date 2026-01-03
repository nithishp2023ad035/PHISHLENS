export const sampleScenarios = [
  {
    id: 'email-shopping-order',
    type: 'email',
    title: 'Your Amazon Order Confirmation',
    from: 'orders@amazon-secure.net',
    subject: 'Order #482-9384756-2847593 Shipped',
    body: `Hello,

Your order has been shipped!

Order Number: 482-9384756-2847593
Items: PlayStation 5 Console
Total: $599.99

Track your package: https://amazon-secure.net/track?order=482938475628475

If you did not place this order, click here to cancel: https://amazon-secure.net/cancel

Thank you for shopping with Amazon!

Amazon Customer Service`,
    difficulty: 'medium',
    triggers: ['urgency', 'fear', 'curiosity'],
    redFlags: ['suspicious domain (amazon-secure.net)', 'unsolicited order', 'cancel link pressure', 'domain mismatch'],
    enabled: true
  },
  {
    id: 'sms-shopping-delivery',
    type: 'sms',
    title: 'USPS Package Delivery Alert',
    from: '+1-866-555-0847',
    body: '📦 USPS: Your package has arrived at our facility but needs customs clearance. Pay $2.99 fee to proceed: http://usps-track.live/pay/8473KL',
    difficulty: 'easy',
    triggers: ['urgency', 'small amount'],
    redFlags: ['USPS doesn\'t charge via SMS', 'suspicious domain', 'shortened payment link', 'small fee trick'],
    enabled: true
  },
  {
    id: 'email-real-newsletter',
    type: 'email',
    title: 'Weekly Security Tips from PhishLens',
    from: 'newsletter@phishlens.com',
    subject: 'This Week in Cybersecurity - January 2, 2026',
    body: `Hi there,

Here are this week's top security tips:

• Always verify sender email addresses
• Enable multi-factor authentication on all accounts
• Never click links in unexpected emails
• Contact companies directly if you receive suspicious messages

Stay safe online!

The PhishLens Team
Unsubscribe | Privacy Policy`,
    difficulty: 'safe',
    triggers: [],
    redFlags: [],
    isSafe: true,
    enabled: true
  },
  {
    id: 'email-real-work',
    type: 'email',
    title: 'Team Meeting Agenda - Monday',
    from: 'manager@company.com',
    subject: 'Agenda for Monday Team Standup',
    body: `Hi Team,

Here's the agenda for Monday's standup at 10 AM:

1. Project updates
2. Sprint planning review
3. Q1 goals discussion

Please review the attached slides before the meeting.

See you Monday!
Sarah`,
    difficulty: 'safe',
    triggers: [],
    redFlags: [],
    isSafe: true,
    enabled: true
  },
  {
    id: 'sms-fake-bank',
    type: 'sms',
    title: 'Bank Account Alert',
    from: '+1-888-555-0923',
    body: '🔒 ALERT: Unusual activity detected on your Chase account ending in 4829. Verify now to prevent suspension: chase-verify.co/secure',
    difficulty: 'medium',
    triggers: ['urgency', 'fear', 'authority'],
    redFlags: ['fake domain', 'threatening suspension', 'unsolicited alert', 'pressure to act'],
    enabled: true
  },
  {
    id: 'email-real-amazon-order',
    type: 'email',
    title: 'Amazon Order Confirmation',
    from: 'auto-confirm@amazon.com',
    subject: 'Your Amazon.com order #114-2847593-8472940',
    body: `Hello,

Thank you for your order. We'll send a confirmation when your item ships.

Order #114-2847593-8472940

Shipping to:
John Doe
123 Main St, New York, NY 10001

Items:
- Wireless Mouse (Black)
  Qty: 1 - $24.99

Subtotal: $24.99
Shipping & handling: FREE

Order Total: $24.99

View or manage your order: amazon.com/your-orders

Thank you for shopping with us!
Amazon.com`,
    difficulty: 'safe',
    triggers: [],
    redFlags: [],
    isSafe: true,
    enabled: true
  },
  {
    id: 'sms-real-delivery',
    type: 'sms',
    title: 'UPS Delivery Notification',
    from: '+1-800-742-5877',
    body: 'UPS: Your package will arrive today between 2-6 PM. Track at ups.com/track Tracking: 1Z999AA10123456784',
    difficulty: 'safe',
    triggers: [],
    redFlags: [],
    isSafe: true,
    enabled: true
  },
  {
    id: 'email-job-offer',
    type: 'email',
    title: 'Job Opportunity - Remote Position',
    from: 'hr@techhire-global.net',
    subject: 'Congratulations! You\'ve Been Selected',
    body: `Hi there,

We came across your profile and are impressed! We have an immediate opening for a Remote Data Entry Specialist position paying $45/hour.

No experience necessary - full training provided!

To proceed with your application, please fill out the secure form:
https://techhire-global.net/apply/start?ref=linkedin

This opportunity won't last long. Apply now!

Best,
Jessica Martinez
HR Manager, TechHire Global`,
    difficulty: 'medium',
    triggers: ['greed', 'curiosity', 'urgency'],
    redFlags: ['unsolicited offer', 'too good to be true', 'suspicious domain', 'pressure to act quickly'],
    enabled: true
  },
  {
    id: 'email-real-github-notification',
    type: 'email',
    title: 'GitHub Security Alert',
    from: 'noreply@github.com',
    subject: '[GitHub] Dependabot alert: Update vulnerable dependency',
    body: `Hi @username,

Dependabot found a security vulnerability in your repository.

Repository: username/project-name
Affected dependency: lodash (4.17.15)
Severity: Moderate

View details and update: https://github.com/username/project-name/security/dependabot

Best,
The GitHub Team`,
    difficulty: 'safe',
    triggers: [],
    redFlags: [],
    isSafe: true,
    enabled: true
  },
  {
    id: 'email-password-reset',
    type: 'email',
    title: 'Password Reset Request',
    from: 'no-reply@account-services.com',
    subject: 'Your password reset code',
    body: `Hello,

We received a request to reset your password. Your verification code is:

CODE: 847392

If you didn't request this, please ignore this email.

This code expires in 10 minutes.

Support Team`,
    difficulty: 'hard',
    triggers: ['urgency', 'authority'],
    redFlags: ['subtle domain mismatch', 'unsolicited reset', 'time pressure'],
    enabled: true
  },
  {
    id: 'email-real-support-ticket',
    type: 'email',
    title: 'Support Ticket Response',
    from: 'support@company.zendesk.com',
    subject: 'Re: [Ticket #5847] Login issue resolved',
    body: `Hi John,

Thank you for contacting support. We've reset your account permissions and you should now be able to log in.

If you continue to experience issues, reply to this email or visit our help center at company.com/help

Ticket #5847

Best regards,
Mike Johnson
Customer Support Team`,
    difficulty: 'safe',
    triggers: [],
    redFlags: [],
    isSafe: true,
    enabled: true
  },
  {
    id: 'sms-tax-refund',
    type: 'sms',
    title: 'Tax Refund Notification',
    from: '+1-555-0843',
    body: 'IRS: You have a pending tax refund of $1,247.00. Claim now: https://irs-refund-portal.com/claim?id=TX8834',
    difficulty: 'easy',
    triggers: ['greed', 'authority'],
    redFlags: ['IRS doesn\'t use SMS', 'suspicious domain', 'unsolicited message'],
    enabled: true
  },
  {
    id: 'email-invoice-overdue',
    type: 'email',
    title: 'Overdue Invoice Reminder',
    from: 'billing@vendor-payments.co',
    subject: 'Invoice #44219 is overdue – urgent settlement required',
    body: `Hi team,

Our records show Invoice #44219 (attached) is now 15 days overdue. To avoid late fees, submit payment today using the secure portal link below:

https://vendor-payments.co/pay/44219

If you already paid, ignore this notice.

Accounts Receivable`,
    difficulty: 'medium',
    triggers: ['urgency', 'authority', 'fear'],
    redFlags: ['unknown billing sender', 'payment link domain mismatch', 'pressure to pay immediately', 'attachment/payment demand'],
    tags: ['invoice', 'finance', 'attachments'],
    roleFocus: ['finance', 'ap'],
    enabled: true
  },
  {
    id: 'email-payroll-change',
    type: 'email',
    title: 'Payroll Direct Deposit Update Needed',
    from: 'payroll@secure-hrcenter.com',
    subject: 'Action required: confirm new banking details',
    body: `Hello,

We detected a request to update your direct deposit information. For security, confirm your banking details within 4 hours to avoid pay delay:

Confirm here: https://secure-hrcenter.com/payroll/verify

If you did not request this change, contact Payroll immediately.

Payroll Operations`,
    difficulty: 'hard',
    triggers: ['urgency', 'fear', 'authority'],
    redFlags: ['unsolicited change request', 'time pressure', 'banking data collection', 'domain mismatch'],
    tags: ['payroll', 'credential-harvest'],
    roleFocus: ['all'],
    enabled: true
  },
  {
    id: 'email-mfa-fatigue',
    type: 'email',
    title: 'MFA Push Storm Alert',
    from: 'auth@it-secureteam.com',
    subject: 'Too many MFA prompts detected – approve to reset',
    body: `Team Member,

We noticed multiple failed MFA prompts on your account. Approve the next prompt to re-sync your device and prevent lockout.

If you do not approve, your account will be suspended for 24 hours.

IT Security`,
    difficulty: 'hard',
    triggers: ['urgency', 'fear', 'authority'],
    redFlags: ['asks to approve MFA', 'threat of suspension', 'unsolicited security action'],
    tags: ['mfa', 'account-takeover'],
    roleFocus: ['it', 'all'],
    enabled: true
  },
  {
    id: 'email-vpn-upgrade',
    type: 'email',
    title: 'VPN Client Upgrade Required',
    from: 'vpn-update@corp-networks.io',
    subject: 'Install new VPN client to maintain access',
    body: `Hi,

We are deprecating the old VPN client tonight. Download and install the new client before 5 PM to avoid access loss:

Download: https://corp-networks.io/downloads/vpn-setup.exe

If you have questions, reply to this email.

Network Operations`,
    difficulty: 'medium',
    triggers: ['urgency', 'authority'],
    redFlags: ['executable download link', 'unknown domain', 'short deadline'],
    tags: ['it', 'software', 'exec-download'],
    roleFocus: ['it', 'engineering'],
    enabled: true
  },
  {
    id: 'email-qr-payment',
    type: 'email',
    title: 'Receipt with QR Confirmation',
    from: 'receipts@service-checkout.com',
    subject: 'Scan to confirm your recent payment',
    body: `Dear customer,

Thank you for your purchase. Please scan the attached QR to confirm your payment method and finalize the transaction.

Support`,
    difficulty: 'medium',
    triggers: ['curiosity'],
    redFlags: ['unsolicited QR request', 'no details of purchase', 'attachment requirement'],
    tags: ['qr', 'payments', 'attachments'],
    roleFocus: ['all'],
    enabled: true
  },
  {
    id: 'email-exec-giftcards',
    type: 'email',
    title: 'Need a quick favor',
    from: 'ceo.mobile@outlook.com',
    subject: 'Are you available? Need gift cards ASAP',
    body: `Can you grab five $200 gift cards and send me the codes? I'm in a meeting and need these for client giveaways. I'll reimburse right after.

- Sent from my phone`,
    difficulty: 'easy',
    triggers: ['authority', 'urgency'],
    redFlags: ['personal email for executive', 'gift card request', 'no formal greeting'],
    tags: ['executive', 'gift-card', 'social-engineering'],
    roleFocus: ['all', 'assistants'],
    enabled: true
  },
  {
    id: 'email-vendor-bankchange',
    type: 'email',
    title: 'Updated banking instructions',
    from: 'ap@trusted-vendor-pay.com',
    subject: 'Important: new remittance details effective immediately',
    body: `Hello,

We changed our remittance bank. Please update your records before sending the next payment. See the attached PDF for new routing and account numbers.

Regards,
Accounts Payable`,
    difficulty: 'hard',
    triggers: ['urgency', 'authority'],
    redFlags: ['bank change notice via email', 'attachment with routing numbers', 'immediate action'],
    tags: ['vendor-fraud', 'finance', 'attachments'],
    roleFocus: ['finance', 'ap'],
    enabled: true
  },
  {
    id: 'email-sharepoint-file',
    type: 'email',
    title: 'Shared document awaiting your view',
    from: 'sharepoint@file-share365.com',
    subject: 'You were added to Q4 bonuses.xlsx',
    body: `A document has been shared with you. View now:

https://file-share365.com/view/Q4-bonuses

This link expires in 30 minutes.`,
    difficulty: 'medium',
    triggers: ['curiosity', 'urgency'],
    redFlags: ['fake sharepoint domain', 'short expiry', 'no context of sender'],
    tags: ['drive-share', 'credential-harvest'],
    roleFocus: ['all'],
    enabled: true
  },
  {
    id: 'sms-delivery-qr',
    type: 'sms',
    title: 'Delivery QR verification',
    from: '+1-555-2291',
    body: 'Your package requires QR verification. Scan now to reschedule: https://qrvfy.co/ship-3221',
    difficulty: 'easy',
    triggers: ['urgency', 'curiosity'],
    redFlags: ['shortened domain', 'QR verification unusual', 'unsolicited request'],
    tags: ['qr', 'delivery'],
    roleFocus: ['all'],
    enabled: true
  },
  {
    id: 'email-security-revoke',
    type: 'email',
    title: 'Security key revoked',
    from: 'security@account-center.net',
    subject: 'Your security token was revoked – restore access',
    body: `We detected a device compliance issue and revoked your security key. Restore access by re-validating your account now:

https://account-center.net/restore

If you do not act, you will be locked out for 48 hours.`,
    difficulty: 'hard',
    triggers: ['fear', 'urgency', 'authority'],
    redFlags: ['unsolicited revoke', 'lockout threat', 'domain mismatch'],
    tags: ['account-takeover', 'credential-harvest'],
    roleFocus: ['all'],
    enabled: true
  },
  {
    id: 'email-tax-form',
    type: 'email',
    title: 'Update your tax form',
    from: 'hr@forms-center.net',
    subject: 'Missing W-9 information – submit now',
    body: `We are missing your updated W-9. Submit the attached form and upload it via the secure link below to avoid payroll hold.

Upload: https://forms-center.net/w9/upload

Thank you,
HR Compliance`,
    difficulty: 'medium',
    triggers: ['fear', 'urgency'],
    redFlags: ['unknown domain', 'attachment upload request', 'payroll hold threat'],
    tags: ['hr', 'attachments'],
    roleFocus: ['all'],
    enabled: true
  },
  {
    id: 'email-benefits-update',
    type: 'email',
    title: 'Benefits window now open',
    from: 'benefits@open-enroll.com',
    subject: 'Complete your enrollment to keep coverage',
    body: `Open enrollment closes today. Complete your benefits selection now to avoid losing coverage.

https://open-enroll.com/benefits/login

Benefits Team`,
    difficulty: 'medium',
    triggers: ['urgency', 'fear'],
    redFlags: ['unknown enrollment portal', 'last-minute pressure'],
    tags: ['benefits', 'credential-harvest'],
    roleFocus: ['all'],
    enabled: true
  },
  {
    id: 'sms-bank-lock',
    type: 'sms',
    title: 'Bank account locked',
    from: '+1-555-7711',
    body: 'Chase: Your debit card is locked. Verify now to restore: https://chase-verify-login.com',
    difficulty: 'easy',
    triggers: ['fear', 'urgency'],
    redFlags: ['fake bank domain', 'sms request to verify', 'lock threat'],
    tags: ['banking', 'credential-harvest'],
    roleFocus: ['all'],
    enabled: true
  },
  {
    id: 'email-travel-itinerary',
    type: 'email',
    title: 'Corporate travel confirmation needed',
    from: 'travel@corp-bookings.com',
    subject: 'Confirm itinerary for upcoming client meeting',
    body: `Hi,

We booked flights for your client visit. Download the attached itinerary and confirm passport details within 2 hours to avoid cancellation.

Thanks,
Travel Desk`,
    difficulty: 'medium',
    triggers: ['urgency', 'authority'],
    redFlags: ['unexpected travel', 'attachment requirement', 'short deadline'],
    tags: ['travel', 'attachments'],
    roleFocus: ['sales', 'consulting'],
    enabled: true
  },
  {
    id: 'email-crypto-airdrop',
    type: 'email',
    title: 'Security airdrop claim',
    from: 'support@wallet-secure.app',
    subject: 'Claim your security compensation tokens',
    body: `We identified unusual access and credited security tokens to your wallet. Claim within 12 hours:

https://wallet-secure.app/claim

Support`,
    difficulty: 'medium',
    triggers: ['greed', 'urgency'],
    redFlags: ['token giveaway', 'wallet link', 'time pressure'],
    tags: ['crypto', 'greed'],
    roleFocus: ['all'],
    enabled: true
  }
];
