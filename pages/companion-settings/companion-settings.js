const knowledgeApi = require('../../api/knowledge.js');

Page({
  data: {
    companionId: null,
    companionName: '',
    knowledgeFiles: [],
    isLoading: true,
    statusMap: {
      'INDEXED': '已就绪',
      'PROCESSING': '处理中',
      'UPLOADED': '待处理',
      'FAILED': '失败'
    }
  },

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
    wx.setNavigationBarTitle({
      title: `${options.name} - 设置`
    });
  },

  onShow() {
    // 每次进入页面都刷新文件列表
    this.fetchKnowledgeFiles();
  },

  async fetchKnowledgeFiles() {
    this.setData({ isLoading: true });
    try {
      const files = await knowledgeApi.getKnowledgeFiles(this.data.companionId);
      // 简单处理一下时间格式，方便显示
      const formattedFiles = files.map(file => ({
        ...file,
        formatted_created_at: new Date(file.created_at).toLocaleString()
      }));
      this.setData({
        knowledgeFiles: formattedFiles,
        isLoading: false
      });
    } catch (err) {
      console.error("获取文件列表失败", err);
      this.setData({ isLoading: false });
    }
  },

  handleUploadFile() {
    wx.chooseMessageFile({
      count: 1, // 只允许选一个
      type: 'file',
      success: async (res) => {
        const tempFilePath = res.tempFiles[0].path;
        wx.showLoading({ title: '正在上传...' });
        try {
          await knowledgeApi.uploadKnowledgeFile(this.data.companionId, tempFilePath);
          wx.hideLoading();
          wx.showToast({ title: '上传成功！', icon: 'success' });
          // 上传成功后，延迟一小会再刷新列表，等待后端处理
          setTimeout(() => {
            this.fetchKnowledgeFiles();
          }, 1500);
        } catch (err) {
          wx.hideLoading();
          // API 模块中已有统一的错误提示
        }
      }
    })
  },

  handleDeleteFile(e) {
    const fileId = e.currentTarget.dataset.fileid;
    wx.showModal({
      title: '确认删除',
      content: '删除后，AI伙伴将无法再访问该文件中的知识，确定吗？',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '正在删除...' });
          try {
            await knowledgeApi.deleteKnowledgeFile(fileId);
            wx.hideLoading();
            wx.showToast({ title: '删除成功', icon: 'success' });
            // 立即刷新列表
            this.fetchKnowledgeFiles();
          } catch (err) {
            wx.hideLoading();
          }
        }
      }
    });
  },

  onPullDownRefresh() {
    this.fetchKnowledgeFiles().then(() => {
      wx.stopPullDownRefresh();
    });
  }
});