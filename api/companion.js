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

/**
 * 【【【新增的函数】】】
 * 创建一个新的 AI 伙伴
 * @param {object} companionData - 包含伙伴信息（name, description等）的对象
 */
const createCompanion = (companionData) => {
  return request({
    url: '/companions/', // 对应后端的 POST /api/v1/companions/
    method: 'POST',
    data: companionData // 将表单数据作为请求体发送
  });
};

module.exports = {
  getCompanions,
  createCompanion // 导出新函数
};