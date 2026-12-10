// Cel żywieniowy z żądania klienta (generate-recipe): dozwolone tylko utrzymanie i nadwyżka; wszystko inne, także stare „deficit”, to utrzymanie.
export const CELE_ZYWIENIOWE = ['maintain', 'surplus'];

export function celZywieniowy(x) {
  return typeof x === 'string' && CELE_ZYWIENIOWE.includes(x) ? x : 'maintain';
}
