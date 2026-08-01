import React from 'react';
import { StockSummaryDto, StockTrade } from './StocksModule';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, LineChart, Line } from 'recharts';

interface StockChartsProps {
  summary: StockSummaryDto | null;
  trades: StockTrade[];
}

export const StockCharts: React.FC<StockChartsProps> = ({ summary, trades }) => {
  if (!summary || !summary.holdings) return null;

  // Prepare Holdings Data for Cost vs Market Value comparison
  const holdingsChartData = summary.holdings
    .filter(h => h.totalQuantity > 0)
    .map(h => ({
      name: h.symbol,
      'Invested (Cost)': Math.round(h.totalInvested),
      'Current Value': Math.round(h.currentValue || h.totalInvested),
      'Unrealized P&L': Math.round(h.unrealizedProfitLoss || 0)
    }));

  // Prepare Quota usage per account
  const quotaChartData = summary.accountQuotas.map(a => ({
    account: a.accountName.length > 15 ? a.accountName.substring(0, 15) + '...' : a.accountName,
    'Trades Used': a.tradesUsed,
    'Quota Limit': a.quotaLimit,
    'Trades Left': a.tradesRemaining
  }));

  return (
    <div className="space-y-6">
      {/* Holdings Cost vs Market Value */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Holdings Valuation: Cost vs Current Value</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Comparing total capital invested against current market value per ticker</p>
          </div>
        </div>
        
        {holdingsChartData.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">No active stock holdings to display</div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={holdingsChartData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} />
                <YAxis stroke="#888888" fontSize={12} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }}
                  formatter={(value: any) => [`$${Number(value).toLocaleString()}`, '']}
                />
                <Legend wrapperStyle={{ paddingTop: '10px' }} />
                <Bar dataKey="Invested (Cost)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Current Value" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Account Quotas Breakdown */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Quarterly Trade Quota Usage</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Trades executed vs remaining 30-trade limit per account</p>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={quotaChartData} layout="vertical" margin={{ top: 10, right: 30, left: 40, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis type="number" stroke="#888888" fontSize={12} domain={[0, 30]} />
              <YAxis dataKey="account" type="category" stroke="#888888" fontSize={12} tickLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }}
              />
              <Legend wrapperStyle={{ paddingTop: '10px' }} />
              <Bar dataKey="Trades Used" stackId="a" fill="#8b5cf6" radius={[0, 0, 0, 0]} />
              <Bar dataKey="Trades Left" stackId="a" fill="#334155" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
