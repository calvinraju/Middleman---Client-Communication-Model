import React from 'react';
import { createRoot } from 'react-dom/client';
import InjectedApp from './InjectedApp';

// Debounce utility
const debounce = (func, wait) => {
    let timeout;
    return (...args) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
};

// Known financial terms to trigger on (Simple keyword matching for mvp)
const JARGON_TERMS = [
    "tax-loss harvesting", "alpha", "beta", "cost basis", "bull market", "bear market", "liquidity", "options strategy",
    "guarantee", "risk-free", "promissory", "safe" // Compliance Triggers
];

console.log("LPL Advisor Extension: Content Script Loaded");

class ContentObserver {
    constructor() {
        this.activeElement = null;
        this.reactRoot = null;
        this.host = null;
        this.shadow = null;
        this.currentElement = null; // Track which element has the overlay open

        if (document.body) {
            this.init();
        } else {
            document.addEventListener('DOMContentLoaded', () => this.init());
        }
    }

    init() {
        console.log("LPL Advisor Extension: Active");

        document.addEventListener('focusin', (e) => {
            this.handleFocus(e.target);
        });

        const debouncedScan = debounce((el) => this.scanText(el), 1000);
        document.addEventListener('input', (e) => {
            debouncedScan(e.target);
        });

        this.ensureHost();

        // Standard polling for dynamic updates
        setInterval(() => {
            // Skip polling if overlay is open - don't interfere with user interaction
            if (this.reactRoot && this.currentElement) {
                return;
            }

            const googleInput = document.getElementById('APjFqb') ||
                document.querySelector('textarea[name="q"]') ||
                document.querySelector('input[name="q"]');

            const target = googleInput || document.activeElement;
            if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.isContentEditable)) {
                this.scanText(target);
            }
        }, 2000);
    }

    ensureHost() {
        if (!this.host || !document.body.contains(this.host)) {
            this.host = document.createElement('div');
            this.host.id = 'lpl-advisor-extension-root';
            // 0x0 dimensions ensure no layout shift or blocking of Google's UI
            this.host.style.cssText = "position:fixed; top:0; left:0; width:0; height:0; z-index:2147483646; pointer-events:none;";
            document.body.appendChild(this.host);
            this.shadow = this.host.attachShadow({ mode: 'open' });
        }
    }

    handleFocus(element) {
        if (!element) return;
        if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT' || element.isContentEditable) {
            this.activeElement = element;
            this.scanText(element);
        }
    }

    scanText(element) {
        if (!element) return;

        // Skip if we've disabled scanning for this element (e.g., during highlighting)
        if (element.getAttribute('data-lpl-scanning-disabled') === 'true') {
            return;
        }

        // CRITICAL: Don't scan if overlay is already open for this element
        // This prevents re-rendering when user is interacting with the popup
        if (this.reactRoot && this.currentElement === element) {
            console.log('[ContentScript] Skipping scan - overlay already open for this element');
            return;
        }

        let text = '';
        if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT') {
            text = element.value;
        } else if (element.isContentEditable) {
            // Get plain text, ignoring any highlights we added
            // Use textContent to avoid HTML tags
            text = element.textContent || element.innerText;
        }

        const foundJargon = JARGON_TERMS.find(term => text.toLowerCase().includes(term));

        if (foundJargon) {
            // PASS FULL PARAGRAPH FOR CONTEXT
            // Only update if text actually changed (not just highlights)
            const plainText = text.replace(/\s+/g, ' ').trim();
            // Only show overlay if we don't already have one for this element
            if (!this.lastJargon || (this.lastJargon !== plainText && this.currentElement !== element)) {
                console.log("LPL: Contextual analysis triggered for paragraph.");
                this.showOverlay(element, plainText);
                this.lastJargon = plainText;
                this.currentElement = element;
            }
        } else {
            // Only remove if we're not currently showing an overlay for this element
            if (this.currentElement === element) {
                this.removeOverlay();
                this.lastJargon = null;
                this.currentElement = null;
            }
        }
    }

    getCursorOrElementPosition(element) {
        const rect = element.getBoundingClientRect();
        // Since host is FIXED at 0,0, we use rect directly (viewport coordinates)
        return {
            top: rect.bottom - 40,
            left: rect.right - 40
        };
    }

    showOverlay(element, jargonTerm) {
        console.log('[ContentScript] showOverlay called', { hasReactRoot: !!this.reactRoot, currentElement: this.currentElement, newElement: element });
        
        // CRITICAL: If overlay is already open for this element, don't re-render
        // This prevents React from resetting component state
        if (this.reactRoot && this.currentElement === element) {
            console.log('[ContentScript] Overlay already open for this element - skipping render to preserve state');
            return;
        }
        
        this.ensureHost();
        const position = this.getCursorOrElementPosition(element);

        // Always create/render - React will preserve component state if the component is the same
        if (!this.reactRoot) {
            console.log('[ContentScript] Creating new React root');
            const container = document.createElement('div');
            container.style.pointerEvents = 'auto'; // Re-enable pointer events for the button
            this.shadow.appendChild(container);
            this.reactRoot = createRoot(container);
        }

        // Only render if this is a new element or we don't have a current element
        console.log('[ContentScript] Rendering InjectedApp');
        this.reactRoot.render(
            <InjectedApp
                initialText={jargonTerm}
                position={position}
                onClose={() => this.removeOverlay()}
                targetElement={element}
            />
        );
    }

    removeOverlay() {
        if (this.reactRoot) {
            this.reactRoot.unmount();
            this.reactRoot = null;
            this.currentElement = null;
            if (this.shadow) this.shadow.innerHTML = '';
        }
    }
}

// Start the observer
new ContentObserver();
