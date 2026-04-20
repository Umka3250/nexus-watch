import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { fetchMarkets } from '../services/cryptoApi';

const CryptoContext = createContext(null);

const STORAGE_KEY = 'nexus_favorites';

function loadFavorites() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

export function CryptoProvider({ children }) {
  const [coins, setCoins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [selectedCoin, setSelectedCoin] = useState(null);
  const [favorites, setFavorites] = useState(loadFavorites);

  const loadCoins = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await fetchMarkets();
      setCoins(data);
      if (!selectedCoin && data.length) setSelectedCoin(data[0]);
    } catch {
      setError('Failed to load market data. Try again later.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadCoins(); }, [loadCoins]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
  }, [favorites]);

  const toggleFavorite = (id) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );
  };

  const filtered = coins
    .filter((c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.symbol.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      const aFav = favorites.includes(a.id);
      const bFav = favorites.includes(b.id);
      if (aFav === bFav) return 0;
      return aFav ? -1 : 1;
    });

  return (
    <CryptoContext.Provider value={{
      coins: filtered,
      loading,
      error,
      search,
      setSearch,
      selectedCoin,
      setSelectedCoin,
      favorites,
      toggleFavorite,
      reload: loadCoins,
    }}>
      {children}
    </CryptoContext.Provider>
  );
}

export const useCrypto = () => useContext(CryptoContext);
