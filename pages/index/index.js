// index.js
const companionApi = require('../../api/companion.js');
const chatApi = require('../../api/chat.js'); 
const app = getApp();

Page({
  data: {
    companionList: [],
    isLoading: true,
    // 【【【关键修改 1：变量名保持一致】】】
    isMenuShow: false, // 将 showAddMenu 修改为 isMenuShow
  },

  onLoad(options) {
    this.fetchCompanions();
  },
  
  onShow() {
    if(!this.data.isLoading) {
      this.fetchCompanions();
    }
  },

  fetchCompanions() {
    this.setData({ isLoading: true });
    companionApi.getCompanions()
      .then(res => {
        this.setData({
          companionList: res,
          isLoading: false
        });
      })
      .catch(err => {
        console.error("获取伙伴列表失败", err);
        this.setData({ isLoading: false });
        wx.showToast({ title: '加载失败', icon: 'none' });
      });
  },

  // 【【【关键修改 2：函数名保持一致】】】
  toggleMenu() { // 将 toggleAddMenu 修改为 toggleMenu
    this.setData({
      isMenuShow: !this.data.isMenuShow
    });
  },

  goToAddCompanion() {
    // 先隐藏菜单，避免返回时还开着
    this.setData({
      isMenuShow: false // 同样，这里也需要修改变量名
    });
    wx.navigateTo({
      url: '/pages/companion-form/companion-form'
    });
  },

  async goToChat(event) {
    const { id, name, avatar } = event.currentTarget.dataset;
    
    wx.showLoading({ title: '正在进入...', mask: true }); // 增加一个短暂的加载提示

    try {
      // 步骤 A: 在跳转前，先预加载第一页的聊天记录
      const historyMessages = await chatApi.getMessages(id, 20); // 先加载20条

      // 步骤 B: 将预加载的数据存入全局变量
      app.globalData.prefetchedMessages = historyMessages;

      wx.hideLoading();

      // 步骤 C: 数据准备好后，再执行跳转
      wx.navigateTo({
        url: `/pages/chat/chat?id=${id}&name=${name}&avatar=${avatar}`
      });

    } catch (err) {
      wx.hideLoading();
      console.error("预加载聊天记录失败", err);
      wx.showToast({ title: '进入失败，请重试', icon: 'none' });
    }
  },

  onPullDownRefresh() {
    this.fetchCompanions().then(() => {
      wx.stopPullDownRefresh();
    });
  }
});