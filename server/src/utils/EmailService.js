import { config } from "dotenv";
config();
import nodemailer from "nodemailer";

export const sendEmail = async (subject, email, text, html) => {
    try {
        if (!email) {
            console.warn("Skipped: Missing email address.");
            return { success: false, error: "Missing email" };
        }

        const transporter = nodemailer.createTransport({
            service: process.env.SERVICE,
            host: process.env.HOST,
            port: process.env.EMAIL_PORT,
            secure: true,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });

        let mailOptions = {};

        if (html !== undefined) {
            mailOptions = {
                from: process.env.EMAIL_USER,
                to: email,
                subject: subject,
                text: text,
                html: html
            };
        } else {
            mailOptions = {
                from: process.env.EMAIL_USER,
                to: email,
                subject: subject,
                text: text
            };
        }

        await transporter.sendMail(mailOptions);
        return { success: true };
    } catch (err) {
        console.error(`Failed to send email to ${email}:`, err.message);
        return { success: false, error: err.message };
    }
};

// subscription reminder for cancellation plan
export const emailSubject = "Subscription Cancellation Reminder";
export const userEmailContent = (shopName, planName, cancellationDate) => {
    const htmlContent = `<html>
      <head>
          <style>
              /* Base styles */
              body {
                  font-family: Arial, sans-serif;
                  margin: 0;
                  padding: 0;
                  background-color: #f9f9f9;
              }
      
              .container {
                  width: 100%;
                  max-width: 600px;
                  margin: 0 auto;
                  background-color: #ffffff;
                  padding: 20px;
                  border-radius: 8px;
                  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
              }
      
              .header {
                  text-align: center;
                  background-color: #ff6347; /* Tomato red for cancellation */
                  color: #ffffff;
                  padding: 15px;
                  border-radius: 8px;
              }
      
              .header h1 {
                  margin: 0;
                  font-size: 24px;
              }
      
              .content {
                  padding: 20px;
                  font-size: 16px;
                  color: #333;
              }
      
              .reminder-info {
                  margin-top: 20px;
                  padding: 10px;
                  background-color: #f1f1f1;
                  border-radius: 4px;
              }
      
              .reminder-info p {
                  margin: 5px 0;
              }
      
              .footer {
                  text-align: center;
                  padding: 10px;
                  font-size: 14px;
                  color: #777;
              }
      
              /* Responsive Styles */
              @media (max-width: 600px) {
                  .container {
                      padding: 10px;
                  }
      
                  .header h1 {
                      font-size: 20px;
                  }
      
                  .content {
                      font-size: 14px;
                  }
      
                  .reminder-info {
                      padding: 8px;
                  }
              }
          </style>
      </head>
      <body>
          <div class="container">
              <div class="header">
                  <h1>Subscription Cancellation Reminder</h1>
              </div>
              <div class="content">
                  <p>This is a friendly reminder that your Shopify subscription plan for our application is scheduled for cancellation on <strong>${cancellationDate}</strong>.</p>
                  <div class="reminder-info">
                      <p><strong>Shop Name:</strong> ${shopName}</p>
                      <p><strong>Plan Name:</strong> ${planName}</p>
                      <p><strong>Cancellation Date:</strong> ${cancellationDate}</p>
                  </div>
                  <p>If you have any questions or require assistance, please reply to this email.</p>
              </div>
              <div class="footer">
                  <p>Best regards,<br>VideoVibe Shoppable Reels Support Team</p>
              </div>
          </div>
      </body>
      </html>`;

    return htmlContent;
};

// 70% monthly view email content
export const seventyPercentViewEmailSubject = "🚨 Action Required: 70% of your monthly views used";
export const seventyPercentViewEmailContent = (
    shopName,
    shopOwnerName,
    usedPercent,
    planName,
    currentYear,
    viewLimit
) => {
    // Ensure viewLimit and currentView are formatted strings for display
    const formattedViewLimit = viewLimit.toLocaleString();
    const htmlContent = ` <!DOCTYPE html>
 <html lang="en">
 <head>
   <meta charset="utf-8" />
   <meta name="viewport" content="width=device-width,initial-scale=1" />
   <title>{{subject}}</title>
   <style>
     body {
       margin: 0;
       padding: 0;
       background-color: #f9fafb;
       font-family: Arial, sans-serif;
       color: #0f172a;
     }
     table {
       border-collapse: collapse;
       width: 100%;
     }
     .container {
       max-width: 600px;
       margin: 30px auto;
       background-color: #ffffff;
       border-radius: 10px;
       overflow: hidden;
       box-shadow: 0 4px 24px rgba(0, 0, 0, 0.06);
     }
     .header {
       background: linear-gradient(90deg, #2563eb, #06b6d4);
       text-align: center;
       padding: 15px 2px;
     }
     .header-content {
       display: inline-flex;
       align-items: center;
       justify-content: center;
       gap: 10px;
     }
     .header img {
       width: 55px;
       height: auto;
       vertical-align: middle;
     }
     .header span {
       font-size: 20px;
       color: #ffffff;
       font-weight: bold;
       padding: 13px
     }
     .content {
       padding: 28px 32px;
       color: #334155;
     }
     h1 {
       font-size: 18px;
       color: #0f172a;
       margin: 0 0 16px;
     }
     p {
       font-size: 14px;
       line-height: 1.6;
       margin: 0 0 16px;
     }
     .highlight {
       color: #2563eb;
       font-weight: 600;
     }
     .btn {
       display: inline-block;
       background-color: #2563eb;
       color: #ffffff !important;
       text-decoration: none;
       padding: 12px 28px;
       border-radius: 8px;
       font-weight: 600;
       margin-top: 20px;
     }
     .footer {
       background-color: #f8fafc;
       text-align: center;
       padding: 20px;
       font-size: 12px;
       color: #64748b;
       line-height: 1.5;
     }
     .footer a {
       color: #2563eb;
       text-decoration: none;
     }
   </style>
 </head>
 <body>
   <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
     <tr>
       <td align="center">
         <table class="container">
           <!-- Header -->
           <tr>
             <td class="header">
               <div class="header-content">
                 <img src="https://customize-video.s3.ap-south-1.amazonaws.com/1200x1200+tr.png" alt="VideoVibe Logo" />
                 <span>VideoVibe Shoppable Reels</span>
               </div>
             </td>
           </tr
           <!-- Content -->
           <tr>
             <td class="content">
               <p>Hey, ${shopOwnerName}.</p>
               <p>
                 You used up <span class="highlight">${usedPercent}%</span> of your monthly view limit 
                 (total: ${formattedViewLimit}) on the <b>${planName}</b>. 
                 You do not need to take any action right now, but you may need to 
                 upgrade your plan to continue getting more video views soon.
               </p>
               <p>
                 Need more discount? <b>Select yearly plan</b> and get 
                 <span class="highlight">25% off.</span>
               </p>
               <p style="text-align:center;">
                 <a href="https://apps.shopify.com/videovibe" class="btn" target="_blank">Upgrade Now</a>
               </p>
               <p>
                 <b>Store:</b> ${shopName.replace(".myshopify.com", "")} (${shopName})
               </p>
             </td>
           </tr
           <!-- Footer -->
           <tr>
             <td class="footer">
               © ${currentYear} VideoVibe Shoppable Reels<br/>
               Need help? <a href="mailto:support@videovibecommerce.com">support@videovibecommerce.com</a>
             </td>
           </tr>
         </table>
       </td>
     </tr>
   </table>
 </body>
 </html>`;
    return htmlContent;
};

// 100% monthly view email content
export const hundredPercentViewEmailSubject = "⛔ Limit Reached: 100% of your monthly views used";
export const hundredPercentViewEmailContent = (
    shopName,
    shopOwnerName,
    usedPercent,
    planName,
    currentYear,
    viewLimit
) => {
    // Format numbers for display
    const formattedViewLimit = viewLimit.toLocaleString();

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>{{subject}}</title>

  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #f9fafb;
      font-family: Arial, sans-serif;
      color: #0f172a;
    }
    table {
      border-collapse: collapse;
      width: 100%;
    }
    .container {
      max-width: 600px;
      margin: 30px auto;
      background-color: #ffffff;
      border-radius: 10px;
      overflow: hidden;
      box-shadow: 0 4px 24px rgba(0, 0, 0, 0.06);
    }
    .header {
      background: linear-gradient(90deg, #2563eb, #06b6d4);
      text-align: center;
      padding: 15px 2px;
    }
    .header-content {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
    }
    .header img {
      width: 55px;
      height: auto;
      vertical-align: middle;
    }
    .header span {
      font-size: 20px;
      color: #ffffff;
      font-weight: bold;
      padding: 13px;
    }
    .content {
      padding: 28px 32px;
      color: #334155;
    }
    h1 {
      font-size: 18px;
      color: #0f172a;
      margin: 0 0 16px;
    }
    p {
      font-size: 14px;
      line-height: 1.6;
      margin: 0 0 16px;
    }
    .highlight {
      color: #d13e25ff;
      font-weight: 600;
    }
    .btn {
      display: inline-block;
      background-color: #df574dff;
      color: #ffffff !important;
      text-decoration: none;
      padding: 12px 28px;
      border-radius: 8px;
      font-weight: 600;
      margin-top: 20px;
    }
    .footer {
      background-color: #f8fafc;
      text-align: center;
      padding: 20px;
      font-size: 12px;
      color: #64748b;
      line-height: 1.5;
    }
    .footer a {
      color: #2563eb;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
    <tr>
      <td align="center">
        <table class="container">
          <!-- Header -->
          <tr>
            <td class="header">
              <div class="header-content">
                <img src="https://customize-video.s3.ap-south-1.amazonaws.com/1200x1200+tr.png" alt="VideoVibe Logo" />
                <span>VideoVibe Shoppable Reels</span>
              </div>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td class="content">
              <p>Hey, ${shopOwnerName},</p>

              <p>
                You've reached <span class="highlight">${usedPercent}% of your monthly video view limit</span> (${formattedViewLimit} views) under your <strong>${planName}</strong>.
              </p>

              <p>
                As a result, all <strong>VideoVibe widgets have been temporarily disabled</strong> on your storefront.
              </p>

              <p>
                To continue showcasing videos and engaging your customers, you can either:
              </p>

              <ul style="padding-left: 20px; margin-bottom: 20px;">
                <li><strong>Upgrade your plan</strong> to unlock more monthly views.</li>
                <li><strong>Wait until next month</strong> when your view quota resets automatically.</li>
              </ul>

              <p>
                Looking for a better deal? <strong>Switch to a yearly plan</strong> and enjoy
                <span class="highlight">25% off.</span>
              </p>

              <p style="text-align: center;">
                <a href="https://apps.shopify.com/videovibe/" class="btn" target="_blank">Upgrade Now</a>
              </p>

              <p>
                <strong>Store:</strong> ${shopName.replace(".myshopify.com", "")} (${shopName})
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td class="footer">
              © ${currentYear} VideoVibe Shoppable Reels<br/>
              Need help? <a href="mailto:support@videovibecommerce.com">support@videovibecommerce.com</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
    return htmlContent;
};
