import User from "../models/user.model.js";
import Message from "../models/message.model.js";

import cloudinary from "../lib/cloudinary.js";
import { getReceiverSocketId, io } from "../lib/socket.js";

export const getUsersForSidebar = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;
    const filteredUsers = await User.find({ _id: { $ne: loggedInUserId } }).select("-password");

    res.status(200).json(filteredUsers);
  } catch (error) {
    console.error("Error in getUsersForSidebar: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { id: userToChatId } = req.params;
    const myId = req.user._id;

    const messages = await Message.find({
      $or: [
        { senderId: myId, receiverId: userToChatId },
        { senderId: userToChatId, receiverId: myId },
      ],
    });

    res.status(200).json(messages);
  } catch (error) {
    console.log("Error in getMessages controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const markMessagesAsRead = async (req, res) => {
  try {
    const { id: senderId } = req.params; // senderId is the person whose messages we're marking as read
    const receiverId = req.user._id; // Current user is the one reading the messages

    // Mark all unread messages from this sender as read
    const updatedMessages = await Message.updateMany(
      {
        senderId: senderId,
        receiverId: receiverId,
        read: false
      },
      {
        read: true,
        readAt: new Date()
      }
    );

    // Emit read receipts to the sender
    const senderSocketId = getReceiverSocketId(senderId);
    if (senderSocketId) {
      const messages = await Message.find({
        senderId: senderId,
        receiverId: receiverId,
        read: true,
        readAt: { $exists: true }
      }).select('_id readAt');

      io.to(senderSocketId).emit("messagesRead", {
        messages: messages,
        readBy: receiverId
      });
    }

    res.status(200).json({ modifiedCount: updatedMessages.modifiedCount });
  } catch (error) {
    console.log("Error in markMessagesAsRead controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteMessage = async (req, res) => {
  try {
    const { id: messageId } = req.params;
    const userId = req.user._id;

    // Find the message and verify ownership
    const message = await Message.findById(messageId);
    
    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    // Only allow sender to delete their own messages
    if (message.senderId.toString() !== userId.toString()) {
      return res.status(403).json({ error: "You can only delete your own messages" });
    }

    await Message.findByIdAndDelete(messageId);

    // Emit deletion event to both users
    const receiverSocketId = getReceiverSocketId(message.receiverId);
    const senderSocketId = getReceiverSocketId(message.senderId);
    
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("messageDeleted", { messageId, deletedBy: userId });
    }
    if (senderSocketId) {
      io.to(senderSocketId).emit("messageDeleted", { messageId, deletedBy: userId });
    }

    res.status(200).json({ message: "Message deleted successfully" });
  } catch (error) {
    console.log("Error in deleteMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteMultipleMessages = async (req, res) => {
  try {
    const { messageIds } = req.body;
    const userId = req.user._id;

    if (!messageIds || !Array.isArray(messageIds) || messageIds.length === 0) {
      return res.status(400).json({ error: "Message IDs are required" });
    }

    // Find messages and verify ownership
    const messages = await Message.find({ 
      _id: { $in: messageIds },
      senderId: userId 
    });

    if (messages.length !== messageIds.length) {
      return res.status(403).json({ error: "You can only delete your own messages" });
    }

    await Message.deleteMany({ 
      _id: { $in: messageIds },
      senderId: userId 
    });

    // Emit deletion events
    const affectedUsers = [...new Set(messages.map(msg => msg.receiverId.toString()))];
    
    affectedUsers.forEach(receiverId => {
      const receiverSocketId = getReceiverSocketId(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("multipleMessagesDeleted", { messageIds, deletedBy: userId });
      }
    });

    const senderSocketId = getReceiverSocketId(userId);
    if (senderSocketId) {
      io.to(senderSocketId).emit("multipleMessagesDeleted", { messageIds, deletedBy: userId });
    }

    res.status(200).json({ message: `${messages.length} messages deleted successfully` });
  } catch (error) {
    console.log("Error in deleteMultipleMessages controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteWholeChat = async (req, res) => {
  try {
    const { id: otherUserId } = req.params;
    const userId = req.user._id;

    // Delete all messages between these two users
    const result = await Message.deleteMany({
      $or: [
        { senderId: userId, receiverId: otherUserId },
        { senderId: otherUserId, receiverId: userId }
      ]
    });

    // Emit deletion event to both users
    const otherUserSocketId = getReceiverSocketId(otherUserId);
    const currentUserSocketId = getReceiverSocketId(userId);
    
    if (otherUserSocketId) {
      io.to(otherUserSocketId).emit("wholeChatDeleted", { deletedBy: userId, withUser: userId });
    }
    if (currentUserSocketId) {
      io.to(currentUserSocketId).emit("wholeChatDeleted", { deletedBy: userId, withUser: otherUserId });
    }

    res.status(200).json({ 
      message: "Chat deleted successfully", 
      deletedCount: result.deletedCount 
    });
  } catch (error) {
    console.log("Error in deleteWholeChat controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { text, image } = req.body;
    const { id: receiverId } = req.params;
    const senderId = req.user._id;

    let imageUrl;
    if (image) {
      // Upload base64 image to cloudinary
      const uploadResponse = await cloudinary.uploader.upload(image);
      imageUrl = uploadResponse.secure_url;
    }

    const newMessage = new Message({
      senderId,
      receiverId,
      text,
      image: imageUrl,
    });

    await newMessage.save();

    const receiverSocketId = getReceiverSocketId(receiverId);
    if (receiverSocketId) {
      // Mark message as delivered when receiver is online
      newMessage.delivered = true;
      newMessage.deliveredAt = new Date();
      await newMessage.save();
      
      io.to(receiverSocketId).emit("newMessage", newMessage);
      
      // Emit delivery confirmation back to sender
      const senderSocketId = getReceiverSocketId(senderId);
      if (senderSocketId) {
        io.to(senderSocketId).emit("messageDelivered", {
          messageId: newMessage._id,
          deliveredAt: newMessage.deliveredAt
        });
      }
    }

    res.status(201).json(newMessage);
  } catch (error) {
    console.log("Error in sendMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
