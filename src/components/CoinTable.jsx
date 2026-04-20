import { useCrypto } from '../context/CryptoContext';

function fmt(n, decimals = 2) {
  if (n == null) return '—';
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}

function ChangeCell({ value }) {
  if (value == null) return <td className="text-muted">—</td>;
  const pos = value >= 0;
  return (
    <td className={pos ? 'change-pos' : 'change-neg'}>
      {pos ? '▲' : '▼'} {Math.abs(value).toFixed(2)}%
    </td>
  );
}

export default function CoinTable() {
  const { coins, loading, error, selectedCoin, setSelectedCoin, favorites, toggleFavorite, reload } = useCrypto();

  if (loading) {
    return (
      <div className="table-placeholder">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="skeleton-row" style={{ opacity: 1 - i * 0.08 }} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-state">
        <p>{error}</p>
        <button className="btn-accent" onClick={reload}>Retry</button>
      </div>
    );
  }

  if (!coins.length) {
    return <div className="empty-state">No coins match your search.</div>;
  }

  return (
    <div className="table-wrapper">
      <table className="coin-table">
        <thead>
          <tr>
            <th></th>
            <th>#</th>
            <th>Name</th>
            <th>Price</th>
            <th>24h %</th>
            <th className="hide-sm">Market Cap</th>
            <th className="hide-sm">Volume 24h</th>
          </tr>
        </thead>
        <tbody>
          {coins.map((coin) => {
            const isFav = favorites.includes(coin.id);
            const isSelected = selectedCoin?.id === coin.id;
            return (
              <tr
                key={coin.id}
                className={isSelected ? 'row-selected' : ''}
                onClick={() => setSelectedCoin(coin)}
              >
                <td>
                  <button
                    className={`star-btn ${isFav ? 'star-btn--active' : ''}`}
                    onClick={(e) => { e.stopPropagation(); toggleFavorite(coin.id); }}
                    aria-label="Toggle favorite"
                  >
                    ★
                  </button>
                </td>
                <td className="rank-cell">{coin.market_cap_rank}</td>
                <td>
                  <div className="coin-name-cell">
                    <img src={coin.image} alt={coin.name} width={24} height={24} />
                    <span className="coin-name">{coin.name}</span>
                    <span className="coin-symbol">{coin.symbol.toUpperCase()}</span>
                  </div>
                </td>
                <td className="price-cell">{fmt(coin.current_price)}</td>
                <ChangeCell value={coin.price_change_percentage_24h} />
                <td className="hide-sm">{fmt(coin.market_cap)}</td>
                <td className="hide-sm">{fmt(coin.total_volume)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
