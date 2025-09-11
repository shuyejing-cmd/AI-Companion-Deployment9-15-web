// pages/chat/chat.js

// 导入聊天记录相关的 API
const chatApi = require('../../api/chat.js'); 
const TOKEN_KEY = 'access_token';
const config = require('../../config.js');
const app = getApp();

Page({
    data: {
      companionId: null,
      companionAvatar: '',
      companionName: '',
      userAvatar: '/images/user-avatar.png',
      messages: [],
      inputValue: '',
      isSending: false,
      socketOpen: false,
      scrollTop: 99999,
    },
  
    socketTask: null,
  
    onLoad(options) {
      const { id, name, avatar } = options;
      if (!id || !name) {
        wx.showToast({ title: '参数错误', icon: 'none' });
        wx.navigateBack();
        return;
      }
  
      this.setData({ 
        companionId: id,
        companionName: name,
        companionAvatar: avatar || '/images/default-avatar.png'
      });
      
      wx.setNavigationBarTitle({ title: name });
      
      // --- 【【【关键修改：消费预加载数据】】】 ---
      // 1. 检查全局变量中是否存在预加载好的消息
      if (app.globalData.prefetchedMessages) {
        console.log("命中预加载数据，立即渲染！");
        // 2. 如果有，立即使用这批数据进行首次渲染
        this.initialRender(app.globalData.prefetchedMessages);
        // 3. 用完后必须清空，避免影响下一个聊天窗口
        app.globalData.prefetchedMessages = null; 
      } else {
        console.log("未命中预加载，常规加载历史记录...");
        // 4. 如果没有（比如通过分享链接直接进入），则走原来的常规加载流程
        this.loadHistoryMessages();
      }
      
      this.connectWebSocket();
    },
    
    // --- 【【【新增：专门用于首次渲染的函数】】】 ---
    initialRender(messages) {
      // 确保历史消息的光标不会闪烁
      messages.forEach(msg => msg.done = true);
      const processedMessages = this.processMessages(messages);
      this.setData({ messages: processedMessages });
      this.scrollToBottom();
    },
  
    // `loadHistoryMessages` 函数现在主要作为备用，或用于将来的“下拉加载更多”
    async loadHistoryMessages() {
      wx.showLoading({ title: '加载记录中...' });
      try {
        const historyMessages = await chatApi.getMessages(this.data.companionId);
        // 直接调用 initialRender 复用渲染逻辑
        this.initialRender(historyMessages); 
        wx.hideLoading();
      } catch (err) {
        wx.hideLoading();
        console.error("加载历史消息失败", err);
        wx.showToast({ title: '加载历史失败', icon: 'none' });
      }
    },
  
    onUnload() {
      this.closeWebSocket();
    },
  

  // --- 新增：核心的消息处理器，用于添加时间戳 ---
  processMessages(newMessages, existingMessages = []) {
    let lastTimestamp = existingMessages.length > 0 
      // 获取上一条消息的时间戳，注意健壮性
      ? new Date(existingMessages[existingMessages.length - 1].timestamp || existingMessages[existingMessages.length - 1].created_at).getTime() 
      : 0;

    const tenMinutes = 10 * 60 * 1000;

    newMessages.forEach(msg => {
      // 为 wxml 的 key 准备一个唯一的 _id
      msg._id = msg.id || (msg.role + '_' + Date.now() + Math.random()); 
      
      const currentTimestamp = new Date(msg.created_at).getTime();
      // 统一保存一个原始时间戳字段
      msg.timestamp = msg.created_at;

      // 如果当前消息与上一条消息的时间间隔大于10分钟，则计算并显示时间
      if (currentTimestamp - lastTimestamp > tenMinutes) {
        msg.displayTime = this.formatDisplayTime(currentTimestamp);
        lastTimestamp = currentTimestamp;
      } else {
        msg.displayTime = null;
      }
    });

    return [...existingMessages, ...newMessages];
  },
  
  // --- 新增：时间格式化工具 ---
  formatDisplayTime(timestamp) {
    const date = new Date(timestamp);
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hour = ('0' + date.getHours()).slice(-2);
    const minute = ('0' + date.getMinutes()).slice(-2);
    // 格式: 9月9日 11:53
    return `${month}月${day}日 ${hour}:${minute}`;
  },

  // --- WebSocket 相关函数 ---
  connectWebSocket() {
    const token = wx.getStorageSync(TOKEN_KEY);
    if (!token) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      wx.navigateBack();
      return;
    }
    const encodedToken = encodeURIComponent(token);
    const wsUrl = config.baseUrl.replace('http', 'ws') + `/chat/ws/${this.data.companionId}?token=${encodedToken}`;
    this.socketTask = wx.connectSocket({ url: wsUrl });
    this.onWebSocketEvents();
  },
  
  closeWebSocket() {
    if (this.socketTask && this.data.socketOpen) {
      this.socketTask.close({ code: 1000, reason: '用户离开页面' });
    }
  },

  onWebSocketEvents() {
    if (!this.socketTask) return;

    this.socketTask.onOpen(() => this.setData({ socketOpen: true }));
    this.socketTask.onClose(() => this.setData({ socketOpen: false, isSending: false }));
    this.socketTask.onError(() => {
      this.setData({ isSending: false, socketOpen: false });
      wx.showToast({ title: '连接出错', icon: 'none' });
    });

    // --- 修改：WebSocket 消息处理 ---
    this.socketTask.onMessage((res) => {
      const receivedText = res.data;
      
      if (receivedText === '[END_OF_STREAM]') {
        this.setData({ isSending: false });
        wx.setNavigationBarTitle({ title: this.data.companionName });
        const lastMessageIndex = this.data.messages.length - 1;
        if (lastMessageIndex >= 0 && this.data.messages[lastMessageIndex].role === 'ai') {
          this.setData({ [`messages[${lastMessageIndex}].done`]: true });
        }
        return;
      }
      
      if(receivedText.startsWith('[ERROR]')) {
        wx.showToast({ title: 'AI 思考时出错了', icon: 'none' });
        this.setData({ isSending: false });
        wx.setNavigationBarTitle({ title: this.data.companionName });
        return;
      }

      const messages = this.data.messages;
      const lastMessage = messages[messages.length - 1];

      if (lastMessage && lastMessage.role === 'ai' && !lastMessage.done) {
        const updatedContent = lastMessage.content + receivedText;
        this.setData({ [`messages[${messages.length - 1}].content`]: updatedContent });
      } else {
        // AI 的第一条流式消息，创建一个新对象
        const newAiMessage = {
          role: 'ai',
          content: receivedText,
          done: false,
          created_at: new Date().toISOString(), // 赋予当前时间
        };
        const processed = this.processMessages([newAiMessage], this.data.messages);
        this.setData({ messages: processed });
      }
      this.scrollToBottom();
    });
  },
  
  onInput(event) {
    this.setData({ inputValue: event.detail.value });
  },

  // --- 修改：发送消息处理 ---
  sendMessage() {
    const userMessage = this.data.inputValue.trim();
    if (!userMessage || this.data.isSending || !this.data.socketOpen) return;
    
    wx.setNavigationBarTitle({ title: '对方正在输入中...' });

    // 准备要显示在界面上的用户消息对象
    const newUserMessage = {
      role: 'user',
      content: userMessage,
      created_at: new Date().toISOString(), // 赋予当前时间
    };

    // 使用 processMessages 来处理并添加新消息
    const processedUserMsg = this.processMessages([newUserMessage], this.data.messages);
    this.setData({
      messages: processedUserMsg,
      inputValue: '',
      isSending: true,
    });
    
    this.scrollToBottom();

    this.socketTask.send({ data: userMessage });
  },

  scrollToBottom() {
    // 使用 wx.createSelectorQuery 来获取滚动视图的高度，实现更精确的滚动
    wx.createSelectorQuery().select('.message-list').boundingClientRect(rect => {
      if(rect){
        this.setData({ scrollTop: rect.height });
      }
    }).exec();
  }
});