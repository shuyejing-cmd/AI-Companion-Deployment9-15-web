const request = require('./request.js');
const config = require('../config.js');

/**
 * 获取指定伙伴的知识文件列表
 * @param {string} companionId - 伙伴的 ID
 */
const getKnowledgeFiles = (companionId) => {
  return request({
    url: `/companions/${companionId}/knowledge`,
    method: 'GET'
  });
};

/**
 * 删除指定的知识文件
 * @param {string} fileId - 文件的 ID
 */
const deleteKnowledgeFile = (fileId) => {
  return request({
    url: `/knowledge/${fileId}`,
    method: 'DELETE'
  });
};

/**
 * 上传一个新的知识文件
 * @param {string} companionId - 伙伴的 ID
 * @param {string} filePath - 微信选择文件后返回的临时文件路径
 */
const uploadKnowledgeFile = (companionId, filePath) => {
  const token = wx.getStorageSync('access_token');
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: config.baseUrl + `/companions/${companionId}/knowledge`,
      filePath: filePath,
      name: 'file', // 必须与后端 FastAPI File(...) 的参数名一致
      header: {
        'Authorization': `Bearer ${token}`
      },
      success: (res) => {
        // 注意：wx.uploadFile 返回的 res.data 是字符串，需要手动解析
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(JSON.parse(res.data));
        } else {
          console.error("上传失败", res);
          wx.showToast({ title: '上传失败，请重试', icon: 'none' });
          reject(res);
        }
      },
      fail: (err) => {
        console.error("网络请求失败", err);
        wx.showToast({ title: '网络请求失败', icon: 'none' });
        reject(err);
      }
    });
  });
};

module.exports = {
  getKnowledgeFiles,
  deleteKnowledgeFile,
  uploadKnowledgeFile
};