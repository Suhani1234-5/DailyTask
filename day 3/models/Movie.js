const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const VALID_GENRES = ['Action', 'Comedy', 'Drama', 'Horror', 'Sci-Fi', 'Romance', 'Thriller', 'Documentary', 'Animation', 'Adventure'];

const movieSchema = new Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 200
  },
  releaseDate: {
    type: Date,
    required: true,
    validate: {
      validator: function(v) {
        return v <= new Date();
      },
      message: 'Release date cannot be in the future'
    }
  },
  genres: {
    type: [String],
    required: true,
    validate: {
      validator: function(v) {
        return v.length > 0 && v.every(g => VALID_GENRES.includes(g));
      },
      message: 'Must include at least one valid genre'
    }
  },
  rating: {
    type: Number,
    required: true,
    min: 0,
    max: 10,
    default: 0
  },
  voteCount: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  director: {
    type: String,
    trim: true,
    maxlength: 100
  },
  cast: {
    type: [String],
    default: []
  },
  duration: {
    type: Number,
    min: 1,
    max: 600,
    validate: {
      validator: Number.isInteger,
      message: 'Duration must be in whole minutes'
    }
  },
  description: {
    type: String,
    trim: true,
    maxlength: 2000
  },
  posterUrl: {
    type: String,
    trim: true,
    validate: {
      validator: function(v) {
        return !v || /^(https?:\/\/)/.test(v);
      },
      message: 'Must be a valid URL'
    }
  },
  language: {
    type: String,
    trim: true,
    default: 'English'
  },
  country: {
    type: String,
    trim: true,
    maxlength: 50
  },
  recommendationScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 50,
    index: true
  }
}, {
  timestamps: true
});

// Index: Genre + Rating for filtering and sorting
movieSchema.index({ genres: 1, rating: -1 }, { name: 'genre_rating_idx' });

module.exports = mongoose.model('Movie', movieSchema);
