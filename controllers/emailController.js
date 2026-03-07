const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

const sendPriceAlert = async (userEmail, productName, currentPrice, priceFloor, priceCeiling, productUrl) => {
  try {
    let subject = '';
    let message = '';

    if (currentPrice < priceFloor) {
      subject = `⬇️ Cena spadła! ${productName}`;
      message = `Cena produktu spadła poniżej Twojego progu!`;
    } else if (currentPrice > priceCeiling) {
      subject = `⬆️ Cena wzrosła! ${productName}`;
      message = `Cena produktu przekroczyła Twój górny próg!`;
    }

    const htmlContent = `
      <h2>${subject}</h2>
      <p>${message}</p>
      <p><strong>Produkt:</strong> ${productName}</p>
      <p><strong>Aktualna cena:</strong> ${currentPrice} zł</p>
      <p><strong>Dolny próg:</strong> ${priceFloor} zł</p>
      <p><strong>Górny próg:</strong> ${priceCeiling} zł</p>
      <p><a href="${productUrl}">Przejdź do produktu na Allegro</a></p>
      <hr>
      <p>Wiadomość wysłana z systemu monitorowania cen.</p>
    `;

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: userEmail,
      subject: subject,
      html: htmlContent
    });

    console.log(`Email sent to ${userEmail}`);
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
};

const sendWelcomeEmail = async (userEmail, userName, licenseType) => {
  try {
    const htmlContent = `
      <h2>Witaj ${userName}! 👋</h2>
      <p>Dziękujemy za rejestrację w systemie monitorowania cen Allegro!</p>
      <p><strong>Twój typ licencji:</strong> ${licenseType.toUpperCase()}</p>
      <p>Możesz teraz dodawać produkty do monitorowania i otrzymywać powiadomienia o zmianach cen.</p>
      <hr>
      <p>Z poważaniem,<br>Zespół Allegro Price Monitor</p>
    `;

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: userEmail,
      subject: 'Witaj w Allegro Price Monitor!',
      html: htmlContent
    });

    console.log(`Welcome email sent to ${userEmail}`);
    return true;
  } catch (error) {
    console.error('Error sending welcome email:', error);
    throw error;
  }
};

module.exports = {
  sendPriceAlert,
  sendWelcomeEmail
};