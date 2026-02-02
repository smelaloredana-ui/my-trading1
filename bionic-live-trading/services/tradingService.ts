
import { Trade, TradeStatus, TradeSide, MarginType, AppSettings, FundingRecord } from '../types';

const TRADE_KEY = 'blofin_dashboard_data_v4'; 
const SETTINGS_KEY = 'blofin_dashboard_settings_v4'; 
const FUNDING_KEY = 'blofin_funding_data_v1';

const MOCK_DATA: Trade[] = [
  { 
    id: '790a02...bb27',
    transactionId: 'TX-8839201', 
    pair: 'BTC/USDT', 
    side: TradeSide.LONG, 
    marginType: MarginType.ISOLATED, 
    leverage: 10, 
    entryPrice: 81335.6, 
    exitPrice: 82944.4,
    quantity: 0.2,
    amountSymbol: 'BTC',
    openFee: 0.9760,
    closeFee: 8.2944,
    fundingFee: 0,
    status: TradeStatus.CLOSED, 
    openTime: '2026-01-28 20:39:00',
    closeTime: '2026-01-30 06:51:06',
    copiers: 27,
    sharing: 37.2369
  }
];

const DEFAULT_SETTINGS: AppSettings = {
  portfolioSize: 10000, 
  adminPassword: 'admin' 
};

// --- Calculation Engine ---

export const calculateMetrics = (trade: Trade) => {
  const quantity = Number(trade.quantity) || 0;
  const entryPrice = Number(trade.entryPrice) || 0;
  const currentPrice = Number(trade.exitPrice) || entryPrice; 
  const leverage = Number(trade.leverage) || 1;

  // 1. Gross P&L Calculation
  let pnl = 0;
  
  if (trade.side === TradeSide.LONG) {
    pnl = (currentPrice - entryPrice) * quantity;
  } else {
    pnl = (entryPrice - currentPrice) * quantity;
  }

  // 2. Initial Margin Calculation
  const margin = leverage > 0 ? (entryPrice * quantity) / leverage : 0;

  // 3. ROE % Calculation
  let roe = 0;
  if (margin > 0) {
      roe = (pnl / margin) * 100;
  } else if (entryPrice > 0 && leverage > 0) {
     const priceDiffPercent = trade.side === TradeSide.LONG 
        ? (currentPrice - entryPrice) / entryPrice
        : (entryPrice - currentPrice) / entryPrice;
     roe = priceDiffPercent * leverage * 100;
  }

  // 4. Net Profit Calculation (Internal trade fees)
  const openFee = Number(trade.openFee) || 0;
  const closeFee = Number(trade.closeFee) || 0;
  const fundingFee = Number(trade.fundingFee) || 0;
  const totalFees = openFee + closeFee + fundingFee;
  
  const netProfit = pnl - totalFees;

  return {
    pnl,      // Gross PnL
    roe,      // Return on Equity %
    margin,   // Initial Margin used
    netProfit // Realized/Unrealized Profit after fees
  };
};

// --- Storage Wrappers ---

export const getTrades = (): Trade[] => {
  try {
    const data = localStorage.getItem(TRADE_KEY);
    return data ? JSON.parse(data) : MOCK_DATA;
  } catch (e) {
    return MOCK_DATA;
  }
};

export const saveTrades = (trades: Trade[]) => {
  localStorage.setItem(TRADE_KEY, JSON.stringify(trades));
};

export const getFundingRecords = (): FundingRecord[] => {
  try {
    const data = localStorage.getItem(FUNDING_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
};

export const saveFundingRecords = (records: FundingRecord[]) => {
  localStorage.setItem(FUNDING_KEY, JSON.stringify(records));
};

export const getSettings = (): AppSettings => {
  try {
    const data = localStorage.getItem(SETTINGS_KEY);
    return data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : DEFAULT_SETTINGS;
  } catch (e) {
    return DEFAULT_SETTINGS;
  }
};

export const saveSettings = (settings: AppSettings) => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};

// --- Utilities ---

// Extracts unique YYYY-MM keys from trades and funding
export const getAvailableMonths = (trades: Trade[], funding: FundingRecord[]): string[] => {
  const months = new Set<string>();
  
  trades.forEach(t => {
    if (t.openTime) months.add(t.openTime.slice(0, 7)); // YYYY-MM
    if (t.closeTime) months.add(t.closeTime.slice(0, 7));
  });

  funding.forEach(f => {
    if (f.date) months.add(f.date.slice(0, 7));
  });

  return Array.from(months).sort().reverse(); // Newest first
};

// --- CSV Parsing Logic ---

export const parseTradesCSV = (csvContent: string): Trade[] => {
  const lines = csvContent.split(/\r?\n/);
  const trades: Trade[] = [];

  // Very basic parsing - assumes typical columns. 
  // Real world would need dynamic header mapping.
  // We skip header row (index 0)
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    const cols = line.split(',');
    if (cols.length < 5) continue;

    // MAPPING STRATEGY: 
    // Trying to detect Blofin export format loosely
    // Assuming: Time, Pair, Side, Leverage, AvgPrice, FilledQty, TotalFee, PnL...
    
    // We will do a generic map based on index for this prototype
    // User should ideally align columns or we use a named interface
    
    // Example CSV format assumption:
    // 0: Time, 1: Pair, 2: Side, 3: Leverage, 4: AvgOpenPrice, 5: AvgClosePrice, 6: Qty, 7: Fee, 8: PnL, 9: Status
    
    try {
        const sideStr = cols[2]?.toLowerCase() || '';
        const side = sideStr.includes('short') ? TradeSide.SHORT : TradeSide.LONG;
        
        const newTrade: Trade = {
            id: `CSV-${Date.now()}-${i}`,
            transactionId: '',
            openTime: cols[0] || new Date().toISOString(),
            pair: cols[1] || 'UNK/USDT',
            side: side,
            marginType: MarginType.ISOLATED,
            leverage: parseFloat(cols[3]) || 10,
            entryPrice: parseFloat(cols[4]) || 0,
            exitPrice: parseFloat(cols[5]) || 0,
            quantity: parseFloat(cols[6]) || 0,
            amountSymbol: (cols[1] || '').split('/')[0] || 'USDT',
            openFee: Math.abs(parseFloat(cols[7]) || 0) / 2, // Split fee estimate
            closeFee: Math.abs(parseFloat(cols[7]) || 0) / 2,
            fundingFee: 0,
            status: (parseFloat(cols[5]) > 0 || (cols[9] || '').toLowerCase() === 'closed') ? TradeStatus.CLOSED : TradeStatus.OPEN,
            // If PnL column (8) exists, we might want to verify math, but let the system calculate it for consistency
        };
        trades.push(newTrade);
    } catch (e) {
        console.error("Failed to parse line", i, line);
    }
  }
  return trades;
};

export const parseFundingCSV = (csvContent: string): FundingRecord[] => {
  const lines = csvContent.split(/\r?\n/);
  const records: FundingRecord[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    const cols = line.split(',');
    
    // Assumption: 0: Time, 1: Asset, 2: Amount, 3: Type
    try {
        records.push({
            id: `FUND-${Date.now()}-${i}`,
            date: cols[0] || new Date().toISOString(),
            asset: cols[1] || 'USDT',
            amount: parseFloat(cols[2]) || 0,
            type: cols[3] || 'Funding Fee'
        });
    } catch (e) {
        console.error("Failed to parse funding line", i);
    }
  }
  return records;
};
