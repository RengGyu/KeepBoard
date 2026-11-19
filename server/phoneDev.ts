// Local Wi-Fi entry point. Only the built browser files and this trial's Store are served.
import express from 'express';
import { access } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { createApp } from './index';
import { Store } from './store';

const { values } = parseArgs({ options: { host: { type: 'string' } } });
const host = values.host;
const trialDir = process.env.KEEPBOARD_DATA_DIR;
if (!host || !trialDir) throw new Error('Wi-Fi 주소와 시험용 저장 경로가 필요합니다.');
const dist = path.resolve('dist');
await access(path.join(dist, 'index.html'));

const app = express();
app.put('/api/settings', (_request, response) => {
  response.status(403).json({ error: '판독 설정은 Mac에서 관리합니다.' });
});
app.use(await createApp({ store: new Store(trialDir, dist) }));
const port = Number(process.env.PORT || 4317);
app.listen(port, host, () => console.log('KeepBoard Wi-Fi ready', port));
