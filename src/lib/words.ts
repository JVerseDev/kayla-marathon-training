/** "Tubs", "Tubs and Scout", "Tubs, Scout and Rosie". */
export const joinNames = (names: string[]) => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);
