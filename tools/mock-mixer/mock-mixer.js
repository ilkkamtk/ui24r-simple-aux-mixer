#!/usr/bin/env node
/**
 * Valemikseri: jäljittelee Soundcraft Ui24R:n WebSocket-protokollaa.
 *
 * Käyttö:
 *   node mock-mixer.js [portti] [snapshot.json]
 *
 * Oletukset: portti 8080, snapshot ../../ui24r-bandi-snapshot.json
 * (projektin juuressa oleva tiedosto).
 *
 * Protokolla:
 *   - Jokaisen viestin alussa on "3:::". Yksi viesti voi sisältää useita
 *     rivejä "\n"-merkillä erotettuina.
 *   - SETD^<avain>^<numero>  = numeroarvo
 *   - SETS^<avain>^<teksti>  = tekstiarvo
 *   - ALIVE                  = keepalive, ohitetaan
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const PREFIX = '3:::';
const LINES_PER_MESSAGE = 200;
const HEADER_KEYS = new Set(['LOCAL', 'firmware', 'flavour', 'model', 'schema', 'type']);

const here = dirname(fileURLToPath(import.meta.url));
const port = Number(process.argv[2] ?? 8080);
const snapshotPath = resolve(process.argv[3] ?? resolve(here, '../../ui24r-bandi-snapshot.json'));

if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  console.error(`Virheellinen portti: ${process.argv[2]}`);
  process.exit(1);
}

/** @type {Map<string, number | string>} */
const state = new Map();

function loadSnapshot(path) {
  const raw = JSON.parse(readFileSync(path, 'utf8'));
  for (const [key, value] of Object.entries(raw)) {
    if (HEADER_KEYS.has(key)) continue;
    if (typeof value === 'number' || typeof value === 'string') {
      state.set(key, value);
    }
  }
  console.log(`Snapshot ladattu: ${path} (${state.size} avainta, malli ${raw.model ?? '?'})`);
}

function toLine(key, value) {
  return typeof value === 'number' ? `SETD^${key}^${value}` : `SETS^${key}^${value}`;
}

function sendFullState(ws) {
  const lines = [...state].map(([key, value]) => toLine(key, value));
  for (let i = 0; i < lines.length; i += LINES_PER_MESSAGE) {
    ws.send(PREFIX + lines.slice(i, i + LINES_PER_MESSAGE).join('\n'));
  }
}

/** Käsittelee yhden rivin. Palauttaa rivin, joka lähetetään kaikille, tai null. */
function handleLine(line) {
  if (line === '' || line === 'ALIVE') return null;

  const type = line.slice(0, 4);
  if ((type !== 'SETD' && type !== 'SETS') || line[4] !== '^') {
    console.log(`  (ohitettu) ${line}`);
    return null;
  }

  const sep = line.indexOf('^', 5);
  if (sep === -1) {
    console.log(`  (virheellinen) ${line}`);
    return null;
  }
  const key = line.slice(5, sep);
  const rawValue = line.slice(sep + 1);

  if (type === 'SETD') {
    const value = Number(rawValue);
    if (Number.isNaN(value)) {
      console.log(`  (virheellinen numero) ${line}`);
      return null;
    }
    state.set(key, value);
  } else {
    state.set(key, rawValue);
  }
  return line;
}

loadSnapshot(snapshotPath);

const wss = new WebSocketServer({ port });
let nextClientId = 1;

wss.on('connection', (ws, req) => {
  const id = nextClientId++;
  const addr = req.socket.remoteAddress;
  console.log(`[#${id}] Yhdistetty (${addr}), asiakkaita ${wss.clients.size}`);
  sendFullState(ws);

  ws.on('message', (data) => {
    let text = data.toString();
    if (!text.startsWith(PREFIX)) return;
    text = text.slice(PREFIX.length);

    const accepted = [];
    for (const line of text.split('\n')) {
      const result = handleLine(line);
      if (result !== null) {
        accepted.push(result);
        console.log(`[#${id}] ${result}`);
      }
    }
    if (accepted.length === 0) return;

    const out = PREFIX + accepted.join('\n');
    for (const client of wss.clients) {
      if (client.readyState === client.OPEN) client.send(out);
    }
  });

  ws.on('close', () => {
    console.log(`[#${id}] Yhteys suljettu, asiakkaita ${wss.clients.size}`);
  });
  ws.on('error', (err) => console.log(`[#${id}] Virhe: ${err.message}`));
});

wss.on('listening', () => {
  console.log(`Valemikseri kuuntelee: ws://0.0.0.0:${port}/`);
  console.log('Pysäytä: Ctrl+C');
});
wss.on('error', (err) => {
  console.error(`Palvelinvirhe: ${err.message}`);
  process.exit(1);
});

process.on('SIGINT', () => {
  console.log('\nSuljetaan valemikseri.');
  for (const client of wss.clients) client.terminate();
  wss.close(() => process.exit(0));
});
