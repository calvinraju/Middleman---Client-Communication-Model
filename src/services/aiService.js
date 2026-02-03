// Mock AI Service for LPL Financial Hackathon
// Simulates an API call with a delay

// AWS Lambda Function URL (User needs to replace this after deployment)
const API_URL = "https://5myiekex4myqchej5hh35b27km0wplxv.lambda-url.us-east-1.on.aws/";

const DEFAULT_RESPONSE = "Here is a simplified explanation: The concept you described involves complex financial mechanics. In simple terms, it's a strategy to manage risk or optimize returns. (Note: Ensure your backend is deployed!)";

export const translateJargon = async (text, tone = '5th_grade', language = 'en') => {
  // If no API URL is set, fall back to the mock behavior for testing
  if (!API_URL) {
    console.warn("No API URL configured. Using Mock fallback.");
    return mockTranslate(text);
  }

  try {
    // Send message to background script to bypass Google's CSP (Content Security Policy)
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({
        type: 'TRANSLATE_TEXT',
        text,
        tone,
        language,
        apiUrl: API_URL
      }, (response) => {
        if (chrome.runtime.lastError) {
          console.error("Extension message error:", chrome.runtime.lastError);
          return resolve({
            translation: "Error: Could not communicate with extension background.",
            compliance_flags: ["CRITICAL: Please reload the extension and the page."]
          });
        }

        if (response && response.success) {
          const data = response.data;
          // Normalize old formats if needed
          if (typeof data.translation === 'string' && !data.compliance_flags) {
            resolve({ translation: data.translation, compliance_flags: [] });
          } else {
            resolve(data);
          }
        } else {
          console.error("AI Proxy Error:", response?.error);
          resolve({
            translation: `Error: AI connection failed. (${response?.error || 'Unknown error'})`,
            compliance_flags: ["ACTION REQUIRED: Ensure Lambda is deployed and Bedrock Sonnet (Claude 3) is enabled."]
          });
        }
      });
    });

  } catch (error) {
    console.error("Translation Service failed:", error);
    return {
      translation: `Error: Unexpected Service Failure. (${error.message})`,
      compliance_flags: ["LPL Technical Error: Check Extension Console."]
    };
  }
};

// --- Mock Fallback Logic ---
const MOCK_TRANSLATIONS = {
  "tax-loss harvesting": {
    translation: "Imagine selling a losing investment to offset the taxes you owe on a winning one. It's like using a loss to lower your tax bill.",
    compliance_flags: []
  },
  "alpha": {
    translation: "This measures how much better an investment performed compared to the general market. Positive alpha means it beat the market.",
    compliance_flags: []
  },
  "beta": {
    translation: "This measures how volatile or 'jumpy' an investment is compared to the market. High beta means it swings more; low beta means it's steadier.",
    compliance_flags: []
  },
  "cost basis": {
    translation: "This is simply the original price you paid for an investment, plus any fees. We use it to figure out if you made a profit or loss when you sell.",
    compliance_flags: []
  },
  "options": {
    translation: "Contracts that give you the right to buy or sell an asset at a set price, without forcing you to do it.",
    compliance_flags: []
  },
  "diversification": {
    translation: "Not putting all your eggs in one basket. Spreading your money across different types of investments to lower risk.",
    compliance_flags: []
  },
  "liquidity": {
    translation: "How quickly you can turn an investment into cash without losing value. Cash is very liquid; a house is not.",
    compliance_flags: []
  },
  "bull market": {
    translation: "When stock prices are generally going up and everyone is optimistic.",
    compliance_flags: []
  },
  "bear market": {
    translation: "When stock prices are falling and investors are worried.",
    compliance_flags: []
  },
  "dividend": {
    translation: "A portion of a company's profit paid out to you just for owning their stock.",
    compliance_flags: []
  },
  "guarantee": {
    translation: "I can promise that this investment will definitely make money for you without fail. (Simulated Translation)",
    compliance_flags: ["VIOLATION (FINRA 2210): Promissory language detected. 'Guarantee' implies zero risk, which is misleading.", "VIOLATION (Reg BI): Verify a reasonable basis exists for this claim."]
  },
  "risk-free": {
    translation: "You literally cannot lose money with this strategy. It is completely safe. (Simulated Translation)",
    compliance_flags: ["VIOLATION (FINRA 2210): 'Risk-free' is an absolute statement that is rarely compliant.", "CAUTION: Ensure full disclosure of underlying risks."]
  }
};

const mockTranslate = (text) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const lowerText = text.toLowerCase();
      let bestMatch = null;

      // Direct Keyword match
      for (const [key, value] of Object.entries(MOCK_TRANSLATIONS)) {
        if (lowerText.includes(key)) {
          bestMatch = value;
          break;
        }
      }

      resolve(bestMatch || {
        translation: DEFAULT_RESPONSE,
        compliance_flags: []
      });
    }, 1500);
  });
}
