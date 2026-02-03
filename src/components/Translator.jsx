import React, { useState } from 'react';
import { translateJargon } from '../services/aiService';

const Translator = () => {
    const [inputText, setInputText] = useState('');
    const [data, setData] = useState({ translation: '', compliance_flags: [], detected_terms: [] });
    const [isLoading, setIsLoading] = useState(false);
    const [hasTranslated, setHasTranslated] = useState(false);
    const [tone, setTone] = useState('5th_grade'); // '5th_grade', 'high_school', 'professional'
    const [language, setLanguage] = useState('en'); // 'en', 'es', 'zh'

    const handleTranslate = async () => {
        if (!inputText.trim()) return;

        setIsLoading(true);
        setHasTranslated(false);

        try {
            const result = await translateJargon(inputText, tone, language);
            // Handle both string (old) and object (new) responses
            if (typeof result === 'string') {
                setData({ translation: result, compliance_flags: [], detected_terms: [] });
            } else {
                setData(result);
            }
            setHasTranslated(true);
        } catch (error) {
            console.error("Translation failed", error);
            setData({ translation: "An error occurred while generating the explanation. Please try again.", compliance_flags: [], detected_terms: [] });
            setHasTranslated(true);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(data.translation);
        // Could add a small toast notification here
    };

    // Helper function to highlight text with risks
    const highlightRisks = (text, detectedTerms, complianceFlags) => {
        if (!text || !detectedTerms || detectedTerms.length === 0) return text;
        
        let highlightedText = text;
        const flagsText = complianceFlags?.join(' ') || '';
        
        // Highlight detected terms in yellow
        detectedTerms.forEach(term => {
            const regex = new RegExp(`(${term})`, 'gi');
            highlightedText = highlightedText.replace(regex, '<mark class="jargon-highlight">$1</mark>');
        });
        
        // Highlight compliance-related terms in red
        const complianceKeywords = ['guarantee', 'guaranteed', 'risk-free', 'promise', 'certain', 'always', 'never'];
        complianceKeywords.forEach(keyword => {
            const regex = new RegExp(`(${keyword})`, 'gi');
            if (flagsText.toLowerCase().includes(keyword.toLowerCase())) {
                highlightedText = highlightedText.replace(regex, '<mark class="compliance-highlight">$1</mark>');
            }
        });
        
        return highlightedText;
    };

    const toneLabels = {
        '5th_grade': '5th Grade Analogy',
        'high_school': 'High School Simple',
        'professional': 'Professional Executive'
    };

    const languageLabels = {
        'en': 'English',
        'es': 'Spanish',
        'zh': 'Mandarin'
    };

    return (
        <div className="translator-wrapper">
            <div className="input-section">
                <label htmlFor="advisor-input" className="section-label">Advisor Explanation (Technical)</label>
                <textarea
                    id="advisor-input"
                    className="text-area input-area"
                    placeholder="Paste complex financial text here... (e.g., 'We're looking at a tax-loss harvesting strategy to optimize your alpha...')"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                />
                
                {/* Tone & Persona Slider */}
                <div className="control-group">
                    <label className="control-label">Tone & Persona</label>
                    <div className="tone-slider-container">
                        <div className="tone-options">
                            {['5th_grade', 'high_school', 'professional'].map((toneOption) => (
                                <button
                                    key={toneOption}
                                    className={`tone-option ${tone === toneOption ? 'active' : ''}`}
                                    onClick={() => setTone(toneOption)}
                                    disabled={isLoading}
                                >
                                    {toneLabels[toneOption]}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Multi-Language Support */}
                <div className="control-group">
                    <label className="control-label">Language</label>
                    <div className="language-selector">
                        {['en', 'es', 'zh'].map((lang) => (
                            <button
                                key={lang}
                                className={`language-option ${language === lang ? 'active' : ''}`}
                                onClick={() => setLanguage(lang)}
                                disabled={isLoading}
                            >
                                {languageLabels[lang]}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="action-bar">
                    <button
                        className={`translate-btn ${isLoading ? 'loading' : ''}`}
                        onClick={handleTranslate}
                        disabled={isLoading || !inputText.trim()}
                    >
                        {isLoading ? (
                            <span className="loader">Translating...</span>
                        ) : (
                            <>
                                <span>Translate to Plain {languageLabels[language]}</span>
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M5 12H19M19 12L12 5M19 12L12 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </>
                        )}
                    </button>
                </div>
            </div>

            <div className={`output-section ${hasTranslated || isLoading ? 'visible' : ''}`}>
                <div className="output-header">
                    <label className="section-label">Client-Friendly Explanation</label>
                    {data.translation && hasTranslated && (
                        <button className="copy-btn" onClick={handleCopy} title="Copy to clipboard">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                            </svg>
                            Copy
                        </button>
                    )}
                </div>
                <div className="text-area output-area">
                    {isLoading ? (
                        <div className="placeholder-loading">
                            <div className="shimmer-line"></div>
                            <div className="shimmer-line short"></div>
                            <div className="shimmer-line medium"></div>
                        </div>
                    ) : (
                        <div>
                            <p className="translated-text" dangerouslySetInnerHTML={{
                                __html: data.translation || "The simplified explanation will appear here..."
                            }} />

                            {/* Identified Risks Section with Visual Highlighting */}
                            {(data.detected_terms && data.detected_terms.length > 0) || (data.compliance_flags && data.compliance_flags.length > 0) ? (
                                <div className="identified-risks-section">
                                    <div className="risks-header">
                                        <span className="risks-title">🖍️ Identified Risks</span>
                                    </div>
                                    
                                    {/* Highlighted Input Text */}
                                    {data.detected_terms && data.detected_terms.length > 0 && (
                                        <div className="risks-content">
                                            <div className="risk-category">
                                                <span className="risk-label jargon-label">Technical Jargon:</span>
                                                <div className="highlighted-text" dangerouslySetInnerHTML={{
                                                    __html: highlightRisks(inputText, data.detected_terms, data.compliance_flags)
                                                }} />
                                            </div>
                                        </div>
                                    )}

                                    {/* Compliance Violations */}
                                    {data.compliance_flags && data.compliance_flags.length > 0 && (
                                        <div className="compliance-alert">
                                            <div style={{ fontWeight: 'bold', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                                                    <line x1="12" y1="9" x2="12" y2="13" />
                                                    <line x1="12" y1="17" x2="12.01" y2="17" />
                                                </svg>
                                                COMPLIANCE GUARD
                                            </div>
                                            <ul style={{ paddingLeft: '20px', margin: 0 }}>
                                                {data.compliance_flags.map((flag, idx) => (
                                                    <li key={idx}>{flag}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            ) : null}
                        </div>
                    )}
                </div>
                {(hasTranslated && !isLoading) && (
                    <div className="feedback-chip">
                        <span>Tone: <strong>{toneLabels[tone]}</strong> | Language: <strong>{languageLabels[language]}</strong></span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Translator;
