Page({
    /**
     * 页面的初始数据
     */
    data: {
      companionId: null,
      companionName: '',
    },
  
    /**
     * 生命周期函数--监听页面加载
     */
    onLoad(options) {
      if (!options.id || !options.name) {
        wx.showToast({ title: '参数错误', icon: 'none' });
        wx.navigateBack();
        return;
      }
      this.setData({
        companionId: options.id,
        companionName: options.name
      });
    },
  
    /**
     * 导航到“知识库管理”页面
     */
    navigateToKnowledgeSettings() {
      wx.navigateTo({
        url: `/pages/companion-settings/companion-settings?id=${this.data.companionId}&name=${this.data.companionName}`
      });
    },
  
    /**
     * 导航到“修改人设”页面
     * 我们将复用 companion-form 页面，并传入 'edit' 模式。
     */
    navigateToEditPersona() {
      wx.navigateTo({
        // 传入 mode=edit 和伙伴的 id，通知表单页面进入“编辑”状态
        url: `/pages/companion-form/companion-form?mode=edit&id=${this.data.companionId}`
      });
    }
  });