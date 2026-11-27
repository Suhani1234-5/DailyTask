/**
 * Day 3 - MongoDB Schema & Indexes
 * Movie Discovery App (filters, watchlists, and recommendation ranking)
 *
 * PROJECT STRUCTURE:
 * ├── models/
 * │   ├── Movie.js      - Movie schema with validation and genre/rating index
 * │   └── User.js       - User schema with watchlist and watchlist index
 * ├── setup.js          - Creates MongoDB indexes
 * ├── examples.js       - Demonstrates queries using the indexes
 * ├── package.json      - Dependencies and scripts
 * ├── .env.example      - Environment variables template
 * └── .gitignore        - Git ignore rules
 *
 * SCHEMA DECISIONS:
 *
 * RELATIONSHIP STRATEGY: Embedded References
 * - Users embed watchlist items with movieId references to Movies
 * - Why: Fast user-centric queries (fetch entire watchlist in one operation)
 * - Trade-off: Cannot efficiently query "which users have movie X" without aggregation
 *
 * INDEX 1: Genre + Rating (Movies collection)
 * - Index: { genres: 1, rating: -1 }
 * - Optimizes: Filter by genre(s) and sort by rating
 * - Query example: Movie.find({ genres: 'Comedy' }).sort({ rating: -1 })
 * - Trade-off: Faster browsing (O(log n)) but adds storage overhead
 *
 * INDEX 2: Watchlist MovieId + AddedAt (Users collection)
 * - Index: { 'watchlist.movieId': 1, 'watchlist.addedAt': -1 }
 * - Optimizes: Watchlist membership checks, sorting by addition date
 * - Query example: User.findOne({ 'watchlist.movieId': movieId })
 * - Trade-off: Essential for duplicate prevention but high write cost per user
 *
 * SETUP:
 * 1. Install dependencies: npm install
 * 2. Copy .env.example to .env and configure MONGODB_URI
 * 3. Run setup: npm run setup
 * 4. Run examples: npm run examples
 */

console.log('See comments in this file for project documentation');
