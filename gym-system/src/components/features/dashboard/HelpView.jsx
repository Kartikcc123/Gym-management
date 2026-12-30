import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  HelpCircle,
  Mail,
  MessageSquare,
  Phone,
  ChevronDown,
  Send,
  X,
  FileText,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const FAQ_DATA = [
  {
    question: 'What are the gym opening hours?',
    answer: 'We are open 24/7 for Platinum members. For Gold/Silver, hours are 5 AM - 11 PM daily.',
    category: 'general',
  },
  {
    question: 'How do I mark my daily attendance?',
    answer: 'Tap the neon lime Scan button in the mobile bottom bar and scan the QR code displayed at the reception counter.',
    category: 'general',
  },
  {
    question: 'How do I freeze my membership?',
    answer: 'You can freeze your membership for up to 3 months for medical or travel reasons. Contact reception or submit a support ticket here.',
    category: 'billing',
  },
  {
    question: 'Where can I find my invoice history?',
    answer: 'All your past payments are available in the "Billing & Plan" tab. You can download official IRONPULSE Gym Final Bill PDFs there.',
    category: 'billing',
  },
  {
    question: 'How do I view my diet and workout plan?',
    answer: 'Your coach uploads your personalized Diet Plan and day-wise Workout Split. Open the Diet & Nutrition or Workouts tab to view and tick off daily progress.',
    category: 'training',
  },
  {
    question: 'How can I download my weekly or monthly progress report?',
    answer: 'Open the "Reports" tab in your Member Portal, switch between Weekly or Monthly, and click "Download Letterhead PDF".',
    category: 'training',
  },
];

const HelpView = () => {
  const [activeCategory, setActiveCategory] = useState('all');
  const [isChatOpen, setIsChatOpen] = useState(false);

  const visibleFaqs =
    activeCategory === 'all'
      ? FAQ_DATA
      : FAQ_DATA.filter((item) => item.category === activeCategory);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-8"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-white uppercase tracking-tighter">Support Center</h2>
          <p className="text-zinc-500 text-sm">We are here to help you 24/7.</p>
        </div>
        <div className="flex gap-2">
          <span className="flex items-center gap-2 px-3 py-1 bg-[#D5F34B]/10 border border-[#D5F34B]/20 rounded-full text-[#D5F34B] text-xs font-bold uppercase tracking-wide">
            <span className="w-2 h-2 rounded-full bg-[#D5F34B] animate-pulse" />
            Support Online
          </span>
        </div>
      </div>

      {/* 1. DIRECT ACTION CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ActionCard
          icon={MessageSquare}
          title="Live Chat"
          sub="Wait time: < 2 min"
          color="text-blue-500"
          onClick={() => setIsChatOpen(true)}
        />
        <ActionCard
          icon={Mail}
          title="Email Support"
          sub="support@IRONPULSE.com"
          color="text-[#D5F34B]"
          onClick={() => {
            window.location.href = 'mailto:support@IRONPULSE.com';
          }}
        />
        <ActionCard
          icon={Phone}
          title="Call Us"
          sub="+1 (800) 555-0199"
          color="text-green-500"
          onClick={() => {
            window.location.href = 'tel:+18005550199';
          }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* 2. FAQ SECTION */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
              <HelpCircle className="text-[#D5F34B]" size={20} /> Frequently Asked Questions
            </h3>

            {/* Category Tabs (Includes ALL) */}
            <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
              {['all', 'general', 'billing', 'training'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${
                    activeCategory === cat
                      ? 'bg-[#D5F34B] text-black'
                      : 'bg-black border border-zinc-800 text-zinc-500 hover:border-zinc-600 hover:text-zinc-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {visibleFaqs.map((faq) => (
                <FAQItem
                  key={faq.question}
                  question={faq.question}
                  answer={faq.answer}
                  category={faq.category}
                  showCategoryBadge={activeCategory === 'all'}
                />
              ))}
            </div>
          </div>
        </div>

        {/* 3. TICKET FORM */}
        <div className="lg:col-span-1">
          <TicketForm />
        </div>
      </div>

      {/* 4. LIVE CHAT WIDGET (Portaled to document.body for proper mobile display) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isChatOpen && <LiveChatWidget onClose={() => setIsChatOpen(false)} />}
          </AnimatePresence>,
          document.body
        )}
    </motion.div>
  );
};

// --- SUB COMPONENTS ---

const ActionCard = ({ icon: Icon, title, sub, color, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl hover:border-zinc-600 hover:bg-zinc-800/50 transition-all text-left group w-full"
  >
    <Icon className={`${color} mb-4 group-hover:scale-110 transition-transform`} size={28} />
    <h3 className="text-white font-bold">{title}</h3>
    <p className="text-xs text-zinc-500 mt-1 font-mono">{sub}</p>
  </button>
);

const FAQItem = ({ question, answer, category, showCategoryBadge }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="bg-black border border-zinc-800 rounded-xl overflow-hidden transition-all">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-3 p-4 text-left hover:bg-zinc-900/50 transition-colors"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-zinc-200">{question}</span>
          {showCategoryBadge && (
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-500">
              {category}
            </span>
          )}
        </div>
        <ChevronDown
          size={16}
          className={`text-zinc-500 shrink-0 transition-transform duration-300 ${
            isOpen ? 'rotate-180 text-[#D5F34B]' : ''
          }`}
        />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 text-xs text-zinc-400 leading-relaxed border-t border-zinc-800/50 pt-3">
              {answer}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const TicketForm = () => {
  const [status, setStatus] = useState('idle');

  const handleSubmit = (e) => {
    e.preventDefault();
    setStatus('sending');
    setTimeout(() => {
      setStatus('success');
      setTimeout(() => setStatus('idle'), 3000);
    }, 1500);
  };

  if (status === 'success') {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="h-full bg-[#D5F34B]/10 border border-[#D5F34B]/20 rounded-2xl p-8 flex flex-col items-center justify-center text-center"
      >
        <CheckCircle2 className="text-[#D5F34B] mb-4" size={48} />
        <h3 className="text-white font-bold text-xl">Ticket Sent!</h3>
        <p className="text-[#D5F34B] text-sm mt-2">We will reply within 24 hours.</p>
      </motion.div>
    );
  }

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 h-full">
      <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
        <FileText className="text-[#D5F34B]" size={20} /> Submit Ticket
      </h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-[10px] font-bold text-zinc-500 uppercase">Subject</label>
          <select className="w-full bg-black border border-zinc-800 rounded-xl p-3 text-sm text-white mt-1 focus:border-[#D5F34B] outline-none">
            <option>Billing Issue</option>
            <option>Technical Support</option>
            <option>Feedback / Suggestion</option>
            <option>Other</option>
          </select>
        </div>
        <div>
          <label className="text-[10px] font-bold text-zinc-500 uppercase">Message</label>
          <textarea
            required
            rows="5"
            placeholder="Describe your issue..."
            className="w-full bg-black border border-zinc-800 rounded-xl p-3 text-sm text-white mt-1 focus:border-[#D5F34B] outline-none resize-none"
          />
        </div>
        <button
          type="submit"
          disabled={status === 'sending'}
          className="w-full bg-[#D5F34B] text-black hover:bg-[#C6E63B] font-black uppercase tracking-widest py-3 rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {status === 'sending' ? (
            'Sending...'
          ) : (
            <>
              <Send size={16} /> Submit Ticket
            </>
          )}
        </button>
      </form>
    </div>
  );
};

const LiveChatWidget = ({ onClose }) => {
  const [messages, setMessages] = useState([
    { id: 1, text: 'Hi there! Welcome to IRONPULSE Support.', sender: 'bot' },
    { id: 2, text: 'How can I help you today?', sender: 'bot' },
  ]);
  const [input, setInput] = useState('');
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const newMsg = { id: Date.now(), text: input.trim(), sender: 'user' };
    setMessages((prev) => [...prev, newMsg]);
    setInput('');

    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          text: 'Thanks for reaching out! A support agent will join shortly.',
          sender: 'bot',
        },
      ]);
    }, 900);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[70] md:hidden"
      />

      {/* Responsive Chat Window: Full-screen safe sheet on mobile, floating card on desktop */}
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 40, scale: 0.96 }}
        transition={{ duration: 0.25 }}
        className="fixed inset-x-0 bottom-0 h-[85dvh] w-full rounded-t-3xl md:inset-auto md:bottom-6 md:right-6 md:w-96 md:h-[500px] md:rounded-2xl bg-zinc-900 border border-zinc-700 shadow-2xl z-[75] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-zinc-800 p-4 border-b border-zinc-700 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-full bg-[#D5F34B] animate-pulse" />
            <div>
              <span className="font-bold text-white text-sm block leading-tight">IRONPULSE Support</span>
              <span className="text-[10px] text-[#D5F34B]">Online • Usually replies in &lt;2m</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Live Chat"
            className="p-1.5 rounded-full bg-zinc-900/60 text-zinc-400 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Messages Area */}
        <div
          className="flex-1 min-h-0 bg-black p-4 overflow-y-auto overscroll-contain touch-pan-y space-y-3"
          ref={scrollRef}
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-[#D5F34B] text-black font-medium rounded-br-none'
                    : 'bg-zinc-800 text-zinc-200 rounded-bl-none'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
        </div>

        {/* Input Area */}
        <form
          onSubmit={handleSend}
          className="p-3.5 pb-5 md:pb-3.5 bg-zinc-900 border-t border-zinc-800 flex gap-2 shrink-0"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 min-w-0 bg-black border border-zinc-800 rounded-full px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#D5F34B]"
          />
          <button
            type="submit"
            aria-label="Send Message"
            className="bg-[#D5F34B] hover:bg-[#C6E63B] text-black p-2.5 rounded-full transition-colors shrink-0"
          >
            <Send size={18} />
          </button>
        </form>
      </motion.div>
    </>
  );
};

export default HelpView;
