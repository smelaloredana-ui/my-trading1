
import React, { useState, useEffect } from 'react';
import { Save, Plus, Trash2, Settings as SettingsIcon, LayoutList, Eye, EyeOff, CheckCircle2, Table as TableIcon, LayoutGrid, X, FileUp, Database, Download, Upload, RefreshCw } from 'lucide-react';
import { Trade, TradeStatus, TradeSide, MarginType, AppSettings, FundingRecord } from '../types';
import { calculateMetrics, parseTradesCSV, parseFundingCSV } from '../services/tradingService';

interface AdminPanelProps {
  currentTrades: Trade[];
  currentFunding: FundingRecord[];
  currentSettings: AppSettings;
  onSave: (trades: Trade[], funding: FundingRecord[], settings: AppSettings) => void;
  onClose: () => void;
}

const MetricsPreview = ({ trade }: { trade: Trade }) => {
  const { pnl, roe, netProfit } = calculateMetrics(trade);
  return (
    <div className="bg-black/40 p-3 rounded-lg border border-white/5 mt-2 space-y-2">
       <div className="grid grid-cols-2 gap-3 pb-2 border-b border-white/5">
          <div>
            <span className="text-[9px] text-slate-500 uppercase block tracking-wider mb-0.5">Gross P&L</span>
            <span className={`text-xs font-mono font-black ${pnl >= 0 ? 'text-primary' : 'text-secondary'}`}>
              {pnl > 0 ? '+' : ''}{pnl.toFixed(2)}
            </span>
          </div>
          <div>
            <span className="text-[9px] text-slate-500 uppercase block tracking-wider mb-0.5">ROE %</span>
            <span className={`text-xs font-mono font-black ${roe >= 0 ? 'text-primary' : 'text-secondary'}`}>
              {roe > 0 ? '+' : ''}{roe.toFixed(2)}%
            </span>
          </div>
       </div>
       <div className="flex justify-between items-center pt-1">
          <span className="text-[9px] text-slate-400 uppercase font-bold">Real Profit (Net)</span>
          <span className={`text-sm font-mono font-black ${netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
             {netProfit > 0 ? '+' : ''}{netProfit.toFixed(2)}
          </span>
       </div>
    </div>
  );
};

const AdminPanel: React.FC<AdminPanelProps> = ({ currentTrades, currentFunding = [], currentSettings, onSave, onClose }) => {
  const [activeTab, setActiveTab] = useState<'trades' | 'imports' | 'config'>('trades');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  
  const [trades, setTrades] = useState<Trade[]>(currentTrades);
  const [funding, setFunding] = useState<FundingRecord[]>(currentFunding);
  const [settings, setSettings] = useState<AppSettings>(currentSettings);
  
  const [showPassword, setShowPassword] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  // File Input Refs
  const [tradeFile, setTradeFile] = useState<File | null>(null);
  const [fundingFile, setFundingFile] = useState<File | null>(null);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);

  useEffect(() => {
    setTrades(currentTrades);
    setFunding(currentFunding);
    setSettings(currentSettings);
  }, [currentTrades, currentFunding, currentSettings]);

  const handleAddTrade = () => {
    const newTrade: Trade = {
      id: Date.now().toString().slice(-8),
      transactionId: '',
      pair: 'BTC/USDT',
      side: TradeSide.LONG,
      marginType: MarginType.ISOLATED,
      leverage: 10,
      entryPrice: 0,
      exitPrice: 0,
      quantity: 0,
      amountSymbol: 'BTC',
      openFee: 0,
      closeFee: 0,
      fundingFee: 0,
      status: TradeStatus.OPEN,
      openTime: new Date().toISOString().slice(0, 19).replace('T', ' ')
    };
    setTrades([newTrade, ...trades]);
  };

  const updateTrade = (id: string, field: keyof Trade, value: any) => {
    setTrades(trades.map(t => t.id === id ? { ...t, [field]: value } : t));
  };

  const removeTrade = (id: string) => {
    setTrades(trades.filter(t => t.id !== id));
  };

  const handleSave = () => {
    onSave(trades, funding, settings);
    setSaveStatus('Saved!');
    setTimeout(() => setSaveStatus(null), 2000);
  };

  const handleProcessTradeImport = async () => {
    if (!tradeFile) return;
    const text = await tradeFile.text();
    const newTrades = parseTradesCSV(text);
    if (newTrades.length > 0) {
        setTrades([...newTrades, ...trades]); // Append new on top
        setTradeFile(null);
        alert(`Successfully imported ${newTrades.length} trades.`);
    } else {
        alert("Failed to parse trades. Check CSV format.");
    }
  };

  const handleProcessFundingImport = async () => {
    if (!fundingFile) return;
    const text = await fundingFile.text();
    const newRecords = parseFundingCSV(text);
    if (newRecords.length > 0) {
        setFunding([...newRecords, ...funding]);
        setFundingFile(null);
        alert(`Successfully imported ${newRecords.length} funding records.`);
    } else {
        alert("Failed to parse funding file.");
    }
  };

  // --- Backup & Restore Logic ---

  const handleDownloadBackup = () => {
    const backupData = {
      trades,
      funding,
      settings,
      timestamp: new Date().toISOString(),
      version: '1.0'
    };
    
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `blofin_dashboard_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleRestoreBackup = async () => {
    if (!restoreFile) return;
    try {
      const text = await restoreFile.text();
      const data = JSON.parse(text);

      if (data.trades && Array.isArray(data.trades)) {
        setTrades(data.trades);
      }
      if (data.funding && Array.isArray(data.funding)) {
        setFunding(data.funding);
      }
      if (data.settings) {
        setSettings(data.settings);
      }
      
      setRestoreFile(null);
      
      // Auto-save after restore to persist immediately
      onSave(
        data.trades || trades, 
        data.funding || funding, 
        data.settings || settings
      );
      
      alert("System restored successfully! Data has been updated.");
    } catch (e) {
      alert("Failed to restore backup. Invalid JSON file.");
      console.error(e);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4">
      <div className="bg-[#0a0b10] w-full max-w-6xl h-[95dvh] sm:h-[90vh] rounded-t-2xl sm:rounded-2xl border-t sm:border border-white/10 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 sm:fade-in sm:zoom-in-95 duration-300">
        
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-white/5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#0f1116] shrink-0">
          <div className="flex items-center justify-between w-full sm:w-auto gap-6">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">Backend</h2>
              <p className="text-[10px] sm:text-xs text-slate-500 font-mono">ADMIN CONTROL</p>
            </div>
            
            <div className="flex bg-black/50 p-1 rounded-lg border border-white/5">
              <button 
                onClick={() => setActiveTab('trades')}
                className={`px-3 sm:px-4 py-1.5 rounded-md text-[10px] sm:text-xs font-bold transition-all flex items-center gap-2 ${activeTab === 'trades' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'}`}
              >
                <LayoutList className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Trades</span>
              </button>
              <button 
                onClick={() => setActiveTab('imports')}
                className={`px-3 sm:px-4 py-1.5 rounded-md text-[10px] sm:text-xs font-bold transition-all flex items-center gap-2 ${activeTab === 'imports' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'}`}
              >
                <FileUp className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Imports</span>
              </button>
              <button 
                onClick={() => setActiveTab('config')}
                className={`px-3 sm:px-4 py-1.5 rounded-md text-[10px] sm:text-xs font-bold transition-all flex items-center gap-2 ${activeTab === 'config' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'}`}
              >
                <SettingsIcon className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Config</span>
              </button>
            </div>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <button 
              onClick={onClose} 
              className="flex-1 sm:flex-none px-4 py-2 text-xs font-bold text-slate-400 hover:text-white transition-colors border border-transparent hover:border-white/10 rounded-lg flex items-center justify-center gap-2"
            >
              <X className="w-4 h-4" /> Close
            </button>
            <button 
              onClick={handleSave}
              className="flex-1 sm:flex-none px-6 py-2 bg-primary text-black text-xs font-black uppercase tracking-wider rounded-lg hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary/20 min-w-[120px]"
            >
              {saveStatus ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              {saveStatus || 'Save Changes'}
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar bg-[#06070a]">
          
          {/* TRADES TAB */}
          {activeTab === 'trades' && (
            <>
              <div className="flex justify-between items-center mb-6 sticky top-0 bg-[#06070a] z-10 py-2 border-b border-white/5">
                <div className="flex items-center gap-4">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-400 uppercase tracking-widest">Trade Entries</h3>
                    <div className="flex bg-white/5 p-1 rounded-lg border border-white/10">
                        <button
                            onClick={() => setViewMode('grid')}
                            className={`p-1.5 rounded-md transition-all ${viewMode === 'grid' ? 'bg-primary/20 text-primary' : 'text-slate-500 hover:text-slate-300'}`}
                        >
                            <LayoutGrid className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => setViewMode('table')}
                            className={`p-1.5 rounded-md transition-all ${viewMode === 'table' ? 'bg-primary/20 text-primary' : 'text-slate-500 hover:text-slate-300'}`}
                        >
                            <TableIcon className="w-4 h-4" />
                        </button>
                    </div>
                </div>
                <button 
                  onClick={handleAddTrade}
                  className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-2 rounded-lg text-[10px] sm:text-xs font-bold text-primary transition-all"
                >
                  <Plus className="w-4 h-4" /> Add
                </button>
              </div>

              {viewMode === 'grid' ? (
                  <div className="space-y-4 pb-10">
                    {trades.map((trade) => (
                      <div key={trade.id} className="bg-[#0f1116] border border-white/5 rounded-xl p-4 hover:border-white/10 transition-all group relative">
                        <button 
                          onClick={() => removeTrade(trade.id)}
                          className="absolute top-2 right-2 p-2 text-slate-700 hover:text-secondary transition-colors z-20"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:pr-8">
                          {/* Pair & ID */}
                          <div className="space-y-3">
                            <div>
                              <label className="text-[9px] font-bold text-slate-600 uppercase block mb-1">Pair</label>
                              <select 
                                value={trade.pair}
                                onChange={(e) => updateTrade(trade.id, 'pair', e.target.value)}
                                className="w-full bg-black border border-white/10 rounded px-2 py-2 text-xs text-white font-mono focus:border-primary/50 outline-none"
                              >
                                <option value="BTC/USDT">BTC/USDT</option>
                                <option value="ETH/USDT">ETH/USDT</option>
                                <option value="SOL/USDT">SOL/USDT</option>
                                <option value="XRP/USDT">XRP/USDT</option>
                                <option value="BNB/USDT">BNB/USDT</option>
                              </select>
                            </div>
                            <div>
                                <label className="text-[9px] font-bold text-slate-600 uppercase block mb-1">Transaction ID</label>
                                <input 
                                    type="text" 
                                    value={trade.transactionId || ''}
                                    onChange={(e) => updateTrade(trade.id, 'transactionId', e.target.value)}
                                    placeholder="TX-000000"
                                    className="w-full bg-black border border-white/10 rounded px-2 py-2 text-xs text-white font-mono focus:border-primary/50 outline-none"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                  <label className="text-[9px] font-bold text-slate-600 uppercase block mb-1">Side</label>
                                  <select 
                                    value={trade.side}
                                    onChange={(e) => updateTrade(trade.id, 'side', e.target.value)}
                                    className={`w-full border border-white/10 rounded px-2 py-2 text-xs font-bold outline-none appearance-none ${trade.side === TradeSide.LONG ? 'bg-primary/10 text-primary' : 'bg-secondary/10 text-secondary'}`}
                                  >
                                    <option value={TradeSide.LONG}>LONG</option>
                                    <option value={TradeSide.SHORT}>SHORT</option>
                                  </select>
                              </div>
                              <div>
                                  <label className="text-[9px] font-bold text-slate-600 uppercase block mb-1">Leverage (x)</label>
                                  <input 
                                    type="number" 
                                    min="1"
                                    value={trade.leverage}
                                    onChange={(e) => updateTrade(trade.id, 'leverage', Number(e.target.value))}
                                    className="w-full bg-black border border-white/10 rounded px-2 py-2 text-xs text-white font-mono focus:border-primary/50 outline-none"
                                  />
                              </div>
                            </div>
                            <div>
                                <label className="text-[9px] font-bold text-slate-600 uppercase block mb-1">Position Size</label>
                                <input 
                                    type="number" 
                                    step="any"
                                    placeholder="Qty"
                                    value={trade.quantity}
                                    onChange={(e) => updateTrade(trade.id, 'quantity', Number(e.target.value))}
                                    className="w-full bg-black border border-white/10 rounded px-2 py-2 text-xs text-white font-mono focus:border-primary/50 outline-none"
                                />
                            </div>
                          </div>

                          {/* Status & Metrics */}
                          <div className="space-y-3">
                            <div>
                              <label className="text-[9px] font-bold text-slate-600 uppercase block mb-1">Status</label>
                              <select 
                                value={trade.status}
                                onChange={(e) => updateTrade(trade.id, 'status', e.target.value)}
                                className={`w-full border border-white/10 rounded px-2 py-2 text-xs font-bold outline-none ${trade.status === TradeStatus.OPEN ? 'bg-blue-500/10 text-blue-400' : 'bg-slate-800 text-slate-500'}`}
                              >
                                <option value={TradeStatus.OPEN}>OPEN</option>
                                <option value={TradeStatus.CLOSED}>CLOSED</option>
                              </select>
                            </div>
                            <div className="pt-2">
                                <label className="text-[9px] font-bold text-slate-600 uppercase block mb-1">Calculations</label>
                                <MetricsPreview trade={trade} />
                            </div>
                          </div>

                          {/* Prices & Times */}
                          <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                  <label className="text-[9px] font-bold text-slate-600 uppercase block mb-1">Entry Price</label>
                                  <input 
                                    type="number" 
                                    step="any"
                                    value={trade.entryPrice}
                                    onChange={(e) => updateTrade(trade.id, 'entryPrice', Number(e.target.value))}
                                    className="w-full bg-black border border-white/10 rounded px-2 py-2 text-xs text-white font-mono focus:border-primary/50 outline-none"
                                  />
                              </div>
                              <div>
                                  <label className="text-[9px] font-bold text-slate-600 uppercase block mb-1">Exit Price</label>
                                  <input 
                                    type="number" 
                                    step="any"
                                    value={trade.exitPrice || 0}
                                    onChange={(e) => updateTrade(trade.id, 'exitPrice', Number(e.target.value))}
                                    className="w-full bg-black border border-white/10 rounded px-2 py-2 text-xs text-white font-mono focus:border-primary/50 outline-none"
                                  />
                              </div>
                            </div>
                            <div>
                              <label className="text-[9px] font-bold text-slate-600 uppercase block mb-1">Open Time</label>
                              <input 
                                type="text" 
                                value={trade.openTime}
                                placeholder="YYYY-MM-DD HH:mm:ss"
                                onChange={(e) => updateTrade(trade.id, 'openTime', e.target.value)}
                                className="w-full bg-black border border-white/10 rounded px-2 py-2 text-xs text-slate-400 font-mono focus:border-primary/50 outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] font-bold text-slate-600 uppercase block mb-1">Close Time</label>
                              <input 
                                type="text" 
                                value={trade.closeTime || ''}
                                placeholder="YYYY-MM-DD HH:mm:ss"
                                onChange={(e) => updateTrade(trade.id, 'closeTime', e.target.value)}
                                className="w-full bg-black border border-white/10 rounded px-2 py-2 text-xs text-slate-400 font-mono focus:border-primary/50 outline-none"
                              />
                            </div>
                          </div>

                          {/* Fees */}
                          <div className="space-y-3">
                             <div>
                                <label className="text-[9px] font-bold text-slate-600 uppercase block mb-1">Funding Fee</label>
                                <input 
                                  type="number" 
                                  step="any"
                                  value={trade.fundingFee || 0}
                                  onChange={(e) => updateTrade(trade.id, 'fundingFee', Number(e.target.value))}
                                  className="w-full bg-black border border-white/10 rounded px-2 py-2 text-xs text-amber-400 font-mono focus:border-primary/50 outline-none"
                                />
                             </div>
                             <div>
                                <label className="text-[9px] font-bold text-slate-600 uppercase block mb-1">Open Fee</label>
                                <input 
                                  type="number" 
                                  step="any"
                                  value={trade.openFee || 0}
                                  onChange={(e) => updateTrade(trade.id, 'openFee', Number(e.target.value))}
                                  className="w-full bg-black border border-white/10 rounded px-2 py-2 text-xs text-rose-400 font-mono focus:border-primary/50 outline-none"
                                />
                             </div>
                          </div>

                        </div>
                      </div>
                    ))}
                  </div>
              ) : (
                <div className="overflow-x-auto pb-10 border border-white/5 rounded-xl bg-[#0f1116]">
                  <table className="w-full text-left border-collapse">
                     <thead className="bg-black/30 text-[10px] text-slate-500 uppercase tracking-wider font-bold">
                        <tr>
                           <th className="p-4 border-b border-white/5">Time / Pair</th>
                           <th className="p-4 border-b border-white/5">Side</th>
                           <th className="p-4 border-b border-white/5 text-right">Size/Price</th>
                           <th className="p-4 border-b border-white/5 text-right">Metrics (Net)</th>
                           <th className="p-4 border-b border-white/5"></th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-white/5">
                        {trades.map(trade => {
                           const { netProfit, roe } = calculateMetrics(trade);
                           return (
                             <tr key={trade.id} className="hover:bg-white/5 transition-colors group">
                                <td className="p-4">
                                   <div className="text-[10px] text-slate-300 font-mono">{trade.openTime.split(' ')[0]}</div>
                                   <div className="text-xs font-bold text-white">{trade.pair}</div>
                                </td>
                                <td className="p-4">
                                   <span className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded ${trade.side === TradeSide.LONG ? 'bg-primary/10 text-primary' : 'bg-secondary/10 text-secondary'}`}>
                                      {trade.side}
                                   </span>
                                </td>
                                <td className="p-4 text-right font-mono text-xs">
                                   <div className="text-slate-400">{trade.quantity} {trade.amountSymbol}</div>
                                   <div className="text-white font-bold">{trade.entryPrice}</div>
                                </td>
                                <td className="p-4 text-right">
                                   <div className={`text-xs font-bold font-mono ${netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                      {netProfit > 0 ? '+' : ''}{netProfit.toFixed(2)}
                                   </div>
                                   <div className={`text-[9px] font-bold ${roe >= 0 ? 'text-primary' : 'text-secondary'}`}>
                                      {roe > 0 ? '+' : ''}{roe.toFixed(2)}%
                                   </div>
                                </td>
                                <td className="p-4 text-right">
                                   <button 
                                      onClick={() => removeTrade(trade.id)}
                                      className="p-1.5 text-slate-600 hover:text-rose-400 hover:bg-rose-400/10 rounded-lg transition-all"
                                   >
                                      <Trash2 className="w-4 h-4" />
                                   </button>
                                </td>
                             </tr>
                           );
                        })}
                     </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {/* IMPORTS TAB */}
          {activeTab === 'imports' && (
             <div className="max-w-2xl mx-auto space-y-8 mt-4 pb-20">
                
                {/* 1. Trades Import */}
                <div className="glass-panel p-6 rounded-2xl">
                    <div className="flex items-start gap-4 mb-4">
                        <div className="bg-primary/10 p-3 rounded-xl border border-primary/20">
                            <Database className="w-6 h-6 text-primary" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">Import Positions</h3>
                            <p className="text-xs text-slate-400 mt-1">Upload a CSV file containing trade history. The system will map dates, pairs, entry/exit prices, and fees automatically.</p>
                        </div>
                    </div>

                    <div className="border border-dashed border-white/20 rounded-xl p-6 flex flex-col items-center justify-center bg-black/20 hover:bg-black/40 transition-colors">
                        <input 
                            type="file" 
                            accept=".csv"
                            onChange={(e) => setTradeFile(e.target.files?.[0] || null)}
                            className="hidden" 
                            id="trade-csv-upload"
                        />
                        <label htmlFor="trade-csv-upload" className="cursor-pointer flex flex-col items-center">
                            <FileUp className="w-8 h-8 text-slate-500 mb-2" />
                            <span className="text-sm font-bold text-slate-300">{tradeFile ? tradeFile.name : "Click to Upload Trades CSV"}</span>
                        </label>
                    </div>
                    {tradeFile && (
                        <button 
                            onClick={handleProcessTradeImport}
                            className="w-full mt-4 bg-primary text-black font-bold py-3 rounded-xl uppercase tracking-wider hover:bg-primary/90 transition-all"
                        >
                            Process Trades
                        </button>
                    )}
                </div>

                {/* 2. Funding Import */}
                <div className="glass-panel p-6 rounded-2xl border-secondary/20">
                    <div className="flex items-start gap-4 mb-4">
                        <div className="bg-secondary/10 p-3 rounded-xl border border-secondary/20">
                            <SettingsIcon className="w-6 h-6 text-secondary" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">Import Funding Fees</h3>
                            <p className="text-xs text-slate-400 mt-1">Upload a separate CSV for Funding Fees. These will be added as monthly adjustments to the final Net Profit.</p>
                        </div>
                    </div>

                    <div className="border border-dashed border-white/20 rounded-xl p-6 flex flex-col items-center justify-center bg-black/20 hover:bg-black/40 transition-colors">
                         <input 
                            type="file" 
                            accept=".csv"
                            onChange={(e) => setFundingFile(e.target.files?.[0] || null)}
                            className="hidden" 
                            id="funding-csv-upload"
                        />
                        <label htmlFor="funding-csv-upload" className="cursor-pointer flex flex-col items-center">
                            <FileUp className="w-8 h-8 text-slate-500 mb-2" />
                            <span className="text-sm font-bold text-slate-300">{fundingFile ? fundingFile.name : "Click to Upload Funding CSV"}</span>
                        </label>
                    </div>
                    {fundingFile && (
                        <button 
                            onClick={handleProcessFundingImport}
                            className="w-full mt-4 bg-white text-black font-bold py-3 rounded-xl uppercase tracking-wider hover:bg-slate-200 transition-all"
                        >
                            Process Funding Fees
                        </button>
                    )}
                </div>

             </div>
          )}

          {/* CONFIG TAB */}
          {activeTab === 'config' && (
            <div className="max-w-2xl mx-auto space-y-8 mt-4 pb-20">
              
              {/* Data Persistence (Backup/Restore) */}
              <div className="glass-panel p-6 rounded-2xl border-white/10 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                   <RefreshCw className="w-24 h-24 text-white" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2 relative z-10">Data Management</h3>
                <p className="text-xs text-slate-400 mb-6 relative z-10">
                   Persist your dashboard state across device changes or app updates. 
                   <br/>Download a backup JSON file and restore it here to recover your progress.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative z-10">
                   <button 
                     onClick={handleDownloadBackup}
                     className="bg-slate-800 hover:bg-slate-700 text-white p-4 rounded-xl flex items-center justify-center gap-3 transition-all border border-white/5"
                   >
                     <Download className="w-5 h-5 text-primary" />
                     <div className="text-left">
                       <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">Export</span>
                       <span className="block font-bold">Download Backup</span>
                     </div>
                   </button>

                   <div className="relative">
                      <input 
                        type="file" 
                        accept=".json"
                        onChange={(e) => setRestoreFile(e.target.files?.[0] || null)}
                        className="hidden"
                        id="restore-json-upload"
                      />
                      <label 
                        htmlFor="restore-json-upload"
                        className={`bg-slate-800 hover:bg-slate-700 text-white p-4 rounded-xl flex items-center justify-center gap-3 transition-all border border-white/5 cursor-pointer ${restoreFile ? 'ring-2 ring-primary/50' : ''}`}
                      >
                         <Upload className="w-5 h-5 text-secondary" />
                         <div className="text-left">
                           <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">Import</span>
                           <span className="block font-bold truncate max-w-[120px]">
                              {restoreFile ? restoreFile.name : "Restore Backup"}
                           </span>
                         </div>
                      </label>
                   </div>
                </div>

                {restoreFile && (
                   <button 
                     onClick={handleRestoreBackup}
                     className="w-full mt-4 bg-white text-black font-bold py-3 rounded-xl uppercase tracking-wider hover:bg-slate-200 transition-all shadow-lg shadow-white/5 relative z-10"
                   >
                     Confirm Restore
                   </button>
                )}
              </div>

              {/* Portfolio Settings */}
              <div className="glass-panel p-6 rounded-2xl">
                <h3 className="text-lg font-bold text-white mb-1">Portfolio Settings</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Total Portfolio Size (USDT)</label>
                    <div className="flex gap-2">
                        <input 
                          type="number"
                          value={settings.portfolioSize}
                          onChange={(e) => setSettings({...settings, portfolioSize: parseFloat(e.target.value) || 0})}
                          placeholder="Enter amount..."
                          className="flex-1 bg-black border border-white/10 rounded-xl px-4 py-3 text-base text-white font-mono focus:border-primary transition-all"
                        />
                        <button 
                            onClick={() => onSave(trades, funding, settings)}
                            className="bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 hover:border-primary/50 px-6 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2"
                        >
                            <CheckCircle2 className="w-4 h-4" /> Set
                        </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Security */}
              <div className="glass-panel p-6 rounded-2xl border-secondary/20">
                <h3 className="text-lg font-bold text-white mb-1">Security</h3>
                <div className="space-y-4">
                   <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Change Admin Password</label>
                    <div className="relative">
                      <input 
                        type={showPassword ? "text" : "password"}
                        value={settings.adminPassword}
                        autoComplete="new-password"
                        onChange={(e) => setSettings({...settings, adminPassword: e.target.value})}
                        className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 pr-12 text-base text-white font-mono focus:border-secondary transition-all"
                      />
                      <button 
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors p-2"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <button 
                    onClick={handleSave}
                    className="w-full bg-white text-black py-3 rounded-xl font-bold uppercase tracking-wider hover:bg-slate-200 transition-colors flex items-center justify-center gap-2 mt-2 shadow-lg shadow-white/10"
                  >
                     {saveStatus ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                     {saveStatus || 'Update & Save'}
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
