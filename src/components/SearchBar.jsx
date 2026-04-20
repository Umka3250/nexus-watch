import { useCrypto } from '../context/CryptoContext';

export default function SearchBar() {
  const { search, setSearch } = useCrypto();

  return (
    <div className="search-wrapper">
      <span className="search-icon">⌕</span>
      <input
        type="text"
        className="search-input"
        placeholder="Search coins…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {search && (
        <button className="search-clear" onClick={() => setSearch('')} aria-label="Clear">✕</button>
      )}
    </div>
  );
}
