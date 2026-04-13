const mongoose = require('mongoose');
require('dotenv').config();

async function checkAndClearDB() {
  const uri = process.env.MONGODB_URI;
  console.log('Testing connection to Atlas Cluster...');
  
  try {
    await mongoose.connect(uri);
    console.log('âœ… Connected successfully to MongoDB Atlas!');
    
    // Get all collections
    const collections = await mongoose.connection.db.collections();
    
    console.log(`\nFound ${collections.length} collections. Proceeding to wipe data...`);
    
    // Iterate and drop each collection
    for (let collection of collections) {
      const collectionName = collection.collectionName;
      await mongoose.connection.db.dropCollection(collectionName);
      console.log(`- Dropped collection: ${collectionName}`);
    }
    
    console.log('\nâœ… Database completely wiped! Re-running the Admin Seed to ensure you can log in...');
  } catch (error) {
    console.error('âŒ Error connecting to MongoDB Atlas:', error.message);
  } finally {
    await mongoose.disconnect();
    
    // Execute setupAdmin.js directly to re-seed admin user
    try {
      require('./seeds/setupAdmin.js');
    } catch (err) {
      console.error("Failed to run seed.", err);
    }
  }
}

checkAndClearDB();
