// Famous names that can stand on a product for a year. The pictures are art/pictures.json, character-*.
import type { S } from "./state";
export interface Face { id: string; name: string; line: string; kind: string; fit: number[] }
const KIND: Record<string, { line: string; fit: number[] }> = {
  // students, trendsetters, young professionals, young families, settled, affluent, bargain hunters, seniors
  cartoon: { line: "Cartoon", fit: [.05, -.05, -.12, .45, .1, -.18, .28, .08] },
  film: { line: "Film", fit: [.22, .25, .12, .22, .08, .05, .12, -.05] },
  game: { line: "Game", fit: [.45, .25, .12, .1, -.18, -.12, .15, -.25] },
  sport: { line: "Sport", fit: [.2, .12, .28, .14, .16, .02, .16, -.02] },
  star: { line: "Star", fit: [.24, .4, .16, -.04, -.02, .22, .02, -.12] },
};
/** [id, name, the group that adores it, the group that cannot stand it] */
const LIST: [string, string, number, number][] = [
  ["character-cartoon-1", "Moppet", 3, 5],
  ["character-cartoon-2", "Pilo", 3, 2],
  ["character-cartoon-3", "Tumbleroot", 7, 5],
  ["character-cartoon-4", "Dottie Drum", 3, 2],
  ["character-cartoon-5", "Grumbolt", 0, 7],
  ["character-cartoon-6", "Nana Noodle", 7, 1],
  ["character-cartoon-7", "Ziggle", 0, 4],
  ["character-cartoon-8", "Old Boot Barnaby", 7, 1],
  ["character-cartoon-9", "Fizzwick", 6, 5],
  ["character-cartoon-10", "Kiki Kettle", 4, 1],
  ["character-film-1", "Commander Orin Vael", 2, 7],
  ["character-film-2", "The Copper Owl", 1, 7],
  ["character-film-3", "Ingo Moor", 4, 3],
  ["character-film-4", "Sunniva of the Frost", 3, 6],
  ["character-film-5", "The Last Tinkerer", 7, 1],
  ["character-film-6", "Doctor Clockwell", 4, 0],
  ["character-film-7", "Rook-9", 2, 5],
  ["character-film-8", "Mira and the Moon Whale", 3, 2],
  ["character-film-9", "Velvet Thief", 5, 4],
  ["character-film-10", "Master Shen Lo", 7, 3],
  ["character-game-1", "Sir Cubelot", 3, 5],
  ["character-game-2", "Tobi Turbo", 6, 7],
  ["character-game-3", "Prince Gloop", 3, 4],
  ["character-game-4", "Embrix", 0, 5],
  ["character-game-5", "Kuro", 1, 3],
  ["character-game-6", "Ranger Morel", 2, 6],
  ["character-game-7", "Quartzor", 0, 4],
  ["character-game-8", "Rattle Bard", 1, 3],
  ["character-game-9", "Big Rig Rufus", 4, 1],
  ["character-game-10", "Captain Pip", 3, 5],
  ["character-sport-1", "The Gulls", 6, 5],
  ["character-sport-2", "The Bears", 3, 1],
  ["character-sport-3", "The Iguanas", 0, 7],
  ["character-sport-4", "Leon Volt", 2, 4],
  ["character-sport-5", "Tomas Reyes", 6, 5],
  ["character-sport-6", "Kai Mori", 0, 7],
  ["character-sport-7", "Big Joe Hammond", 0, 5],
  ["character-sport-8", "Nadia Frost", 5, 6],
  ["character-sport-9", "Marco Vento", 5, 0],
  ["character-sport-10", "Frey Berg", 2, 6],
  ["character-star-1", "Luna Vay", 1, 7],
  ["character-star-2", "Rex Heron", 4, 3],
  ["character-star-3", "DJ Thunderhair", 0, 7],
  ["character-star-4", "Madame Coralie", 7, 0],
  ["character-star-5", "Nico Nova", 0, 4],
  ["character-star-6", "Augusta Belle", 5, 6],
  ["character-star-7", "Spray", 1, 7],
  ["character-star-8", "Chef Bruno", 4, 0],
  ["character-star-9", "Professor Wilder", 7, 1],
  ["character-star-10", "Zadie Bloom", 3, 5],
];
let made: Face[] | null = null;
export const faces = (): Face[] => (made ??= LIST.map(([id, name, fan, not]) => { const kind = id.split("-")[1], k = KIND[kind]; return { id, name, kind, line: k.line, fit: k.fit.map((x, i) => x + (i === fan ? .2 : 0) - (i === not ? .2 : 0)) }; }));
export const faceOf = (id?: string) => (id ? faces().find((f) => f.id === id) : undefined);
export const ROYALTY = .08;
export const faceCost = (s: S) => [6_000, 20_000, 60_000, 130_000, 240_000][s.stage];
