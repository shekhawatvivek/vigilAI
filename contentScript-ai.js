// contentScript-ai.js - Full AI-powered PII detection with Transformers.js
console.log('VigilAI AI-powered content script loading...');

(async function() {
  'use strict';
  
  // AI NER Pipeline
  let nerPipeline = null;
  let nerLoading = false;
  
  // Load Transformers.js AI model via injected script
  async function initAINER() {
    if (nerPipeline) return nerPipeline;
    if (nerLoading) {
      while (nerLoading) await new Promise(r => setTimeout(r, 100));
      return nerPipeline;
    }
    
    nerLoading = true;
    try {
      console.log('VigilAI: Loading AI NER model (Transformers.js)...');
      
      // Import from bundled transformers.js
      const transformersModule = await import(chrome.runtime.getURL('lib/transformers.min.js'));
      const { pipeline, env } = transformersModule;
      
      // Configure to use HuggingFace CDN for models
      env.allowRemoteModels = true;
      env.allowLocalModels = false;
      env.backends.onnx.wasm.numThreads = 1;
      
      if (!pipeline) throw new Error('Transformers.js not loaded');
      
      // Load model with proper configuration - use main branch
      nerPipeline = await pipeline('token-classification', 'Xenova/bert-base-NER', {
        revision: 'main'
      });
      
      console.log('VigilAI: AI NER model loaded!');
      
      // Test immediately
      const testResult = await nerPipeline('John Smith works at Google');
      console.log('Model test result:', testResult);
      console.log('Detected entities in test:', testResult.filter(r => r.entity !== 'O'));
      
      if (!testResult || testResult.length === 0) {
        console.warn('Model loaded but not returning results');
      }
      return nerPipeline;
    } catch (e) {
      console.error('VigilAI: AI model load failed:', e);
      console.log('VigilAI: Falling back to pattern-based detection');
      return null;
    } finally {
      nerLoading = false;
    }
  }
  
  // Scan with AI + Regex
  async function scanText(text) {
    try {
      const { user_email } = await chrome.storage.local.get(['user_email']);
      if (!user_email) return [];
      
      const detections = [];
      chrome.runtime.sendMessage({ action: 'checkPolicies' }).catch(() => {});
      const { policies = {} } = await chrome.storage.local.get(['policies']);
    
    // Comprehensive regex patterns for PII detection
    const patterns = [
      // Critical PII - Block
      { id: 'ssn', pattern: /\b\d{3}-\d{2}-\d{4}\b/g, label: 'SSN', action: 'block' },
      { id: 'cc', pattern: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, label: 'Credit Debit Card Number', action: policies.credit_debit_card_number === 'stop' ? 'block' : 'warn' },
      { id: 'passport', pattern: /\b[A-Z]{1,2}\d{6,9}\b/g, label: 'Passport Number', action: policies.passport_number === 'stop' ? 'block' : 'warn' },
      { id: 'apikey', pattern: /\b(?:api[_-]?key|apikey|access[_-]?token)[\s:=]+['"]?([A-Za-z0-9_\-]{20,})['"\s]?/gi, label: 'API Keys', action: policies.api_keys === 'stop' ? 'block' : 'warn' },
      { id: 'jwt', pattern: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, label: 'JWT Token', action: policies.jwt_token === 'stop' ? 'block' : 'warn' },
      { id: 'awskey', pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g, label: 'AWS Access Key', action: 'block' },
      { id: 'aadhaar', pattern: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, label: 'Aadhaar Number', action: policies.aadhaar_number === 'stop' ? 'block' : 'warn' },
      { id: 'pan', pattern: /\b[A-Z]{5}\d{4}[A-Z]\b/g, label: 'PAN Number', action: policies.pan_number === 'stop' ? 'block' : 'warn' },
      { id: 'bank', pattern: /\b(?:account|acc|a\/c)[\s#:]*\d{9,18}\b/gi, label: 'Bank Account Number', action: policies.bank_account_number === 'stop' ? 'block' : 'warn' },
      { id: 'password', pattern: /\b(?:password|passwd|pwd)[\s:=]+['"]?([^\s'"]{6,})['"\s]?/gi, label: 'Passwords', action: policies.passwords === 'stop' ? 'block' : 'warn' },
      
      // Sensitive PII - Warn
      { id: 'email', pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/gi, label: 'Email Address', action: policies.email_address === 'stop' ? 'block' : 'warn' },
      { id: 'phone', pattern: /\b(?:\+?91[-\s]?)?(?:\+?1[-.]?)?\(?\d{3}\)?[-.]?\d{3}[-.]?\d{4}\b/g, label: 'Phone Number', action: policies.phone_number === 'stop' ? 'block' : 'warn' },
      { id: 'dob', pattern: /\b(?:DOB|Date of Birth|Born)[:\s]*(?:\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}|\d{2,4}[-\/]\d{1,2}[-\/]\d{1,2})\b/gi, label: 'Date of Birth', action: 'warn' },
      { id: 'address', pattern: /\b\d{1,5}\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\s+(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr)\b/gi, label: 'Street Address', action: 'warn' },
      { id: 'zipcode', pattern: /\b\d{5}(?:-\d{4})?\b/g, label: 'ZIP Code', action: 'warn' },
      { id: 'ipv4', pattern: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g, label: 'IP Address', action: 'warn' },
      { id: 'name', pattern: /\b(?:my name is|i am|i'm|call me|this is|name:|contact)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\b/gi, label: 'Person Name', action: 'warn' },
      { id: 'capitalized', pattern: /\b([A-Z][a-z]{2,}\s+[A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,})?)\b/g, label: 'Possible Name', action: 'warn' }
    ];
    
    for (const p of patterns) {
      let m;
      while ((m = p.pattern.exec(text)) !== null) {
        const value = p.id === 'name' && m[1] ? m[1] : m[0];
        detections.push({ type: p.id, label: p.label, value: value, start: m.index, end: m.index + m[0].length, action: p.action, source: 'regex' });
      }
    }
    
    // AI NER with manual aggregation
    try {
      const ner = await initAINER();
      if (ner && text.length > 0 && text.length < 500) {
        // Clean and capitalize first letter of each word for better detection
        const cleanText = text.trim();
        const capitalizedText = cleanText.replace(/\b\w/g, l => l.toUpperCase());
        console.log('Original text:', cleanText);
        console.log('Capitalized text:', capitalizedText);
        
        // Run NER on capitalized text
        const results = await ner(capitalizedText);
        console.log('AI NER raw results:', results);
        console.log('Non-O entities:', results.filter(r => r.entity !== 'O'));
        
        // Also try with original text if different
        if (cleanText !== capitalizedText && cleanText.match(/[A-Z]/)) {
          const results2 = await ner(cleanText);
          console.log('AI NER results (original case):', results2.filter(r => r.entity !== 'O'));
          results.push(...results2.filter(r => r.entity !== 'O'));
        }
        
        if (results && results.length > 0) {
          // Aggregate consecutive tokens
          let currentEntity = null;
          let currentTokens = [];
          
          for (const r of results) {
            const entity = r.entity || '';
            // Lower threshold to 0.5 for better detection
            if (entity !== 'O' && r.score > 0.5) {
              const entityType = entity.replace(/^[BI]-/, '');
              const isBegin = entity.startsWith('B-');
              
              if (isBegin || !currentEntity || entityType !== currentEntity.type) {
                // Save previous entity
                if (currentEntity && currentTokens.length > 0) {
                  const word = currentTokens.join('').replace(/##/g, '');
                  const isPerson = currentEntity.type === 'PER';
                  const isLoc = currentEntity.type === 'LOC';
                  const isOrg = currentEntity.type === 'ORG';
                  const isMisc = currentEntity.type === 'MISC';
                  
                  if (isPerson || isLoc || isOrg || isMisc) {
                    detections.push({
                      type: currentEntity.type,
                      label: isPerson ? 'Person Name' : isLoc ? 'Location' : isOrg ? 'Organization' : 'Sensitive Info',
                      value: word,
                      start: 0,
                      end: 0,
                      action: 'warn',
                      source: 'ai'
                    });
                  }
                }
                // Start new entity
                currentEntity = { type: entityType, score: r.score };
                currentTokens = [r.word];
              } else {
                // Continue current entity
                currentTokens.push(r.word);
              }
            }
          }
          
          // Save last entity
          if (currentEntity && currentTokens.length > 0) {
            const word = currentTokens.join('').replace(/##/g, '');
            const isPerson = currentEntity.type === 'PER';
            const isLoc = currentEntity.type === 'LOC';
            const isOrg = currentEntity.type === 'ORG';
            const isMisc = currentEntity.type === 'MISC';
            
            if (isPerson || isLoc || isOrg || isMisc) {
              detections.push({
                type: currentEntity.type,
                label: isPerson ? 'Person Name' : isLoc ? 'Location' : isOrg ? 'Organization' : 'Sensitive Info',
                value: word,
                start: 0,
                end: 0,
                action: 'warn',
                source: 'ai'
              });
            }
          }
          
          console.log('AI detections after aggregation:', detections.filter(d => d.source === 'ai'));
        }
      }
    } catch (e) {
      console.error('VigilAI: AI scan error:', e);
    }
    
    return detections;
    } catch (e) {
      if (e.message.includes('Extension context invalidated')) {
        console.log('VigilAI: Extension reloaded, please refresh page');
        return [];
      }
      throw e;
    }
  }
  
  // Modal class
  class Modal {
    show(detections, action) {
      return new Promise(resolve => {
        const modal = document.createElement('div');
        modal.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.8);display:flex;align-items:center;justify-content:center;z-index:2147483647;font-family:Arial;';
        
        const content = document.createElement('div');
        content.style.cssText = 'background:white;border-radius:8px;padding:24px;max-width:500px;width:90%;';
        content.innerHTML = `
          <h2 style="margin:0 0 16px;color:#d32f2f;">${action === 'block' ? '🛑 BLOCKED' : '⚠️ WARNING'}</h2>
          <p style="margin:0 0 16px;">Detected ${detections.length} PII item(s):</p>
          <ul style="margin:0 0 16px;padding-left:20px;">${detections.map(d => `<li>${d.label}</li>`).join('')}</ul>
          <div style="display:flex;gap:12px;justify-content:flex-end;">
            <button id="cancel" style="padding:10px 20px;background:#1976d2;color:white;border:none;border-radius:4px;cursor:pointer;">OK</button>
            ${action === 'warn' ? '<button id="continue" style="padding:10px 20px;background:#ff9800;color:white;border:none;border-radius:4px;cursor:pointer;">Continue</button>' : ''}
          </div>
        `;
        
        modal.appendChild(content);
        document.body.appendChild(modal);
        
        content.querySelector('#cancel').onclick = () => { modal.remove(); resolve({ action: 'cancel' }); };
        const cont = content.querySelector('#continue');
        if (cont) cont.onclick = () => { modal.remove(); resolve({ action: 'continue' }); };
      });
    }
  }
  
  const modal = new Modal();
  
  // Handle paste
  async function handlePaste(e) {
    const text = e.clipboardData.getData('text');
    if (!text || text.length < 4) return;
    
    e.preventDefault();
    e.stopPropagation();
    
    const detections = await scanText(text);
    if (detections.length === 0) {
      // Allow paste
      const el = e.target;
      if (el.isContentEditable) {
        document.execCommand('insertText', false, text);
      } else {
        const start = el.selectionStart;
        el.value = el.value.substring(0, start) + text + el.value.substring(el.selectionEnd);
        el.selectionStart = el.selectionEnd = start + text.length;
      }
      return;
    }
    
    const action = detections.some(d => d.action === 'block') ? 'block' : 'warn';
    const result = await modal.show(detections, action);
    await sendLogToAPI(detections, window.location.href, result.action);
    
    if (result.action === 'continue') {
      const el = e.target;
      if (el.isContentEditable) {
        document.execCommand('insertText', false, text);
      } else {
        const start = el.selectionStart;
        el.value = el.value.substring(0, start) + text + el.value.substring(el.selectionEnd);
        el.selectionStart = el.selectionEnd = start + text.length;
      }
    }
  }
  
  // Attach listeners
  function attach() {
    document.querySelectorAll('input[type="text"], input[type="email"], textarea, [contenteditable="true"]').forEach(el => {
      if (!el.dataset.vigilai) {
        el.addEventListener('paste', handlePaste, true);
        el.dataset.vigilai = 'true';
      }
    });
  }
  
  attach();
  new MutationObserver(attach).observe(document.body, { childList: true, subtree: true });
  
  // Send log to API
  async function sendLogToAPI(detections, url, userAction) {
    try {
      const { user_email } = await chrome.storage.local.get(['user_email']);
      const detected = detections.map(d => d.label.toLowerCase().replace(/\s+/g, '_')).join(',');
      const status = userAction === 'continue' ? 'allowed' : 'blocked';
      
      const response = await fetch('https://vigil-ai.demoday.aurigait.com/api/pii-logs/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          detected: detected,
          url: url,
          status: status,
          email: user_email || 'unknown'
        })
      });
      
      if (response.ok) {
        console.log('Log sent to API successfully');
      }
    } catch (e) {
      // Silently fail - API is optional, local logging still works
    }
  }
  
  console.log('VigilAI: AI-powered protection active!');
})();
