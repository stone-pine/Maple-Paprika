export default [
  { id: 'hi-001', topic: 'history', difficulty: 'easy', type: 'mc',
    prompt: 'Which of the Seven Wonders of the Ancient World is the only one still largely standing today?',
    options: ['Hanging Gardens of Babylon', 'Colossus of Rhodes', 'Great Pyramid of Giza', 'Lighthouse of Alexandria'],
    answer: 2,
    explanation: 'The Great Pyramid of Giza, built for Pharaoh Khufu around 2600 to 2560 BC, is the oldest of the Seven Wonders and the only one that survives. It was the tallest human-made structure for more than 3,700 years.',
    source: 'https://en.wikipedia.org/wiki/Great_Pyramid_of_Giza' },

  { id: 'hi-002', topic: 'history', difficulty: 'easy', type: 'tf',
    prompt: 'True or false: The Berlin Wall fell in 1991.',
    answer: false,
    explanation: 'The Berlin Wall opened on 9 November 1989. German reunification followed on 3 October 1990, and the Soviet Union dissolved in 1991.',
    source: 'https://en.wikipedia.org/wiki/Berlin_Wall' },

  { id: 'hi-003', topic: 'history', difficulty: 'easy', type: 'estimate',
    prompt: 'In what year did revolutionaries storm the Bastille in Paris, a key moment of the French Revolution?',
    answer: 1789, min: 1650, max: 1850, step: 1, unit: '',
    explanation: 'The Bastille, a royal fortress and prison, was stormed on 14 July 1789. The date is still celebrated as the French national day.',
    source: 'https://en.wikipedia.org/wiki/Storming_of_the_Bastille' },

  { id: 'hi-004', topic: 'history', difficulty: 'easy', type: 'mc',
    prompt: 'Who was the first emperor of Rome?',
    options: ['Julius Caesar', 'Augustus', 'Nero', 'Constantine'],
    answer: 1,
    explanation: 'Augustus (born Octavian) became the first Roman emperor in 27 BC. Julius Caesar, his great-uncle and adoptive father, was a dictator but never emperor.',
    source: 'https://en.wikipedia.org/wiki/Augustus' },

  { id: 'hi-005', topic: 'history', difficulty: 'easy', type: 'match',
    prompt: 'Match each historical figure to the event or place linked with them.',
    pairs: [
      ['Mahatma Gandhi', 'Salt March'],
      ['Martin Luther', '95 Theses'],
      ['Rosa Parks', 'Montgomery bus boycott'],
      ['Nelson Mandela', 'Robben Island']
    ],
    explanation: 'Gandhi led the 1930 Salt March, Luther published his 95 Theses in 1517, Parks sparked the 1955 Montgomery bus boycott, and Mandela spent 18 of his 27 prison years on Robben Island.',
    source: 'https://en.wikipedia.org/wiki/Nelson_Mandela' },

  { id: 'hi-006', topic: 'history', difficulty: 'easy', type: 'type',
    prompt: 'In what year did World War II end?',
    answers: ['1945'],
    explanation: 'Germany surrendered in May 1945, and Japan announced its surrender in August, with the formal signing on 2 September 1945.',
    source: 'https://en.wikipedia.org/wiki/World_War_II' },

  { id: 'hi-007', topic: 'history', difficulty: 'easy', type: 'mc',
    prompt: 'Which civilization built the mountaintop city of Machu Picchu in Peru?',
    options: ['Aztec', 'Maya', 'Olmec', 'Inca'],
    answer: 3,
    explanation: 'Machu Picchu was built in the mid-1400s as an estate for the Inca emperor Pachacuti. The Inca built it without mortar, fitting the stones together precisely.',
    source: 'https://en.wikipedia.org/wiki/Machu_Picchu' },

  { id: 'hi-008', topic: 'history', difficulty: 'easy', type: 'order',
    prompt: 'Put these 20th-century milestones in order.',
    orderLabel: 'Earliest first',
    items: [
      "Wright brothers' first flight",
      'Launch of Sputnik 1',
      'First Moon landing',
      'Fall of the Berlin Wall'
    ],
    explanation: 'The Wright brothers flew in 1903, Sputnik 1 launched in 1957, Apollo 11 landed on the Moon in 1969, and the Berlin Wall fell in 1989.',
    source: 'https://en.wikipedia.org/wiki/Apollo_11' },

  { id: 'hi-009', topic: 'history', difficulty: 'easy', type: 'tf',
    prompt: 'True or false: Napoleon Bonaparte was born in Paris.',
    answer: false,
    explanation: 'Napoleon was born in 1769 in Ajaccio on the island of Corsica, which France had acquired from Genoa only a year earlier.',
    source: 'https://en.wikipedia.org/wiki/Napoleon' },

  { id: 'hi-010', topic: 'history', difficulty: 'easy', type: 'estimate',
    prompt: 'In what year did the RMS Titanic sink on its maiden voyage?',
    answer: 1912, min: 1900, max: 1980, step: 1, unit: '',
    explanation: 'The Titanic struck an iceberg on the night of 14 April 1912 and sank in the early hours of 15 April. Around 1,500 people died.',
    source: 'https://en.wikipedia.org/wiki/Titanic' },

  { id: 'hi-011', topic: 'history', difficulty: 'medium', type: 'mc',
    prompt: 'Which battle in 1815 ended Napoleon Bonaparte\'s rule as French emperor for good?',
    options: ['Waterloo', 'Austerlitz', 'Leipzig', 'Trafalgar'],
    answer: 0,
    explanation: 'At Waterloo in modern Belgium, on 18 June 1815, Napoleon was beaten by the Duke of Wellington and Marshal Blucher. He was then exiled to Saint Helena.',
    source: 'https://en.wikipedia.org/wiki/Battle_of_Waterloo' },

  { id: 'hi-012', topic: 'history', difficulty: 'medium', type: 'tf',
    prompt: 'True or false: The Hundred Years\' War between England and France lasted more than 100 years.',
    answer: true,
    explanation: 'It ran from 1337 to 1453, which is 116 years. It was a series of conflicts rather than continuous fighting, and the name was only coined later.',
    source: 'https://en.wikipedia.org/wiki/Hundred_Years%27_War' },

  { id: 'hi-013', topic: 'history', difficulty: 'medium', type: 'match',
    prompt: 'Match each ruler to the realm they ruled.',
    pairs: [
      ['Cleopatra', 'Egypt'],
      ['Genghis Khan', 'Mongol Empire'],
      ['Suleiman the Magnificent', 'Ottoman Empire'],
      ['Peter the Great', 'Russia']
    ],
    explanation: 'Suleiman ruled the Ottoman Empire from 1520 to 1566, at the height of its power. Peter the Great founded Saint Petersburg in 1703 and modernised Russia.',
    source: 'https://en.wikipedia.org/wiki/Suleiman_the_Magnificent' },

  { id: 'hi-014', topic: 'history', difficulty: 'medium', type: 'estimate',
    prompt: 'In what year did King John of England seal the Magna Carta at Runnymede?',
    answer: 1215, min: 1100, max: 1500, step: 1, unit: '',
    explanation: 'King John agreed to the charter in June 1215 under pressure from rebellious barons. It limited royal power and became a symbol of the rule of law.',
    source: 'https://en.wikipedia.org/wiki/Magna_Carta' },

  { id: 'hi-015', topic: 'history', difficulty: 'medium', type: 'mc',
    prompt: 'Most of the Great Wall of China that visitors see today, such as at Badaling, dates from which dynasty?',
    options: ['Qin', 'Han', 'Ming', 'Tang'],
    answer: 2,
    explanation: 'The best-known and best-preserved sections were built or rebuilt under the Ming dynasty (1368 to 1644). Earlier walls from the Qin and Han eras were mostly rammed earth and have largely worn away.',
    source: 'https://en.wikipedia.org/wiki/Great_Wall_of_China' },

  { id: 'hi-016', topic: 'history', difficulty: 'medium', type: 'order',
    prompt: 'Put these famous buildings in the order they were begun or completed.',
    orderLabel: 'Earliest first',
    items: [
      'Great Pyramid of Giza',
      'Parthenon in Athens',
      'Colosseum in Rome',
      'Hagia Sophia in Constantinople'
    ],
    explanation: 'The Great Pyramid dates from about 2600 to 2560 BC, the Parthenon was built between 447 and 432 BC, the Colosseum opened around AD 80, and Hagia Sophia was completed in AD 537.',
    source: 'https://en.wikipedia.org/wiki/Hagia_Sophia' },

  { id: 'hi-017', topic: 'history', difficulty: 'medium', type: 'tf',
    prompt: 'True or false: The Great Fire of London took place in the 18th century.',
    answer: false,
    explanation: 'It burned for several days in September 1666, which is the 17th century. It destroyed around 13,000 houses and old St Paul\'s Cathedral.',
    source: 'https://en.wikipedia.org/wiki/Great_Fire_of_London' },

  { id: 'hi-018', topic: 'history', difficulty: 'medium', type: 'mc',
    prompt: 'In 1453, Constantinople, capital of the Byzantine Empire, fell to which power?',
    options: ['The Mongols', 'The Ottomans', 'The Seljuk Turks', 'The Persians'],
    answer: 1,
    explanation: 'Sultan Mehmed II captured the city on 29 May 1453 after a 53-day siege. It became the Ottoman capital, later known as Istanbul.',
    source: 'https://en.wikipedia.org/wiki/Fall_of_Constantinople' },

  { id: 'hi-019', topic: 'history', difficulty: 'medium', type: 'estimate',
    prompt: 'In which year AD did Mount Vesuvius erupt and bury the Roman towns of Pompeii and Herculaneum?',
    answer: 79, min: 0, max: 300, step: 1, unit: '',
    explanation: 'The eruption took place in AD 79 and is described by Pliny the Younger, who watched it from across the Bay of Naples. Ash and pumice preserved Pompeii for almost 1,700 years.',
    source: 'https://en.wikipedia.org/wiki/Mount_Vesuvius' },

  { id: 'hi-020', topic: 'history', difficulty: 'medium', type: 'mc',
    prompt: 'Whose expedition (1519 to 1522) completed the first circumnavigation of the Earth, even though he died on the way?',
    options: ['Vasco da Gama', 'Christopher Columbus', 'James Cook', 'Ferdinand Magellan'],
    answer: 3,
    explanation: 'Magellan was killed in the Philippines in 1521. Juan Sebastian Elcano took command and brought the last ship, the Victoria, home to Spain.',
    source: 'https://en.wikipedia.org/wiki/Ferdinand_Magellan' },

  { id: 'hi-021', topic: 'history', difficulty: 'hard', type: 'tf',
    prompt: 'True or false: Cleopatra lived closer in time to the first Moon landing than to the building of the Great Pyramid of Giza.',
    answer: true,
    explanation: 'The Great Pyramid was built around 2600 to 2560 BC, over 2,500 years before Cleopatra died in 30 BC. The Moon landing in 1969 came only about 2,000 years after her death.',
    source: 'https://en.wikipedia.org/wiki/Cleopatra' },

  { id: 'hi-022', topic: 'history', difficulty: 'hard', type: 'mc',
    prompt: 'Which 1494 treaty divided newly found lands outside Europe between Spain and Portugal?',
    options: ['Treaty of Lisbon', 'Treaty of Madrid', 'Treaty of Utrecht', 'Treaty of Tordesillas'],
    answer: 3,
    explanation: 'The Treaty of Tordesillas, signed on 7 June 1494, set a line 370 leagues west of the Cape Verde islands. The coast of Brazil fell on the Portuguese side, one reason Brazil speaks Portuguese.',
    source: 'https://www.let.rug.nl/usa/documents/before-1600/the-treaty-of-tordesillas-june-7-1494.php' },

  { id: 'hi-023', topic: 'history', difficulty: 'hard', type: 'order',
    prompt: 'Put these medieval and early modern events in order.',
    orderLabel: 'Earliest first',
    items: [
      'Battle of Hastings',
      'Magna Carta sealed',
      'Black Death reaches Europe',
      'Fall of Constantinople',
      "Columbus's first voyage"
    ],
    explanation: 'Hastings was in 1066, Magna Carta in 1215, the Black Death reached Sicily in 1347, Constantinople fell in 1453, and Columbus sailed in 1492.',
    source: 'https://en.wikipedia.org/wiki/Black_Death' },

  { id: 'hi-024', topic: 'history', difficulty: 'hard', type: 'type',
    prompt: 'What was the name of the Aztec capital, built on an island in Lake Texcoco and conquered by Cortes in 1521?',
    answers: ['Tenochtitlan', 'Tenochtitlán', 'Mexico-Tenochtitlan'],
    explanation: 'Founded around 1325, Tenochtitlan was the largest city in the pre-Columbian Americas. Mexico City now stands on its ruins.',
    source: 'https://en.wikipedia.org/wiki/Tenochtitlan' },

  { id: 'hi-025', topic: 'history', difficulty: 'hard', type: 'mc',
    prompt: 'The Peace of Westphalia in 1648 ended which long conflict that devastated the Holy Roman Empire?',
    options: ["Thirty Years' War", "Hundred Years' War", "Seven Years' War", 'War of the Spanish Succession'],
    answer: 0,
    explanation: 'The Thirty Years\' War lasted from 1618 to 1648 and killed a large share of the population in parts of Germany. The Westphalia treaties are often cited as a starting point of the modern system of sovereign states, though many historians now call that a myth.',
    source: 'https://en.wikipedia.org/wiki/Peace_of_Westphalia' }
];
