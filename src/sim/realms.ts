import { furnish } from './furnish.ts';
import type { Realm } from './realm.ts';
import { GLASSWATER } from './glasswater.ts';
import { NEONHOLLOW } from './neonhollow.ts';
import { RUSTROOT } from './rustroot.ts';
import { SUNBREAK } from './sunbreak.ts';
export const REALMS: Realm[] = [SUNBREAK, GLASSWATER, RUSTROOT, NEONHOLLOW].map((r) => ({ ...r, build: () => furnish(r, r.build()) }));
export const realm = (id: string) => REALMS.find((r) => r.id === id) ?? REALMS[0];
/** The worlds that are told but not built yet. */
export const AHEAD = [['Glasswater', 'A frozen sea under an aurora, ships caught in the ice'], ['Rustroot', 'A jungle growing through a crashed star freighter'], ['Neon Hollow', 'A city hanging upside down from a cavern roof'], ['The Long Library', 'Shelves the size of mountains; books that open into rooms'], ['The Unmade', 'White, silent; blocks appear only where you shine']];
