import makeWASocket, { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } from '@whiskeysockets/baileys';
import pino from 'pino';

const BOT_NAME = 'MONALISA';
const OWNER_NAME = 'Gimmy';
const BOT_NUMBER = process.env.BOT_NUMBER; // e.g. 2677xxxxxxx, no +

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('session');
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
  });

  if (!sock.authState.creds.registered) {
    if (!BOT_NUMBER) {
      console.log('Set BOT_NUMBER first, e.g. 2677xxxxxxx');
    } else {
      setTimeout(async () => {
        const code = await sock.requestPairingCode(BOT_NUMBER);
        console.log('MONALISA PAIRING CODE:', code);
      }, 3000);
    }
  }

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    if (connection === 'open') console.log('MONALISA is online');
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) startBot();
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || msg.key.remoteJid === 'status@broadcast') return;

    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
    const cmd = text.trim().toLowerCase();
    const chat = msg.key.remoteJid;

    if (cmd === '.menu') {
      await sock.sendMessage(chat, { text: `╭━━━〔 ${BOT_NAME} 〕━━━┈⊷\n┃ Owner: ${OWNER_NAME}\n┃ Prefix: .\n╰━━━━━━━━━━━━━━┈⊷\n\n╭━━━〔 COMMANDS 〕━━━┈⊷\n┃ .menu\n┃ .ping\n┃ .alive\n┃ .owner\n╰━━━━━━━━━━━━━━┈⊷` }, { quoted: msg });
    } else if (cmd === '.ping') {
      await sock.sendMessage(chat, { text: 'Pong! Monalisa is online.' }, { quoted: msg });
    } else if (cmd === '.alive') {
      await sock.sendMessage(chat, { text: 'Yes, I am alive.' }, { quoted: msg });
    } else if (cmd === '.owner') {
      await sock.sendMessage(chat, { text: `My owner is ${OWNER_NAME}.` }, { quoted: msg });
    }
  });
}

startBot();
