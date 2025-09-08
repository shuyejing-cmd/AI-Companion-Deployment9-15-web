// pages/chat/chat.js (最终整合版)

const TOKEN_KEY = 'access_token';
const config = require('../../config.js'); // 假设你的 config.js 在项目根目录

Page({
  data: {
    companionId: null,
    companionAvatar: '',
    companionName: '',
    userAvatar: '/images/user-avatar.png', // 默认用户头像
    messages: [], // 聊天消息列表
    inputValue: '',
    isSending: false,     // AI 是否正在回复（用于禁用发送按钮）
    socketOpen: false,    // WebSocket 是否已连接
    scrollTop: 99999,     // 用于控制滚动到底部
  },

  socketTask: null, // 在 Page 实例上存储 socketTask

  onLoad(options) {
    // 页面加载时，从其他页面跳转过来的参数中获取伙伴信息
    const { id, name, avatar } = options;
    if (!id || !name) {
      wx.showToast({ title: '参数错误', icon: 'none' });
      wx.navigateBack();
      return;
    }

    this.setData({ 
      companionId: id,
      companionName: name,
      companionAvatar: avatar 
    });
    
    // 设置导航栏标题为伙伴名称
    wx.setNavigationBarTitle({ title: name });
    this.connectWebSocket();
  },

  onUnload() {
    // 页面卸载时，主动关闭 WebSocket 连接
    this.closeWebSocket();
  },

  connectWebSocket() {
    const token = wx.getStorageSync(TOKEN_KEY);
    if (!token) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      // 在实际项目中，这里可以跳转到登录页
      // wx.navigateTo({ url: '/pages/login/login' });
      wx.navigateBack();
      return;
    }

    // --- 核心修改：对 Token 进行 URL 编码 ---
    const encodedToken = encodeURIComponent(token);
    
    // 构造 WebSocket URL，注意替换协议和拼接路径
    const wsUrl = config.baseUrl.replace('http', 'ws') + `/chat/ws/${this.data.companionId}?token=${encodedToken}`;

    console.log("正在连接 WebSocket (Token 已编码):", wsUrl);

    this.socketTask = wx.connectSocket({ url: wsUrl });
    // 统一处理 WebSocket 的所有生命周期事件
    this.onWebSocketEvents();
  },
  
  closeWebSocket() {
    if (this.socketTask && this.data.socketOpen) {
      this.socketTask.close({ code: 1000, reason: '用户离开页面' });
    }
  },

  onWebSocketEvents() {
    if (!this.socketTask) return;

    this.socketTask.onOpen(() => {
      console.log('WebSocket 连接已打开！');
      this.setData({ socketOpen: true });
    });

    this.socketTask.onClose((res) => {
      console.log('WebSocket 连接已关闭！', res);
      this.setData({ socketOpen: false, isSending: false });
    });

    this.socketTask.onError((res) => {
      console.error('WebSocket 连接出错！', res);
      this.setData({ isSending: false, socketOpen: false });
      wx.showToast({ title: '连接出错，请检查网络和后台服务', icon: 'none' });
    });

    this.socketTask.onMessage((res) => {
      const receivedText = res.data;
      
      // 检查流结束标志
      if (receivedText === '[END_OF_STREAM]') {
        this.setData({ isSending: false });
        wx.setNavigationBarTitle({ title: this.data.companionName });
        // 标记最后一条 AI 消息为“完成”状态，停止光标动画等
        const lastMessageIndex = this.data.messages.length - 1;
        if (lastMessageIndex >= 0 && this.data.messages[lastMessageIndex].role === 'ai') {
          this.setData({ [`messages[${lastMessageIndex}].done`]: true });
        }
        return;
      }
      
      // 检查错误标志
      if(receivedText.startsWith('[ERROR]')) {
        wx.showToast({ title: 'AI 思考时出错了', icon: 'none' });
        this.setData({ isSending: false });
        wx.setNavigationBarTitle({ title: this.data.companionName });
        return;
      }

      // 处理正常的流式消息
      const messages = this.data.messages;
      const lastMessage = messages[messages.length - 1];

      // 如果最后一条消息是 AI 发的且未完成，则追加内容
      if (lastMessage && lastMessage.role === 'ai' && !lastMessage.done) {
        const updatedContent = lastMessage.content + receivedText;
        this.setData({ [`messages[${messages.length - 1}].content`]: updatedContent });
      } else {
        // 否则，创建一条新的 AI 消息
        const newAiMessage = {
          _id: 'ai_' + Date.now(), // 简单的唯一 ID，用于 wxml 的 wx:key
          role: 'ai',
          content: receivedText,
          done: false, // 标记为未完成，用于可能的打字机效果
        };
        this.setData({ messages: [...messages, newAiMessage] });
      }
      // 实时滚动到底部
      this.scrollToBottom();
    });
  },
  
  onInput(event) {
    this.setData({ inputValue: event.detail.value });
  },

  sendMessage() {
    const userMessage = this.data.inputValue.trim();
    // 防止发送空消息或在 AI 回复时重复发送
    if (!userMessage || this.data.isSending || !this.data.socketOpen) return;
    
    // 提升用户体验：发送后立即改变导航栏标题
    wx.setNavigationBarTitle({ title: '对方正在输入中...' });

    // 立即在界面上显示用户发送的消息
    const newUserMessage = {
      _id: 'user_' + Date.now(),
      role: 'user',
      content: userMessage,
      avatar: this.data.userAvatar
    };

    this.setData({
      messages: [...this.data.messages, newUserMessage],
      inputValue: '',
      isSending: true,
    });
    
    // 创建一条空的 AI 消息占位，用于接收流式数据
    const newAiMessage = {
      _id: 'ai_' + Date.now(),
      role: 'ai',
      content: '',
      done: false,
    };
    this.setData({ messages: [...this.data.messages, newAiMessage] });
    
    this.scrollToBottom();

    // 通过 WebSocket 发送消息到后端
    this.socketTask.send({
      data: userMessage,
      fail: (err) => {
        console.error("消息发送失败", err);
        wx.setNavigationBarTitle({ title: this.data.companionName });
        this.setData({ isSending: false });
        wx.showToast({ title: '发送失败', icon: 'none' });
      }
    });
  },

  // 滚动到底部的辅助函数
  scrollToBottom() {
    this.setData({ scrollTop: this.data.scrollTop + 1000 });
  }
});