import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import InjectedApp from '../src/content/InjectedApp';
// Mock global styles for verification
import '../src/index.css';

const TestHarness = () => {
    const [showApp, setShowApp] = useState(false);
    const [testKeyword, setTestKeyword] = useState("alpha");

    return (
        <div style={{ padding: '50px', background: '#f0f0f0', height: '100vh' }}>
            <h1>Extension UI Verification</h1>
            <p>Test various detection scenarios.</p>

            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                <button onClick={() => { setTestKeyword("alpha"); setShowApp(true); }}>
                    Test "Alpha" (Safe)
                </button>
                <button onClick={() => { setTestKeyword("guarantee"); setShowApp(true); }} style={{ background: '#FC8181', color: 'white', border: 'none', padding: '8px' }}>
                    Test "Guarantee" (Violation)
                </button>
            </div>

            <div style={{
                marginTop: '20px',
                position: 'relative',
                border: '1px solid #ccc',
                padding: '20px',
                background: 'white',
                maxWidth: '500px',
                minHeight: '200px'
            }}>
                <textarea
                    value={`Advisor typing: We can ${testKeyword} output...`}
                    readOnly
                    style={{ width: '100%', height: '100px' }}
                />
                {/* Simulate the injected app position */}
                {showApp && (
                    <InjectedApp
                        initialText={testKeyword}
                        position={{ top: 150, left: 100 }}
                        onClose={() => setShowApp(false)}
                    />
                )}
            </div>
        </div>
    );
};

const container = document.getElementById('root');
const root = createRoot(container);
root.render(<TestHarness />);
