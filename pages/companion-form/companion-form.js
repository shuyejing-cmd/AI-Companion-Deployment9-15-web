// 导入我们刚刚修改的 API 模块
const companionApi = require('../../api/companion.js');

Page({
  data: {
    // 初始化表单数据结构
    form: {
      name: '',
      description: '一个新建的AI伙伴', // description 是必填项，我们先给个默认值
      instructions: '',
      seed: '',
      src: '', // 头像 URL
      // gender: 'NONE' // 性别字段暂时保留，但不提交
    }
  },

  handleInput(e) {
    // 从事件中获取我们自定义的 data-field 属性，这里会得到 'name'
    const field = e.currentTarget.dataset.field;
    // 获取输入框的最新值
    const value = e.detail.value;

    // 使用小程序 setData 的高级用法，动态更新 form 对象里的指定字段
    this.setData({
      [`form.${field}`]: value
    });
  },

  // --- 表单处理函数 ---
  onGenderChange(e) {
    this.setData({
      'form.gender': e.detail.value
    });
  },

  chooseAvatar() {
    // TODO: 头像上传功能
    // 小程序中，通常需要调用 wx.chooseMedia 上传到自己的服务器或云存储
    // 然后将返回的 URL 存到 form.src 中
    wx.showToast({ title: '头像上传功能待开发', icon: 'none' });
  },

  // --- 核心提交逻辑 ---
  handleSubmit() {
    // 1. 简单的前端校验
    if (!this.data.form.name) {
      wx.showToast({ title: '伙伴昵称不能为空', icon: 'none' });
      return;
    }
    if (!this.data.form.instructions) {
      wx.showToast({ title: '角色设定不能为空', icon: 'none' });
      return;
    }

    // 显示加载动画，防止用户重复点击
    wx.showLoading({ title: '正在创建...' });

    // 2. 准备要提交到后端的数据
    const dataToSubmit = {
        name: this.data.form.name,
        description: this.data.form.description, // 使用默认值或用户输入的值
        instructions: this.data.form.instructions,
        seed: this.data.form.seed || `我是${this.data.form.name}，很高兴认识你！`, // 如果 seed 为空，给一个默认值
        src: this.data.form.src,
    };

    // 3. 调用 API 函数
    companionApi.createCompanion(dataToSubmit)
      .then(res => {
        wx.hideLoading();
        wx.showToast({
          title: '创建成功！',
          icon: 'success',
        });

        // 4. 成功后延时一小会，然后返回首页
        setTimeout(() => {
          wx.navigateBack();
        }, 1500);
      })
      .catch(err => {
        wx.hideLoading();
        // 错误处理已在 request.js 中统一完成，这里只打印日志
        console.error("创建伙伴失败", err);
      });
  },

  onLoad(options) {
    wx.setNavigationBarTitle({
      title: '创建新的AI伙伴',
    })
  }
});