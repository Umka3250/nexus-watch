import { useState, useEffect, useRef, useMemo } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, ResponsiveContainer,
} from 'recharts';
import { fetchCoinHistory } from '../services/cryptoApi';
import { useCrypto } from '../context/CryptoContext';

const RANGES = [
  { label: '7D', days: 7 },
  { label: '30D', days: 30 },
  { label: '90D', days: 90 },
];

// pixels consumed by YAxis and chart margins
const Y_AXIS_W = 68;
const MT = 8;   // margin top
const MR = 8;   // margin right
const X_AXIS_H = 30; // approximate XAxis height

function formatAxisLabel(ts, days) {
  const d = new Date(ts);
  if (days <= 7) return d.toLocaleDateString('en-US', { weekday: 'short' });
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatTooltipDatetime(ts, days) {
  const d = new Date(ts);
  const date = d.toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  });
  const time = days <= 7
    ? d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : null;
  return { date, time };
}

export default function ChartContainer() {
  const { selectedCoin } = useCrypto();
  const [chartData, setChartData] = useState([]);
  const [range, setRange] = useState(7);
  const [loading, setLoading] = useState(false);
  const [hover, setHover] = useState(null);
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!selectedCoin) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setHover(null);
      try {
        const { data } = await fetchCoinHistory(selectedCoin.id, range);
        if (cancelled) return;
        setChartData(
          data.prices.map(([ts, price]) => ({
            ts,
            price,
            label: formatAxisLabel(ts, range),
          }))
        );
      } catch {
        setChartData([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedCoin, range]);

  // Explicit domain with 5% padding so Y-scale matches Recharts rendering
  const { domainMin, domainMax } = useMemo(() => {
    if (!chartData.length) return { domainMin: 0, domainMax: 1 };
    const prices = chartData.map(d => d.price);
    const lo = Math.min(...prices);
    const hi = Math.max(...prices);
    const pad = (hi - lo) * 0.05;
    return { domainMin: lo - pad, domainMax: hi + pad };
  }, [chartData]);

  const handleMouseMove = (e) => {
    if (!wrapperRef.current || !chartData.length) return;

    const rect = wrapperRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;

    const plotLeft  = Y_AXIS_W + 0;        // margin.left = 0
    const plotRight = rect.width - MR;
    const plotTop   = MT;
    const plotBottom = rect.height - X_AXIS_H;

    if (mouseX < plotLeft || mouseX > plotRight) {
      setHover(null);
      return;
    }

    // Fractional index along the data array
    const frac    = (mouseX - plotLeft) / (plotRight - plotLeft);
    const fracIdx = frac * (chartData.length - 1);
    const i0 = Math.floor(fracIdx);
    const i1 = Math.min(i0 + 1, chartData.length - 1);
    const t  = fracIdx - i0;

    const p0 = chartData[i0];
    const p1 = chartData[i1];

    // Linear interpolation between adjacent data points
    const interpPrice = p0.price + (p1.price - p0.price) * t;
    const interpTs    = Math.round(p0.ts + (p1.ts - p0.ts) * t);

    // Map interpolated price to Y pixel using the same domain as YAxis
    const dotY =
      plotTop +
      (1 - (interpPrice - domainMin) / (domainMax - domainMin)) *
      (plotBottom - plotTop);

    // Keep tooltip inside the chart horizontally
    const tooltipX = mouseX + 14 + 180 > rect.width
      ? mouseX - 14 - 180
      : mouseX + 14;

    setHover({ x: mouseX, dotY, price: interpPrice, ts: interpTs, tooltipX });
  };

  if (!selectedCoin) return null;

  const priceNow = selectedCoin.current_price;
  const change   = selectedCoin.price_change_percentage_24h;
  const isPos    = (change ?? 0) >= 0;

  return (
    <div className="chart-container">
      <div className="chart-header">
        <div className="chart-coin-info">
          <img src={selectedCoin.image} alt={selectedCoin.name} width={32} height={32} />
          <div>
            <div className="chart-coin-name">{selectedCoin.name}</div>
            <div className="chart-coin-symbol">{selectedCoin.symbol.toUpperCase()}</div>
          </div>
          <div className="chart-price">
            ${priceNow?.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            <span className={isPos ? 'change-pos' : 'change-neg'}>
              {isPos ? '▲' : '▼'} {Math.abs(change ?? 0).toFixed(2)}%
            </span>
          </div>
        </div>
        <div className="range-tabs">
          {RANGES.map((r) => (
            <button
              key={r.days}
              className={`range-tab ${range === r.days ? 'range-tab--active' : ''}`}
              onClick={() => setRange(r.days)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="chart-body">
        {loading ? (
          <div className="chart-loading">Loading chart…</div>
        ) : (
          <div
            ref={wrapperRef}
            style={{ position: 'relative', userSelect: 'none' }}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setHover(null)}
          >
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart
                data={chartData}
                margin={{ top: MT, right: MR, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#7c3aed" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#6b7280', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fill: '#6b7280', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) =>
                    `$${v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v.toFixed(4)}`
                  }
                  width={Y_AXIS_W}
                  domain={[domainMin, domainMax]}
                />
                <Area
                  type="monotone"
                  dataKey="price"
                  stroke="#7c3aed"
                  strokeWidth={2}
                  fill="url(#priceGrad)"
                  dot={false}
                  activeDot={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>

            {/* Custom overlay: vertical line + dot + tooltip */}
            {hover && (() => {
              const { date, time } = formatTooltipDatetime(hover.ts, range);
              return (
                <div
                  style={{
                    position: 'absolute', top: 0, left: 0,
                    width: '100%', height: '100%',
                    pointerEvents: 'none',
                  }}
                >
                  {/* Vertical dashed line */}
                  <div style={{
                    position: 'absolute',
                    left: hover.x,
                    top: MT,
                    height: `calc(100% - ${MT + X_AXIS_H}px)`,
                    width: 1,
                    borderLeft: '1px dashed rgba(167,139,250,0.4)',
                  }} />

                  {/* Dot on the exact curve position */}
                  <div style={{
                    position: 'absolute',
                    left: hover.x - 5,
                    top: hover.dotY - 5,
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: '#a78bfa',
                    border: '2px solid #7c3aed',
                    boxShadow: '0 0 10px rgba(124,58,237,0.7)',
                  }} />

                  {/* Floating label next to cursor */}
                  <div style={{
                    position: 'absolute',
                    left: hover.tooltipX,
                    top: hover.dotY - 26,
                    background: '#1e1b38',
                    border: '1px solid rgba(124,58,237,0.5)',
                    borderRadius: 6,
                    padding: '5px 10px',
                    whiteSpace: 'nowrap',
                    zIndex: 10,
                  }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#f3f4f6' }}>
                      ${hover.price.toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </div>
                    <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>{date}</div>
                    {time && <div style={{ fontSize: 11, color: '#a78bfa', fontWeight: 600 }}>{time}</div>}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
