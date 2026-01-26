// netlify/functions/send-email.js
const nodemailer = require('nodemailer');

exports.handler = async (event, context) => {
  // Add CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  // Handle preflight OPTIONS request
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers,
      body: ''
    };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ message: 'Method Not Allowed' })
    };
  }

  try {
    // Parse request body
    const data = JSON.parse(event.body);
    const { name, email, phone, inquiry_subject, message } = data;

    // Validate required fields
    if (!name || !email || !inquiry_subject || !message) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ 
          success: false, 
          message: 'Missing required fields' 
        })
      };
    }

    // Check environment variables
    if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
      console.error('Missing environment variables');
      console.log('GMAIL_USER exists:', !!process.env.GMAIL_USER);
      console.log('GMAIL_APP_PASSWORD exists:', !!process.env.GMAIL_APP_PASSWORD);
      
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ 
          success: false, 
          message: 'Server configuration error. Please contact admin.' 
        })
      };
    }

    console.log('Creating transporter...');

    // Create transporter
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD
      }
    });

    // Verify transporter configuration
    console.log('Verifying transporter...');
    await transporter.verify();
    console.log('Transporter verified successfully');

    // HTML Email Template
    const htmlEmail = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; background: #f4f4f4; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center; }
          .header img { max-width: 150px; margin-bottom: 15px; }
          .header h1 { color: #ffffff; margin: 0; font-size: 28px; }
          .header p { color: rgba(255,255,255,0.9); margin: 10px 0 0 0; }
          .content { padding: 40px 30px; }
          .info-table { width: 100%; border-collapse: collapse; margin: 20px 0; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden; }
          .info-table td { padding: 15px 20px; border-bottom: 1px solid #e0e0e0; }
          .info-table td:first-child { background-color: #f8f9fa; font-weight: bold; color: #667eea; width: 35%; }
          .info-table tr:last-child td { border-bottom: none; }
          .btn { display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; text-decoration: none; padding: 15px 40px; border-radius: 8px; font-weight: bold; margin: 20px 0; }
          .footer { background-color: #f8f9fa; padding: 30px; text-align: center; border-top: 1px solid #e0e0e0; color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <img src="https://meb.rw/images/logo.png" alt="MEB CBC Rwanda">
            <h1>🎬 New Contact Form Message</h1>
            <p>Someone is interested in your services!</p>
          </div>
          
          <div class="content">
            <p>Hello MEB Team,</p>
            <p>You have received a new inquiry through your website. Here are the details:</p>
            
            <table class="info-table">
              <tr>
                <td>👤 Full Name</td>
                <td>${name}</td>
              </tr>
              <tr>
                <td>✉️ Email Address</td>
                <td><a href="mailto:${email}" style="color: #667eea;">${email}</a></td>
              </tr>
              <tr>
                <td>📞 Phone Number</td>
                <td><a href="tel:${phone}" style="color: #667eea;">${phone || 'Not provided'}</a></td>
              </tr>
              <tr>
                <td>📋 Subject</td>
                <td>${inquiry_subject}</td>
              </tr>
              <tr>
                <td>💬 Message</td>
                <td>${message}</td>
              </tr>
            </table>
            
            <div style="text-align: center;">
              <a href="mailto:${email}" class="btn">Reply to ${name}</a>
            </div>
          </div>
          
          <div class="footer">
            <p><strong>MEB CBC Rwanda</strong><br>
            Media & Entertainment Business Community Based Center</p>
            <p style="font-size: 12px; color: #999;">
              📍 Kigali, Rwanda | 📞 +250 795 512 502<br>
              ✉️ mebrmp2022@gmail.com | 🌐 www.meb.rw
            </p>
            <p style="font-size: 11px; color: #999; margin-top: 15px;">
              This email was sent from your website contact form
            </p>
          </div>
        </div>
      </body>
      </html>
    `;

    // Email options - USING GMAIL ALIAS TO FORCE INBOX DELIVERY
    const mailOptions = {
      from: `"${name}" <${process.env.GMAIL_USER}>`,
      to: 'mebrmp2022+website@gmail.com', // Gmail alias - delivers to same inbox but treated as different
      replyTo: email, // Reply button will go to visitor's email
      subject: `🎬 New Contact: ${inquiry_subject}`,
      html: htmlEmail,
      text: `New Contact Form Submission\n\nName: ${name}\nEmail: ${email}\nPhone: ${phone || 'Not provided'}\nSubject: ${inquiry_subject}\nMessage: ${message}`
    };

    console.log('Sending email...');
    console.log('From:', `${name}`);
    console.log('To:', mailOptions.to);
    console.log('Reply-To:', email);
    console.log('Subject:', mailOptions.subject);

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', info.messageId);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ 
        success: true, 
        message: 'Email sent successfully!' 
      })
    };

  } catch (error) {
    console.error('Detailed error:', error);
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error code:', error.code);

    // Provide specific error messages
    let errorMessage = 'Failed to send email.';
    
    if (error.code === 'EAUTH') {
      errorMessage = 'Email authentication failed. Please check credentials.';
    } else if (error.code === 'ECONNECTION') {
      errorMessage = 'Could not connect to email server.';
    } else if (error.message) {
      errorMessage = error.message;
    }

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ 
        success: false, 
        message: errorMessage,
        error: error.message 
      })
    };
  }
};