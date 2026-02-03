import React, { useState, useEffect, useRef } from 'react';
import { translateJargon } from '../services/aiService';
import '../index.css'; // Import global styles to be injected into Shadow DOM

const ComplianceAlert = ({ flags }) => {
    if (!flags || flags.length === 0) return null;

    return (
        <div style={{
            marginTop: '12px',
            padding: '12px',
            background: '#FFF5F5',
            border: '1px solid #FC8181',
            borderRadius: '8px',
            color: '#C53030',
            fontSize: '12px',
            animation: 'slideUp 0.3s ease-out'
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', fontWeight: '700' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <line x1="12" y1="9" x2="12" y2="13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <line x1="12" y1="17" x2="12.01" y2="17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>COMPLIANCE GUARD</span>
            </div>
            <ul style={{ paddingLeft: '16px', margin: 0 }}>
                {flags.map((flag, idx) => (
                    <li key={idx} style={{ marginBottom: '4px' }}>{flag}</li>
                ))}
            </ul>
        </div>
    );
};

const InjectedApp = ({ initialText, position, onClose, targetElement }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [data, setData] = useState(null); // { translation, compliance_flags, detected_terms }
    const [loading, setLoading] = useState(false);
    const [tone, setTone] = useState('5th_grade');
    const [language, setLanguage] = useState('en');
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [currentPosition, setCurrentPosition] = useState(position);
    const highlightsRef = useRef([]); // Store highlight elements to remove them later
    const isInitialLoad = useRef(true);
    const hasLoadedRef = useRef(false); // Track if we've loaded data at least once
    const dragRef = useRef(null);

    const toneLabels = {
        '5th_grade': '5th Grade',
        'high_school': 'High School',
        'professional': 'Professional'
    };

    const languageLabels = {
        'en': 'EN',
        'es': 'ES',
        'zh': 'ZH'
    };

    // Function to underline keywords on the page
    const underlineKeywords = (detectedTerms, complianceFlags) => {
        if (!targetElement || (!detectedTerms || detectedTerms.length === 0)) return;

        // Remove existing highlights first
        removeHighlights();

        if (!detectedTerms || detectedTerms.length === 0) return;

        try {
            if (targetElement.tagName === 'TEXTAREA' || targetElement.tagName === 'INPUT') {
                // For textarea/input, we can't directly style, so we'll note detected terms but can't visually highlight
                // The popup will still show which terms were detected
                return;
            } else if (!targetElement.isContentEditable) {
                return;
            }

            // Get the plain text content (this ignores any existing HTML)
            // Use textContent to get plain text without HTML tags
            const textContent = targetElement.textContent || targetElement.innerText || '';
            if (!textContent) return;

            // Start with the plain text and build up the highlighted HTML
            let highlightedHtml = textContent;

            // Escape HTML in the text first
            const escapeHtml = (text) => {
                const div = document.createElement('div');
                div.textContent = text;
                return div.innerHTML;
            };

            // Highlight detected terms with yellow underline (do this first)
            detectedTerms.forEach(term => {
                // Escape special regex characters in the term
                const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const regex = new RegExp(`\\b(${escapedTerm})\\b`, 'gi');
                highlightedHtml = highlightedHtml.replace(regex, (match) => {
                    return `<span class="lpl-jargon-highlight" style="border-bottom: 2px solid #FCD34D; background-color: #FEF3C7; padding: 0 2px; border-radius: 2px; display: inline;">${escapeHtml(match)}</span>`;
                });
            });

            // Highlight compliance terms with red underline (do this after jargon to override if needed)
            const flagsText = complianceFlags?.join(' ') || '';
            const complianceKeywords = ['guarantee', 'guaranteed', 'risk-free', 'promise', 'certain', 'always', 'never'];
            complianceKeywords.forEach(keyword => {
                if (flagsText.toLowerCase().includes(keyword.toLowerCase())) {
                    const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                    // Match keyword that's not already inside a highlight span
                    const regex = new RegExp(`\\b(${escapedKeyword})\\b(?![^<]*</span>)`, 'gi');
                    highlightedHtml = highlightedHtml.replace(regex, (match) => {
                        // Check if this match is already inside a highlight
                        const beforeMatch = highlightedHtml.substring(0, highlightedHtml.indexOf(match));
                        const openSpans = (beforeMatch.match(/<span[^>]*>/g) || []).length;
                        const closeSpans = (beforeMatch.match(/<\/span>/g) || []).length;
                        if (openSpans > closeSpans) {
                            return match; // Already inside a span, don't wrap
                        }
                        return `<span class="lpl-compliance-highlight" style="border-bottom: 2px solid #EF4444; background-color: #FEE2E2; padding: 0 2px; border-radius: 2px; display: inline;">${escapeHtml(match)}</span>`;
                    });
                }
            });

            // Temporarily disable content script scanning while we modify the DOM
            // This prevents the content script from detecting our changes and re-rendering
            const originalValue = targetElement.getAttribute('data-lpl-scanning-disabled');
            targetElement.setAttribute('data-lpl-scanning-disabled', 'true');

            // Replace the content with highlighted version
            targetElement.innerHTML = highlightedHtml;
            
            // Re-enable scanning after a brief delay
            setTimeout(() => {
                targetElement.removeAttribute('data-lpl-scanning-disabled');
            }, 100);
            
            // Store highlight elements for cleanup
            highlightsRef.current = Array.from(targetElement.querySelectorAll('.lpl-jargon-highlight, .lpl-compliance-highlight'));
        } catch (error) {
            console.error('Error highlighting keywords:', error);
        }
    };

    // Function to remove highlights
    const removeHighlights = () => {
        if (!targetElement) return;

        try {
            if (targetElement.isContentEditable) {
                // Remove all highlight spans and replace with their text content
                const highlights = targetElement.querySelectorAll('.lpl-jargon-highlight, .lpl-compliance-highlight');
                highlights.forEach(el => {
                    if (el.parentNode) {
                        const parent = el.parentNode;
                        const textNode = document.createTextNode(el.textContent);
                        parent.replaceChild(textNode, el);
                    }
                });
                // Normalize to merge adjacent text nodes
                targetElement.normalize();
                highlightsRef.current = [];
            }
        } catch (error) {
            console.error('Error removing highlights:', error);
        }
    };

    // Initial load effect - only runs when opening
    useEffect(() => {
        if (isOpen && isInitialLoad.current) {
            console.log('[InjectedApp] Initial load triggered');
            isInitialLoad.current = false;
            hasLoadedRef.current = true;
            setLoading(true);
            translateJargon(initialText, tone, language).then(result => {
                if (typeof result === 'string') {
                    setData({ translation: result, compliance_flags: [], detected_terms: [] });
                } else {
                    setData(result);
                    // Underline keywords on the page
                    if (result.detected_terms || result.compliance_flags) {
                        underlineKeywords(result.detected_terms, result.compliance_flags);
                    }
                }
                setLoading(false);
            });
        }
    }, [isOpen]);

    // Separate effect for tone/language changes - only runs when already open and loaded
    useEffect(() => {
        // Only run if popup is open, we've loaded at least once, and we have initial text
        if (isOpen && hasLoadedRef.current && initialText) {
            console.log('[InjectedApp] Tone/language change triggered', { tone, language, isOpen });
            setLoading(true);
            translateJargon(initialText, tone, language).then(result => {
                if (typeof result === 'string') {
                    setData({ translation: result, compliance_flags: [], detected_terms: [] });
                } else {
                    setData(result);
                    // Update highlights when tone/language changes
                    if (result.detected_terms || result.compliance_flags) {
                        underlineKeywords(result.detected_terms, result.compliance_flags);
                    }
                }
                setLoading(false);
            });
        } else {
            console.log('[InjectedApp] Tone/language change skipped', { isOpen, hasLoaded: hasLoadedRef.current, hasInitialText: !!initialText });
        }
    }, [tone, language, isOpen]);

    // Cleanup highlights when component unmounts
    useEffect(() => {
        return () => {
            removeHighlights();
        };
    }, []);

    // Function to replace text in the target element
    const handleReplaceInText = () => {
        if (!targetElement || !data?.translation) return;

        try {
            // Remove highlights before replacing
            removeHighlights();

            if (targetElement.tagName === 'TEXTAREA' || targetElement.tagName === 'INPUT') {
                targetElement.value = data.translation;
                // Trigger input event to notify the page
                targetElement.dispatchEvent(new Event('input', { bubbles: true }));
            } else if (targetElement.isContentEditable) {
                targetElement.innerText = data.translation;
                targetElement.textContent = data.translation;
                // Trigger input event
                targetElement.dispatchEvent(new Event('input', { bubbles: true }));
            }
            
            console.log('Text replaced successfully');
            onClose();
        } catch (error) {
            console.error('Error replacing text:', error);
        }
    };

    const toggleOpen = () => {
        console.log('[InjectedApp] Toggle open called', { currentIsOpen: isOpen });
        if (!isOpen) {
            isInitialLoad.current = true; // Reset for new open
            hasLoadedRef.current = false; // Reset loaded flag
        }
        setIsOpen(!isOpen);
    };

    // Drag handlers
    const handleMouseDown = (e) => {
        if (e.button !== 0) return; // Only left click
        setIsDragging(true);
        setDragOffset({
            x: e.clientX - currentPosition.left,
            y: e.clientY - currentPosition.top
        });
    };

    useEffect(() => {
        if (!isDragging) return;

        const handleMouseMove = (e) => {
            let newLeft = e.clientX - dragOffset.x;
            let newTop = e.clientY - dragOffset.y;

            // Boundary constraints
            const CARD_WIDTH = 360;
            const PAGE_PADDING = 20;
            const CARD_HEIGHT_ESTIMATE = 500;

            // Constrain horizontal
            newLeft = Math.max(PAGE_PADDING, Math.min(newLeft, window.innerWidth - CARD_WIDTH - PAGE_PADDING));
            
            // Constrain vertical
            newTop = Math.max(PAGE_PADDING, Math.min(newTop, window.innerHeight - CARD_HEIGHT_ESTIMATE - PAGE_PADDING));

            setCurrentPosition({ left: newLeft, top: newTop });
        };

        const handleMouseUp = () => {
            setIsDragging(false);
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, dragOffset]);
    // FOOLPROOF POSITIONING LOGIC
    // Ensure the card ALWAYS stays within the viewport width.
    const CARD_WIDTH = 360;
    const PAGE_PADDING = 20;
    const CARD_HEIGHT_ESTIMATE = 500;

    // Use currentPosition state for drag-aware positioning
    let calculatedLeft = currentPosition.left;
    let calculatedTop = currentPosition.top;

    // Boundary check only if not manually positioned by drag
    if (!isDragging) {
        // Check horizontal boundary
        const maxLeftX = window.innerWidth - CARD_WIDTH - PAGE_PADDING;
        calculatedLeft = Math.min(calculatedLeft, maxLeftX);
        calculatedLeft = Math.max(PAGE_PADDING, calculatedLeft);

        // Vertical Check - if it falls off screen, flip it UP
        if (calculatedTop + CARD_HEIGHT_ESTIMATE > window.innerHeight) {
            calculatedTop = currentPosition.top - CARD_HEIGHT_ESTIMATE - 10;
        }

        // Ensure top boundary
        calculatedTop = Math.max(PAGE_PADDING, calculatedTop);
    }

    // Calculate position styles
    const style = {
        position: 'absolute',
        left: calculatedLeft,
        top: calculatedTop,
        zIndex: 2147483647, // Maximize z-index
    };

    // Card style adjustments
    const cardStyle = {
        background: 'white',
        borderRadius: '12px',
        boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
        width: '360px',
        padding: '16px',
        border: '1px solid #E2E8F0',
        fontFamily: 'Inter, sans-serif',
        marginTop: '8px'
    };

    return (
        <div className="lpl-extension-root" style={style}>
            {!isOpen ? (
                <button
                    onClick={toggleOpen}
                    style={{
                        background: '#005696',
                        color: 'white',
                        border: '2px solid white',
                        borderRadius: '50%',
                        width: '48px', // Larger
                        height: '48px', // Larger
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                        fontFamily: 'sans-serif',
                        fontSize: '14px',
                        fontWeight: 'bold',
                        animation: 'popIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275), pulse 1.5s infinite' // Added pulse
                    }}
                    title="LPL Advisor Assistant: Jargon Detected"
                >
                    LPL
                </button>
            ) : (
                <div style={cardStyle} ref={dragRef}>
                    <div style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        marginBottom: '12px',
                        cursor: isDragging ? 'grabbing' : 'grab',
                        padding: '4px 0',
                        userSelect: 'none'
                    }} onMouseDown={handleMouseDown}>
                        <span style={{ fontWeight: '600', color: '#005696', fontSize: '14px' }}>Advisor to Client Helper <small style={{ fontSize: '10px', color: '#CBD5E0' }}>v9.0 (Context-Aware)</small></span>
                        <button onClick={() => {
                            removeHighlights();
                            setIsOpen(false);
                        }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#A0AEC0' }}>&times;</button>
                    </div>

                    {/* Tone & Language Controls */}
                    <div style={{ marginBottom: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <div style={{ flex: 1, minWidth: '100px' }}>
                            <label style={{ fontSize: '10px', color: '#718096', display: 'block', marginBottom: '4px' }}>Tone</label>
                            <select 
                                value={tone} 
                                onChange={(e) => setTone(e.target.value)}
                                disabled={loading}
                                style={{
                                    width: '100%',
                                    padding: '4px 8px',
                                    border: '1px solid #E2E8F0',
                                    borderRadius: '4px',
                                    fontSize: '11px',
                                    background: 'white'
                                }}
                            >
                                <option value="5th_grade">5th Grade</option>
                                <option value="high_school">High School</option>
                                <option value="professional">Professional</option>
                            </select>
                        </div>
                        <div style={{ flex: 1, minWidth: '80px' }}>
                            <label style={{ fontSize: '10px', color: '#718096', display: 'block', marginBottom: '4px' }}>Language</label>
                            <select 
                                value={language} 
                                onChange={(e) => setLanguage(e.target.value)}
                                disabled={loading}
                                style={{
                                    width: '100%',
                                    padding: '4px 8px',
                                    border: '1px solid #E2E8F0',
                                    borderRadius: '4px',
                                    fontSize: '11px',
                                    background: 'white'
                                }}
                            >
                                <option value="en">English</option>
                                <option value="es">Spanish</option>
                                <option value="zh">Mandarin</option>
                            </select>
                        </div>
                    </div>

                    {/* Identified Risks Section - Now just shows the list, not the full text */}
                    {(data?.detected_terms && data.detected_terms.length > 0) || (data?.compliance_flags && data.compliance_flags.length > 0) ? (
                        <div style={{ marginBottom: '12px', padding: '8px', background: '#F8F9FA', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
                            <div style={{ fontSize: '11px', fontWeight: '600', color: '#2D3748', marginBottom: '6px' }}>🖍️ Identified Risks</div>
                            {data?.detected_terms && data.detected_terms.length > 0 && (
                                <div style={{ marginBottom: '6px' }}>
                                    <div style={{ fontSize: '10px', color: '#B7791F', marginBottom: '4px', fontWeight: '600' }}>Technical Jargon:</div>
                                    <div style={{ fontSize: '11px', color: '#4A5568' }}>
                                        {data.detected_terms.join(', ')}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : null}

                    {loading ? (
                        <div style={{ color: '#718096', fontSize: '14px', fontStyle: 'italic' }}>Analyzing for Clarity & Compliance...</div>
                    ) : (
                        <div>
                            <div style={{ fontWeight: 'bold', fontSize: '12px', color: '#2D3748', marginBottom: '4px' }}>Client-Friendly Explanation:</div>
                            <div style={{ fontSize: '14px', lineHeight: '1.5', color: '#1A202C', marginBottom: '12px' }}>
                                {data?.translation}
                            </div>

                            {/* Compliance Alert Section */}
                            <ComplianceAlert flags={data?.compliance_flags} />

                            <div style={{ marginTop: '12px', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                <button
                                    onClick={handleReplaceInText}
                                    style={{
                                        background: '#005696',
                                        color: 'white',
                                        border: 'none',
                                        padding: '6px 12px',
                                        borderRadius: '6px',
                                        fontSize: '12px',
                                        cursor: 'pointer',
                                        fontWeight: '500',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px'
                                    }}
                                    title="Replace the original text with the simplified version"
                                >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M3 6h18M7 12h10M11 18h2" />
                                    </svg>
                                    Replace in Text
                                </button>
                                <button
                                    onClick={() => {
                                        navigator.clipboard.writeText(data?.translation);
                                        onClose();
                                    }}
                                    style={{
                                        background: '#38A169',
                                        color: 'white',
                                        border: 'none',
                                        padding: '6px 12px',
                                        borderRadius: '6px',
                                        fontSize: '12px',
                                        cursor: 'pointer',
                                        fontWeight: '500'
                                    }}
                                >
                                    Copy
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}
            <style>{`
        @keyframes popIn {
          from { transform: scale(0); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        @keyframes pulse {
          0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(0, 86, 150, 0.7); }
          70% { transform: scale(1.1); box-shadow: 0 0 0 10px rgba(0, 86, 150, 0); }
          100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(0, 86, 150, 0); }
        }
        @keyframes slideUp {
          from { transform: translateY(10px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `}</style>
        </div>
    );
};

export default InjectedApp;
