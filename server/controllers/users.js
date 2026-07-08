const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// @route   GET api/users
// @desc    Get all users or search users (excluding self)
// @access  Private
router.get('/', auth, async (req, res) => {
  const searchQuery = req.query.search;
  const currentUserId = req.user.id;

  try {
    let query = {};

    if (searchQuery) {
      const searchRegex = new RegExp(searchQuery, 'i');
      query = {
        $or: [
          { username: searchRegex },
          { email: searchRegex }
        ]
      };
    }

    const users = await db.User.find(query);

    // Map and filter out the current logged-in user
    const filteredUsers = users
      .filter(user => user._id.toString() !== currentUserId.toString())
      .map(user => ({
        id: user._id,
        username: user.username,
        email: user.email,
        avatarColor: user.avatarColor
      }));

    res.json(filteredUsers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error searching users' });
  }
});

module.exports = router;
