# LPL Advisor Browser Extension

A Chrome browser extension that translates complex financial jargon into simple language while monitoring for compliance violations. Built for LPL Financial advisors to ensure clear, compliant client communication.

## Overview

The **LPL Advisor Browser Extension** is an intelligent compliance and translation tool designed to help financial advisors communicate more clearly with clients. It:

- **Detects financial jargon** in real-time as advisors type in web applications
- **Translates complex terminology** into accessible language at multiple levels (5th grade, high school, professional)
- **Flags compliance violations** including prohibited terms like "guaranteed returns" and "risk-free"
- **Supports multiple languages** (English, Spanish, Mandarin Chinese)
- **Provides contextual explanations** powered by AWS Bedrock (Claude AI)

## Key Features

### 1. Real-Time Jargon Detection
- Continuously monitors text input across web applications
- Triggers when financial terminology is detected
- Non-intrusive overlay popup for seamless workflow

### 2. AI-Powered Translation
- Multiple tone levels to suit different audiences:
  - **5th Grade**: Simple stories and everyday analogies
  - **High School**: Clear, direct language without fluff
  - **Professional**: Polished summaries for executives
- Multi-language support for diverse client bases

### 3. Compliance Monitoring
- Automated detection of FINRA Rule 2210 and Reg BI violations
- Flags prohibited language patterns:
  - Guarantees ("guaranteed returns", "guaranteed performance")
  - Promissory statements
  - Absolute claims ("risk-free", "safe")
  - Misleading marketing language
- Real-time compliance warnings

### 4. Technical Terms Identification
- Highlights specific financial jargon in text
- Explains each identified term
- Helps advisors stay aware of complex language

## Project Structure

```
lplhackathonproject/
├── src/
│   ├── components/
│   │   ├── Translator.jsx          # Main UI component for translation interface
│   │   ├── Disclaimer.jsx          # Compliance disclaimer component
│   ├── content/
│   │   ├── content.jsx             # Content script (runs on web pages)
│   │   ├── InjectedApp.jsx         # React app injected into content
│   ├── services/
│   │   ├── aiService.js            # API integration with AWS Lambda/Bedrock
│   ├── background/
│   │   ├── background.js           # Background script (handles messages)
│   ├── App.jsx                     # Main React component
│   ├── main.jsx                    # React entry point
│   ├── App.css, index.css           # Styling
│
├── backend/
│   ├── lambda_function.py          # AWS Lambda handler for AI translation
│
├── public/
│   ├── manifest.json               # Chrome extension manifest
│
├── verification/
│   ├── index.html, TestHarness.jsx # Test harness for development
│
├── vite.config.js                  # Vite build configuration
├── package.json                    # Dependencies and scripts
├── manifest.json                   # Extension metadata
├── DEPLOYMENT_GUIDE.md             # AWS deployment instructions
└── README.md                       # This file
```

## Technology Stack

### Frontend
- **React 19.2** - UI framework
- **Vite 7.2** - Build tool for fast HMR
- **Chrome Extensions API** - Browser integration
- **Shadow DOM** - Isolated styling for popup

### Backend
- **AWS Lambda (Python 3.11)** - Serverless compute
- **Amazon Bedrock** - Claude AI for translations
- **boto3** - AWS Python SDK

### Development
- **ESLint** - Code quality
- **CRXJS** - Chrome extension bundling for Vite

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- Google Chrome browser
- (Optional) AWS account for backend deployment

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd lplhackathonproject
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Build the extension**
   ```bash
   npm run build
   ```

4. **Load in Chrome**
   - Open `chrome://extensions`
   - Enable "Developer mode" (top right)
   - Click "Load unpacked"
   - Select the `dist/` folder from this project

### Development

Run the development server with hot module reloading:
```bash
npm run dev
```

Lint code:
```bash
npm run lint
```

## Configuration

### API Endpoint
The extension communicates with an AWS Lambda backend. Configure the endpoint in [src/services/aiService.js](src/services/aiService.js):

```javascript
const API_URL = "https://your-lambda-function-url.lambda-url.us-east-1.on.aws/";
```

For detailed deployment instructions, see [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md).

## How It Works

### User Flow
1. Advisor opens any web application
2. Extension loads and monitors for input in text fields
3. Advisor types or pastes financial content
4. If jargon is detected, popup appears with:
   - Detected terms highlighted
   - Simplified explanation
   - Compliance warnings (if applicable)
5. Advisor can select tone and language for explanation
6. Translation appears in real-time
7. Advisor can copy or dismiss the popup

### Technical Flow
1. **Content Script** (`content.jsx`) monitors DOM for text input events
2. Detects keywords from `JARGON_TERMS` list
3. Creates isolated Shadow DOM popup with React app
4. **React Component** (`InjectedApp.jsx`) renders translation UI
5. User submits text for translation → calls `aiService.js`
6. **Background Script** (`background.js`) forwards request to Lambda
7. **AWS Lambda** receives request, calls Amazon Bedrock
8. **Claude AI** returns translation and compliance flags
9. Response flows back through background script to popup
10. UI updates with translation, compliance warnings, and term explanations

### Content Security Policy Bypass
- Chrome content scripts have strict CSP restrictions
- Background script acts as a proxy for API calls
- Uses `chrome.runtime.sendMessage()` for inter-script communication

## Compliance & Safety

### FINRA Compliance
- Detects violations of FINRA Rule 2210 (sales practice standards)
- Flags prohibited terminology automatically
- Helps advisors avoid regulatory violations

### Privacy
- No data is stored locally
- Text is only sent to AWS Bedrock for translation
- No tracking or analytics

### Security
- Uses Chrome Extension manifest v3 for security
- All external requests go through AWS Lambda backend
- CORS enabled only for Lambda function URL

## Known Limitations

1. **Jargon Detection**: Currently uses keyword matching. Future versions could use ML models for context-aware detection.
2. **Language Support**: Limited to English, Spanish, and Mandarin Chinese.
3. **AI Models**: Requires Claude 3 Sonnet access on AWS Bedrock (not available in all regions).

## Bug Fixes & Recent Updates

### Fixed: LPL Popup Disappearing Issue
- **Problem**: Overlay was closing unintentionally when scanning background elements
- **Solution**: Fixed logic in `scanText()` to only close overlay when the active element loses jargon, not when other elements are scanned
- **Impact**: Popup now remains stable during active translation/interaction

## Future Enhancements

- Machine learning-based jargon detection
- Integration with CRM systems
- Multi-language compliance rules
- Analytics dashboard for advisor usage
- Integration with regulatory databases
- Dark mode support
- Keyboard shortcuts for quick access

## Troubleshooting

### Extension not appearing
- Clear Chrome cache: `chrome://settings/clearBrowsingData`
- Rebuild: `npm run build`
- Reload extension on `chrome://extensions`

### AI translation not working
- Verify Lambda function URL is set in `aiService.js`
- Check AWS Bedrock access is enabled in us-east-1
- Ensure Claude 3 Sonnet model is approved in Bedrock
- Check Lambda execution role has Bedrock permissions

### Popup disappears during interaction
- This was a known bug that has been fixed in the latest version
- Ensure you're running the latest build

## Contributing

For bug reports and feature requests, please open an issue or contact the development team.

## License

Internal use only for LPL Financial hackathon project.

## Support

For deployment help, see [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md).
For development questions, check the inline code comments throughout the project.
