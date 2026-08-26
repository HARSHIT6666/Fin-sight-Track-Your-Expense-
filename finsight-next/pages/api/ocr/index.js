// pages/api/ocr/index.js
// POST /api/ocr — upload receipt image, returns extracted items

import { IncomingForm } from 'formidable';
import fs               from 'fs';
import Tesseract        from 'tesseract.js';
import { requireAuth }  from '../../../lib/requireAuth';

export const config = { api: { bodyParser: false } };

// Parse uploaded file
function parseUpload(req) {
  return new Promise((resolve, reject) => {
    const form = new IncomingForm({
      keepExtensions: true,
      maxFileSize:    10 * 1024 * 1024,
    });
    form.parse(req, (err, fields, files) => {
      if (err) return reject(new Error('Upload failed: ' + err.message));
      const file = Array.isArray(files.receipt) ? files.receipt[0] : files.receipt;
      if (!file) return reject(new Error('No file found. Field name must be "receipt"'));
      resolve(file);
    });
  });
}

// Run Tesseract OCR
async function runTesseract(filePath) {
  const { data } = await Tesseract.recognize(filePath, 'eng', {
    logger: () => {},
  });
  return { text: data.text, confidence: data.confidence };
}

// Parse OCR text into line items
function parseReceiptText(rawText) {
  const lines  = rawText.split('\n').map((l) => l.trim()).filter((l) => l.length > 2);
  const results = [];
  const SKIP   = ['total','subtotal','tax','gst','cgst','sgst','discount','cash','change','balance','paid','bill','invoice','receipt','thank','date','time','phone','address'];
  const priceRegex = /^(.+?)\s+[₹Rs.]?\s*(\d{1,6}(?:[.,]\d{1,2})?)$/;

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (SKIP.some((w) => lower.includes(w))) continue;
    const match = line.match(priceRegex);
    if (!match) continue;
    const itemName = match[1].trim();
    const amount   = parseFloat(match[2].replace(',', '.'));
    if (!itemName || itemName.length < 2) continue;
    if (isNaN(amount) || amount <= 0 || amount > 100000) continue;
    if (/^\d+$/.test(itemName)) continue;
    results.push({ title: itemName, amount: Math.round(amount * 100) / 100, category: guessCategory(itemName) });
  }
  return results;
}

function guessCategory(name) {
  const n = name.toLowerCase();
  if (/milk|bread|rice|dal|veg|fruit|egg|oil|sugar|salt|atta|flour|chicken|fish|snack|biscuit|juice|tea|coffee|grocery/.test(n)) return 'Food';
  if (/uber|ola|petrol|diesel|bus|train|auto|taxi|fuel|metro/.test(n)) return 'Transport';
  if (/rent|maintenance|electricity|gas|water bill/.test(n)) return 'Housing';
  if (/medicine|tablet|doctor|hospital|pharmacy|health/.test(n)) return 'Health';
  if (/movie|netflix|spotify|game|entertainment/.test(n)) return 'Entertainment';
  if (/shirt|pant|dress|shoe|cloth|amazon|flipkart|myntra/.test(n)) return 'Shopping';
  if (/book|course|tuition|school|college|education/.test(n)) return 'Education';
  if (/electricity|internet|wifi|mobile|recharge|dth/.test(n)) return 'Utilities';
  return 'Other';
}

// Claude Vision fallback
async function tryClaudeVision(filePath, mimeType) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey.includes('replace-this')) throw new Error('No API key');

  const imageBase64 = fs.readFileSync(filePath).toString('base64');
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method:  'POST',
    headers: {
      'Content-Type':      'application/json',
      'x-api-key':         apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model:      'claude-sonnet-4-20250514',
      max_tokens: 1000,
      messages: [{
        role:    'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mimeType, data: imageBase64 } },
          { type: 'text',  text:   'Extract all purchased items from this receipt. Return ONLY a JSON array, no markdown. Each item: { "title": string, "amount": number, "category": Food/Transport/Housing/Health/Entertainment/Shopping/Education/Utilities/Other }' },
        ],
      }],
    }),
  });
  if (!response.ok) throw new Error(`Claude ${response.status}`);
  const data      = await response.json();
  const rawText   = data.content.map((b) => b.text || '').join('');
  const cleanText = rawText.replace(/```json|```/g, '').trim();
  return JSON.parse(cleanText);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const session = requireAuth(req, res);
  if (!session) return;

  let uploadedFile;
  try {
    uploadedFile = await parseUpload(req);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  const filePath = uploadedFile.filepath || uploadedFile.path;
  const mimeType = uploadedFile.mimetype || 'image/jpeg';
  let items  = [];
  let source = 'tesseract';

  try {
    console.log('🔍 Running Tesseract OCR...');
    const { text, confidence } = await runTesseract(filePath);
    console.log(`Tesseract confidence: ${Math.round(confidence)}%`);
    items = parseReceiptText(text);

    if (items.length === 0 || confidence < 60) {
      console.log('⚠️  Trying Claude Vision...');
      try {
        items  = await tryClaudeVision(filePath, mimeType);
        source = 'claude';
      } catch (e) {
        console.warn('Claude Vision failed:', e.message);
        source = 'tesseract_partial';
      }
    }
  } catch (err) {
    try { fs.unlinkSync(filePath); } catch (_) {}
    return res.status(500).json({ error: 'OCR failed: ' + err.message });
  }

  try { fs.unlinkSync(filePath); } catch (_) {}

  if (items.length === 0) {
    return res.status(422).json({ error: 'No items found. Try a clearer image.', source });
  }

  return res.status(200).json({ items, source, count: items.length });
}