// api/chat.js
const request = require('./request.js');

/**
 * 获取历史聊天记录
 * @param {string} companionId - 伙伴的ID
 */
const getMessages = (companionId) => {
  return request({
    url: `/chat/messages/${companionId}`, // 对应后端的 GET /api/v1/chat/messages/{companion_id}
    method: 'GET',
  });
};

module.exports = {
  getMessages,
};