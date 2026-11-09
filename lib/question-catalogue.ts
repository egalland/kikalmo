// The readable JSON is the editorial source. Only its compressed copy enters the Worker build.
import {gunzipSync} from 'node:zlib';
import {Buffer} from 'node:buffer';
import packed from './question-catalogue-packed.json';
export default JSON.parse(gunzipSync(Buffer.from(packed.gzip,'base64')).toString('utf8'));
