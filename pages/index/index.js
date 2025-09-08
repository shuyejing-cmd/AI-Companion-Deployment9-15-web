// index.js
const companionApi = require('../../api/companion.js');

Page({
  data: {
    companionList: [], // 用于存储 AI 伙伴列表
    isLoading: true, // 用于显示加载状态
  },

  onLoad(options) {
    this.fetchCompanions();
  },
  
  // onShow 会在每次页面展示时触发，可以用于刷新数据
  onShow() {
    // 如果不是第一次加载，可以考虑在这里也刷新列表
    if(!this.data.isLoading) {
      this.fetchCompanions();
    }
  },

  // 从后端获取伙伴列表
  fetchCompanions() {
    this.setData({ isLoading: true });
    companionApi.getCompanions()
      .then(res => {
        // 后续可以处理 res 里的数据，比如加上最后一条消息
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

  // 点击列表项，跳转到聊天页面
  goToChat(event) {
    const companionId = event.currentTarget.dataset.id;
    const companionName = event.currentTarget.dataset.name;
    
    // 通过 URL 参数传递伙伴的 ID 和名字
    wx.navigateTo({
      url: `/pages/chat/chat?id=${companionId}&name=${companionName}`
    });
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.fetchCompanions().then(() => {
      wx.stopPullDownRefresh(); // 停止下拉刷新动画
    });
  }
});