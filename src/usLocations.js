// Representative ZIP codes for city-wide random hunts.
export const huntLocations = [
  ['Chicago', 'IL', '60601'], ['Portland', 'OR', '97201'], ['Seattle', 'WA', '98101'],
  ['New York', 'NY', '10001'], ['Los Angeles', 'CA', '90012'], ['San Francisco', 'CA', '94102'],
  ['Austin', 'TX', '78701'], ['Denver', 'CO', '80202'], ['Boston', 'MA', '02108'],
  ['Atlanta', 'GA', '30303'], ['Miami', 'FL', '33130'], ['Dallas', 'TX', '75201'],
  ['Houston', 'TX', '77002'], ['Phoenix', 'AZ', '85004'], ['San Diego', 'CA', '92101'],
  ['Philadelphia', 'PA', '19103'], ['Detroit', 'MI', '48226'], ['Minneapolis', 'MN', '55401'],
  ['Nashville', 'TN', '37219'], ['New Orleans', 'LA', '70112'], ['Las Vegas', 'NV', '89101'],
  ['Charlotte', 'NC', '28202'], ['Raleigh', 'NC', '27601'], ['Pittsburgh', 'PA', '15222'],
  ['Baltimore', 'MD', '21202'], ['Milwaukee', 'WI', '53202'], ['Kansas City', 'MO', '64106'],
  ['Salt Lake City', 'UT', '84111'], ['Albuquerque', 'NM', '87102'], ['Tampa', 'FL', '33602'],
  ['Honolulu', 'HI', '96813'], ['Anchorage', 'AK', '99501'],
].map(([city, state, postalCode]) => ({ city, state, postalCode, label: city + ', ' + state }));

export function randomHuntLocation(current, random = Math.random) {
  const choices = huntLocations.filter(item => item.postalCode !== current?.postalCode && item.city.toLowerCase() !== current?.city?.toLowerCase());
  const pool = choices.length ? choices : huntLocations;
  return pool[Math.floor(random() * pool.length)];
}
