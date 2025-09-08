const request = require('./request.js');

/**
 * 获取当前用户的所有 AI 伙伴
 */
const getCompanions = () => {
  return request({
    url: '/companions/', // 对应后端的 GET /api/v1/companions/
    method: 'GET'
  });
};

module.exports = {
  getCompanions
};