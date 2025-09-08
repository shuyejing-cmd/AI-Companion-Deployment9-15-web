const config = require('../config.js');

// 定义后端的 Token key，用于本地存储
const TOKEN_KEY = 'access_token';

const request = (options) => {
  return new Promise((resolve, reject) => {
    // 从本地缓存中获取 Token
    const token = wx.getStorageSync(TOKEN_KEY);

    // 统一设置请求头
    const header = {
      ...options.header,
      'Content-Type': 'application/json',
    };

    // 如果 Token 存在，则附加到 Authorization 请求头
    if (token) {
      header['Authorization'] = `Bearer ${token}`;
    }

    wx.request({
      url: config.baseUrl + options.url,
      method: options.method || 'GET',
      data: options.data || {},
      header: header,
      success: (res) => {
        // 对 HTTP 状态码进行判断
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else if (res.statusCode === 401) {
          // 如果是 401 未授权错误，可以引导用户重新登录
          console.error("Token 无效或已过期，需要重新登录");
          // wx.navigateTo({ url: '/pages/login/login' }); // 示例：跳转到登录页
          reject(res.data);
        } else {
          // 其他错误情况
          wx.showToast({
            title: res.data.detail || '服务器错误',
            icon: 'none'
          });
          reject(res.data);
        }
      },
      fail: (err) => {
        wx.showToast({
          title: '网络请求失败',
          icon: 'none'
        });
        reject(err);
      }
    });
  });
};

module.exports = request;