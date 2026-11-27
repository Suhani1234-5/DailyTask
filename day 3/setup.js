const mongoose = require('mongoose');
const Movie = require('./models/Movie');
const User = require('./models/User');

// MongoDB connection URI - update with your connection string
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/movie_discovery';

async function setupDatabase() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected successfully');

    // Ensure indexes are created via Mongoose models
    console.log('Creating indexes for Movies collection...');
    await Movie.syncIndexes();
    console.log('Created index: genre_rating_idx on movies');

    console.log('Creating indexes for Users collection...');
    await User.syncIndexes();
    console.log('Created index: watchlist_movie_added_idx on users');

    // Verify indexes
    console.log('\n--- Movies Indexes ---');
    const movieIndexes = await Movie.collection.getIndexes();
    console.log(JSON.stringify(movieIndexes, null, 2));

    console.log('\n--- Users Indexes ---');
    const userIndexes = await User.collection.getIndexes();
    console.log(JSON.stringify(userIndexes, null, 2));

    console.log('\nSetup completed successfully!');
  } catch (error) {
    console.error('Setup failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

setupDatabase();
