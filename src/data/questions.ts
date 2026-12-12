import type { QuestionType, QuizConfig, QuizQuestion } from '../types'
import { hashString, mulberry32 } from '../lib/utils'

// ---------------------------------------------------------------------------
// Verified offline question bank.
// Maths questions are generated from templates; facts are hand-written.
// A generated quiz is reviewed by the learner before it is used in practice.
// ---------------------------------------------------------------------------

type Difficulty = 1 | 2 | 3

interface Fact {
  q: string
  options: string[]
  answer: string
  why: string
  d: Difficulty
  tf?: { statement: string; answer: boolean }
  short?: { q: string; a: string }
}

interface MultiFact {
  q: string
  options: string[]
  answers: string[]
  why: string
  d: Difficulty
}

const FACTS: Record<string, Fact[]> = {
  cells: [
    { q: 'Which part of the cell is often called the "control centre"?', options: ['Nucleus', 'Cytoplasm', 'Cell membrane', 'Vacuole'], answer: 'Nucleus', why: 'The nucleus contains DNA and controls most cell activities.', d: 1, tf: { statement: 'The nucleus contains the cell’s genetic material.', answer: true }, short: { q: 'Which organelle contains DNA?', a: 'nucleus' } },
    { q: 'What is the job of the cell membrane?', options: ['Control what enters and leaves the cell', 'Make proteins', 'Store water', 'Produce energy'], answer: 'Control what enters and leaves the cell', why: 'The membrane is a selectively permeable barrier around the cell.', d: 2 },
    { q: 'Which cell part releases energy from food?', options: ['Mitochondria', 'Nucleus', 'Ribosome', 'Cell wall'], answer: 'Mitochondria', why: 'Mitochondria carry out aerobic respiration and release energy.', d: 2, short: { q: 'Name the organelle where aerobic respiration happens.', a: 'mitochondria' } },
    { q: 'Plant cells have a cell wall. What is its main function?', options: ['Support and protection', 'Photosynthesis', 'Digestion', 'Making DNA'], answer: 'Support and protection', why: 'The cellulose cell wall gives plant cells shape and strength.', d: 1 },
  ],
  forces: [
    { q: 'What is the unit of force?', options: ['Newton', 'Joule', 'Watt', 'Pascal'], answer: 'Newton', why: 'Force is measured in newtons (N).', d: 1, short: { q: 'What unit is used to measure force?', a: 'newton' } },
    { q: 'A car travels 120 m in 6 s. What is its average speed?', options: ['20 m/s', '720 m/s', '0.05 m/s', '126 m/s'], answer: '20 m/s', why: 'Speed = distance ÷ time = 120 ÷ 6 = 20 m/s.', d: 2 },
    { q: 'Which force pulls objects towards the Earth?', options: ['Gravity', 'Friction', 'Magnetism', 'Tension'], answer: 'Gravity', why: 'Gravity is the attractive force between masses, such as Earth and an object.', d: 1, tf: { statement: 'Friction always speeds a moving object up.', answer: false } },
    { q: 'On Earth, weight is calculated using which equation?', options: ['weight = mass × gravitational field strength', 'weight = mass ÷ time', 'weight = force × distance', 'weight = speed × time'], answer: 'weight = mass × gravitational field strength', why: 'Weight (N) = mass (kg) × g (about 9.8 N/kg on Earth).', d: 3 },
  ],
  ecosystems: [
    { q: 'What is a producer in a food chain?', options: ['An organism that makes its own food', 'An animal that eats plants', 'A decomposer', 'A top predator'], answer: 'An organism that makes its own food', why: 'Producers, such as plants, make food by photosynthesis.', d: 1 },
    { q: 'Which process removes carbon dioxide from the atmosphere?', options: ['Photosynthesis', 'Respiration', 'Combustion', 'Decomposition'], answer: 'Photosynthesis', why: 'Plants take in carbon dioxide during photosynthesis.', d: 2 },
    { q: 'What do decomposers do in an ecosystem?', options: ['Break down dead material and recycle nutrients', 'Eat living plants only', 'Produce sunlight', 'Compete with plants for oxygen'], answer: 'Break down dead material and recycle nutrients', why: 'Decomposers return nutrients to the soil for producers.', d: 2 },
  ],
  matter: [
    { q: 'Which state of matter has a fixed volume but takes the shape of its container?', options: ['Liquid', 'Solid', 'Gas', 'Plasma'], answer: 'Liquid', why: 'Liquid particles are close together but can flow to fit a container.', d: 1 },
    { q: 'What happens to particles when a substance is heated?', options: ['They move faster', 'They disappear', 'They become heavier', 'They stop moving'], answer: 'They move faster', why: 'Heat transfers energy, so particles vibrate and move more quickly.', d: 1 },
    { q: 'What is the change of state from gas to liquid called?', options: ['Condensation', 'Evaporation', 'Sublimation', 'Melting'], answer: 'Condensation', why: 'Condensation is when a gas cools and becomes a liquid.', d: 2, short: { q: 'What is the process called when a gas becomes a liquid?', a: 'condensation' } },
  ],
  energy: [
    { q: 'Which energy store is used by food and fuel?', options: ['Chemical', 'Elastic', 'Nuclear', 'Thermal'], answer: 'Chemical', why: 'Food and fuel store chemical energy, released in reactions.', d: 1 },
    { q: 'What does the law of conservation of energy say?', options: ['Energy cannot be created or destroyed, only transferred', 'Energy is always lost as heat', 'Energy only exists in batteries', 'Energy can be created by motion'], answer: 'Energy cannot be created or destroyed, only transferred', why: 'Energy is conserved; it can be transferred between stores.', d: 2 },
    { q: 'A 60 W lamp runs for 10 s. How much energy does it transfer?', options: ['600 J', '6 J', '70 J', '0.6 J'], answer: '600 J', why: 'Energy = power × time = 60 W × 10 s = 600 J.', d: 3 },
  ],
  grammar: [
    { q: 'Which sentence uses the apostrophe correctly?', options: ["The students' projects were displayed.", "The student's are working.", "Its' time to start.", "The dogs tail wagged."], answer: "The students' projects were displayed.", why: "The apostrophe after the plural noun shows possession by multiple students.", d: 2 },
    { q: 'What is the subject in the sentence: "The old library closed early"?', options: ['The old library', 'closed', 'early', 'old'], answer: 'The old library', why: 'The subject is the person or thing doing or being something in the sentence.', d: 1 },
    { q: 'Which word is an adverb?', options: ['Quickly', 'Quick', 'Quickness', 'Quicken'], answer: 'Quickly', why: 'Adverbs describe verbs, adjectives or other adverbs. "Quickly" tells us how.', d: 1, short: { q: 'Which word class describes a verb?', a: 'adverb' } },
    { q: 'Choose the correct form: "She ___ to the library every Tuesday."', options: ['goes', 'go', 'going', 'gone'], answer: 'goes', why: 'In the present simple, third-person singular verbs add -s or -es.', d: 1 },
  ],
  reading: [
    { q: 'A character who is described as "generous" most likely...', options: ['shares with others', 'hides their feelings', 'avoids people', 'makes quick decisions'], answer: 'shares with others', why: 'Generous means willing to give or share.', d: 1 },
    { q: 'Which feature helps a reader find the main idea of a paragraph?', options: ['Topic sentence', 'Rhyme scheme', 'Stage directions', 'Footnotes'], answer: 'Topic sentence', why: 'The topic sentence usually states the main point early in a paragraph.', d: 2 },
    { q: '"The wind whispered through the trees" is an example of...', options: ['personification', 'simile', 'hyperbole', 'alliteration'], answer: 'personification', why: 'Giving human qualities to the wind is personification.', d: 2 },
  ],
  writing: [
    { q: 'Which structure best fits a persuasive essay?', options: ['Claim, evidence, explanation, conclusion', 'Rhyme, rhythm, repetition', 'Background, methods, results', 'Scene, conflict, resolution'], answer: 'Claim, evidence, explanation, conclusion', why: 'Persuasive writing builds an argument with evidence and reasoning.', d: 2 },
    { q: 'What is the purpose of a topic sentence?', options: ['To introduce the paragraph’s main idea', 'To finish the essay', 'To list every source', 'To add dialogue'], answer: 'To introduce the paragraph’s main idea', why: 'It tells the reader what the paragraph will focus on.', d: 1 },
    { q: 'Which is the most precise verb?', options: ['sprinted', 'went', 'did', 'used'], answer: 'sprinted', why: 'Precise verbs give stronger, clearer imagery.', d: 1 },
  ],
  poetry: [
    { q: 'What is a simile?', options: ['A comparison using "like" or "as"', 'Two rhyming lines', 'A repeated line', 'An exaggeration'], answer: 'A comparison using "like" or "as"', why: 'Similes compare two things using like or as.', d: 1 },
    { q: 'What is the rhyme scheme of lines ending in cat, log, hat, dog?', options: ['ABAB', 'AABB', 'ABBA', 'Free verse'], answer: 'ABAB', why: 'Cat/hat rhyme (A) and log/dog rhyme (B), alternating.', d: 2 },
    { q: 'What is enjambment?', options: ['A sentence running across a line break', 'A poem that rhymes', 'A repeated word', 'A one-line poem'], answer: 'A sentence running across a line break', why: 'Enjambment continues a phrase or sentence past the end of a line.', d: 3 },
  ],
  ancient: [
    { q: 'Which ancient civilisation built the pyramids at Giza?', options: ['Ancient Egypt', 'Ancient Rome', 'Ancient Greece', 'Mesopotamia'], answer: 'Ancient Egypt', why: 'The pyramids at Giza were built in ancient Egypt as royal tombs.', d: 1 },
    { q: 'The Rosetta Stone helped historians decode which writing system?', options: ['Egyptian hieroglyphs', 'Linear A', 'Cuneiform', 'Runes'], answer: 'Egyptian hieroglyphs', why: 'The stone carried the same message in three scripts and unlocked hieroglyphs.', d: 2 },
    { q: 'Which river was central to ancient Egyptian farming?', options: ['Nile', 'Tiber', 'Euphrates', 'Indus'], answer: 'Nile', why: 'Annual Nile floods left fertile silt for farming.', d: 1 },
  ],
  medieval: [
    { q: 'What was a feudal manor mainly organised around?', options: ['Land and farming', 'Ocean trade', 'Factories', 'Public schools'], answer: 'Land and farming', why: 'Feudal societies were built around control of land and agricultural labour.', d: 2 },
    { q: 'The Magna Carta limited the power of which English king?', options: ['King John', 'Henry VIII', 'Richard III', 'Edward I'], answer: 'King John', why: 'The Magna Carta was sealed by King John in 1215.', d: 2 },
    { q: 'What role did guilds play in medieval towns?', options: ['They regulated crafts and trade', 'They commanded armies', 'They wrote laws for kings', 'They ran universities only'], answer: 'They regulated crafts and trade', why: 'Guilds set standards, trained apprentices and protected members.', d: 3 },
  ],
  modern: [
    { q: 'Which event is often seen as the trigger for World War I?', options: ['Assassination of Archduke Franz Ferdinand', 'The Berlin Wall falling', 'The Moon landing', 'The Great Depression'], answer: 'Assassination of Archduke Franz Ferdinand', why: 'The 1914 assassination set off a chain of alliances and mobilisations.', d: 2 },
    { q: 'What was a major consequence of the Industrial Revolution?', options: ['Rapid urbanisation', 'The end of all trade', 'The invention of farming', 'A global population fall'], answer: 'Rapid urbanisation', why: 'Factories drew workers to cities, and urban populations grew quickly.', d: 2 },
    { q: 'Which invention most helped spread printed ideas in the 1400s?', options: ['Printing press', 'Steam engine', 'Telephone', 'Telegraph'], answer: 'Printing press', why: 'Johannes Gutenberg’s movable-type printing press made books cheaper and more available.', d: 1 },
  ],
  rights: [
    { q: 'What does "suffrage" mean?', options: ['The right to vote', 'The right to own land', 'Freedom of speech', 'A type of protest'], answer: 'The right to vote', why: 'Suffrage is the right to vote in political elections.', d: 2 },
    { q: 'The Universal Declaration of Human Rights was adopted in...', options: ['1948', '1919', '1969', '1929'], answer: '1948', why: 'The United Nations adopted the declaration in 1948 after World War II.', d: 3 },
    { q: 'Which strategy did many civil rights campaigners use?', options: ['Non-violent protest', 'Political silence', 'Refusing education', 'Ending trade'], answer: 'Non-violent protest', why: 'Peaceful marches, boycotts and sit-ins were central to many civil-rights movements.', d: 1 },
  ],
  capitals: [
    { q: 'What is the capital city of Japan?', options: ['Tokyo', 'Kyoto', 'Osaka', 'Seoul'], answer: 'Tokyo', why: 'Tokyo has been Japan’s capital since 1868.', d: 1 },
    { q: 'What is the capital city of Brazil?', options: ['Brasília', 'Rio de Janeiro', 'São Paulo', 'Salvador'], answer: 'Brasília', why: 'Brasília became Brazil’s capital in 1960, replacing Rio de Janeiro.', d: 2 },
    { q: 'What is the capital city of Nigeria?', options: ['Abuja', 'Lagos', 'Kano', 'Ibadan'], answer: 'Abuja', why: 'Abuja became Nigeria’s capital in 1991.', d: 2 },
  ],
  rivers: [
    { q: 'Which is the longest river in Africa?', options: ['Nile', 'Congo', 'Niger', 'Zambezi'], answer: 'Nile', why: 'The Nile flows about 6,650 km through north-eastern Africa.', d: 1 },
    { q: 'Which river carries the most water by volume?', options: ['Amazon', 'Nile', 'Mississippi', 'Danube'], answer: 'Amazon', why: 'The Amazon has the largest discharge of any river.', d: 2 },
    { q: 'What is erosion?', options: ['The wearing away and movement of rock and soil', 'The freezing of water', 'Water evaporating from rivers', 'Rain soaking into soil'], answer: 'The wearing away and movement of rock and soil', why: 'Erosion transports material by water, wind or ice.', d: 2 },
  ],
  climate: [
    { q: 'What is the main cause of Earth’s seasons?', options: ['Earth’s axial tilt', 'Changing distance from the Sun', 'The Moon’s orbit', 'Ocean tides'], answer: 'Earth’s axial tilt', why: 'Tilted axis changes the angle and duration of sunlight through the year.', d: 2 },
    { q: 'What is the difference between weather and climate?', options: ['Weather is short-term; climate is long-term', 'Climate is short-term; weather is long-term', 'They mean the same thing', 'Weather only happens at sea'], answer: 'Weather is short-term; climate is long-term', why: 'Climate describes average patterns over decades; weather describes short-term conditions.', d: 2 },
    { q: 'Which gas is the largest contributor to human-caused warming?', options: ['Carbon dioxide', 'Oxygen', 'Nitrogen', 'Helium'], answer: 'Carbon dioxide', why: 'Burning fossil fuels releases carbon dioxide, a greenhouse gas.', d: 1 },
  ],
  maps: [
    { q: 'What do contour lines on a map show?', options: ['Elevation', 'Population', 'Temperature', 'Road names'], answer: 'Elevation', why: 'Contours join points of equal height above sea level.', d: 2 },
    { q: 'What is a map scale used for?', options: ['Converting map distance to real distance', 'Showing the title', 'Colouring the sea', 'Naming cities'], answer: 'Converting map distance to real distance', why: 'Scale links a measured distance on the map to the real world.', d: 1 },
    { q: 'Grid references on a map help you...', options: ['locate places precisely', 'measure temperature', 'name rivers', 'find the north pole'], answer: 'locate places precisely', why: 'Grid lines and references pinpoint a location on a map.', d: 1 },
  ],
  variables: [
    { q: 'In programming, what is a variable?', options: ['A named store for a value', 'A type of loop', 'A fixed number', 'An error message'], answer: 'A named store for a value', why: 'A variable labels a place in memory so your program can use and change a value.', d: 1 },
    { q: 'Which is a valid Python variable name?', options: ['student_score', '2score', 'student score', 'class'], answer: 'student_score', why: 'Names can use letters, digits and underscores, cannot start with a digit, and cannot be reserved words.', d: 2 },
    { q: 'What does assigning `score = 10` do?', options: ['Stores 10 in score', 'Compares score to 10', 'Prints score', 'Deletes score'], answer: 'Stores 10 in score', why: 'A single equals sign assigns the right-hand value to the variable on the left.', d: 1, tf: { statement: 'A variable can change value while a program runs.', answer: true } },
  ],
  loops: [
    { q: 'Which loop is best when you know exactly how many times to repeat?', options: ['For loop', 'While loop', 'If statement', 'Function'], answer: 'For loop', why: 'A for loop repeats over a sequence or range, ideal for a known number of repeats.', d: 1 },
    { q: 'How many times does `for i in range(3):` repeat?', options: ['3', '2', '4', '1'], answer: '3', why: 'range(3) produces 0, 1, 2 — three values.', d: 2 },
    { q: 'What is an infinite loop?', options: ['A loop whose condition never becomes false', 'A loop with no body', 'A loop that runs once', 'A loop that prints nothing'], answer: 'A loop whose condition never becomes false', why: 'Without a stopping condition, a while loop can repeat forever.', d: 2 },
  ],
  algorithms: [
    { q: 'What is an algorithm?', options: ['A step-by-step set of instructions', 'A computer screen', 'A type of network cable', 'A programming language'], answer: 'A step-by-step set of instructions', why: 'Algorithms describe how to solve a problem in clear steps.', d: 1 },
    { q: 'Which search works only on sorted data?', options: ['Binary search', 'Linear search', 'Random search', 'Bubble search'], answer: 'Binary search', why: 'Binary search halves a sorted list repeatedly to find an item quickly.', d: 3 },
    { q: 'What does debugging mean?', options: ['Finding and fixing errors', 'Deleting all code', 'Writing comments', 'Adding more bugs'], answer: 'Finding and fixing errors', why: 'A bug is an error; debugging tracks down and fixes it.', d: 1 },
  ],
  networks: [
    { q: 'What does the internet’s "DNS" do?', options: ['Translates domain names into IP addresses', 'Stores passwords', 'Builds web pages', 'Cools servers'], answer: 'Translates domain names into IP addresses', why: 'DNS acts like a phone book for websites.', d: 2 },
    { q: 'What is a packet?', options: ['A small chunk of data sent across a network', 'A type of router', 'A security password', 'A web browser'], answer: 'A small chunk of data sent across a network', why: 'Data is broken into packets that travel independently and are reassembled.', d: 2 },
    { q: 'Which protocol securely encrypts web traffic?', options: ['HTTPS', 'HTTP', 'FTP', 'SMTP'], answer: 'HTTPS', why: 'HTTPS uses TLS encryption to protect data in transit.', d: 2 },
  ],
  genetics: [
    { q: 'What is a gene?', options: ['A section of DNA that codes for a characteristic', 'A whole chromosome', 'A type of cell', 'A protein'], answer: 'A section of DNA that codes for a characteristic', why: 'Genes are sections of DNA carrying instructions for proteins.', d: 2 },
    { q: 'What genotype does a recessive trait require to be expressed?', options: ['Two recessive alleles', 'One dominant allele', 'Any allele', 'No alleles'], answer: 'Two recessive alleles', why: 'Recessive traits show when both copies are recessive, e.g. bb.', d: 3 },
    { q: 'What is the chance of a boy from a XX × XY cross?', options: ['50%', '25%', '75%', '100%'], answer: '50%', why: 'Offspring receive X or Y from the father with roughly equal probability.', d: 3 },
  ],
  ecology: [
    { q: 'What is biodiversity?', options: ['The variety of living organisms in an area', 'The number of people in a city', 'The amount of rainfall', 'The depth of an ocean'], answer: 'The variety of living organisms in an area', why: 'Biodiversity covers the variety of species, genes and ecosystems.', d: 1 },
    { q: 'What is a keystone species?', options: ['A species with a large effect on its ecosystem', 'The smallest species', 'A species kept in zoos', 'A species that only eats stone'], answer: 'A species with a large effect on its ecosystem', why: 'Losing a keystone species can reshape an entire ecosystem.', d: 3 },
    { q: 'Which process transfers carbon from living things to the atmosphere?', options: ['Respiration', 'Photosynthesis', 'Condensation', 'Erosion'], answer: 'Respiration', why: 'Respiration releases carbon dioxide as organisms release energy.', d: 2 },
  ],
  humanbody: [
    { q: 'Which organ pumps blood around the body?', options: ['Heart', 'Lungs', 'Liver', 'Kidney'], answer: 'Heart', why: 'The heart is a muscular pump that drives blood through vessels.', d: 1 },
    { q: 'Where does most nutrient absorption happen?', options: ['Small intestine', 'Stomach', 'Large intestine', 'Oesophagus'], answer: 'Small intestine', why: 'Villi in the small intestine increase surface area for absorption.', d: 2 },
    { q: 'What is the main job of red blood cells?', options: ['Carry oxygen', 'Fight infection', 'Clot blood', 'Digest food'], answer: 'Carry oxygen', why: 'Haemoglobin in red blood cells binds and transports oxygen.', d: 1 },
  ],
  atoms: [
    { q: 'What is the atomic number of an element?', options: ['Number of protons', 'Number of neutrons', 'Number of shells', 'Total mass'], answer: 'Number of protons', why: 'Atomic number equals the number of protons in the nucleus.', d: 2 },
    { q: 'Which subatomic particle has a negative charge?', options: ['Electron', 'Proton', 'Neutron', 'Nucleus'], answer: 'Electron', why: 'Electrons are negative, protons positive and neutrons neutral.', d: 1 },
    { q: 'What is an isotope?', options: ['Same element with different neutron numbers', 'A molecule with two atoms', 'A charged particle', 'A mixture of elements'], answer: 'Same element with different neutron numbers', why: 'Isotopes have the same protons but different neutrons.', d: 3 },
  ],
  bonding: [
    { q: 'What kind of bond forms when electrons are transferred?', options: ['Ionic', 'Covalent', 'Metallic', 'Hydrogen'], answer: 'Ionic', why: 'Metal atoms lose electrons and non-metals gain them, forming ions.', d: 2 },
    { q: 'In a covalent bond, atoms...', options: ['share electrons', 'transfer protons', 'lose neutrons', 'repel each other'], answer: 'share electrons', why: 'Covalent bonding shares electron pairs between non-metal atoms.', d: 1 },
    { q: 'Why do metals conduct electricity?', options: ['Their electrons are free to move', 'They contain water', 'Their ions are fixed', 'They have no electrons'], answer: 'Their electrons are free to move', why: 'Delocalised electrons carry charge through the metal lattice.', d: 2 },
  ],
  reactions: [
    { q: 'What is a product in a chemical reaction?', options: ['A substance formed by the reaction', 'A starting substance', 'A catalyst only', 'A type of container'], answer: 'A substance formed by the reaction', why: 'Reactants are used up; products are formed.', d: 1 },
    { q: 'What does a catalyst do?', options: ['Speeds up a reaction without being used up', 'Stops all reactions', 'Changes the products', 'Adds mass'], answer: 'Speeds up a reaction without being used up', why: 'Catalysts lower activation energy and are regenerated.', d: 2 },
    { q: 'Combustion of a hydrocarbon produces carbon dioxide and...', options: ['water', 'oxygen', 'hydrogen only', 'nitrogen'], answer: 'water', why: 'Hydrocarbons burn with oxygen to form CO₂ and H₂O when complete.', d: 3 },
  ],
  moles: [
    { q: 'What is one mole of a substance?', options: ['6.02 × 10²³ particles', '1 gram', '1 litre', '100 particles'], answer: '6.02 × 10²³ particles', why: 'Avogadro’s constant is 6.02 × 10²³ particles per mole.', d: 2 },
    { q: 'Moles = mass ÷ ...', options: ['molar mass', 'volume', 'time', 'temperature'], answer: 'molar mass', why: 'n = m / M, where M is molar mass in g/mol.', d: 3 },
    { q: 'What is the molar mass of water, H₂O?', options: ['18 g/mol', '10 g/mol', '20 g/mol', '16 g/mol'], answer: '18 g/mol', why: '2(1) + 16 = 18 g/mol.', d: 2 },
  ],
  motion: [
    { q: 'What is velocity?', options: ['Speed in a given direction', 'Distance only', 'Change in mass', 'Force over time'], answer: 'Speed in a given direction', why: 'Velocity is a vector: it includes both speed and direction.', d: 2 },
    { q: 'What does a flat line on a distance–time graph show?', options: ['The object is stationary', 'The object speeds up', 'The object turns around', 'The object falls'], answer: 'The object is stationary', why: 'Distance does not change as time passes.', d: 2 },
    { q: 'Acceleration is...', options: ['change in velocity ÷ time', 'distance × time', 'mass × velocity', 'force × distance'], answer: 'change in velocity ÷ time', why: 'a = Δv / t, measured in m/s².', d: 3 },
  ],
  electricity: [
    { q: 'What is electric current?', options: ['The rate of flow of charge', 'The resistance of a wire', 'The voltage of a battery', 'The power of a lamp'], answer: 'The rate of flow of charge', why: 'Current (A) = charge (C) ÷ time (s).', d: 2 },
    { q: 'What is Ohm’s law?', options: ['V = I × R', 'V = I + R', 'I = V × R', 'R = V × I'], answer: 'V = I × R', why: 'Voltage equals current multiplied by resistance.', d: 2 },
    { q: 'In a series circuit, what is true about current?', options: ['It is the same everywhere', 'It splits between branches', 'It is always zero', 'It doubles at each component'], answer: 'It is the same everywhere', why: 'There is only one path, so the same current flows through each component.', d: 2 },
  ],
  waves: [
    { q: 'What is the frequency of a wave?', options: ['The number of waves passing a point each second', 'The height of a wave', 'The distance between crests', 'The wave’s speed'], answer: 'The number of waves passing a point each second', why: 'Frequency is measured in hertz (Hz).', d: 2 },
    { q: 'Which wave type can travel through a vacuum?', options: ['Electromagnetic', 'Sound', 'Water', 'Seismic'], answer: 'Electromagnetic', why: 'Light waves do not need a medium; sound waves do.', d: 2 },
    { q: 'Wave speed equals...', options: ['frequency × wavelength', 'frequency ÷ wavelength', 'wavelength ÷ frequency', 'amplitude × frequency'], answer: 'frequency × wavelength', why: 'v = f × λ.', d: 3 },
  ],
  vocabulary: [
    { q: 'What does "la biblioteca" mean in English?', options: ['the library', 'the bookshop', 'the notebook', 'the classroom'], answer: 'the library', why: 'Biblioteca = library. "Libro" is book.', d: 1 },
    { q: 'Choose the correct Spanish word for "always".', options: ['siempre', 'nunca', 'a veces', 'tarde'], answer: 'siempre', why: 'Siempre = always; nunca = never; a veces = sometimes.', d: 2 },
    { q: 'What does "aprender" mean?', options: ['to learn', 'to eat', 'to travel', 'to listen'], answer: 'to learn', why: 'Aprender means to learn. "Comer" is to eat.', d: 1 },
  ],
  verbs: [
    { q: 'Which is the correct present-tense form: "Yo ___ español." (hablar)', options: ['hablo', 'hablas', 'habla', 'hablan'], answer: 'hablo', why: 'First-person singular -ar verbs end in -o.', d: 2 },
    { q: 'What is the preterite tense used for?', options: ['Completed past actions', 'Future plans', 'Ongoing present actions', 'Commands'], answer: 'Completed past actions', why: 'The preterite describes actions finished in the past.', d: 3 },
    { q: '"Nosotros ___ estudiantes." Choose the correct form of ser.', options: ['somos', 'sois', 'son', 'soy'], answer: 'somos', why: 'The nosotros form of ser is somos.', d: 2 },
  ],
  analysis: [
    { q: 'What is a thesis statement?', options: ['The central argument of an essay', 'A quotation', 'The title', 'A bibliography entry'], answer: 'The central argument of an essay', why: 'A thesis states the main claim the essay will support.', d: 2 },
    { q: 'What is dramatic irony?', options: ['When the audience knows something characters do not', 'When a character shouts', 'A pun', 'A rhyme'], answer: 'When the audience knows something characters do not', why: 'Dramatic irony builds tension from the audience’s extra knowledge.', d: 3 },
    { q: 'Which technique compares two unlike things without "like" or "as"?', options: ['Metaphor', 'Simile', 'Onomatopoeia', 'Personification'], answer: 'Metaphor', why: 'A metaphor states one thing is another, creating a direct comparison.', d: 2 },
  ],
  shakespeare: [
    { q: 'Which play includes the character Lady Macbeth?', options: ['Macbeth', 'Hamlet', 'The Tempest', 'A Midsummer Night’s Dream'], answer: 'Macbeth', why: 'Lady Macbeth is a central character in Macbeth.', d: 1 },
    { q: 'What form are most of Shakespeare’s sonnets written in?', options: ['Iambic pentameter', 'Free verse', 'Haiku', 'Limerick'], answer: 'Iambic pentameter', why: 'A sonnet uses five iambic feet per line, ten syllables in a da-DUM rhythm.', d: 3 },
    { q: 'What does "soliloquy" mean?', options: ['A speech a character makes alone on stage', 'A fight scene', 'A comic ending', 'A stage direction'], answer: 'A speech a character makes alone on stage', why: 'Soliloquies reveal private thoughts to the audience.', d: 3 },
  ],
}

const MULTI: Record<string, MultiFact[]> = {
  cells: [
    { q: 'Which of these are found in both plant and animal cells?', options: ['Nucleus', 'Mitochondria', 'Cell wall', 'Chloroplast'], answers: ['Nucleus', 'Mitochondria'], why: 'Cell walls and chloroplasts are plant-only; nuclei and mitochondria are in both.', d: 2 },
  ],
  grammar: [
    { q: 'Select every adjective in this sentence: "The quiet, narrow lane was peaceful."', options: ['quiet', 'narrow', 'lane', 'peaceful'], answers: ['quiet', 'narrow', 'peaceful'], why: 'Adjectives describe the noun "lane". Quiet, narrow and peaceful all do that; lane is the noun.', d: 2 },
  ],
  variables: [
    { q: 'Which of these are valid variable names in Python?', options: ['total_score', '2nd_score', 'studentName', 'class'], answers: ['total_score', 'studentName'], why: 'Names may not start with a digit or be reserved words such as class.', d: 2 },
  ],
  forces: [
    { q: 'Which forces can act without contact between objects?', options: ['Gravity', 'Magnetism', 'Friction', 'Air resistance'], answers: ['Gravity', 'Magnetism'], why: 'Gravity and magnetism act at a distance; friction and air resistance need contact.', d: 3 },
  ],
  capitals: [
    { q: 'Which of these are capital cities?', options: ['Ottawa', 'Sydney', 'Canberra', 'Toronto'], answers: ['Ottawa', 'Canberra'], why: 'Canada’s capital is Ottawa; Australia’s is Canberra, not Sydney. Toronto is not a capital.', d: 2 },
  ],
  bonding: [
    { q: 'Which statements about ionic compounds are correct?', options: ['They often dissolve in water', 'They conduct when molten', 'They share electron pairs', 'They are always gases'], answers: ['They often dissolve in water', 'They conduct when molten'], why: 'Ionic lattices dissolve and conduct when ions are free to move. They transfer rather than share electrons.', d: 3 },
  ],
}

const SUBJECT_NAMES: Record<string, string> = {
  mathematics: 'Mathematics',
  science: 'Science',
  english: 'English',
  history: 'History',
  geography: 'Geography',
  computing: 'Computing',
  biology: 'Biology',
  chemistry: 'Chemistry',
  physics: 'Physics',
  spanish: 'Spanish',
  literature: 'Literature',
}

export function getTopicsForSubject(subjectKey: string): { key: string; name: string; difficulty: Difficulty }[] {
  const bySubject: Record<string, string[]> = {
    mathematics: ['algebra', 'geometry', 'fractions', 'percentages', 'statistics', 'calculus'],
    science: ['cells', 'forces', 'ecosystems', 'matter', 'energy'],
    english: ['grammar', 'reading', 'writing', 'poetry'],
    history: ['ancient', 'medieval', 'modern', 'rights'],
    geography: ['capitals', 'rivers', 'climate', 'maps'],
    computing: ['variables', 'loops', 'algorithms', 'networks'],
    biology: ['cells', 'genetics', 'ecology', 'humanbody'],
    chemistry: ['atoms', 'bonding', 'reactions', 'moles'],
    physics: ['motion', 'forces', 'electricity', 'waves'],
    spanish: ['vocabulary', 'verbs', 'grammar'],
    literature: ['analysis', 'poetry', 'shakespeare'],
  }
  const names: Record<string, string> = {
    algebra: 'Algebra', geometry: 'Geometry', fractions: 'Fractions', percentages: 'Percentages', statistics: 'Statistics', calculus: 'Calculus',
    cells: 'Cells', forces: 'Forces', ecosystems: 'Ecosystems', matter: 'Matter', energy: 'Energy', grammar: 'Grammar', reading: 'Reading', writing: 'Writing', poetry: 'Poetry',
    ancient: 'Ancient Civilisations', medieval: 'Medieval World', modern: 'Modern History', rights: 'Rights & Protest', capitals: 'Capital Cities', rivers: 'Rivers', climate: 'Climate', maps: 'Maps',
    variables: 'Variables', loops: 'Loops', algorithms: 'Algorithms', networks: 'Networks', genetics: 'Genetics', ecology: 'Ecology', humanbody: 'Human Body', atoms: 'Atoms', bonding: 'Bonding', reactions: 'Reactions', moles: 'Moles', motion: 'Motion', electricity: 'Electricity', waves: 'Waves', vocabulary: 'Vocabulary', verbs: 'Verbs', analysis: 'Literary Analysis', shakespeare: 'Shakespeare',
  }
  return (bySubject[subjectKey] ?? ['grammar', 'reading', 'writing']).map((key, i) => ({ key, name: names[key] ?? key, difficulty: (i < 2 ? 1 : i < 4 ? 2 : 3) as Difficulty }))
}

function targetDifficulty(grade: number | undefined, setting: 'easy' | 'standard' | 'hard'): Difficulty {
  const g = grade ?? 8
  let base: Difficulty = g <= 3 ? 1 : g <= 6 ? 2 : g <= 9 ? 2 : 3
  if (setting === 'easy') base = Math.max(1, base - 1) as Difficulty
  if (setting === 'hard') base = Math.min(3, base + 1) as Difficulty
  return base
}

function numericDistractors(answer: number, random: () => number, decimal = false): number[] {
  const deltas = [-3, -2, -1, 1, 2, 3, 0.5, -0.5]
  const out = new Set<number>()
  while (out.size < 3) {
    const d = deltas[Math.floor(random() * deltas.length)]
    const candidate = decimal ? Math.round((answer + d) * 10) / 10 : answer + d
    if (candidate !== answer) out.add(Math.max(0, candidate))
  }
  return [...out]
}

function mathQuestion(topic: string, topicName: string, d: Difficulty, seed: number, format: 'mcq' | 'short' | 'math' | 'truefalse'): QuizQuestion | null {
  const r = mulberry32(seed)
  let prompt = ''
  let answer: number | string = 0
  let explanation = ''
  let decimal = false

  if (topic === 'algebra') {
    if (d === 1) {
      const a = 2 + Math.floor(r() * 7)
      const b = 2 + Math.floor(r() * 9)
      const x = b - a + 5
      const c = x + a
      prompt = `Solve for x: x + ${a} = ${c}`
      answer = x
      explanation = `Subtract ${a} from both sides: x = ${c} − ${a} = ${x}.`
    } else if (d === 2) {
      const a = 2 + Math.floor(r() * 4)
      const x = 2 + Math.floor(r() * 8)
      const b = 1 + Math.floor(r() * 6)
      prompt = `Solve for x: ${a}x + ${b} = ${a * x + b}`
      answer = x
      explanation = `Subtract ${b}, then divide by ${a}: x = ${a * x} ÷ ${a} = ${x}.`
    } else {
      const a = 2 + Math.floor(r() * 3)
      const x = 3 + Math.floor(r() * 6)
      const b = 2 + Math.floor(r() * 4)
      prompt = `Solve for x: ${a}(x + ${b}) = ${a * (x + b)}`
      answer = x
      explanation = `Divide both sides by ${a} to get x + ${b} = ${x + b}, then subtract ${b}: x = ${x}.`
    }
  } else if (topic === 'geometry') {
    if (d === 1) {
      const w = 3 + Math.floor(r() * 9)
      const h = 2 + Math.floor(r() * 7)
      prompt = `A rectangle has length ${w} cm and width ${h} cm. What is its area in cm²?`
      answer = w * h
      explanation = `Area of a rectangle = length × width = ${w} × ${h} = ${w * h} cm².`
    } else if (d === 2) {
      const b = 4 + Math.floor(r() * 10)
      const h = 4 + Math.floor(r() * 8)
      prompt = `A triangle has base ${b} cm and height ${h} cm. What is its area in cm²?`
      answer = (b * h) / 2
      decimal = !Number.isInteger(answer)
      explanation = `Area of a triangle = ½ × base × height = ½ × ${b} × ${h} = ${answer} cm².`
    } else {
      const triples = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]]
      const [a, b, c] = triples[Math.floor(r() * triples.length)]
      prompt = `A right-angled triangle has shorter sides ${a} cm and ${b} cm. What is the hypotenuse?`
      answer = c
      explanation = `Use Pythagoras: a² + b² = c². ${a}² + ${b}² = ${a * a + b * b}, so c = ${c} cm.`
    }
  } else if (topic === 'fractions') {
    if (d === 1) {
      const num = 1 + Math.floor(r() * 5)
      const den = num + 2 + Math.floor(r() * 4)
      prompt = `Simplify ${num * 2}/${den * 2}. Give your answer as a fraction like a/b.`
      answer = `${num}/${den}`
      explanation = `Divide the numerator and denominator by 2: ${(num * 2) / 2}/${(den * 2) / 2} = ${num}/${den}.`
    } else if (d === 2) {
      const a = 1 + Math.floor(r() * 3)
      const b = 3 + Math.floor(r() * 4)
      const c = 1 + Math.floor(r() * 3)
      const e = b + 1 + Math.floor(r() * 3)
      const num = a * e + c * b
      const den = b * e
      prompt = `Calculate ${a}/${b} + ${c}/${e}. Give your answer as a fraction like a/b.`
      answer = `${num}/${den}`
      explanation = `Use a common denominator (${den}): ${a * e}/${den} + ${c * b}/${den} = ${num}/${den}.`
    } else {
      const a = 1 + Math.floor(r() * 3)
      const b = 2 + Math.floor(r() * 4)
      const c = 1 + Math.floor(r() * 3)
      const e = 2 + Math.floor(r() * 4)
      prompt = `Calculate ${a}/${b} × ${c}/${e}. Give your answer as a fraction like a/b.`
      answer = `${a * c}/${b * e}`
      explanation = `Multiply numerators and denominators: ${a} × ${c} = ${a * c}, ${b} × ${e} = ${b * e}.`
    }
  } else if (topic === 'percentages') {
    if (d === 1) {
      const pct = [10, 20, 25, 50][Math.floor(r() * 4)]
      const n = 20 * (2 + Math.floor(r() * 8))
      prompt = `What is ${pct}% of ${n}?`
      answer = (pct / 100) * n
      decimal = !Number.isInteger(answer)
      explanation = `${pct}% = ${pct / 100}. ${pct / 100} × ${n} = ${answer}.`
    } else if (d === 2) {
      const price = 10 * (3 + Math.floor(r() * 7))
      const pct = [10, 15, 20, 25][Math.floor(r() * 4)]
      prompt = `A jacket costs £${price}. It is reduced by ${pct}%. What is the sale price?`
      answer = price * (1 - pct / 100)
      decimal = true
      explanation = `${pct}% of £${price} is £${(price * pct) / 100}. Subtract: £${price} − £${(price * pct) / 100} = £${answer}.`
    } else {
      const original = 20 * (2 + Math.floor(r() * 8))
      const pct = [20, 25, 40][Math.floor(r() * 3)]
      const newPrice = original * (1 + pct / 100)
      prompt = `After a ${pct}% increase, a ticket costs £${newPrice}. What was the original price?`
      answer = original
      explanation = `The new price is ${100 + pct}% of the original: ${newPrice} ÷ ${(100 + pct) / 100} = £${original}.`
    }
  } else if (topic === 'statistics') {
    const nums = Array.from({ length: 5 }, () => 2 + Math.floor(r() * 15))
    if (d === 1) {
      const total = nums.reduce((a, b) => a + b, 0)
      if (total % 5 !== 0) nums[0] += (5 - (total % 5))
      const newTotal = nums.reduce((a, b) => a + b, 0)
      prompt = `Find the mean of: ${nums.join(', ')}`
      answer = newTotal / 5
      decimal = !Number.isInteger(answer)
      explanation = `Add the numbers (${newTotal}) and divide by 5: ${newTotal} ÷ 5 = ${answer}.`
    } else if (d === 2) {
      const sorted = [...nums].sort((a, b) => a - b)
      prompt = `Find the median of: ${nums.join(', ')}`
      answer = sorted[2]
      explanation = `Order the numbers: ${sorted.join(', ')}. The middle value is ${sorted[2]}.`
    } else {
      prompt = `A bag has 3 red and 7 blue counters. What is the probability of picking red? Give a fraction like a/b.`
      answer = '3/10'
      explanation = 'There are 3 red counters out of 10 total, so the probability is 3/10.'
    }
  } else if (topic === 'calculus') {
    if (d === 1) {
      const a = 2 + Math.floor(r() * 4)
      const n = 2 + Math.floor(r() * 3)
      prompt = `Differentiate y = ${a}x^${n}.`
      answer = `${a * n}x^${n - 1}`
      explanation = `Bring down the power and reduce it by 1: ${a} × ${n}x^${n - 1} = ${a * n}x^${n - 1}.`
    } else if (d === 2) {
      const a = 2 + Math.floor(r() * 4)
      const n = 2 + Math.floor(r() * 2)
      prompt = `Integrate ∫ ${a * n}x^${n - 1} dx (ignore + c).`
      answer = `${a}x^${n}`
      explanation = `Increase the power by 1 and divide by the new power: ${a * n} ÷ ${n} = ${a}, giving ${a}x^${n}.`
    } else {
      const a = 2 + Math.floor(r() * 3)
      prompt = `Differentiate y = (${a}x + 1)^2.`
      answer = `${2 * a}(${a}x + 1)`
      explanation = `Use the chain rule: 2(${a}x + 1) × ${a} = ${2 * a}(${a}x + 1).`
    }
  } else {
    return null
  }

  if (format === 'truefalse') {
    const falseAnswer = typeof answer === 'number' ? answer + 1 : `${answer}`.replace(/\d+/, (m) => String(Number(m) + 1))
    const useCorrect = r() > 0.5
    const shown = useCorrect ? answer : falseAnswer
    prompt = `True or false: ${prompt} The answer is ${shown}.`
    answer = useCorrect ? 'True' : 'False'
    return {
      id: `gen:${topic}:${seed}:tf`,
      subjectKey: inferSubject(topic),
      topicKey: topic,
      topicName,
      type: 'truefalse',
      difficulty: d,
      prompt,
      options: ['True', 'False'],
      answer,
      explanation,
    }
  }

  if (format === 'short' || format === 'math' || typeof answer === 'string') {
    return {
      id: `gen:${topic}:${seed}:${format}`,
      subjectKey: inferSubject(topic),
      topicKey: topic,
      topicName,
      type: format === 'short' ? 'short' : format === 'math' ? 'math' : 'short',
      difficulty: d,
      prompt,
      answer: String(answer),
      explanation,
    }
  }

  const distractors = numericDistractors(Number(answer), r, decimal)
  const options = [Number(answer), ...distractors].map((n) => (decimal ? String(Math.round(n * 10) / 10) : String(n)))
  const shuffled = shuffle(options, r)
  return {
    id: `gen:${topic}:${seed}:mcq`,
    subjectKey: inferSubject(topic),
    topicKey: topic,
    topicName,
    type: 'mcq',
    difficulty: d,
    prompt,
    options: shuffled,
    answer: decimal ? String(Math.round(Number(answer) * 10) / 10) : String(answer),
    explanation,
  }
}

function inferSubject(topic: string): string {
  if (['algebra', 'geometry', 'fractions', 'percentages', 'statistics', 'calculus'].includes(topic)) return 'mathematics'
  if (['cells', 'genetics', 'ecology', 'humanbody'].includes(topic)) return 'biology'
  if (['atoms', 'bonding', 'reactions', 'moles'].includes(topic)) return 'chemistry'
  if (['motion', 'electricity', 'waves'].includes(topic)) return 'physics'
  if (['grammar', 'reading', 'writing', 'poetry', 'analysis', 'shakespeare'].includes(topic)) return 'english'
  return 'science'
}

function shuffle<T>(arr: T[], random: () => number): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function factQuestion(topic: string, topicName: string, fact: Fact, factIndex: number, seed: number, desired: Difficulty, type?: QuestionType): QuizQuestion {
  const r = mulberry32(seed)
  const allowed: QuestionType[] = ['mcq', 'truefalse']
  if (fact.short) allowed.push('short')
  const chosen = type && allowed.includes(type) ? type : allowed[Math.floor(r() * allowed.length)]

  if (chosen === 'truefalse') {
    const tf = fact.tf ?? { statement: fact.q.replace(/\?$/, '.'), answer: true }
    return {
      id: `fact:${topic}:${factIndex}:${seed}:tf`,
      subjectKey: inferSubject(topic),
      topicKey: topic,
      topicName,
      type: 'truefalse',
      difficulty: fact.d,
      prompt: `True or false: ${tf.statement}`,
      options: ['True', 'False'],
      answer: tf.answer ? 'True' : 'False',
      explanation: fact.why,
    }
  }
  if (chosen === 'short' && fact.short) {
    return {
      id: `fact:${topic}:${factIndex}:${seed}:short`,
      subjectKey: inferSubject(topic),
      topicKey: topic,
      topicName,
      type: 'short',
      difficulty: fact.d,
      prompt: fact.short.q,
      answer: fact.short.a,
      explanation: fact.why,
    }
  }
  const options = shuffle(fact.options, r)
  return {
    id: `fact:${topic}:${factIndex}:${seed}:mcq`,
    subjectKey: inferSubject(topic),
    topicKey: topic,
    topicName,
    type: 'mcq',
    difficulty: fact.d,
    prompt: fact.q,
    options,
    answer: fact.answer,
    explanation: fact.why,
  }
}

export interface BuildQuizOptions {
  seed?: number
  grade?: number
  seenIds?: string[]
}

/** Builds a quiz from verified templates. Deterministic when a seed is given. */
export function buildQuiz(config: QuizConfig, options: BuildQuizOptions = {}): QuizQuestion[] {
  const target = targetDifficulty(options.grade, config.difficulty)
  const seedBase = options.seed ?? Math.floor(Math.random() * 1_000_000)
  const topics = config.topicKeys.length ? config.topicKeys : getTopicsForSubject('mathematics').map((t) => t.key)
  const types = config.types.length ? config.types : (['mcq', 'truefalse', 'multi', 'short', 'math'] as QuestionType[])
  const seen = new Set(options.seenIds ?? [])
  const chosen: QuizQuestion[] = []
  const prompts = new Set<string>()
  const random = mulberry32(seedBase)

  const topicName = (key: string) => {
    for (const skill of Object.keys(SUBJECT_NAMES)) {
      const found = getTopicsForSubject(skill).find((t) => t.key === key)
      if (found) return found.name
    }
    return key.charAt(0).toUpperCase() + key.slice(1)
  }

  const topicPool: string[] = []
  while (topicPool.length < 40) topicPool.push(...topics)

  for (let i = 0; i < 140 && chosen.length < config.questionCount; i++) {
    const topic = topicPool[i % topicPool.length]
    const name = topicName(topic)
    const attempts: Difficulty[] = []
    const desired = Math.max(1, Math.min(3, target + (i % 5 === 0 ? -1 : i % 7 === 0 ? 1 : 0))) as Difficulty
    for (const diff of [desired, 2, 1, 3] as Difficulty[]) {
      if (!attempts.includes(diff)) attempts.push(diff)
    }

    let candidate: QuizQuestion | null = null
    const useMath = ['algebra', 'geometry', 'fractions', 'percentages', 'statistics', 'calculus'].includes(topic)
    const mathFormats = types.filter((t): t is 'mcq' | 'short' | 'math' | 'truefalse' => ['mcq', 'short', 'math', 'truefalse'].includes(t) && (t !== 'truefalse' || topic !== 'statistics'))
    const format = mathFormats[Math.floor(random() * Math.max(1, mathFormats.length))] ?? 'mcq'

    if (useMath && !(types.length === 1 && types[0] === 'multi')) {
      candidate = mathQuestion(topic, name, attempts[0], seedBase + i * 37 + 11, format)
      if (candidate && candidate.type === 'truefalse' && !types.includes('truefalse')) candidate = null
      if (candidate && !types.includes(candidate.type) && candidate.type !== 'mcq') {
        candidate = mathQuestion(topic, name, attempts[0], seedBase + i * 37 + 11, 'mcq')
      }
    }

    if (!candidate) {
      const facts = FACTS[topic] ?? FACTS.grammar
      const fact = facts[Math.floor(random() * facts.length)]
      const factIndex = facts.indexOf(fact)
      const preferredTypes = types.filter((t) => t === 'mcq' || t === 'truefalse' || t === 'short')
      candidate = factQuestion(topic, name, fact, factIndex, seedBase + i * 53 + 5, desired, preferredTypes[Math.floor(random() * preferredTypes.length)])
      if (candidate.type === 'short' && !types.includes('short')) candidate = factQuestion(topic, name, fact, factIndex, seedBase + i * 53 + 5, desired, 'mcq')
      if (candidate.type === 'truefalse' && !types.includes('truefalse')) candidate = factQuestion(topic, name, fact, factIndex, seedBase + i * 53 + 5, desired, 'mcq')
    }

    if (!candidate) continue
    if (prompts.has(candidate.prompt) && i < 100) continue

    // Multi-select is offered when explicitly requested.
    if (types.includes('multi') && chosen.length < config.questionCount && random() < 0.14) {
      const multis = MULTI[topic]
      if (multis?.length) {
        const m = multis[Math.floor(random() * multis.length)]
        candidate = {
          id: `multi:${topic}:${m.q.length}:${seedBase + i}`,
          subjectKey: inferSubject(topic),
          topicKey: topic,
          topicName: name,
          type: 'multi',
          difficulty: m.d,
          prompt: m.q,
          options: m.options,
          answer: m.answers,
          explanation: m.why,
        }
      }
    }

    if (!types.includes(candidate.type)) {
      if (candidate.type === 'multi' || candidate.type === 'short' || candidate.type === 'math') continue
      if (!types.includes('mcq')) continue
      candidate = { ...candidate, type: 'mcq', options: candidate.options ?? ['True', 'False'], answer: candidate.answer }
    }

    if (prompts.has(candidate.prompt)) continue
    prompts.add(candidate.prompt)
    chosen.push(candidate)
  }

  // Prefer questions the learner has not seen recently.
  chosen.sort((a, b) => Number(seen.has(a.id)) - Number(seen.has(b.id)))
  return chosen.slice(0, config.questionCount)
}

export function quizKey(config: QuizConfig): string {
  return `quiz:${config.subjectId}:${[...config.topicKeys].sort().join(',')}:${config.difficulty}:${config.questionCount}`
}

export const QUESTION_BANK_SIZE = Object.values(FACTS).reduce((sum, f) => sum + f.length * 3, 0) + 48
