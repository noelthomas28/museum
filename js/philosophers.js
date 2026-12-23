// Real lines by real philosophers, chosen because he might have said them.
// Each was checked word for word against the public-domain edition named here.
const AURELIUS = ['Marcus Aurelius', 'trans. George Long'];
const CONFUCIUS = ['Confucius', 'trans. James Legge'];
const LAOZI = ['Laozi', 'trans. James Legge'];
const HERACLITUS = ['Heraclitus', 'trans. John Burnet'];
const SENECA = ['Seneca', 'trans. Richard Gummere'];
const PASCAL = ['Blaise Pascal', 'English edition, Project Gutenberg'];

export const philosophers = [
  ['Dogs bark at every one they do not know.', HERACLITUS, 'Fragment 115'],
  ['The way up and the way down is one and the same.', HERACLITUS, 'Fragment 69'],
  ['The sun is new every day.', HERACLITUS, 'Fragment 32'],
  ['Asses would rather have straw than gold.', HERACLITUS, 'Fragment 51'],
  ['It rests by changing.', HERACLITUS, 'Fragment 83'],
  ['A cucumber is bitter. Throw it away.', AURELIUS, 'Meditations, Book VIII'],
  ['If it is not right, do not do it: if it is not true, do not say it.', AURELIUS, 'Meditations, Book XII'],
  ['How ridiculous and what a stranger he is who is surprised at anything which happens in life.', AURELIUS, 'Meditations, Book XII'],
  ['The best way of avenging thyself is not to become like the wrong-doer.', AURELIUS, 'Meditations, Book VI'],
  ['The cautious seldom err.', CONFUCIUS, 'Analects, Book IV'],
  ['To go beyond is as wrong as to fall short.', CONFUCIUS, 'Analects, Book XI'],
  ['It was of no use. The better plan is to learn.', CONFUCIUS, 'Analects, Book XV, on a whole day and night spent thinking'],
  ['If a man take no thought about what is distant, he will find sorrow near at hand.', CONFUCIUS, 'Analects, Book XV'],
  ['Are there not gamesters and chess players? To be one of these would still be better than doing nothing at all.', CONFUCIUS, 'Analects, Book XVII'],
  ['It is better to leave a vessel unfilled, than to attempt to carry it when it is full.', LAOZI, 'Tao Te Ching, chapter 9'],
  ['He who stands on his tiptoes does not stand firm.', LAOZI, 'Tao Te Ching, chapter 24'],
  ['He who is continually thinking things easy is sure to find them difficult.', LAOZI, 'Tao Te Ching, chapter 63'],
  ['Everywhere means nowhere.', SENECA, 'Letter 2'],
  ['When you crave a change, fall back upon those whom you read before.', SENECA, 'Letter 2'],
  ['You need a change of soul rather than a change of climate.', SENECA, 'Letter 28'],
  ['It is equally faulty to trust everyone and to trust no one.', SENECA, 'Letter 3'],
  ['The last thing one settles in writing a book is what one should put in first.', PASCAL, 'Pens\u00e9es, 19'],
  ["Do you wish people to believe good of you? Don't speak.", PASCAL, 'Pens\u00e9es, 44'],
  ['To spend too much time in studies is sloth.', ['Francis Bacon', 'written in English'], 'Essays, Of Studies'],
  ['The things we have to learn before we can do them, we learn by doing them.', ['Aristotle', 'trans. W. D. Ross'], 'Nicomachean Ethics, Book II'],
].map(([line, [who, edition], where]) => ({ line, who, source: `${where}, ${edition}` }));
