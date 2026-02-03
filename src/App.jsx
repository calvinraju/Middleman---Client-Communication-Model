import React from 'react';
import Translator from './components/Translator';
import Disclaimer from './components/Disclaimer';

function App() {
  return (
    <div className="app-container lpl-popup-body">
      <header className="app-header">
        <div className="logo-area">
          {/* Simple SVG Logo placeholder or just text */}
          <div className="logo-icon">LPL</div>
          <h1>Advisor to Client <span className="highlight">Translation</span></h1>
        </div>
        <p className="subtitle">Simplifying complexity for informed client consent.</p>
      </header>

      <main className="main-content">
        <Translator />
      </main>

      <footer className="app-footer">
        <Disclaimer />
      </footer>
    </div>
  );
}

export default App;
