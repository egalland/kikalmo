// Reviewed short names for identity questions. Keeping people and fictional
// characters separate prevents, for example, "Gump" validating the film title.
const characterNames = {
  'Hermione Granger': ['Hermione', 'Granger'],
  'Indiana Jones': ['Indiana', 'Jones', 'Indy', 'Dr Jones', 'Henry Jones Junior'],
  'Leia Organa': ['Leia', 'Organa', 'Princesse Leia'],
  'Lara Croft': ['Lara', 'Croft'],
  'Sherlock Holmes': ['Sherlock', 'Holmes'],
  'Hercule Poirot': ['Hercule', 'Poirot'],
  'James Bond': ['Bond', '007'],
  'Harry Potter': ['Harry', 'Potter'],
  'Ron Weasley': ['Ron', 'Ronald Weasley'],
  'Albus Dumbledore': ['Albus', 'Dumbledore'],
  'Frodon': ['Frodon Sacquet', 'Frodo', 'Frodo Baggins'],
  'Frodon Sacquet': ['Frodon', 'Frodo', 'Frodo Baggins'],
  'Bilbo Sacquet': ['Bilbo', 'Bilbon', 'Bilbon Sacquet', 'Bilbo Baggins'],
  'Han Solo': ['Han', 'Solo', 'Yan Solo'],
  'Obi-Wan Kenobi': ['Obi-Wan', 'Kenobi', 'Ben Kenobi'],
  'Anakin Skywalker': ['Anakin'],
  'Morticia Addams': ['Morticia'],
  'Forrest Gump': ['Forrest', 'Gump'],
  'Rocky Balboa': ['Rocky', 'Balboa'],
  'Jack Sparrow': ['Sparrow', 'Capitaine Jack Sparrow'],
  'John Wick': ['Wick'],
  'Walter White': ['Walter', 'White', 'Walt White'],
  'Le capitaine Crochet': ['Crochet', 'Capitaine Crochet', 'Captain Hook'],
  'Tom le chat': ['Tom'],
  'Jerry la souris': ['Jerry'],
  'Patrick Étoile': ['Patrick', 'Patrick Star'],
  'Gandalf': ['Gandalf le Gris', 'Gandalf le Blanc', 'Mithrandir'],
  'Hélène de Troie': ['Hélène'],
  'Son Goku': ['Goku', 'San Goku', 'Sangoku'],
};
const personalNames = {
  'Léonard de Vinci': ['de Vinci', 'Vinci', 'Leonardo da Vinci', 'da Vinci'],
  'Marie Curie': ['Curie', 'Marie Skłodowska-Curie'],
  'Victor Hugo': ['Hugo'],
  'Neil Armstrong': ['Armstrong'],
  'Vincent van Gogh': ['van Gogh', 'Gogh'],
  'Albert Einstein': ['Einstein'],
  'Maurice Leblanc': ['Leblanc'],
  'Gabrielle Chanel': ['Chanel', 'Coco Chanel'],
  'Wolfgang Amadeus Mozart': ['Mozart'],
  'Antoine de Saint-Exupéry': ['Saint-Exupéry', 'de Saint-Exupéry'],
  'Michael Jackson': ['Jackson', 'MJ'],
  'Serena Williams': ['Serena'],
  'Charlie Chaplin': ['Chaplin', 'Charles Chaplin'],
  'Simone Veil': ['Veil'],
  'Kylian Mbappé': ['Mbappé'],
  'Cristiano Ronaldo': ['Cristiano', 'CR7'],
  'Ronaldo': ['Ronaldo Nazário', 'Ronaldo Luís Nazário de Lima', 'R9'],
  'Céline Dion': ['Dion'],
  'Steven Spielberg': ['Spielberg'],
  'Albert Camus': ['Camus'],
  'Louis de Funès': ['de Funès', 'Funès'],
  'Brad Pitt': ['Pitt'],
  'Alfred Hitchcock': ['Hitchcock'],
  'Quentin Tarantino': ['Tarantino'],
  'Louis Pasteur': ['Pasteur'],
  'Salvador Dalí': ['Dalí'],
  'Britney Spears': ['Spears'],
  'Tom Cruise': ['Cruise'],
  'Will Smith': ['Smith'],
  'Tom Hanks': ['Hanks'],
  'Julia Roberts': ['Roberts'],
  'Zinédine Zidane': ['Zidane', 'Zizou'],
  'Johnny Hallyday': ['Hallyday'],
  'Lionel Messi': ['Messi'],
  'Martin Luther King': ['Martin Luther King Jr', 'Martin Luther King Junior', 'MLK', 'King'],
  'Natalie Portman': ['Portman'],
  'Stanley Kubrick': ['Kubrick'],
  'Christopher Nolan': ['Nolan'],
  'Johnny Depp': ['Depp'],
  'Elvis Presley': ['Elvis', 'Presley'],
  'Antonio Vivaldi': ['Vivaldi'],
  'Charles Aznavour': ['Aznavour'],
  'Amel Bent': ['Bent'],
  'Christophe Willem': ['Willem'],
  'Aya Nakamura': ['Nakamura'],
  'Georges Brassens': ['Brassens'],
  'France Gall': ['Gall'],
  'Sylvie Vartan': ['Vartan'],
  'Alain Souchon': ['Souchon'],
  'Laurent Voulzy': ['Voulzy'],
  'Vanessa Paradis': ['Paradis'],
  'MC Solaar': ['Solaar'],
  'Martin Solveig': ['Solveig'],
  'Katy Perry': ['Perry'],
};
const peopleThemes = new Set(['people', 'science', 'music', 'cinema']);
const portraitNames = new Set(['Hermione Granger', 'Lara Croft', 'Indiana Jones', 'Leia Organa']);
const normalize = name => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]/gu, '');

export function nameAliasesEdition(bank) {
  return bank.map(row => {
    const q = row.quiz;
    if (q?.type !== 'write' || q.audio) return row;
    let accepted;
    if (q.category === 'characters' || (q.category === 'series' && q.answer === 'Son Goku') ||
        (q.category === 'myths' && q.answer === 'Hélène de Troie')) accepted = characterNames[q.answer];
    else if (peopleThemes.has(q.category)) accepted = personalNames[q.answer];
    if (!accepted) return row;

    const aliases = [...(q.aliases || [])];
    const known = new Set([q.answer, ...aliases].map(normalize));
    for (const name of accepted) {
      const key = normalize(name);
      if (!known.has(key)) { aliases.push(name); known.add(key); }
    }
    const prompt = q.image && portraitNames.has(q.answer)
      ? 'Qui est ce personnage ? Son prénom ou son nom de famille suffit.'
      : q.prompt;
    if (prompt === q.prompt && aliases.length === (q.aliases || []).length) return row;
    return {...row, aliases, quiz:{...q, prompt, aliases}};
  });
}
