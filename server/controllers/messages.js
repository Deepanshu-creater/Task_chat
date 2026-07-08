const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// @route   GET api/messages/conversations
// @desc    Get recent conversations with user details and last message
// @access  Private
router.get('/conversations', auth, async (req, res) => {
  const currentUserId = req.user.id;

  try {
    // Find all messages sent or received by current user
    const allMessages = await db.Message.find({
      $or: [
        { sender: currentUserId },
        { recipient: currentUserId }
      ]
    });

    // Group by other user ID to find the last message of each conversation
    const conversationMap = {};
    for (const msg of allMessages) {
      const senderId = msg.sender.toString();
      const recipientId = msg.recipient.toString();
      const otherUserId = senderId === currentUserId.toString() ? recipientId : senderId;

      if (!conversationMap[otherUserId] || new Date(msg.createdAt) > new Date(conversationMap[otherUserId].createdAt)) {
        conversationMap[otherUserId] = msg;
      }
    }

    // Resolve user details for each conversation partner
    const conversations = [];
    for (const otherUserId in conversationMap) {
      const user = await db.User.findById(otherUserId);
      if (user) {
        conversations.push({
          user: {
            id: user._id,
            username: user.username,
            email: user.email,
            avatarColor: user.avatarColor
          },
          lastMessage: {
            content: conversationMap[otherUserId].content,
            sender: conversationMap[otherUserId].sender,
            createdAt: conversationMap[otherUserId].createdAt
          }
        });
      }
    }

    // Sort by last message time descending (most recent first)
    conversations.sort((a, b) => new Date(b.lastMessage.createdAt) - new Date(a.lastMessage.createdAt));

    res.json(conversations);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error retrieving conversations' });
  }
});

// @route   GET api/messages/:userId
// @desc    Get messages between current user and target user
// @access  Private
router.get('/:userId', auth, async (req, res) => {
  const currentUserId = req.user.id;
  const targetUserId = req.params.userId;

  try {
    const messages = await db.Message.find({
      $or: [
        { sender: currentUserId, recipient: targetUserId },
        { sender: targetUserId, recipient: currentUserId }
      ]
    });

    res.json(messages);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error retrieving messages' });
  }
});

module.exports = router;
