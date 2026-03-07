const axios = require('axios');

const getAllegroToken = async (clientId, clientSecret) => {
  try {
    const response = await axios.post('https://api.allegro.pl/auth/oauth/token', 
      new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: clientId,
        client_secret: clientSecret
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );
    return response.data.access_token;
  } catch (error) {
    console.error('Error getting Allegro token:', error);
    throw error;
  }
};

const searchProduct = async (token, productName) => {
  try {
    const response = await axios.get('https://api.allegro.pl/offers/listing', {
      params: { phrase: productName },
      headers: { 'Authorization': `Bearer ${token}` }
    });
    return response.data;
  } catch (error) {
    console.error('Error searching product:', error);
    throw error;
  }
};

const getProductDetails = async (token, productId) => {
  try {
    const response = await axios.get(`https://api.allegro.pl/offers/${productId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    return response.data;
  } catch (error) {
    console.error('Error getting product details:', error);
    throw error;
  }
};

module.exports = {
  getAllegroToken,
  searchProduct,
  getProductDetails
};