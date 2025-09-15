// pages/chat/chat.js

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
      // --- ↓↓↓ 新增：导航栏高度相关的 data 字段 ↓↓↓ ---
      statusBarHeight: 0,
      navBarHeight: 0,
    },
  
    socketTask: null,
  
    onLoad(options) {
      // --- ↓↓↓ 新增：在 onLoad 时计算导航栏的精确高度 ↓↓↓ ---
      const systemInfo = wx.getSystemInfoSync();
      const menuButtonInfo = wx.getMenuButtonBoundingClientRect();
      this.setData({
        statusBarHeight: systemInfo.statusBarHeight,
        // 导航栏总高度 = 状态栏高度 + 胶囊按钮高度 + (胶囊按钮上边界 - 状态栏高度) * 2
        navBarHeight: systemInfo.statusBarHeight + menuButtonInfo.height + (menuButtonInfo.top - systemInfo.statusBarHeight) * 2
      });
      // --- ↑↑↑ 高度计算完成 ↑↑↑ ---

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
      
      // wx.setNavigationBarTitle({ title: name }); // <-- 已被自定义导航栏取代，不再需要

      if (app.globalData.prefetchedMessages) {
        console.log("命中预加载数据，立即渲染！");
        this.initialRender(app.globalData.prefetchedMessages);
        app.globalData.prefetchedMessages = null; 
      } else {
        console.log("未命中预加载，常规加载历史记录...");
        this.loadHistoryMessages();
      }
      
      this.connectWebSocket();
    },
    
    initialRender(messages) {
      messages.forEach(msg => msg.done = true);
      const processedMessages = this.processMessages(messages);
      this.setData({ messages: processedMessages });
      this.scrollToBottom();
    },
  
    async loadHistoryMessages() {
      wx.showLoading({ title: '加载记录中...' });
      try {
        const historyMessages = await chatApi.getMessages(this.data.companionId);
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

    processMessages(newMessages, existingMessages = []) {
      let lastTimestamp = existingMessages.length > 0 
        ? new Date(existingMessages[existingMessages.length - 1].timestamp || existingMessages[existingMessages.length - 1].created_at).getTime() 
        : 0;

      const tenMinutes = 10 * 60 * 1000;

      newMessages.forEach(msg => {
        msg._id = msg.id || (msg.role + '_' + Date.now() + Math.random()); 
        const currentTimestamp = new Date(msg.created_at).getTime();
        msg.timestamp = msg.created_at;

        if (currentTimestamp - lastTimestamp > tenMinutes) {
          msg.displayTime = this.formatDisplayTime(currentTimestamp);
          lastTimestamp = currentTimestamp;
        } else {
          msg.displayTime = null;
        }
      });

      return [...existingMessages, ...newMessages];
    },
  
    formatDisplayTime(timestamp) {
      const date = new Date(timestamp);
      const month = date.getMonth() + 1;
      const day = date.getDate();
      const hour = ('0' + date.getHours()).slice(-2);
      const minute = ('0' + date.getMinutes()).slice(-2);
      return `${month}月${day}日 ${hour}:${minute}`;
    },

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

      this.socketTask.onMessage((res) => {
        const receivedText = res.data;
        if (receivedText === '[END_OF_STREAM]') {
          this.setData({ isSending: false });
          // AI 回复完成后，将标题恢复为伙伴名字
          // this.setData({ 'navBarTitle': this.data.companionName }); // 如果标题也做成动态的话
          const lastMessageIndex = this.data.messages.length - 1;
          if (lastMessageIndex >= 0 && this.data.messages[lastMessageIndex].role === 'ai') {
            this.setData({ [`messages[${lastMessageIndex}].done`]: true });
          }
          return;
        }
        if(receivedText.startsWith('[ERROR]')) {
          wx.showToast({ title: 'AI 思考时出错了', icon: 'none' });
          this.setData({ isSending: false });
          return;
        }
        const messages = this.data.messages;
        const lastMessage = messages[messages.length - 1];
        if (lastMessage && lastMessage.role === 'ai' && !lastMessage.done) {
          const updatedContent = lastMessage.content + receivedText;
          this.setData({ [`messages[${messages.length - 1}].content`]: updatedContent });
        } else {
          const newAiMessage = {
            role: 'ai', content: receivedText, done: false, created_at: new Date().toISOString(),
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

    sendMessage() {
      const userMessage = this.data.inputValue.trim();
      if (!userMessage || this.data.isSending || !this.data.socketOpen) return;
      
      // 可以在这里改变自定义导航栏的标题为“对方正在输入中...”
      // this.setData({ 'navBarTitle': '对方正在输入中...' });

      const newUserMessage = {
        role: 'user', content: userMessage, created_at: new Date().toISOString(),
      };
      const processedUserMsg = this.processMessages([newUserMessage], this.data.messages);
      this.setData({
        messages: processedUserMsg, inputValue: '', isSending: true,
      });
      this.scrollToBottom();
      this.socketTask.send({ data: userMessage });
    },

    scrollToBottom() {
      wx.createSelectorQuery().select('.message-list').boundingClientRect(rect => {
        if(rect){ this.setData({ scrollTop: rect.height }); }
      }).exec();
    },

    // --- ↓↓↓ 新增：为自定义导航栏服务的事件处理函数 ↓↓↓ ---
    
    /**
     * 处理返回按钮点击
     */
    navigateBack() {
      wx.navigateBack();
    },

    /**
     * 跳转到伙伴设置页面
     */
    navigateToSettings() {
      wx.navigateTo({
        url: `/pages/knowledge-base/knowledge-base?id=${this.data.companionId}&name=${this.data.companionName}`
      });
    },
});