const config = require('../config.js');
const TOKEN_KEY = 'access_token';

// 引入 auth.js 中的 login 函数，用于重新登录
// 注意：为了避免循环依赖，我们需要稍微改造一下 auth.js
const authApi = require('./auth.js');

let isRelogging = false; // 一个锁，防止因并发请求而多次执行重登
let requestQueue = []; // 一个队列，用于暂存因 Token 失效而失败的请求

const request = (options) => {
  return new Promise((resolve, reject) => {
    const token = wx.getStorageSync(TOKEN_KEY);

    const header = {
      ...options.header,
      'Content-Type': 'application/json',
    };

    if (token) {
      header['Authorization'] = `Bearer ${token}`;
    }

    wx.request({
      url: config.baseUrl + options.url,
      method: options.method || 'GET',
      data: options.data || {},
      header: header,
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else if (res.statusCode === 401 || res.statusCode === 403) {
          // --- ↓↓↓ 这是本次改造的核心逻辑 ↓↓↓ ---
          // 401 或 403 意味着 Token 无效或过期，需要重新登录
          
          // 1. 将当前失败的请求暂存到队列中
          requestQueue.push(() => resolve(request(options)));

          // 2. 如果不是正在重登，则加锁并开始执行重登逻辑
          if (!isRelogging) {
            isRelogging = true;
            console.log("Token失效，开始静默重新登录...");
            
            authApi.login().then(loginRes => {
              console.log("静默重登成功！执行暂存的请求...");
              isRelogging = false;
              // 3. 重登成功后，遍历并执行队列中所有暂存的请求
              requestQueue.forEach(retryRequest => retryRequest());
              // 4. 清空队列
              requestQueue = [];
            }).catch(loginErr => {
              isRelogging = false;
              console.error("静默重登失败", loginErr);
              // 如果重登也失败了，才真正地向用户报错
              wx.showToast({ title: '会话已过期，请重启小程序', icon: 'none' });
              reject(loginErr);
            });
          }
          // --- ↑↑↑ 核心逻辑结束 ↑↑↑ ---
        } else {
          // 其他服务器错误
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