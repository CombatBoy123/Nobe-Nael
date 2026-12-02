// Local preview of a built folder: node scripts/serve.mjs [dir=dist] [port=4420]
import { startServer } from './lib.mjs';

const [dir = 'dist', port = '4420'] = process.argv.slice(2);
startServer(dir, Number(port));
