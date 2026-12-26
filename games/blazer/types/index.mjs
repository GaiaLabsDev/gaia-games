/** Code of the Soul Blazer map: its view codecs (game.json `code`). Plain ES modules, so that they also run in a browser. */
import { metatiles } from './metatiles.mjs';
import { roomMap } from './room-map.mjs';

export const codecs = { 'room-map': roomMap, metatiles };

/** No value types of its own. @gaialabs/core up to 1.0.19 needs this export. */
export default () => ({});
