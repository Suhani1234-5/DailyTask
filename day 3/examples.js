const mongoose = require('mongoose');
const Movie = require('./models/Movie');
const User = require('./models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/movie_discovery';

async function runExamples() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB\n');

    // Clear existing data for clean examples
    await Movie.deleteMany({});
    await User.deleteMany({});
    console.log('Cleared existing data\n');

    // Create sample movies
    console.log('--- Creating sample movies ---');
    const movies = await Movie.insertMany([
      {
        title: 'Inception',
        releaseDate: new Date('2010-07-16'),
        genres: ['Sci-Fi', 'Action', 'Thriller'],
        rating: 8.8,
        voteCount: 25000,
        director: 'Christopher Nolan',
        cast: ['Leonardo DiCaprio', 'Joseph Gordon-Levitt', 'Ellen Page'],
        duration: 148,
        description: 'A thief who steals corporate secrets through dream-sharing technology.',
        posterUrl: 'https://example.com/inception.jpg',
        language: 'English',
        country: 'USA',
        recommendationScore: 92
      },
      {
        title: 'The Dark Knight',
        releaseDate: new Date('2008-07-18'),
        genres: ['Action', 'Drama', 'Thriller'],
        rating: 9.0,
        voteCount: 30000,
        director: 'Christopher Nolan',
        cast: ['Christian Bale', 'Heath Ledger', 'Aaron Eckhart'],
        duration: 152,
        description: 'Batman fights the Joker in Gotham City.',
        posterUrl: 'https://example.com/darkknight.jpg',
        language: 'English',
        country: 'USA',
        recommendationScore: 95
      },
      {
        title: 'Superbad',
        releaseDate: new Date('2007-07-12'),
        genres: ['Comedy'],
        rating: 7.6,
        voteCount: 15000,
        director: 'Greg Mottola',
        cast: ['Jonah Hill', 'Michael Cera', 'Christopher Mintz-Plasse'],
        duration: 113,
        description: 'Two high school friends try to score alcohol for a party.',
        posterUrl: 'https://example.com/superbad.jpg',
        language: 'English',
        country: 'USA',
        recommendationScore: 75
      },
      {
        title: 'The Hangover',
        releaseDate: new Date('2009-06-05'),
        genres: ['Comedy'],
        rating: 7.7,
        voteCount: 18000,
        director: 'Todd Phillips',
        cast: ['Bradley Cooper', 'Ed Helms', 'Zach Galifianakis'],
        duration: 100,
        description: 'Three friends wake up from a bachelor party in Las Vegas with no memory.',
        posterUrl: 'https://example.com/hangover.jpg',
        language: 'English',
        country: 'USA',
        recommendationScore: 78
      },
      {
        title: 'John Wick',
        releaseDate: new Date('2014-10-24'),
        genres: ['Action', 'Thriller'],
        rating: 7.4,
        voteCount: 20000,
        director: 'Chad Stahelski',
        cast: ['Keanu Reeves', 'Michael Nyqvist', 'Alfie Allen'],
        duration: 101,
        description: 'An ex-hitman comes out of retirement to track down the gangsters who killed his dog.',
        posterUrl: 'https://example.com/johnwick.jpg',
        language: 'English',
        country: 'USA',
        recommendationScore: 80
      }
    ]);
    console.log(`Created ${movies.length} movies\n`);

    const movie = movies[0]; // Use Inception for examples

    // Example 2: Query movies by genre with sorting (uses genre_rating_idx)
    console.log('--- Query: Find Comedy movies sorted by rating ---');
    const comedyMovies = await Movie.find({ genres: 'Comedy' })
      .sort({ rating: -1 })
      .limit(5)
      .select('title rating genres');
    console.log('Results:', comedyMovies.map(m => ({ title: m.title, rating: m.rating })));

    // Example 3: Query with multiple genres and rating filter
    console.log('\n--- Query: Action/Thriller movies with rating >= 7 ---');
    const actionMovies = await Movie.find({
      genres: { $in: ['Action', 'Thriller'] },
      rating: { $gte: 7 }
    })
      .sort({ rating: -1 })
      .limit(5);
    console.log('Results:', actionMovies.map(m => ({ title: m.title, rating: m.rating })));

    // Example 4: Create a user
    console.log('\n--- Creating a User ---');
    const user = await User.create({
      username: 'moviefan123',
      email: 'fan@example.com',
      passwordHash: '$2b$10$hashedpasswordhere',
      preferences: {
        favoriteGenres: ['Sci-Fi', 'Action'],
        minRating: 7,
        preferredLanguages: ['English']
      }
    });
    console.log('Created user:', user.username);

    // Example 5: Add movie to watchlist
    console.log('\n--- Adding movie to watchlist ---');
    user.watchlist.push({
      movieId: movie._id,
      priority: 'high',
      notes: 'Must watch this weekend!'
    });
    await user.save();
    console.log('Watchlist updated');

    // Example 6: Check if movie is in watchlist (uses watchlist_movie_added_idx)
    console.log('\n--- Check if movie is in watchlist ---');
    const userWithWatchlist = await User.findOne(
      { _id: user._id, 'watchlist.movieId': movie._id },
      { 'watchlist.$': 1 }
    );
    console.log('Movie in watchlist:', userWithWatchlist ? 'Yes' : 'No');

    // Example 7: Get watchlist sorted by recently added (uses watchlist_movie_added_idx)
    console.log('\n--- Get watchlist sorted by recently added ---');
    const sortedWatchlist = await User.aggregate([
      { $match: { _id: user._id } },
      { $unwind: '$watchlist' },
      { $sort: { 'watchlist.addedAt': -1 } },
      { $project: { 'watchlist': 1 } }
    ]);
    console.log('Sorted watchlist:', sortedWatchlist);

    // Example 8: Find all users with specific movie in watchlist (reverse lookup)
    console.log('\n--- Find users with movie in watchlist ---');
    const usersWithMovie = await User.find({ 'watchlist.movieId': movie._id })
      .select('username');
    console.log('Users with this movie:', usersWithMovie.map(u => u.username));

    console.log('\n--- Examples completed ---');
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
  }
}

runExamples();
