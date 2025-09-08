const request = require('./request.js');
const TOKEN_KEY = 'access_token';

/**
 * 微信登录并获取 Token
 */
const login = () => {
  return new Promise((resolve, reject) => {
    // 1. 调用 wx.login 获取 code
    wx.login({
      success: (res) => {
        if (res.code) {
          // 2. 将 code 发送到我们的后端
          request({
            url: '/auth/wechat',
            method: 'POST',
            data: {
              code: res.code
            }
          }).then(loginRes => {
            // 3. 登录成功，将 Token 保存到本地缓存
            wx.setStorageSync(TOKEN_KEY, loginRes.access_token);
            console.log("登录成功，Token 已保存！");
            resolve(loginRes);
          }).catch(err => {
            console.error("后端登录失败", err);
            reject(err);
          });
        } else {
          console.error('wx.login 失败！' + res.errMsg);
          reject(res);
        }
      },
      fail: (err) => {
        console.error("调用 wx.login 接口失败", err);
        reject(err);
      }
    });
  });
};

/**
 * 检查本地是否有 Token
 */
const checkToken = () => {
  return !!wx.getStorageSync(TOKEN_KEY);
};

module.exports = {
  login,
  checkToken
};