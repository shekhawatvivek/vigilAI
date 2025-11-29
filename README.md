# VigilAI 🛡️

**Privacy-First PII Protection Browser Extension**

Protect yourself from accidentally sharing sensitive information online with real-time AI-powered detection.

## 🚀 Quick Start

1. Load extension in Chrome: `chrome://extensions/` → Enable Developer Mode → Load unpacked
2. Select the `vigiai` folder
3. Start browsing - VigilAI will protect you automatically!

## ✨ Features

- **Dual Detection**: Regex patterns + AI Named Entity Recognition
- **Real-time Protection**: Intercepts paste events before submission
- **Smart Detection**: 17 regex patterns + 4 AI entity types
- **Privacy-First**: All processing happens locally
- **User Dashboard**: View logs, configure rules, manage settings
- **API Integration**: Sends detection logs to backend server

## 🔍 What It Detects

### Regex Patterns (17 types)
- **Critical** (Blocked): SSN, Credit Cards, Passports, API Keys, JWT Tokens, AWS Keys
- **Sensitive** (Warned): Emails, Phone Numbers, DOB, Addresses, ZIP Codes, IP Addresses

### AI NER (4 entity types)
- **Person Names**: John Smith, Sarah Johnson
- **Locations**: New York, California, addresses
- **Organizations**: Google, Microsoft, FBI
- **Miscellaneous**: Dates, events, nationalities

## 📖 Documentation

For detailed technical documentation, architecture, and examples, see:
**[DOCUMENTATION.md](./DOCUMENTATION.md)**

## 🎯 Example

**Paste this:**
```
My name is John Smith, email: john@example.com, SSN: 123-45-6789
```

**VigilAI detects:**
- Person Name (AI) ⚠️
- Email (Regex) ⚠️
- SSN (Regex) 🛑 **BLOCKED**

## 📊 Dashboard

Access via: Extension Icon → Options

- **Regex Rules**: Manage detection patterns
- **AI Detection**: Configure AI entity actions
- **Activity Logs**: View all detections with sources (regex/ai)

## 🔒 Privacy

✅ 100% Offline (after initial AI model download)
✅ No raw PII stored
✅ No telemetry or tracking
✅ Full user control

## 📁 Project Structure

```
vigiai/
├── contentScript-ai.js    # Main detection logic
├── options.html/js        # Dashboard
├── popup.html/js          # Extension popup
├── manifest.json          # Extension config
├── lib/transformers.min.js # AI library
└── DOCUMENTATION.md       # Full technical docs
```

## 🛠️ Tech Stack

- **Frontend**: Vanilla JavaScript
- **AI Model**: Transformers.js + BERT-base-NER
- **Storage**: Chrome Storage API
- **API**: REST API integration

## 📝 License

MIT License

---

**Built with privacy in mind. Your data never leaves your device.** 🛡️
