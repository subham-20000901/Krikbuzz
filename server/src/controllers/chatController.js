import * as chatService from '../services/chatService.js';

export async function send(req, res, next) {
  try {
    const message = await chatService.sendMessage(
      req.user._id,
      req.user.name,
      req.params.id,
      req.body.text
    );
    res.status(201).json({ message });
  } catch (error) {
    next(error);
  }
}

export async function recent(req, res, next) {
  try {
    const messages = await chatService.getRecentMessages(req.params.id);
    res.status(200).json({ messages });
  } catch (error) {
    next(error);
  }
}
