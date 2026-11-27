const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const VALID_GENRES = ['Action', 'Comedy', 'Drama', 'Horror', 'Sci-Fi', 'Romance', 'Thriller', 'Documentary', 'Animation', 'Adventure'];

const watchlistItemSchema = new Schema({
  movieId: {
    type: Schema.Types.ObjectId,
    ref: 'Movie',
    required: true
  },
  addedAt: {
    type: Date,
    default: Date.now
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  notes: {
    type: String,
    trim: true,
    maxlength: 500
  }
});

const watchHistoryItemSchema = new Schema({
  movieId: {
    type: Schema.Types.ObjectId,
    ref: 'Movie',
    required: true
  },
  watchedAt: {
    type: Date,
    default: Date.now
  },
  userRating: {
    type: Number,
    min: 0,
    max: 10
  }
});

const userSchema = new Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30,
    validate: {
      validator: function(v) {
        return /^[a-zA-Z0-9_]+$/.test(v);
      },
      message: 'Username can only contain letters, numbers, and underscores'
    }
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    validate: {
      validator: function(v) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
      },
      message: 'Must be a valid email address'
    }
  },
  passwordHash: {
    type: String,
    required: true
  },
  watchlist: {
    type: [watchlistItemSchema],
    default: [],
    validate: {
      validator: function(v) {
        const movieIds = v.map(item => item.movieId.toString());
        return new Set(movieIds).size === movieIds.length;
      },
      message: 'Watchlist cannot contain duplicate movies'
    }
  },
  preferences: {
    favoriteGenres: {
      type: [String],
      default: [],
      validate: {
        validator: function(v) {
          return v.every(g => VALID_GENRES.includes(g));
        },
        message: 'Invalid genre in preferences'
      }
    },
    minRating: {
      type: Number,
      min: 0,
      max: 10,
      default: 0
    },
    preferredLanguages: {
      type: [String],
      default: []
    }
  },
  watchHistory: {
    type: [watchHistoryItemSchema],
    default: []
  }
}, {
  timestamps: true
});

// Index: Watchlist MovieId + AddedAt for membership checks and sorting
userSchema.index({ 'watchlist.movieId': 1, 'watchlist.addedAt': -1 }, { name: 'watchlist_movie_added_idx' });

module.exports = mongoose.model('User', userSchema);
