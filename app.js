// app.js
const authApi = require('./api/auth.js');

App({
  onLaunch() {
    // 小程序启动时，检查登录状态
    this.checkLogin();
  },

  checkLogin() {
    if (!authApi.checkToken()) {
      // 如果本地没有 Token，则执行登录流程
      console.log("本地无 Token，开始执行登录...");
      authApi.login().then(res => {
        console.log("自动登录成功！");
        // 可以在这里获取用户信息，并存入 globalData
        // this.globalData.userInfo = ...
      }).catch(err => {
        console.error("自动登录失败", err);
        wx.showToast({
          title: '登录失败，请检查网络',
          icon: 'none'
        });
      });
    } else {
      console.log("本地存在 Token，用户已登录。");
      // TODO: 可以在这里加一个 token 有效性校验的接口
    }
  },

  globalData: {
    userInfo: null
  }
})
