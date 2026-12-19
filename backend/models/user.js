/**
 * @file user.js
 * @description Mongoose schema and model definition for the User entity.
 * Enforces credential normalization, password projection safety, and saved event references.
 * @module models/user
 * @author Nico Paez
 */

import mongoose from 'mongoose';

const Schema = mongoose.Schema;

/**
 * User Schema Definition.
 * Represents an application user account, profile metadata, and bookmarked events.
 */
const userSchema = new Schema(
  {
    /** @type {string} Full display name of the user. */
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },

    /** @type {string} Unique normalized email address used for authentication. */
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    /** @type {string} Hashed password excluded by default from query projections. */
    password: { type: String, required: true, minlength: 6, select: false },

    /** @type {string} Optional profile avatar URL or path. */
    image: { type: String, trim: true },

    /**
     * @type {mongoose.Types.ObjectId[]} References to events saved by the user.
     * @see {@link models/event} Relates this array to the Event collection.
     */
    savedEvents: [{ type: Schema.Types.ObjectId, ref: 'Event' }]
  },
  {
    timestamps: true
  }
);

/**
 * User Model.
 * Provides the interface for database operations (CRUD) on the 'users' collection.
 */
export default mongoose.model('User', userSchema);