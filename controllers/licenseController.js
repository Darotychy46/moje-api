const { db } = require('../server');

const getLicenseInfo = async (userId) => {
  try {
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      throw new Error('User not found');
    }

    const userData = userDoc.data();
    return {
      licenseType: userData.licenseType,
      productLimit: userData.productLimit,
      productsUsed: userData.productsCount,
      productsRemaining: userData.productLimit - userData.productsCount,
      isActive: userData.isActive,
      createdAt: userData.createdAt
    };
  } catch (error) {
    console.error('Error getting license info:', error);
    throw error;
  }
};

const checkProductLimit = async (userId) => {
  try {
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      throw new Error('User not found');
    }

    const userData = userDoc.data();
    const canAddMore = userData.productsCount < userData.productLimit;

    return {
      canAddMore,
      current: userData.productsCount,
      limit: userData.productLimit,
      remaining: userData.productLimit - userData.productsCount
    };
  } catch (error) {
    console.error('Error checking product limit:', error);
    throw error;
  }
};

const upgradeLicense = async (userId, newLicenseType) => {
  try {
    const licenseMap = {
      'demo': 5,
      'light': 20,
      'pro': 999
    };

    if (!licenseMap[newLicenseType]) {
      throw new Error('Invalid license type');
    }

    const userRef = db.collection('users').doc(userId);
    await userRef.update({
      licenseType: newLicenseType,
      productLimit: licenseMap[newLicenseType],
      updatedAt: new Date()
    });

    return {
      message: `License upgraded to ${newLicenseType}`,
      newLimit: licenseMap[newLicenseType]
    };
  } catch (error) {
    console.error('Error upgrading license:', error);
    throw error;
  }
};

module.exports = {
  getLicenseInfo,
  checkProductLimit,
  upgradeLicense
};