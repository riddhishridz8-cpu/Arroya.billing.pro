/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  Landmark, 
  Trash2, 
  Plus,
  Receipt,
  Download,
  Share2,
  FileText,
  Edit,
  X,
  ChevronLeft,
  Calendar,
  Clock,
  Sparkles,
  Bot,
  Wand2,
  BrainCircuit,
  MessageSquare,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import ReactMarkdown from 'react-markdown';
import { analyzeBusiness, parseMagicEntry } from './services/aiService';
import { Transaction, Sale, Expense, SaleItem, PaymentMethod } from './types';

// --- Types ---

// --- Components ---

const Panel = ({ children, className = "" }: { children: React.ReactNode, className?: string }) => (
  <div className={`bg-panel rounded-xl border border-brand-border overflow-hidden ${className}`}>
    {children}
  </div>
);

const Button = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  className = "",
  disabled = false,
  type = 'button'
}: { 
  children: React.ReactNode, 
  onClick?: () => void, 
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost',
  className?: string,
  disabled?: boolean,
  type?: 'button' | 'submit'
}) => {
  const variants = {
    primary: 'bg-brand-primary text-white hover:bg-blue-600',
    hover: 'bg-slate-200 text-slate-700 hover:bg-slate-300',
    secondary: 'bg-slate-100 text-slate-600 transition-colors',
    outline: 'bg-transparent border border-brand-primary text-brand-primary hover:bg-blue-50',
    ghost: 'bg-transparent text-brand-muted hover:text-brand-main'
  };

  return (
    <button 
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`btn-polish ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

const InputGroup = (props: { label?: string } & React.InputHTMLAttributes<HTMLInputElement>) => {
  const { label, ...inputProps } = props;
  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && <label className="text-[0.8rem] font-semibold text-brand-main">{label}</label>}
      <input 
        {...inputProps}
        className="input-polish"
      />
    </div>
  );
};

// --- Main Application ---

export default function App() {
  const [view, setView] = useState<'billing' | 'history'>('billing');
  const [activeTab, setActiveTab] = useState<'new-sale' | 'add-expense'>('new-sale');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  
  // Edit & Invoice State
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<Sale | null>(null);

  // Filters
  const [filterType, setFilterType] = useState<'all' | 'sale' | 'expense'>('all');
  const [filterMethod, setFilterMethod] = useState<'all' | 'Cash' | 'GPay'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [isAIConsultantOpen, setIsAIConsultantOpen] = useState(false);
  const [aiAnalysis, setAIAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Load data
  useEffect(() => {
    const saved = localStorage.getItem('billing_transactions');
    if (saved) {
      try {
        setTransactions(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load transactions", e);
      }
    }
    setIsLoaded(true);
  }, []);

  // Save data
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('billing_transactions', JSON.stringify(transactions));
    }
  }, [transactions, isLoaded]);

  // Calculations
  const stats = useMemo(() => {
    let cashBalance = 0;
    let bankBalance = 0;
    let todaySales = 0;
    let todayExpenses = 0;
    let monthSales = 0;
    let monthExpenses = 0;

    const todayDate = new Date();
    const todayStr = todayDate.toLocaleDateString();
    const currentMonth = todayDate.getMonth();
    const currentYear = todayDate.getFullYear();

    transactions.forEach(t => {
      const txDate = new Date(t.timestamp);
      const isToday = txDate.toLocaleDateString() === todayStr;
      const isThisMonth = txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear;
      
      if (t.type === 'sale') {
        if (t.paymentMethod === 'Cash') cashBalance += t.total;
        else bankBalance += t.total;
        
        if (isToday) todaySales += t.total;
        if (isThisMonth) monthSales += t.total;
      } else {
        if (t.paymentMethod === 'Cash') cashBalance -= t.amount;
        else bankBalance -= t.amount;

        if (isToday) todayExpenses += t.amount;
        if (isThisMonth) monthExpenses += t.amount;
      }
    });

    return { cashBalance, bankBalance, todaySales, todayExpenses, monthSales, monthExpenses };
  }, [transactions]);

  const filteredHistory = useMemo(() => {
    return transactions.filter(t => {
      const matchesType = filterType === 'all' || t.type === filterType;
      const matchesMethod = filterMethod === 'all' || t.paymentMethod === filterMethod;
      const name = t.type === 'sale' ? t.customerName : t.expenseName;
      const matchesSearch = name.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesType && matchesMethod && matchesSearch;
    });
  }, [transactions, filterType, filterMethod, searchTerm]);

  const addSale = (sale: Sale) => {
    setTransactions(prev => [sale, ...prev]);
    setViewingInvoice(sale); // Show invoice immediately after creation
  };

  const addExpense = (expense: Expense) => {
    setTransactions(prev => [expense, ...prev]);
  };

  const handleAIAnalyze = async () => {
    setIsAnalyzing(true);
    setIsAIConsultantOpen(true);
    const analysis = await analyzeBusiness(stats, transactions);
    setAIAnalysis(analysis);
    setIsAnalyzing(false);
  };

  const deleteTransaction = (id: string) => {
    // Removed confirm() as it may be blocked in iframe
    setTransactions(prev => prev.filter(t => t.id !== id));
  };

  const updateTransaction = (updated: Transaction) => {
    setTransactions(prev => prev.map(t => t.id === updated.id ? updated : t));
    setEditingTransaction(null);
  };

  return (
    <div className="min-h-screen bg-bg text-brand-main font-sans flex flex-col">
      {/* Header */}
      <header className="bg-brand-header text-white px-6 py-4 flex justify-between items-center shadow-md z-10">
        <div className="flex items-center gap-8">
          <div className="text-xl font-extrabold tracking-tighter flex items-center gap-2">
            ARROYA<span className="text-brand-primary">BILLING</span> PRO
          </div>
          <nav className="hidden md:flex items-center gap-1">
            <button 
              onClick={() => setView('billing')}
              className={`px-4 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all ${view === 'billing' ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white'}`}
            >
              Billing Desk
            </button>
            <button 
              onClick={() => setView('history')}
              className={`px-4 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all ${view === 'history' ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white'}`}
            >
              Accounting Records
            </button>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <Button 
            variant="primary" 
            onClick={handleAIAnalyze}
            className="flex items-center gap-2 bg-gradient-to-r from-brand-primary to-indigo-600 border-none px-4"
          >
            <Sparkles size={16} />
            <span className="text-xs uppercase tracking-widest font-black text-[0.65rem]">AI Consultant</span>
          </Button>
          <div className="hidden sm:block text-sm opacity-80 font-medium">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })}
          </div>
        </div>
      </header>

      {/* AI Side Consultant */}
      <AnimatePresence>
        {isAIConsultantOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAIConsultantOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[60]"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-screen w-full max-w-md bg-white z-[70] shadow-2xl flex flex-col"
            >
              <div className="bg-brand-header p-6 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/10 rounded-lg">
                    <BrainCircuit size={24} className="text-brand-primary" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black tracking-tight leading-none uppercase">Business Brain</h3>
                    <p className="text-[0.65rem] text-white/50 font-bold uppercase tracking-widest mt-1">AI Financial Consultant</p>
                  </div>
                </div>
                <button onClick={() => setIsAIConsultantOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/70 hover:text-white">
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
                {isAnalyzing ? (
                  <div className="h-full flex flex-col items-center justify-center text-center gap-4">
                    <div className="w-12 h-12 border-4 border-brand-primary/20 border-t-brand-primary rounded-full animate-spin" />
                    <div className="flex flex-col gap-1">
                      <p className="text-brand-main font-bold">Scanning Records...</p>
                      <p className="text-xs text-brand-muted">Our AI is analyzing your cash flow and growth patterns.</p>
                    </div>
                  </div>
                ) : aiAnalysis ? (
                  <div className="prose prose-slate prose-sm max-w-none">
                    <div className="bg-white p-5 rounded-xl border border-brand-border shadow-sm mb-6">
                      <div className="flex items-center gap-2 text-brand-primary font-black uppercase text-[0.6rem] tracking-widest mb-3">
                        <Sparkles size={12} /> Live Analysis
                      </div>
                      <div className="markdown-body text-brand-main leading-relaxed">
                        <ReactMarkdown>{aiAnalysis}</ReactMarkdown>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <h4 className="text-[0.7rem] font-black uppercase tracking-widest text-brand-muted">Quick Context</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-100/50">
                          <span className="block text-[0.6rem] font-bold text-indigo-400 uppercase tracking-tighter">Liquid Asset Ratio</span>
                          <span className="text-lg font-black text-indigo-700">{((stats.cashBalance / (stats.bankBalance + stats.cashBalance || 1)) * 100).toFixed(0)}% <span className="text-[0.65rem] font-medium opacity-60">Cash</span></span>
                        </div>
                        <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-100/50">
                          <span className="block text-[0.6rem] font-bold text-emerald-400 uppercase tracking-tighter">Profit Velocity</span>
                          <span className="text-lg font-black text-emerald-700">₹{(stats.monthSales / 30).toFixed(0)} <span className="text-[0.65rem] font-medium opacity-60">/day</span></span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center gap-6 px-4">
                    <div className="p-4 bg-brand-primary/5 rounded-2xl">
                      <Bot size={48} className="text-brand-primary opacity-20" />
                    </div>
                    <div>
                      <p className="text-brand-main font-bold">Consultant Ready</p>
                      <p className="text-xs text-brand-muted mt-1 leading-relaxed">Click 'Live Analysis' to get AI-powered insights based on your current stats and recent transactions.</p>
                    </div>
                    <Button onClick={handleAIAnalyze} className="w-full flex items-center justify-center gap-2">
                       <Sparkles size={16} /> Start Analysis
                    </Button>
                  </div>
                )}
              </div>

              <div className="p-4 bg-white border-t border-brand-border flex items-center gap-3">
                <div className="p-2 bg-slate-100 rounded text-brand-muted">
                  <MessageSquare size={16} />
                </div>
                <input 
                  type="text" 
                  placeholder="Ask a question about your finances..." 
                  className="flex-1 bg-transparent border-none text-sm focus:outline-none placeholder:text-slate-400"
                />
                <Button variant="ghost" className="p-2 h-auto text-brand-primary">
                  <ArrowRight size={18} />
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {view === 'billing' ? (
        <>
          {/* Stats Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 p-6">
            <StatCard 
              label="Cash in Hand" 
              value={`₹${stats.cashBalance.toLocaleString()}`} 
              sub="Current liquid cash"
            />
            <StatCard 
              label="Bank Balance" 
              value={`₹${stats.bankBalance.toLocaleString()}`} 
              sub="GPay / UPI Total"
            />
            <StatCard 
              label="Today's Sales" 
              value={`₹${stats.todaySales.toLocaleString()}`} 
              sub="Daily performance"
              positive
            />
            <StatCard 
              label="Today's Expenses" 
              value={`₹${stats.todayExpenses.toLocaleString()}`} 
              sub="Daily outflows"
              negative={stats.todayExpenses > 0}
            />
            <StatCard 
              label="Monthly Sales" 
              value={`₹${stats.monthSales.toLocaleString()}`} 
              sub={`${new Date().toLocaleDateString('en-IN', { month: 'long' })} Total`}
              positive
            />
            <StatCard 
              label="Monthly Expenses" 
              value={`₹${stats.monthExpenses.toLocaleString()}`} 
              sub="Month outflows"
              negative={stats.monthExpenses > 0}
            />
          </div>

          {/* Main Content Grid */}
          <main className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 px-6 pb-6 overflow-hidden min-h-0">
            {/* Entry Panel */}
            <div className="flex flex-col gap-4">
              {/* Magic Entry AI Bar */}
              <Panel className="p-1 px-1 bg-gradient-to-r from-brand-primary/10 via-indigo-500/10 to-brand-primary/10 border-brand-primary/20">
                <MagicEntryBar onResult={(entry) => {
                  if (entry.type === 'sale') {
                    addSale({
                      id: Math.random().toString(36).substr(2, 9),
                      type: 'sale',
                      customerName: entry.customerName || 'AI Customer',
                      items: entry.items || [],
                      paymentMethod: entry.paymentMethod || 'GPay',
                      total: entry.items?.reduce((s: number, i: any) => s + (i.price * i.quantity), 0) || entry.amount || 0,
                      timestamp: new Date().toISOString()
                    });
                  } else {
                    addExpense({
                      id: Math.random().toString(36).substr(2, 9),
                      type: 'expense',
                      expenseName: entry.expenseName || 'AI Expense',
                      amount: entry.amount || 0,
                      paymentMethod: entry.paymentMethod || 'GPay',
                      timestamp: new Date().toISOString()
                    });
                  }
                }} />
              </Panel>

              <Panel className="flex flex-col flex-1">
              <div className="flex bg-slate-100 border-b border-brand-border items-center justify-between pr-4">
                <div className="flex">
                  <Tab 
                    active={activeTab === 'new-sale' && !editingTransaction} 
                    onClick={() => { setActiveTab('new-sale'); setEditingTransaction(null); }} 
                    label="New Sale" 
                  />
                  <Tab 
                    active={activeTab === 'add-expense' && !editingTransaction} 
                    onClick={() => { setActiveTab('add-expense'); setEditingTransaction(null); }} 
                    label="Add Expense" 
                  />
                  {editingTransaction && (
                    <div className="px-8 py-3.5 text-sm font-bold bg-white text-brand-primary border-b-2 border-b-brand-primary -mb-[1px] flex items-center gap-2">
                       <Edit size={14} /> Editing {editingTransaction.type === 'sale' ? 'Sale' : 'Expense'}
                    </div>
                  )}
                </div>
                {editingTransaction && (
                   <button onClick={() => setEditingTransaction(null)} className="text-brand-muted hover:text-brand-danger">
                     <X size={18} />
                   </button>
                )}
              </div>
              
              <div className="flex-1 overflow-y-auto w-full">
                <AnimatePresence mode="wait">
                  {(activeTab === 'new-sale' || (editingTransaction?.type === 'sale')) && !((activeTab === 'add-expense' || (editingTransaction?.type === 'expense')) && editingTransaction) ? (
                    <motion.div 
                      key={editingTransaction ? `edit-${editingTransaction.id}` : "new-sale"}
                      initial={{ opacity: 0 }} 
                      animate={{ opacity: 1 }} 
                      exit={{ opacity: 0 }}
                      className="p-6"
                    >
                      <NewSaleForm 
                        onAddSale={editingTransaction ? updateTransaction : addSale} 
                        initialData={editingTransaction?.type === 'sale' ? editingTransaction : undefined}
                        onCancel={editingTransaction ? () => setEditingTransaction(null) : undefined}
                      />
                    </motion.div>
                  ) : null}
                  
                  {(activeTab === 'add-expense' || (editingTransaction?.type === 'expense')) && !((activeTab === 'new-sale' || (editingTransaction?.type === 'sale')) && editingTransaction) ? (
                    <motion.div 
                      key={editingTransaction ? `edit-${editingTransaction.id}` : "add-expense"}
                      initial={{ opacity: 0 }} 
                      animate={{ opacity: 1 }} 
                      exit={{ opacity: 0 }}
                      className="p-6"
                    >
                      <NewExpenseForm 
                        onAddExpense={editingTransaction ? updateTransaction : addExpense} 
                        initialData={editingTransaction?.type === 'expense' ? editingTransaction : undefined}
                        onCancel={editingTransaction ? () => setEditingTransaction(null) : undefined}
                      />
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </Panel>
          </div>

            {/* Ledger Panel */}
            <Panel className="bg-slate-50 flex flex-col">
              <div className="px-4 py-3 border-b border-brand-border flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-widest text-brand-muted">Recent Activity</span>
                <button onClick={() => setView('history')} className="text-[0.65rem] font-black text-brand-primary uppercase hover:underline">View All</button>
              </div>
              <div className="flex-1 overflow-y-auto px-4">
                {transactions.length === 0 ? (
                  <div className="py-20 text-center text-brand-muted text-sm italic">
                    No activity recorded today
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {transactions.slice(0, 10).map(t => (
                      <LedgerItem 
                        key={t.id} 
                        transaction={t} 
                        onEdit={(t) => {
                          setEditingTransaction(t);
                          setActiveTab(t.type === 'sale' ? 'new-sale' : 'add-expense');
                        }}
                        onDelete={deleteTransaction}
                        onViewInvoice={(t) => t.type === 'sale' && setViewingInvoice(t as Sale)}
                      />
                    ))}
                  </div>
                )}
              </div>
              <div className="p-4 mt-auto border-t border-brand-border">
                <div className="flex justify-between items-center text-xs font-bold mb-2">
                  <span className="text-brand-muted uppercase">Efficiency</span>
                  <span className="text-brand-success">+8.2%</span>
                </div>
                <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-success w-3/4"></div>
                </div>
              </div>
            </Panel>
          </main>
        </>
      ) : (
        <main className="p-6 flex-1 flex flex-col gap-6 overflow-hidden min-h-0">
          <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between bg-white p-4 rounded-xl border border-brand-border">
            <h2 className="text-lg font-bold">Transaction Record</h2>
            <div className="flex flex-wrap gap-3">
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="Search ledger..." 
                  className="input-polish pl-9 w-64"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted opacity-50">
                  <Plus size={16} className="rotate-45" /> {/* Using Plus rotated as close/search placeholder */}
                </div>
              </div>
              <select className="input-polish w-36" value={filterType} onChange={e => setFilterType(e.target.value as any)}>
                <option value="all">Every Type</option>
                <option value="sale">Only Sales</option>
                <option value="expense">Only Expenses</option>
              </select>
              <select className="input-polish w-36" value={filterMethod} onChange={e => setFilterMethod(e.target.value as any)}>
                <option value="all">Every Method</option>
                <option value="Cash">Cash Only</option>
                <option value="GPay">GPay Only</option>
              </select>
            </div>
          </div>

          <div className="px-6 pb-6">
            <div className="bg-brand-header text-white p-4 rounded-xl flex flex-wrap gap-8 items-center border border-white/10 shadow-inner">
              <div>
                <span className="text-[0.6rem] uppercase tracking-widest text-white/50 block font-bold mb-1">Resulting Total</span>
                <span className="text-xl font-black">₹{filteredHistory.reduce((sum, t) => sum + (t.type === 'sale' ? t.total : t.amount), 0).toLocaleString()}</span>
              </div>
              <div className="w-px h-8 bg-white/10 hidden sm:block"></div>
              <div>
                <span className="text-[0.6rem] uppercase tracking-widest text-white/50 block font-bold mb-1">Entry Count</span>
                <span className="text-xl font-black">{filteredHistory.length} <span className="text-xs font-normal opacity-50">records</span></span>
              </div>
              <div className="w-px h-8 bg-white/10 hidden sm:block"></div>
              <div className="flex-1 text-right text-xs text-white/40 italic">
                Refining results based on your current search and filters
              </div>
            </div>
          </div>

          <Panel className="flex-1 flex flex-col">
            <div className="flex-1 overflow-y-auto w-full">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-slate-100 z-10">
                  <tr className="border-b-2 border-brand-border text-brand-muted font-bold text-left">
                    <th className="p-4 uppercase text-[0.7rem] tracking-wider">Date & Time</th>
                    <th className="p-4 uppercase text-[0.7rem] tracking-wider">Reference Name</th>
                    <th className="p-4 uppercase text-[0.7rem] tracking-wider">Type</th>
                    <th className="p-4 uppercase text-[0.7rem] tracking-wider">Method</th>
                    <th className="p-4 uppercase text-[0.7rem] tracking-wider text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredHistory.map(t => (
                    <tr key={t.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="p-4 font-medium text-brand-muted">
                        {new Date(t.timestamp).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="p-4 font-bold flex items-center justify-between">
                        <span>{t.type === 'sale' ? t.customerName : t.expenseName}</span>
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          {t.type === 'sale' && (
                            <button onClick={() => setViewingInvoice(t as Sale)} className="p-1.5 hover:bg-slate-200 rounded text-brand-muted" title="View Invoice">
                              <Receipt size={14} />
                            </button>
                          )}
                          <button 
                            onClick={() => {
                              setEditingTransaction(t);
                              setActiveTab(t.type === 'sale' ? 'new-sale' : 'add-expense');
                              setView('billing');
                            }} 
                            className="p-1.5 hover:bg-slate-200 rounded text-brand-muted" 
                            title="Edit"
                          >
                            <Edit size={14} />
                          </button>
                          <button onClick={() => deleteTransaction(t.id)} className="p-1.5 hover:bg-red-50 rounded text-red-500" title="Delete">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded text-[0.65rem] font-black uppercase ${t.type === 'sale' ? 'bg-indigo-100 text-indigo-700' : 'bg-red-100 text-red-700'}`}>
                          {t.type}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 bg-slate-100 text-brand-main rounded text-[0.65rem] font-black uppercase">
                          {t.paymentMethod}
                        </span>
                      </td>
                      <td className={`p-4 text-right font-black ${t.type === 'sale' ? 'text-brand-success' : 'text-brand-danger'}`}>
                        {t.type === 'sale' ? '+' : '-'} ₹{(t.type === 'sale' ? t.total : t.amount).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  {filteredHistory.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-10 text-center text-brand-muted italic">
                        No transactions match your current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </main>
      )}
      
      {/* Invoice Modal */}
      <AnimatePresence>
        {viewingInvoice && (
          <InvoiceViewer 
            invoice={viewingInvoice} 
            onClose={() => setViewingInvoice(null)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Internal Parts ---

function MagicEntryBar({ onResult }: { onResult: (res: any) => void }) {
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleMagicEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;

    setIsProcessing(true);
    try {
      const result = await parseMagicEntry(input);
      onResult(result);
      setInput('');
    } catch (error) {
      console.error("AI Entry Failed:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleMagicEntry} className="flex items-center gap-2 bg-white rounded-lg overflow-hidden p-1 shadow-sm border border-brand-border/40 group focus-within:border-brand-primary/50 transition-all">
      <div className="pl-3 text-brand-primary group-focus-within:scale-110 transition-transform">
        <Sparkles size={18} />
      </div>
      <input 
        type="text" 
        value={input}
        onChange={e => setInput(e.target.value)}
        disabled={isProcessing}
        placeholder="Magic Entry: 'Sold 5 bottles for 100 each' or 'Paid electricity bill 2500'" 
        className="flex-1 px-2 py-2.5 bg-transparent border-none focus:outline-none text-sm placeholder:text-slate-400 font-medium"
      />
      <button 
        type="submit" 
        disabled={isProcessing || !input.trim()}
        className={`h-9 px-4 text-xs font-black uppercase flex items-center gap-2 rounded-md transition-all ${isProcessing ? 'bg-slate-100 text-slate-400' : 'bg-brand-primary text-white hover:bg-blue-600'}`}
      >
        {isProcessing ? (
          <>
            <div className="w-3 h-3 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            <span className="animate-pulse">Thinking...</span>
          </>
        ) : (
          <>
            <Wand2 size={14} />
            <span>Process</span>
          </>
        )}
      </button>
    </form>
  );
}

function StatCard({ label, value, sub, positive, negative }: { label: string, value: string, sub: string, positive?: boolean, negative?: boolean }) {
  return (
    <div className="bg-white p-4 rounded-lg border border-brand-border flex flex-col gap-1">
      <div className="text-[0.7rem] uppercase tracking-wider font-semibold text-brand-muted">{label}</div>
      <div className={`text-2xl font-bold ${negative ? 'text-brand-danger' : 'text-brand-main'}`}>{value}</div>
      <div className={`text-[0.7rem] ${positive ? 'text-brand-success' : negative ? 'text-brand-danger' : 'text-brand-muted'}`}>
        {sub}
      </div>
    </div>
  );
}

function Tab({ active, onClick, label }: { active: boolean, onClick: () => void, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`px-8 py-3.5 text-sm font-bold transition-all border-r border-brand-border ${
        active 
          ? 'bg-white text-brand-primary border-b-2 border-b-brand-primary -mb-[1px]' 
          : 'text-brand-muted hover:bg-slate-50 cursor-pointer'
      }`}
    >
      {label}
    </button>
  );
}

const LedgerItem: React.FC<{ 
  transaction: Transaction, 
  onEdit: (t: Transaction) => void,
  onDelete: (id: string) => void,
  onViewInvoice: (t: Transaction) => void
}> = ({ transaction, onEdit, onDelete, onViewInvoice }) => {
  const isSale = transaction.type === 'sale';
  const amount = isSale ? transaction.total : transaction.amount;
  const dateObj = new Date(transaction.timestamp);
  const formattedDate = dateObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  const formattedTime = dateObj.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });

  return (
    <div className="py-3 flex justify-between items-center group relative">
      <div className="flex flex-col">
        <span className="text-[0.85rem] font-bold text-brand-main group-hover:text-brand-primary transition-colors">
          {isSale ? transaction.customerName : transaction.expenseName}
        </span>
        <div className="flex items-center gap-2 text-[0.7rem] text-brand-muted font-medium">
          <span className="flex items-center gap-1"><Calendar size={10} className="inline opacity-50" /> {formattedDate}</span>
          <span className="opacity-30">•</span>
          <span className="flex items-center gap-1"><Clock size={10} className="inline opacity-50" /> {formattedTime}</span>
          <span className="opacity-30">•</span>
          <span className="uppercase">{transaction.type}</span>
          <span className="px-1.5 py-0.5 bg-slate-200 text-brand-main rounded text-[0.6rem] font-black">{transaction.paymentMethod}</span>
        </div>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className={`text-[0.85rem] font-bold ${isSale ? 'text-brand-success' : 'text-brand-danger'}`}>
          {isSale ? '+' : '-'} ₹{amount.toLocaleString()}
        </span>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {isSale && (
            <button onClick={() => onViewInvoice(transaction)} className="p-1 hover:bg-slate-200 rounded text-brand-muted" title="Invoice">
              <Receipt size={12} />
            </button>
          )}
          <button onClick={() => onEdit(transaction)} className="p-1 hover:bg-slate-200 rounded text-brand-muted" title="Edit">
            <Edit size={12} />
          </button>
          <button onClick={() => onDelete(transaction.id)} className="p-1 hover:bg-red-50 rounded text-red-500" title="Delete">
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    </div>
  );
};

function NewSaleForm({ onAddSale, initialData, onCancel }: { onAddSale: (sale: Sale) => void, initialData?: Sale, onCancel?: () => void }) {
  const [customerName, setCustomerName] = useState(initialData?.customerName || '');
  const [items, setItems] = useState<SaleItem[]>(initialData?.items || [{ id: '1', name: '', price: 0, quantity: 1 }]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(initialData?.paymentMethod || 'GPay');
  const [error, setError] = useState('');

  const addItem = () => {
    setItems([...items, { id: Math.random().toString(36).substr(2, 9), name: '', price: 0, quantity: 1 }]);
  };

  const removeItem = (id: string) => {
    if (items.length > 1) setItems(items.filter(i => i.id !== id));
  };

  const updateItem = (id: string, field: keyof SaleItem, value: string | number) => {
    setError('');
    setItems(items.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setError("Please enter a customer name");
      return;
    }
    const finalItems = items.filter(i => i.name.trim() !== '');
    if (finalItems.length === 0) {
      setError("Please add at least one item with a description");
      return;
    }

    onAddSale({
      id: initialData?.id || Math.random().toString(36).substr(2, 9),
      type: 'sale',
      customerName: customerName.trim(),
      items: finalItems,
      paymentMethod,
      total,
      timestamp: initialData?.timestamp || new Date().toISOString()
    });

    if (!initialData) {
      setCustomerName('');
      setItems([{ id: '1', name: '', price: 0, quantity: 1 }]);
    }
    setError('');
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full gap-6">
      {error && (
        <div className="bg-red-50 text-red-600 px-4 py-2 rounded-md text-xs font-bold border border-red-100 flex items-center gap-2">
           <Trash2 size={12} /> {error}
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <InputGroup 
          label="Customer Name" 
          placeholder="e.g. Rahul Verma" 
          value={customerName} 
          onChange={e => setCustomerName(e.target.value)} 
        />
        <div className="flex flex-col gap-1.5">
          <label className="text-[0.8rem] font-semibold text-brand-main">Payment Mode</label>
          <select 
            value={paymentMethod}
            onChange={e => setPaymentMethod(e.target.value as PaymentMethod)}
            className="input-polish"
          >
            <option value="Cash">Cash</option>
            <option value="GPay">GPay / UPI</option>
          </select>
        </div>
      </div>

      <div className="flex-1 border border-dashed border-brand-border rounded-lg p-4 flex flex-col gap-4 min-h-[200px]">
        <div className="flex justify-between items-center">
          <h3 className="text-sm font-bold">Sale Items</h3>
          <Button variant="outline" onClick={addItem} className="px-3 py-1 text-xs">+ Add Item</Button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-brand-border text-brand-muted font-bold text-left">
                <th className="pb-2">Description</th>
                <th className="pb-2 w-20 text-center">Qty</th>
                <th className="pb-2 w-24 text-right">Price</th>
                <th className="pb-2 w-24 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map(item => (
                <tr key={item.id} className="border-b border-brand-border">
                  <td className="py-2">
                    <input 
                      placeholder="Enter item..." 
                      className="w-full bg-transparent focus:outline-none focus:text-brand-primary"
                      value={item.name}
                      onChange={e => updateItem(item.id, 'name', e.target.value)}
                    />
                  </td>
                  <td className="py-2 text-center">
                    <input 
                      type="number" 
                      className="w-12 text-center bg-transparent focus:outline-none"
                      value={item.quantity}
                      onChange={e => updateItem(item.id, 'quantity', parseInt(e.target.value) || 0)}
                    />
                  </td>
                  <td className="py-2 text-right">
                    <input 
                      type="number" 
                      className="w-20 text-right bg-transparent focus:outline-none"
                      value={item.price || ''}
                      placeholder="0"
                      onChange={e => updateItem(item.id, 'price', parseFloat(e.target.value) || 0)}
                    />
                  </td>
                  <td className="py-2 text-right flex items-center justify-end gap-2">
                    <span className="font-bold">₹{item.price * item.quantity}</span>
                    <button type="button" onClick={() => removeItem(item.id)} className="text-slate-300 hover:text-brand-danger"><Trash2 size={14}/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-auto text-right border-t border-brand-border pt-4">
          <div className="text-xs text-brand-muted">Subtotal: ₹{total}</div>
          <div className="text-lg font-black mt-1">Grand Total: ₹{total}</div>
        </div>
      </div>

      <div className="flex gap-4 justify-end">
        <Button variant="secondary" onClick={onCancel || (() => { setCustomerName(''); setItems([{ id: '1', name: '', price: 0, quantity: 1 }]); })}>
          {initialData ? 'Cancel' : 'Discard'}
        </Button>
        <Button type="submit" className="px-10">
          {initialData ? 'Update & Save' : 'Save & Generate Bill'}
        </Button>
      </div>
    </form>
  );
}

function NewExpenseForm({ onAddExpense, initialData, onCancel }: { onAddExpense: (expense: Expense) => void, initialData?: Expense, onCancel?: () => void }) {
  const [name, setName] = useState(initialData?.expenseName || '');
  const [amount, setAmount] = useState<number>(initialData?.amount || 0);
  const [mode, setMode] = useState<PaymentMethod>(initialData?.paymentMethod || 'Cash');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter a category or description");
      return;
    }
    if (amount <= 0) {
      setError("Amount must be greater than zero");
      return;
    }
    
    onAddExpense({
      id: initialData?.id || Math.random().toString(36).substr(2, 9),
      type: 'expense',
      expenseName: name.trim(),
      amount,
      paymentMethod: mode,
      timestamp: initialData?.timestamp || new Date().toISOString()
    });
    
    if (!initialData) {
      setName('');
      setAmount(0);
    }
    setError('');
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {error && (
        <div className="bg-red-50 text-red-600 px-4 py-2 rounded-md text-xs font-bold border border-red-100 flex items-center gap-2">
           <Trash2 size={12} /> {error}
        </div>
      )}
      <InputGroup label="Expense Category / Description" placeholder="e.g. Electricity Bill" value={name} onChange={e => { setName(e.target.value); setError(''); }} />
      <div className="grid grid-cols-2 gap-4">
        <InputGroup label="Amount (₹)" type="number" placeholder="0" value={amount || ''} onChange={e => { setAmount(parseFloat(e.target.value) || 0); setError(''); }} />
        <div className="flex flex-col gap-1.5">
          <label className="text-[0.8rem] font-semibold text-brand-main">Paid via</label>
          <select 
            value={mode}
            onChange={e => setMode(e.target.value as PaymentMethod)}
            className="input-polish"
          >
            <option value="Cash">Cash Account</option>
            <option value="GPay">Bank / GPay</option>
          </select>
        </div>
      </div>
      <div className="flex gap-4 justify-end">
        <Button variant="secondary" onClick={onCancel || (() => { setName(''); setAmount(0); })}>
          {initialData ? 'Cancel' : 'Clear'}
        </Button>
        <Button type="submit" className={`py-3 px-8 ${initialData ? 'bg-brand-primary' : 'bg-brand-danger hover:bg-red-600'}`}>
          {initialData ? 'Update Expense' : 'Record Expense'}
        </Button>
      </div>
    </form>
  );
}

function InvoiceViewer({ invoice, onClose }: { invoice: Sale, onClose: () => void }) {
  const invoiceRef = React.useRef<HTMLDivElement>(null);

  const handleDownload = async () => {
    if (!invoiceRef.current) return;
    const canvas = await html2canvas(invoiceRef.current);
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const imgProps = pdf.getImageProperties(imgData);
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`Invoice_${invoice.id}.pdf`);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Invoice for ${invoice.customerName}`,
          text: `Invoice Total: ₹${invoice.total}`,
          url: window.location.href,
        });
      } catch (err) {
        console.error('Share failed:', err);
      }
    } else {
      alert("Sharing not supported in this browser. Use Download instead.");
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm print:p-0 print:bg-white"
    >
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh] print:shadow-none print:max-h-none print:w-full">
        {/* Actions Bar */}
        <div className="bg-slate-100 p-4 flex items-center justify-between border-b print:hidden">
          <div className="flex gap-2">
            <Button variant="secondary" className="px-3 py-1.5 h-auto text-xs flex items-center gap-2" onClick={handleDownload}>
              <Download size={14} /> Download
            </Button>
            <Button variant="secondary" className="px-3 py-1.5 h-auto text-xs flex items-center gap-2" onClick={handleShare}>
              <Share2 size={14} /> Share
            </Button>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Invoice Body */}
        <div className="flex-1 overflow-y-auto p-8 print:p-0 bg-slate-50 print:bg-white">
          <div 
            ref={invoiceRef}
            className="bg-white p-12 shadow-sm border rounded-lg min-h-[800px] flex flex-col print:shadow-none print:border-none"
          >
            {/* Invoice Header */}
            <div className="flex justify-between items-start mb-12">
              <div className="flex flex-col gap-2">
                <div className="text-3xl font-black tracking-tighter">
                  ARROYA<span className="text-brand-primary">BILLING</span> PRO
                </div>
                <div className="text-brand-muted text-sm font-medium">Billed to:</div>
                <div className="text-xl font-bold">{invoice.customerName}</div>
              </div>
              <div className="text-right">
                <div className="text-4xl font-light text-slate-300 uppercase tracking-widest mb-4">Invoice</div>
                <div className="text-sm font-bold text-brand-muted">Date: {new Date(invoice.timestamp).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</div>
                <div className="text-xs text-brand-muted mt-1">#INV-{invoice.id.toUpperCase()}</div>
              </div>
            </div>

            {/* Table */}
            <div className="flex-1">
              <table className="w-full text-left mb-8">
                <thead>
                  <tr className="border-b-2 border-slate-200 text-brand-muted text-xs font-black uppercase tracking-widest">
                    <th className="py-4">Description</th>
                    <th className="py-4 w-20 text-center">Qty</th>
                    <th className="py-4 w-32 text-right">Unit Price</th>
                    <th className="py-4 w-32 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoice.items.map((item, idx) => (
                    <tr key={idx} className="text-sm">
                      <td className="py-4 font-bold">{item.name}</td>
                      <td className="py-4 text-center">{item.quantity}</td>
                      <td className="py-4 text-right">₹{item.price.toLocaleString()}</td>
                      <td className="py-4 text-right font-black">₹{(item.price * item.quantity).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Summary */}
            <div className="mt-12 flex flex-col items-end gap-2 pr-4 border-t-2 border-slate-100 pt-8">
              <div className="flex gap-12 text-sm">
                <span className="text-brand-muted font-bold uppercase tracking-widest text-[0.7rem]">Total Paid via {invoice.paymentMethod}</span>
              </div>
              <div className="text-5xl font-black text-brand-primary">
                ₹{invoice.total.toLocaleString()}
              </div>
            </div>

            {/* Footer */}
            <div className="mt-auto pt-12 border-t border-slate-100 text-[0.75rem] text-brand-muted text-center italic">
              Thank you for your business. This is a computer generated invoice.
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
