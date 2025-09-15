const request = require('./request.js');

/**
 * 获取当前用户的所有 AI 伙伴
 */
const getCompanions = () => {
  return request({
    url: '/companions/',
    method: 'GET'
  });
};

/**
 * 创建一个新的 AI 伙伴
 */
const createCompanion = (companionData) => {
  return request({
    url: '/companions/',
    method: 'POST',
    data: companionData
  });
};

// --- ↓↓↓ 新增：获取单个伙伴信息的函数 ↓↓↓ ---
/**
 * 根据 ID 获取单个 AI 伙伴的详细信息
 * @param {string} companionId - 伙伴的 ID
 */
const getCompanionById = (companionId) => {
  return request({
    url: `/companions/${companionId}`,
    method: 'GET'
  });
};

// --- ↓↓↓ 新增：更新伙伴信息的函数 ↓↓↓ ---
/**
 * 更新一个已存在的 AI 伙伴
 * @param {string} companionId - 伙伴的 ID
 * @param {object} companionData - 包含要更新的伙伴信息
 */
const updateCompanion = (companionId, companionData) => {
  return request({
    url: `/companions/${companionId}`,
    method: 'PATCH',
    data: companionData
  });
};

module.exports = {
  getCompanions,
  createCompanion,
  getCompanionById, // 导出新函数
  updateCompanion  // 导出新函数
};