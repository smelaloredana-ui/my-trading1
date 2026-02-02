
export enum TradeStatus {
  OPEN = 'OPEN',
  CLOSED = 'CLOSED'
}

export enum TradeSide {
  LONG = 'Long',
  SHORT = 'Short'
}

export enum MarginType {
  ISOLATED = 'Isolated',
  CROSS = 'Cross'
}

export interface Trade {
  id: string;
  transactionId?: string; // Manual Transaction ID for tracking
  pair: string; // BTC/USDT
  side: TradeSide;
  marginType: MarginType;
  leverage: number;
  
  entryPrice: number;
  exitPrice: number; // Used as Current Price if OPEN, Closing Price if CLOSED
  
  quantity: number; // The numeric size (e.g. 0.2)
  amountSymbol?: string; // The display symbol (e.g. BTC)
  
  openFee: number;
  closeFee: number;
  fundingFee: number; // Funding specifically attached to this trade (internal)
  
  status: TradeStatus;
  openTime: string; // YYYY-MM-DD HH:mm:ss
  closeTime?: string; // YYYY-MM-DD HH:mm:ss
  
  copiers?: number; // Cosmetic from screenshot
  sharing?: number; // Cosmetic from screenshot
}

export interface FundingRecord {
  id: string;
  date: string; // YYYY-MM-DD HH:mm:ss
  asset: string;
  amount: number; // Can be positive (income) or negative (expense)
  type: string; // e.g., 'Realized Funding Fee'
}

export interface DashboardStats {
  totalPnl: number;
  winRate: number;
  activeTrades: number;
  totalTrades: number;
}

export interface PerformancePoint {
  date: string;
  pnl: number;
}

export interface AppSettings {
  portfolioSize: number;
  adminPassword: string; // Made required to prevent auth issues
}
