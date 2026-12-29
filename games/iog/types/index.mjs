/** Code of the Illusion of Gaia map: its view codecs (game.json `code`). Plain ES modules, so that they also run in a browser. */
import { roomMap } from './room-map.mjs';

export const codecs = { 'room-map': roomMap };

/** What the scene commands load, for tools that show scenes */
export { scenes } from './scenes.mjs';

/** No value types of its own. @gaialabs/core up to 1.0.19 needs this export. */
export default () => ({});
