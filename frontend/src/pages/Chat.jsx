import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence, useMotionValue, useTransform, animate } from 'framer-motion';
import { Send, Mic, Heart, Eye, X, Phone, Video, Paperclip, Check, CheckCheck, Reply } from 'lucide-react';
import { format, isToday, isYesterday } from 'date-fns';
import { chatApi, uploadsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export default function Chat() {
  const { user } = useAuth();
  const { isConnected, partnerOnline, on, sendMessage, startTyping, stopTyping } = useSocket();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Get or create conversation
  const { data: convo } = useQuery({
    queryKey: ['conversation'],
    queryFn: async () => {
      const res = await chatApi.getOrCreateConvo();
      return res.data;
    }
  });

  // Get messages
  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['messages', convo?.id],
    queryFn: async () => {
      if (!convo?.id) return [];
      const res = await chatApi.getMessages(convo.id, { limit: 50 });
      return (res.data || []).reverse();
    },
    enabled: !!convo?.id
  });

  // Send message mutation
  const sendMutation = useMutation({
    mutationFn: async (data) => {
      if (convo?.id) {
        return chatApi.sendMessage(convo.id, data);
      }
    },
    onSuccess: (res) => {
      queryClient.setQueryData(['messages', convo?.id], (old) => 
        [...(old || []), res.data]
      );
      setMessage('');
      setReplyingTo(null);
    }
  });

  // Listen for new messages
  useEffect(() => {
    const unsubscribe = on('message:new', (msg) => {
      queryClient.setQueryData(['messages', convo?.id], (old) => 
        [...(old || []), msg]
      );
    });
    return unsubscribe;
  }, [on, convo?.id, queryClient]);

  // Listen for typing indicator
  useEffect(() => {
    const unsubscribe = on('typing', ({ isTyping: typing }) => {
      setIsTyping(typing);
    });
    return unsubscribe;
  }, [on]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Handle typing
  const handleTyping = () => {
    if (convo?.id) {
      startTyping(convo.id);
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        stopTyping(convo.id);
      }, 2000);
    }
  };

  // File upload
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [uploadError, setUploadError] = useState(null);

  const uploadMutation = useMutation({
    mutationFn: async (file) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'chat');
      const res = await uploadsApi.upload(formData);
      if (!res.data?.success || !res.data?.data?.length) {
        throw new Error(res.data?.error || 'Upload failed');
      }
      return res.data.data[0];
    },
    onError: (error) => {
      setUploadError(error.message || 'Failed to upload image');
      setTimeout(() => setUploadError(null), 3000);
    }
  });

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setUploadError(null);
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Handle send
  const handleSend = async (e) => {
    e.preventDefault();
    if ((!message.trim() && !selectedFile) || sendMutation.isPending) return;
    
    let attachments = [];
    if (selectedFile) {
      try {
        const uploadedFile = await uploadMutation.mutateAsync(selectedFile);
        attachments = [{ url: uploadedFile.url, mime: uploadedFile.mime }];
      } catch (error) {
        console.error("Upload failed", error);
        return;
      }
    }

    sendMutation.mutate({
      type: selectedFile ? 'image' : 'text',
      body: message.trim(),
      attachments,
      replyTo: replyingTo?.id || null
    });
    
    if (convo?.id) stopTyping(convo.id);
    clearFile();
  };

  const partner = convo?.participants?.find(p => p.id !== user?.id);

  // Format date for message groups
  const formatDateHeader = (date) => {
    const d = new Date(date);
    if (isToday(d)) return 'Today';
    if (isYesterday(d)) return 'Yesterday';
    return format(d, 'MMMM d, yyyy');
  };

  // Group messages by date
  const groupedMessages = messages.reduce((groups, msg, idx) => {
    const dateKey = format(new Date(msg.createdAt), 'yyyy-MM-dd');
    if (!groups[dateKey]) groups[dateKey] = [];
    groups[dateKey].push({ ...msg, idx });
    return groups;
  }, {});

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] bg-bg relative overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-16 bg-bg-card/80 backdrop-blur-xl border-b border-border-light z-10 shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary to-secondary p-0.5">
              <div className="w-full h-full rounded-full bg-bg-card overflow-hidden flex items-center justify-center text-primary font-bold text-sm">
                {partner?.avatar ? (
                  <img src={partner.avatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  partner?.name?.[0] || '💕'
                )}
              </div>
            </div>
            {partnerOnline && (
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-success rounded-full border-2 border-bg-card" />
            )}
          </div>
          <div>
            <h3 className="font-semibold text-base leading-tight">{partner?.name || 'Partner'}</h3>
            <span className="text-xs text-text-muted">
              {partnerOnline ? 'online' : 'offline'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button 
            onClick={() => alert('Video calling coming soon!')}
            className="w-10 h-10 rounded-full flex items-center justify-center text-text-muted hover:bg-bg-elevated transition-colors"
          >
            <Video size={20} />
          </button>
          <button 
            onClick={() => alert('Voice calling coming soon!')}
            className="w-10 h-10 rounded-full flex items-center justify-center text-text-muted hover:bg-bg-elevated transition-colors"
          >
            <Phone size={20} />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-4 no-scrollbar bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgdmlld0JveD0iMCAwIDYwIDYwIj48cGF0aCBkPSJNMzAgMGMxNi41NjkgMCAzMCAxMy40MzEgMzAgMzAgMCAxNi41NjktMTMuNDMxIDMwLTMwIDMwQzEzLjQzMSA2MCAwIDQ2LjU2OSAwIDMwIDAgMTMuNDMxIDEzLjQzMSAwIDMwIDB6IiBmaWxsPSJub25lIiBzdHJva2U9InJnYmEoMjU1LDI1NSwyNTUsMC4wMykiIHN0cm9rZS13aWR0aD0iMSIvPjwvc3ZnPg==')] bg-repeat">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center opacity-50">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-3">
              <Heart size={32} fill="currentColor" />
            </div>
            <h3 className="text-lg font-medium mb-1">No messages yet</h3>
            <p className="text-sm text-text-muted">Send your first message 💕</p>
          </div>
        ) : (
          <div className="space-y-2">
            {Object.entries(groupedMessages).map(([dateKey, dayMessages]) => (
              <div key={dateKey}>
                {/* Date Header */}
                <div className="flex justify-center my-3">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-text-muted bg-bg-elevated/80 px-3 py-1 rounded-md">
                    {formatDateHeader(dayMessages[0].createdAt)}
                  </span>
                </div>
                
                {/* Messages for this date */}
                {dayMessages.map((msg, idx) => {
                  const isMine = msg.sender?.id === user?.id;
                  const prevMsg = idx > 0 ? dayMessages[idx - 1] : null;
                  const nextMsg = idx < dayMessages.length - 1 ? dayMessages[idx + 1] : null;
                  const isFirstInGroup = !prevMsg || prevMsg.sender?.id !== msg.sender?.id;
                  const isLastInGroup = !nextMsg || nextMsg.sender?.id !== msg.sender?.id;
                  
                  return (
                    <MessageBubble
                      key={msg.id}
                      message={msg}
                      isMine={isMine}
                      isFirstInGroup={isFirstInGroup}
                      isLastInGroup={isLastInGroup}
                      onReply={() => setReplyingTo(msg)}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {/* Typing indicator */}
        <AnimatePresence>
          {isTyping && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 5 }}
              className="flex items-center gap-2 mt-2"
            >
              <div className="bg-bg-card px-3 py-2 rounded-xl rounded-bl-sm shadow-sm border border-border-light">
                <div className="flex gap-1">
                  <motion.span animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1, delay: 0 }} className="w-1.5 h-1.5 bg-text-muted rounded-full" />
                  <motion.span animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 bg-text-muted rounded-full" />
                  <motion.span animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 bg-text-muted rounded-full" />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={messagesEndRef} />
      </div>

      {/* Reply Preview */}
      <AnimatePresence>
        {replyingTo && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-bg-elevated border-t border-border-light px-4 py-2 flex items-center gap-3"
          >
            <div className="w-1 h-10 bg-primary rounded-full" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-primary">Replying to {replyingTo.sender?.id === user?.id ? 'yourself' : replyingTo.sender?.name}</p>
              <p className="text-xs text-text-muted truncate">{replyingTo.body || '[Attachment]'}</p>
            </div>
            <button onClick={() => setReplyingTo(null)} className="text-text-muted hover:text-text">
              <X size={18} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input Area */}
      <div className="p-3 bg-bg-card border-t border-border-light">
        <AnimatePresence>
          {previewUrl && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="mb-3 relative inline-block"
            >
              <img src={previewUrl} alt="Preview" className="h-20 rounded-xl border border-border-light object-cover" />
              <button 
                onClick={clearFile}
                className="absolute -top-2 -right-2 bg-error text-white rounded-full p-1 shadow-md"
              >
                <X size={12} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSend} className="flex items-center gap-2">
          <input 
            type="file" 
            ref={fileInputRef}
            className="hidden" 
            accept="image/*"
            onChange={handleFileSelect}
          />
          <button 
            type="button" 
            className="w-9 h-9 rounded-full flex items-center justify-center text-text-muted hover:text-primary transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            <Paperclip size={20} />
          </button>
          
          <div className="flex-1 bg-bg-elevated rounded-full px-4 py-2 border border-border-light focus-within:border-primary/50 transition-colors">
            <input
              type="text"
              className="w-full bg-transparent border-none focus:ring-0 focus:outline-none text-sm"
              placeholder="Message..."
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                handleTyping();
              }}
            />
          </div>

          <button type="button" className="w-9 h-9 rounded-full flex items-center justify-center text-text-muted hover:text-primary transition-colors">
            <Mic size={20} />
          </button>
          
          <button
            type="submit"
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
              (!message.trim() && !selectedFile) 
              ? 'text-text-muted' 
              : 'bg-primary text-white shadow-md hover:scale-105 active:scale-95'
            }`}
            disabled={(!message.trim() && !selectedFile) || sendMutation.isPending || uploadMutation.isPending}
          >
            {sendMutation.isPending || uploadMutation.isPending ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Send size={18} />
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

// Message Bubble Component
function MessageBubble({ message, isMine, isFirstInGroup, isLastInGroup, onReply }) {
  const x = useMotionValue(0);
  const replyOpacity = useTransform(x, [-60, -30, 0], [1, 0.5, 0]);
  const replyScale = useTransform(x, [-60, -30, 0], [1, 0.8, 0.5]);

  const handleDragEnd = (_, info) => {
    if (info.offset.x < -50) {
      onReply();
    }
    animate(x, 0, { type: 'spring', stiffness: 500, damping: 30 });
  };

  return (
    <div className={`flex ${isMine ? 'justify-end' : 'justify-start'} relative ${isLastInGroup ? 'mb-2' : 'mb-0.5'}`}>
      {/* Reply indicator (visible when swiping) */}
      <motion.div
        style={{ opacity: replyOpacity, scale: replyScale }}
        className={`absolute ${isMine ? 'left-4' : 'right-4'} top-1/2 -translate-y-1/2 text-primary`}
      >
        <Reply size={20} />
      </motion.div>

      <motion.div
        style={{ x }}
        drag="x"
        dragConstraints={{ left: -80, right: 0 }}
        dragElastic={0.1}
        onDragEnd={handleDragEnd}
        className={`max-w-[80%] ${isMine ? 'ml-12' : 'mr-12'}`}
      >
        <div
          className={`relative px-3 py-1.5 ${
            isMine 
              ? `bg-primary text-white ${isLastInGroup ? 'rounded-2xl rounded-br-sm' : 'rounded-2xl'}` 
              : `bg-bg-card text-text border border-border-light ${isLastInGroup ? 'rounded-2xl rounded-bl-sm' : 'rounded-2xl'}`
          }`}
        >
          {/* Reply Preview */}
          {message.replyTo && (
            <div className={`mb-1.5 px-2 py-1 rounded-lg text-xs ${isMine ? 'bg-white/20' : 'bg-bg-elevated'} border-l-2 border-primary`}>
              <p className="font-medium text-primary text-[10px]">{message.replyTo.sender}</p>
              <p className="truncate opacity-80">{message.replyTo.body || `[${message.replyTo.type}]`}</p>
            </div>
          )}

          {/* Attachments */}
          {message.attachments?.map((att, i) => (
            <img
              key={i}
              src={att.url}
              alt=""
              className="max-w-full rounded-lg mb-1"
            />
          ))}
          
          {/* Body */}
          {message.body && (
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.body}</p>
          )}
          
          {/* Time and Status */}
          <div className={`flex items-center gap-1 mt-0.5 ${isMine ? 'justify-end' : 'justify-start'}`}>
            <span className={`text-[10px] ${isMine ? 'text-white/70' : 'text-text-muted'}`}>
              {format(new Date(message.createdAt), 'h:mm a')}
            </span>
            {isMine && (
              <span className="text-white/70">
                {message.viewed ? <CheckCheck size={14} /> : <Check size={14} />}
              </span>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
