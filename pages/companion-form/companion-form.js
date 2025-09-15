const companionApi = require('../../api/companion.js');

Page({
  data: {
    form: {
      id: null, // 新增 id 字段，用于编辑模式
      name: '',
      description: '',
      instructions: '',
      seed: '',
      src: '',
    },
    mode: 'create', // 新增 mode 字段，默认为 'create'
  },

  onLoad(options) {
    if (options.mode === 'edit' && options.id) {
      // --- 编辑模式 ---
      this.setData({
        mode: 'edit',
        'form.id': options.id
      });
      wx.setNavigationBarTitle({ title: '编辑伙伴' });
      this.loadCompanionData(options.id);
    } else {
      // --- 创建模式 ---
      this.setData({
        mode: 'create',
        form: { // 重置表单
          id: null, name: '', description: '一个新建的AI伙伴',
          instructions: '', seed: '', src: ''
        }
      });
      wx.setNavigationBarTitle({ title: '创建新的AI伙伴' });
    }
  },

  async loadCompanionData(companionId) {
    wx.showLoading({ title: '加载数据...' });
    try {
      const companionData = await companionApi.getCompanionById(companionId);
      this.setData({
        form: companionData
      });
      wx.hideLoading();
    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  handleInput(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    this.setData({
      [`form.${field}`]: value
    });
  },

  // ... (chooseAvatar, onGenderChange 等其他辅助函数保持不变) ...

  async handleSubmit() {
    // 1. 校验 (保持不变)
    if (!this.data.form.name || !this.data.form.instructions) {
      wx.showToast({ title: '昵称和角色设定不能为空', icon: 'none' });
      return;
    }

    const dataToSubmit = {
      name: this.data.form.name,
      description: this.data.form.description,
      instructions: this.data.form.instructions,
      seed: this.data.form.seed || `我是${this.data.form.name}，很高兴认识你！`,
      src: this.data.form.src,
    };
    
    wx.showLoading({ title: '正在保存...' });

    try {
      if (this.data.mode === 'edit') {
        // --- 编辑模式：调用 update API ---
        await companionApi.updateCompanion(this.data.form.id, dataToSubmit);
      } else {
        // --- 创建模式：调用 create API ---
        await companionApi.createCompanion(dataToSubmit);
      }
      
      wx.hideLoading();
      wx.showToast({ title: '保存成功！', icon: 'success' });

      setTimeout(() => {
        wx.navigateBack();
      }, 1500);

    } catch (err) {
      wx.hideLoading();
      // 错误已在 request.js 中统一处理
    }
  },
});