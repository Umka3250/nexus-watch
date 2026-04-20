import { CryptoProvider } from './context/CryptoContext';
import SearchBar from './components/SearchBar';
import CoinTable from './components/CoinTable';
import ChartContainer from './components/ChartContainer';

export default function App() {
  return (
    <CryptoProvider>
      <div className="layout">
        <header className="app-header">
          <div className="header-brand">
            <span className="brand-dot" />
            <span className="brand-name">Nexus<span className="brand-accent">Watch</span></span>
          </div>
          <SearchBar />
        </header>

        <main className="app-main">
          <ChartContainer />
          <CoinTable />
        </main>
      </div>
    </CryptoProvider>
  );
}
