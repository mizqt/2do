/* =========================================================
   Atelier OS — Daily Brief & Discover
   Short News · Daily Trivia · On This Day in History · News Links
   ========================================================= */

(function () {
  const S = window.AtelierStore;
  const T = window.AtelierTaste;
  const esc = S.escapeHTML;

  // Built-in offline-safe decks so the view always looks rich immediately
  const FALLBACK_TRIVIA = [
    {
      category: 'History & Art',
      difficulty: 'medium',
      question: 'Which Renaissance polymath kept thousands of pages of notebooks written backwards in mirror script?',
      correct: 'Leonardo da Vinci',
      choices: ['Leonardo da Vinci', 'Michelangelo', 'Galileo Galilei', 'Raphael']
    },
    {
      category: 'Science & Space',
      difficulty: 'easy',
      question: 'Voyager 1 carries a phonograph record with greetings, music, and sounds from Earth. What is it called?',
      correct: 'The Golden Record',
      choices: ['The Golden Record', 'The Star Disc', 'The Earth Archive', 'The Pale Blue Record']
    },
    {
      category: 'Film & Anime',
      difficulty: 'easy',
      question: 'Which Studio Ghibli film became the first hand-drawn, non-English animated feature to win the Academy Award for Best Animated Feature?',
      correct: 'Spirited Away',
      choices: ['Spirited Away', 'Princess Mononoke', 'Howl’s Moving Castle', 'My Neighbor Totoro']
    },
    {
      category: 'Music & Sound',
      difficulty: 'medium',
      question: 'What term describes using real-world environmental sounds—like rain, trains, or footsteps—as musical textures?',
      correct: 'Field recording (Musique concrète)',
      choices: ['Field recording (Musique concrète)', 'Counterpoint', 'Dodecaphony', 'Syncopation']
    },
    {
      category: 'Games & Design',
      difficulty: 'medium',
      question: 'In game design, what is a "diegetic" UI element?',
      correct: 'An interface element that exists physically inside the game world',
      choices: [
        'An interface element that exists physically inside the game world',
        'A menu that pauses time automatically',
        'A procedural map generator',
        'A hidden developer debug screen'
      ]
    },
    {
      category: 'History',
      difficulty: 'medium',
      question: 'Founded around 859 CE in Fez, Morocco by Fatima al-Fihri, which institution is recognized as the oldest continuously operating university?',
      correct: 'University of al-Qarawiyyin',
      choices: ['University of al-Qarawiyyin', 'University of Bologna', 'Nalanda Mahavihara', 'University of Oxford']
    }
  ];

  const FALLBACK_HISTORY = [
    {
      year: '1882',
      text: 'Edward H. Johnson, a colleague of Thomas Edison, displayed the first string of electrically illuminated Christmas tree lights in New York City.',
      url: 'https://en.wikipedia.org/wiki/Christmas_lights',
      label: 'Electric Lights History'
    },
    {
      year: '1938',
      text: 'A living coelacanth—a lobe-finned fish thought extinct for 66 million years—was discovered off the coast of South Africa.',
      url: 'https://en.wikipedia.org/wiki/Coelacanth',
      label: 'Coelacanth'
    },
    {
      year: '1968',
      text: 'Apollo 8 astronauts entered lunar orbit, becoming the first humans to witness the far side of the Moon and capture the iconic "Earthrise" photograph.',
      url: 'https://en.wikipedia.org/wiki/Apollo_8',
      label: 'Apollo 8'
    },
    {
      year: '1990',
      text: 'Tim Berners-Lee completed the first web browser (WorldWideWeb) and web server at CERN, laying the foundation of the modern internet.',
      url: 'https://en.wikipedia.org/wiki/WorldWideWeb',
      label: 'First Web Browser'
    }
  ];

  const NEWS_DESK_ORDER = [
    'Daily',
    'For You',
    '🏛 Politics',
    '🌐 International',
    '⚽ Sport',
    '🎬 Pop Culture',
    '🔬 Science & Tech',
    '🌍 Features',
    '🇮🇩 Indonesia'
  ];

  function newsPillClass(tag) {
    if (tag === '🌐 International') return 'pill-wealth';
    if (tag === '🏛 Politics') return 'pill-mind';
    if (tag === '⚽ Sport') return 'pill-body';
    if (tag === '🎬 Pop Culture') return 'pill-culture';
    if (tag === '🔬 Science & Tech') return 'pill-mind';
    if (tag === '🌍 Features') return 'pill-body';
    if (tag === '🇮🇩 Indonesia') return 'pill-craft';
    return 'pill-wealth';
  }

  const FALLBACK_NEWS = [
    {
      title: 'Short International News Digest (Fast & Distraction-Free)',
      summary: 'Read concise, text-first international headlines without clutter or infinite scroll.',
      source: 'NPR News',
      url: 'https://text.npr.org/',
      tag: '🌐 International'
    },
    {
      title: 'Global Politics & Policy Briefings',
      summary: 'Press Refresh to pull live headlines from BBC Politics, NPR Politics, and The Guardian Politics.',
      source: 'BBC Politics',
      url: 'https://www.bbc.com/news/politics',
      tag: '🏛 Politics'
    },
    {
      title: 'Pop Culture: Film, TV, Music, Gaming & Anime',
      summary: 'Live coverage from Variety, Pitchfork, Guardian Film & Culture, NPR Music, Eurogamer, and Anime News Network.',
      source: 'Variety',
      url: 'https://variety.com/',
      tag: '🎬 Pop Culture'
    },
    {
      title: 'Explore Today’s Top Science & Tech Briefings',
      summary: 'Pull live short headlines from BBC Science, Ars Technica, Spaceflight News, and Hacker News.',
      source: 'Spaceflight News',
      url: 'https://www.space.com/news',
      tag: '🔬 Science & Tech'
    }
  ];

  const MUSIC_RECS = [
    // --- ALBUMS ---
    { format: 'Album', title: 'Modal Soul', artist: 'Nujabes', vibe: 'Jazz-Hop · Deep Focus', note: 'Warm vinyl crackle, lush flutes, and effortless groove—ideal soundtrack for creative sprints or sunset walks.', query: 'Nujabes Modal Soul' },
    { format: 'Album', title: 'Music for Airports', artist: 'Brian Eno', vibe: 'Ambient · Reading & Flow', note: 'Pioneering generative ambient loops that turn any room into a calm creative studio.', query: 'Brian Eno Music for Airports' },
    { format: 'Album', title: 'Discovery', artist: 'Daft Punk', vibe: 'French House · High Energy', note: 'Joyful sampling mastery and infectious hooks—great for workouts or pushing past creative block.', query: 'Daft Punk Discovery' },
    { format: 'Album', title: 'In Rainbows', artist: 'Radiohead', vibe: 'Art Rock · Craft Study', note: 'Intimate, warm production with intricate rhythmic layers that reward close headphone listening.', query: 'Radiohead In Rainbows' },
    { format: 'Album', title: 'Pacific', artist: 'Haruomi Hosono, Shigeru Suzuki & Tatsuro Yamashita', vibe: 'Japanese Fusion · Sunny Mood', note: 'Breezy 1978 instrumental island grooves—instant mood lift for weekend mornings.', query: 'Haruomi Hosono Pacific album' },
    { format: 'Album', title: 'Minecraft Volume Beta', artist: 'C418', vibe: 'Electronic Ambient · Writing', note: 'Nostalgic, slowly blooming piano and synth textures that quietly fuel long focus blocks.', query: 'C418 Minecraft Volume Beta' },
    { format: 'Album', title: 'Kind of Blue', artist: 'Miles Davis', vibe: 'Modal Jazz · Night Wind-Down', note: 'Spacious, unhurried improvisation where every quiet note carries weight.', query: 'Miles Davis Kind of Blue' },
    { format: 'Album', title: 'Random Access Memories', artist: 'Daft Punk', vibe: 'Funk / Electronic · Studio Polish', note: 'A love letter to analog recording craft, live session musicians, and crisp arrangement.', query: 'Daft Punk Random Access Memories' },
    { format: 'Album', title: 'Aja', artist: 'Steely Dan', vibe: 'Jazz Rock · Sonic Perfection', note: 'Studio-engineering benchmark with razor-sharp chord progressions and legendary drum grooves.', query: 'Steely Dan Aja' },
    { format: 'Album', title: 'Spirited Away (OST)', artist: 'Joe Hisaishi', vibe: 'Orchestral · Dreamy & Cinematic', note: 'Masterclass in emotional leitmotifs—evokes wonder, stillness, and nostalgia in minutes.', query: 'Joe Hisaishi Spirited Away Soundtrack' },
    { format: 'Album', title: 'Donuts', artist: 'J Dilla', vibe: 'Instrumental Hip-Hop · Beat Craft', note: '31 brief, soulful sample-flips stitched into a continuous beat tape bursting with humanity and swing.', query: 'J Dilla Donuts album' },
    { format: 'Album', title: 'Madvillainy', artist: 'Madvillain (MF DOOM & Madlib)', vibe: 'Abstract Hip-Hop · Cult Classic', note: 'Comic-book villain rhymes over dusty crate-dug jazz loops—playful, weird, and endlessly quotable.', query: 'Madvillain Madvillainy album' },
    { format: 'Album', title: 'Currents', artist: 'Tame Impala', vibe: 'Psychedelic Pop · Late-Night Drive', note: 'Shimmering synths, crisp snare snaps, and dreamy hooks about outgrowing an old version of yourself.', query: 'Tame Impala Currents' },
    { format: 'Album', title: 'Demon Days', artist: 'Gorillaz', vibe: 'Alt / Trip-Hop · Genre Mashup', note: 'Cartoon-band worldbuilding colliding hip-hop, post-punk, gospel choirs, and moody grooves.', query: 'Gorillaz Demon Days' },
    { format: 'Album', title: 'Blonde', artist: 'Frank Ocean', vibe: 'Alt R&B · Introspective', note: 'Sparse guitars, pitch-shifted memories, and bittersweet late-night honesty.', query: 'Frank Ocean Blonde album' },
    { format: 'Album', title: 'good kid, m.A.A.d city', artist: 'Kendrick Lamar', vibe: 'Hip-Hop · Cinematic Storytelling', note: 'Structured like a short film—every skit and beat switch drives a tense coming-of-age story.', query: 'Kendrick Lamar good kid maad city' },
    { format: 'Album', title: 'Mint Jams', artist: 'Casiopea', vibe: 'Japanese Jazz-Fusion · Electric Energy', note: 'Live 1982 Tokyo virtuoso jazz-funk with joyous basslines and arcade-era sunshine.', query: 'Casiopea Mint Jams' },
    { format: 'Album', title: 'Cowboy Bebop (OST)', artist: 'Seatbelts / Yoko Kanno', vibe: 'Bebop Jazz & Blues · Anime Classic', note: 'High-octane brass, smoky noir ballads, and space-western swagger in one iconic soundtrack.', query: 'Seatbelts Cowboy Bebop OST' },
    { format: 'Album', title: 'The Universe Smiles Upon You', artist: 'Khruangbin', vibe: 'Thai-Funk Psychedelic · Chill Groove', note: 'Hypnotic reverb-drenched guitar and warm basslines inspired by 1960s Thai cassette tapes.', query: 'Khruangbin The Universe Smiles Upon You' },
    { format: 'Album', title: 'Malibu', artist: 'Anderson .Paak', vibe: 'Neo-Soul / Funk · Feel-Good', note: 'Raspy vocals, live-band percussion, and sun-soaked California warmth from front to back.', query: 'Anderson Paak Malibu album' },
    { format: 'Album', title: 'Songs in the Key of Life', artist: 'Stevie Wonder', vibe: 'Soul / Funk · Pure Genius', note: 'Bursting with horns, synth innovation, and life-affirming melodies—an essential joyful masterpiece.', query: 'Stevie Wonder Songs in the Key of Life' },
    { format: 'Album', title: 'Black Sands', artist: 'Bonobo', vibe: 'Downtempo Electronic · Cozy Flow', note: 'Organic strings, upright bass, and crisp downtempo beats tailored for sketching or rainy afternoons.', query: 'Bonobo Black Sands' },
    { format: 'Album', title: 'Music Has the Right to Children', artist: 'Boards of Canada', vibe: 'IDM / Nostalgic Synth · Dreamlike', note: 'Warped VHS-tape synths and nature-documentary warmth—hauntingly cozy background music.', query: 'Boards of Canada Music Has the Right to Children' },
    { format: 'Album', title: 'IGOR', artist: 'Tyler, The Creator', vibe: 'Neo-Soul / Synth Rap · Bold Concept', note: 'Fuzzy analog synths, abrupt emotional turns, and fearless DIY production telling a full heartbreak arc.', query: 'Tyler the Creator IGOR album' },
    { format: 'Album', title: 'Remain in Light', artist: 'Talking Heads', vibe: 'New Wave / Afrobeat · Kinetic Groove', note: 'Polyrhythmic funk layers produced with Brian Eno—weird, danceable, and decades ahead of its time.', query: 'Talking Heads Remain in Light' },
    { format: 'Album', title: 'Hollow Knight (OST)', artist: 'Christopher Larkin', vibe: 'Game OST · Melancholy & Wonder', note: 'Delicate piano and sweeping strings that make quiet exploration feel mythic.', query: 'Christopher Larkin Hollow Knight Soundtrack' },
    { format: 'Album', title: 'Hades (OST)', artist: 'Darren Korb', vibe: 'Game OST · Mediterranean Prog Rock', note: 'Bouzouki riffs colliding with heavy bass grooves—instant adrenaline for boss fights or sprints.', query: 'Darren Korb Hades Soundtrack' },
    { format: 'Album', title: 'Selected Ambient Works 85–92', artist: 'Aphex Twin', vibe: 'Ambient Techno · Hypnotic', note: 'Lush, alien, strangely comforting electronic sketches recorded on homemade gear.', query: 'Aphex Twin Selected Ambient Works 85-92' },
    { format: 'Album', title: 'Rumours', artist: 'Fleetwood Mac', vibe: 'Classic Rock · Timeless Songcraft', note: 'Every single track is a hook—immaculate harmonies born out of behind-the-scenes studio drama.', query: 'Fleetwood Mac Rumours' },
    { format: 'Album', title: 'The Earth Is Not a Cold Dead Place', artist: 'Explosions in the Sky', vibe: 'Post-Rock · Cinematic Writing Fuel', note: 'Zero lyrics, huge swelling guitars—feels like the closing montage of an unforgettable indie film.', query: 'Explosions in the Sky The Earth Is Not a Cold Dead Place' },
    { format: 'Album', title: 'For You', artist: 'Tatsuro Yamashita', vibe: 'City Pop · Golden Hour', note: 'Crisp rhythm guitar, sparkling brass, and unstoppable 1982 summer-drive energy.', query: 'Tatsuro Yamashita For You album' },
    { format: 'Album', title: 'Waltz for Debby', artist: 'Bill Evans Trio', vibe: 'Piano Jazz · Coffeehouse Rain', note: 'Recorded live at the Village Vanguard—glasses clinking softly behind luminous piano chords.', query: 'Bill Evans Waltz for Debby' },
    { format: 'Album', title: 'Head Hunters', artist: 'Herbie Hancock', vibe: 'Jazz-Funk · Infectious Synth Groove', note: 'Rubbery basslines and playful clavinet riffs that bridge classic jazz and hip-hop sampling.', query: 'Herbie Hancock Head Hunters' },
    { format: 'Album', title: 'Is This It', artist: 'The Strokes', vibe: 'Indie Garage Rock · Effortless Cool', note: 'Tight interlocking guitars and zero wasted seconds—36 minutes of pure New York momentum.', query: 'The Strokes Is This It' },
    { format: 'Album', title: 'AM', artist: 'Arctic Monkeys', vibe: 'Indie Rock · Midnight Swagger', note: 'Heavy hip-hop-inspired drums, slick guitar riffs, and late-night storytelling.', query: 'Arctic Monkeys AM album' },
    { format: 'Album', title: 'Bloom', artist: 'Beach House', vibe: 'Dream Pop · Starlit Drift', note: 'Velvety organ swells and shimmering slide guitar—like floating over a quiet night city.', query: 'Beach House Bloom album' },
    { format: 'Album', title: 'Love Deluxe', artist: 'Sade', vibe: 'Smooth Soul / Jazz · Velvet Calm', note: 'Unmatched restraint, smoky vocals, and timeless slow-burn production for unwinding.', query: 'Sade Love Deluxe' },
    { format: 'Album', title: 'What’s Going On', artist: 'Marvin Gaye', vibe: 'Soul · Seamless Concept Album', note: 'Songs melt directly into one another with lush strings, congas, and urgent empathy.', query: 'Marvin Gaye Whats Going On' },
    { format: 'Album', title: 'A Son of the Sun', artist: 'Uyama Hiroto', vibe: 'Japanese Jazz-Hop · Warm Saxophone', note: 'Nujabes’ closest collaborator crafting soaring sax melodies over crisp hip-hop percussion.', query: 'Uyama Hiroto A Son of the Sun' },
    { format: 'Album', title: 'Cross (†)', artist: 'Justice', vibe: 'Electro / French Touch · Gym & Adrenaline', note: 'Crunchy distorted disco-house riffs that hit like a stadium anthem.', query: 'Justice Cross album' },
    { format: 'Album', title: 'Sinestesia', artist: 'Efek Rumah Kaca', vibe: 'Indonesian Indie Rock · Poetic & Bold', note: 'Color-coded Indonesian alt-rock epic blending lush arrangements with sharp social storytelling.', query: 'Efek Rumah Kaca Sinestesia' },
    { format: 'Album', title: 'Centralismo', artist: 'Sore', vibe: 'Indonesian Baroque Pop · Retro Cinema', note: 'Nostalgic Jakarta vintage pop-jazz with warm horns and film-score elegance.', query: 'Sore Centralismo album' },
    { format: 'Album', title: 'Menari Dengan Bayangan', artist: 'Hindia', vibe: 'Indonesian Alt-Pop · Honest & Raw', note: 'Candid modern Jakarta stories wrapped in catchy synths and indie-rock catharsis.', query: 'Hindia Menari Dengan Bayangan' },
    { format: 'Album', title: 'What Do You Really Know?', artist: 'Reality Club', vibe: 'Indonesian Indie Rock · Cinematic Hooks', note: 'Playful, theatrical indie rock from Jakarta full of sharp guitar riffs and late-night charm.', query: 'Reality Club What Do You Really Know' },

    // --- SINGLES / TRACKS ---
    { format: 'Single', title: 'Feather', artist: 'Nujabes (feat. Cise Starr & Akin)', vibe: 'Jazz-Hop · Timeless 3-Min Uplift', note: 'Weightless piano loop and poetic verses—an instant mood reset whenever your head feels cluttered.', query: 'Nujabes Feather' },
    { format: 'Single', title: 'Something About Us', artist: 'Daft Punk', vibe: 'French Touch · Midnight Slow-Burn', note: 'Minimalist bassline, warm vocoder, and aching restraint—one of the most romantic electronic tracks ever cut.', query: 'Daft Punk Something About Us' },
    { format: 'Single', title: 'Redbone', artist: 'Childish Gambino', vibe: 'Psychedelic Funk · Late-Night Groove', note: 'Swirling falsetto and elastic funk bass recorded with zero pitch-correction tricks—pure analog hypnosis.', query: 'Childish Gambino Redbone' },
    { format: 'Single', title: 'Nights', artist: 'Frank Ocean', vibe: 'Alt R&B · Iconic Beat Switch', note: 'Splits clean down the exact midpoint—shifting from restless daytime hustle into dreamy 3 a.m. calm.', query: 'Frank Ocean Nights' },
    { format: 'Single', title: 'Plastic Love', artist: 'Mariya Takeuchi', vibe: 'Japanese City Pop · 1984 Icon', note: 'Produced by Tatsuro Yamashita—crisp bass slaps, neon Tokyo strings, and an unforgettable bittersweet chorus.', query: 'Mariya Takeuchi Plastic Love' },
    { format: 'Single', title: 'Stay With Me (Mayonaka no Door)', artist: 'Miki Matsubara', vibe: 'City Pop · Neon Nostalgia', note: 'Recorded when she was just 19—sparkling electric piano and city-lights nostalgia in four pure minutes.', query: 'Miki Matsubara Stay With Me' },
    { format: 'Single', title: 'Midnight Pretenders', artist: 'Tomoko Aran', vibe: 'Japanese Synth-Funk · Night Drive', note: 'Velvet 1983 synth pads and silky guitars—later sampled by The Weeknd, still unbeatable in the original.', query: 'Tomoko Aran Midnight Pretenders' },
    { format: 'Single', title: 'Let It Happen', artist: 'Tame Impala', vibe: 'Psychedelic Electronic · 7-Min Journey', note: 'Turns a deliberate CD-skipping loop into a euphoric wall-of-sound release—made for headphones.', query: 'Tame Impala Let It Happen' },
    { format: 'Single', title: 'Feel Good Inc.', artist: 'Gorillaz', vibe: 'Alt Hip-Hop · Infectious Bassline', note: 'Gritty bass riff crashing straight into an acoustic windmill chorus—genre-blending pop genius.', query: 'Gorillaz Feel Good Inc' },
    { format: 'Single', title: 'Weird Fishes / Arpeggi', artist: 'Radiohead', vibe: 'Art Rock · Interlocking Guitars', note: 'Three interwoven guitar arpeggios and relentless motorik drums building into a breathtaking quiet drop.', query: 'Radiohead Weird Fishes Arpeggi' },
    { format: 'Single', title: 'Dreams', artist: 'Fleetwood Mac', vibe: 'Soft Rock · Effortless Groove', note: 'Built on basically two alternating chords and the smoothest drum-and-bass pocket in rock history.', query: 'Fleetwood Mac Dreams' },
    { format: 'Single', title: 'September', artist: 'Earth, Wind & Fire', vibe: 'Disco-Funk · Instant Dopamine', note: 'Explosive horns and joyful call-and-response—scientifically impossible to hear without tapping your foot.', query: 'Earth Wind and Fire September' },
    { format: 'Single', title: 'Sir Duke', artist: 'Stevie Wonder', vibe: 'Soul / Brass · Pure Sunshine', note: 'A joyous tribute to jazz legends featuring one of the most exhilarating horn unisons ever recorded.', query: 'Stevie Wonder Sir Duke' },
    { format: 'Single', title: 'Time Moves Slow', artist: 'BADBADNOTGOOD (feat. Samuel T. Herring)', vibe: 'Jazz-Soul · Rainy-Window Classic', note: 'Slow-swaying organ, brushed snares, and raw crooning for moody evenings and quiet reflection.', query: 'BADBADNOTGOOD Time Moves Slow' },
    { format: 'Single', title: 'Maria También', artist: 'Khruangbin', vibe: 'Psychedelic Funk · Driving Guitar', note: 'Middle-Eastern-tinged guitar melodies locking onto a tight pocket groove—effortless cool.', query: 'Khruangbin Maria Tambien' },
    { format: 'Single', title: 'Resonance', artist: 'HOME', vibe: 'Synthwave · Retro Warmth', note: 'Sun-faded analog synth chords that feel like watching 1980s twilight through a CRT screen.', query: 'HOME Resonance synthwave' },
    { format: 'Single', title: 'Rapp Snitch Knishes', artist: 'MF DOOM (feat. Mr. Fantastik)', vibe: 'Hip-Hop · Iconic Guitar Sample', note: 'A slick David Matthews guitar riff flipped into hip-hop’s sharpest, funniest cautionary tale.', query: 'MF DOOM Rapp Snitch Knishes' },
    { format: 'Single', title: '93 ’Til Infinity', artist: 'Souls of Mischief', vibe: 'Golden-Era Hip-Hop · Breezy Classic', note: 'Floating Billy Cobham electric piano sample and laid-back Oakland flows that never age a day.', query: 'Souls of Mischief 93 Til Infinity' },
    { format: 'Single', title: 'N.Y. State of Mind', artist: 'Nas', vibe: 'East Coast Hip-Hop · Cinematic Piano', note: 'DJ Premier’s ominous piano loop paired with one of the sharpest vivid-imagery opening verses ever written.', query: 'Nas NY State of Mind' },
    { format: 'Single', title: 'Tank!', artist: 'Seatbelts', vibe: 'Big-Band Bebop · Instant Adrenaline', note: '“3, 2, 1, let’s jam!”—upright bass, fiery bongos, and blistering alto sax fireworks.', query: 'Seatbelts Tank Cowboy Bebop' },
    { format: 'Single', title: 'One Summer’s Day', artist: 'Joe Hisaishi', vibe: 'Solo Piano · Instant Calm', note: 'Opens Spirited Away with a handful of luminous, unexpected jazz-tinted chords that melt stress immediately.', query: 'Joe Hisaishi One Summers Day' },
    { format: 'Single', title: 'Aruarian Dance', artist: 'Nujabes', vibe: 'Lo-Fi Jazz-Hop · Rainy Study Loop', note: 'Acoustic Brazilian guitar sample over warm dusty drums—arguably the DNA of modern lo-fi study beats.', query: 'Nujabes Aruarian Dance' },
    { format: 'Single', title: 'Space Song', artist: 'Beach House', vibe: 'Dream Pop · Floating Late-Night', note: 'Sighing slide guitar and hypnotic drum machine built for staring out bus windows at night.', query: 'Beach House Space Song' },
    { format: 'Single', title: 'Do I Wanna Know?', artist: 'Arctic Monkeys', vibe: 'Indie Rock · Heavy Riff', note: 'Stomping bass drum and an unmistakable slinky guitar hook—pure midnight confidence.', query: 'Arctic Monkeys Do I Wanna Know' },
    { format: 'Single', title: 'Reptilia', artist: 'The Strokes', vibe: 'Garage Rock · Pure Momentum', note: 'Staccato bassline exploding into dual-guitar fireworks—zero filler, maximum energy.', query: 'The Strokes Reptilia' },
    { format: 'Single', title: 'Everlong', artist: 'Foo Fighters', vibe: 'Alt Rock · Cathartic Energy', note: 'Driving drop-D strumming and whispered bridge rising into one of rock’s most electric choruses.', query: 'Foo Fighters Everlong' },
    { format: 'Single', title: 'Everything In Its Right Place', artist: 'Radiohead', vibe: 'Electronic Art Rock · Hypnotic', note: 'Warm Prophet-5 electric keyboard chords in 10/4 time—instant creative tunnel vision.', query: 'Radiohead Everything In Its Right Place' },
    { format: 'Single', title: 'Windowlicker', artist: 'Aphex Twin', vibe: 'IDM / Electronic · Wild Sound Design', note: 'Playful vocal chops mutating into lush synth chords and jaw-dropping drum programming.', query: 'Aphex Twin Windowlicker' },
    { format: 'Single', title: 'Runaway', artist: 'Kanye West (feat. Pusha T)', vibe: 'Art Rap · Iconic Single-Note Piano', note: 'Starts with one lonely high E note on piano and swells into a dramatic orchestral confession.', query: 'Kanye West Runaway' },
    { format: 'Single', title: 'Electric Feel', artist: 'MGMT', vibe: 'Indie Synth-Pop · Odd-Meter Groove', note: 'A sneaky 6/4 groove disguised as an effortless psychedelic dancefloor anthem.', query: 'MGMT Electric Feel' },
    { format: 'Single', title: 'Dan...', artist: 'Sheila on 7', vibe: 'Indonesian Pop-Rock · Timeless Classic', note: 'Crisp acoustic strums and an unforgettable sing-along chorus woven into Indonesian nostalgia.', query: 'Sheila on 7 Dan' },
    { format: 'Single', title: 'Kangen', artist: 'Dewa 19', vibe: 'Indonesian Classic Rock · Iconic Chorus', note: '1992 Indonesian rock staple with lush keys and one of the most recognizable melodies in the archipelago.', query: 'Dewa 19 Kangen' },
    { format: 'Single', title: 'Desember', artist: 'Efek Rumah Kaca', vibe: 'Indonesian Indie · Rainy-Day Classic', note: 'Melancholic minor-key shimmer that captures the exact mood of tropical afternoon rain.', query: 'Efek Rumah Kaca Desember' },
    { format: 'Single', title: 'Evaluasi', artist: 'Hindia', vibe: 'Indonesian Alt-Pop · Night Reflection', note: 'Driving synths and gentle reassurance after a heavy day—quietly motivating without sounding cheesy.', query: 'Hindia Evaluasi' },
    { format: 'Single', title: 'Alexandra', artist: 'Reality Club', vibe: 'Indonesian Indie Rock · Sharp & Catchy', note: 'Jangly guitars, dramatic storytelling, and an irresistible chorus straight out of Jakarta’s indie scene.', query: 'Reality Club Alexandra' },
    { format: 'Single', title: 'Kisah Romantis', artist: 'Glenn Fredly', vibe: 'Indonesian Soul-Pop · Warm Groove', note: 'Silky horns, infectious upbeat bounce, and joyful vocal warmth from start to finish.', query: 'Glenn Fredly Kisah Romantis' }
  ];

  const MOVIE_RECS = [
    // --- MOVIES ---
    { format: 'Movie', title: 'The Secret Life of Walter Mitty', year: '2013', genre: 'Adventure · Drama', director: 'Ben Stiller', note: 'Gorgeous photography and an uplifting reminder to step outside, chase curiosity, and live your own story.', imdbQuery: 'The Secret Life of Walter Mitty 2013' },
    { format: 'Movie', title: 'Arrival', year: '2016', genre: 'Sci-Fi · Mind-Bender', director: 'Denis Villeneuve', note: 'Quiet, atmospheric storytelling paired with unforgettable sound design and a moving twist on time and language.', imdbQuery: 'Arrival 2016 Denis Villeneuve' },
    { format: 'Movie', title: 'Spider-Man: Into the Spider-Verse', year: '2018', genre: 'Animation · Visual Craft', director: 'Persichetti, Ramsey, Rothman', note: 'Every frame looks like a hand-crafted comic illustration; revolutionary pacing, color, and soundtrack synergy.', imdbQuery: 'Spider-Man Into the Spider-Verse 2018' },
    { format: 'Movie', title: 'Perfect Days', year: '2023', genre: 'Slice of Life · Contemplative', director: 'Wim Wenders', note: 'A meditative portrait of finding beauty in daily rituals, cassette tapes, paperbacks, and sunlight through trees.', imdbQuery: 'Perfect Days 2023 Wim Wenders' },
    { format: 'Movie', title: 'Blade Runner 2049', year: '2017', genre: 'Neo-Noir Sci-Fi', director: 'Denis Villeneuve', note: 'Roger Deakins’ masterclass in light, fog, and silhouette—pure visual reference gold for photographers and artists.', imdbQuery: 'Blade Runner 2049' },
    { format: 'Movie', title: 'Whiplash', year: '2014', genre: 'Music · Psychological Drama', director: 'Damien Chazelle', note: 'Razor-sharp editing and kinetic jazz energy exploring obsession, craft, and discipline.', imdbQuery: 'Whiplash 2014' },
    { format: 'Movie', title: 'Your Name (Kimi no Na wa)', year: '2016', genre: 'Anime · Romance / Fantasy', director: 'Makoto Shinkai', note: 'Breathtaking sky palettes, golden-hour lighting, and an emotionally soaring RADWIMPS score.', imdbQuery: 'Your Name 2016 Makoto Shinkai' },
    { format: 'Movie', title: 'The Grand Budapest Hotel', year: '2014', genre: 'Comedy · Visual Storytelling', director: 'Wes Anderson', note: 'Symmetrical framing, pastel color theory, and playful nested storytelling executed like clockwork.', imdbQuery: 'The Grand Budapest Hotel 2014' },
    { format: 'Movie', title: 'Kiki’s Delivery Service', year: '1989', genre: 'Anime · Cozy Coming-of-Age', director: 'Hayao Miyazaki', note: 'Surprisingly wise story about creative burnout, independence, and rediscovering your spark by taking a break.', imdbQuery: 'Kikis Delivery Service 1989' },
    { format: 'Movie', title: 'Soul', year: '2020', genre: 'Animation · Jazz & Philosophy', director: 'Pete Docter', note: 'Explores the difference between chasing one huge goal and actually savoring the spark of everyday living.', imdbQuery: 'Soul 2020 Pixar' },
    { format: 'Movie', title: 'Moneyball', year: '2011', genre: 'Sports · Stats & Underdog Drama', director: 'Bennett Miller', note: 'Aaron Sorkin dialogue meets real-life sports analytics—turning spreadsheets and overlooked players into high-stakes cinema.', imdbQuery: 'Moneyball 2011' },
    { format: 'Movie', title: 'Rush', year: '2013', genre: 'Sports · F1 Rivalry Biopic', director: 'Ron Howard', note: 'Visceral 1970s Formula 1 sound design and an electric clash of personalities between James Hunt and Niki Lauda.', imdbQuery: 'Rush 2013 Ron Howard' },
    { format: 'Movie', title: 'Free Solo', year: '2018', genre: 'Sports Documentary · Climbing', director: 'Chai Vasarhelyi & Jimmy Chin', note: 'Palms-sweating cinematography following Alex Honnold’s rope-free climb up El Capitan—pure focus and human psychology.', imdbQuery: 'Free Solo 2018' },
    { format: 'Movie', title: 'Parasite', year: '2019', genre: 'Thriller · Dark Comedy', director: 'Bong Joon-ho', note: 'Precision architectural framing and razor-sharp tonal shifts from hilarious caper to jaw-dropping thriller.', imdbQuery: 'Parasite 2019 Bong Joon-ho' },
    { format: 'Movie', title: 'Everything Everywhere All at Once', year: '2022', genre: 'Sci-Fi · Action / Heart', director: 'Daniel Kwan & Daniel Scheinert', note: 'Maximalist multiverse madness that somehow sticks one of the warmest, most grounded family endings in recent cinema.', imdbQuery: 'Everything Everywhere All at Once 2022' },
    { format: 'Movie', title: 'Knives Out', year: '2019', genre: 'Whodunit Mystery · Comedy', director: 'Rian Johnson', note: 'Cozy autumn sweaters, a sprawling mansion, and a twisty modern detective puzzle that keeps flipping the board.', imdbQuery: 'Knives Out 2019' },
    { format: 'Movie', title: 'The Prestige', year: '2006', genre: 'Mystery · Period Thriller', director: 'Christopher Nolan', note: 'Two rival Victorian magicians locked in an escalating duel of obsession—built like a magic trick you want to rewatch immediately.', imdbQuery: 'The Prestige 2006' },
    { format: 'Movie', title: 'Memories of Murder', year: '2003', genre: 'Crime · Detective Drama', director: 'Bong Joon-ho', note: 'Rain-soaked 1980s Korean countryside, darkly funny small-town detectives, and an unforgettable slow-burn mystery.', imdbQuery: 'Memories of Murder 2003' },
    { format: 'Movie', title: 'Mad Max: Fury Road', year: '2015', genre: 'Action · Visual Worldbuilding', director: 'George Miller', note: 'A two-hour practical-effects symphony that tells an entire post-apocalyptic lore with barely any exposition.', imdbQuery: 'Mad Max Fury Road 2015' },
    { format: 'Movie', title: 'Baby Driver', year: '2017', genre: 'Heist Action · Music-Synced', director: 'Edgar Wright', note: 'Every car chase, gunshot, and footstep is choreographed to the beat of the soundtrack.', imdbQuery: 'Baby Driver 2017' },
    { format: 'Movie', title: 'Senna', year: '2010', genre: 'Sports Documentary · F1 Legend', director: 'Asif Kapadia', note: 'Assembled purely from archival race footage—plays like a gripping thriller about brilliance, rivalry, and courage.', imdbQuery: 'Senna 2010 documentary' },
    { format: 'Movie', title: 'The Raid: Redemption', year: '2011', genre: 'Action · Martial Arts Classic', director: 'Gareth Evans', note: 'Relentless Indonesian Pencak Silat choreography inside a single locked Jakarta apartment block—zero wasted motion.', imdbQuery: 'The Raid Redemption 2011' },

    // --- TV SERIES & MINI-SERIES ---
    { format: 'Series', title: 'Severance', year: '2022–', seasons: '2 Seasons', genre: 'Sci-Fi · Psychological Mystery', director: 'Dan Erickson & Ben Stiller', note: 'Office workers surgically split their work and personal memories—eerie minimalist design and one of TV’s sharpest mystery boxes.', imdbQuery: 'Severance TV series 2022' },
    { format: 'Series', title: 'Andor', year: '2022–2025', seasons: '2 Seasons', genre: 'Sci-Fi · Political Spy Thriller', director: 'Tony Gilroy', note: 'Grounded, tense heist-and-rebellion writing with tactile sets and zero fluff—you don’t even need Star Wars homework.', imdbQuery: 'Andor TV series 2022' },
    { format: 'Series', title: 'Chernobyl', year: '2019', seasons: '5-Ep Mini-Series', genre: 'History · Tense Drama', director: 'Craig Mazin', note: 'Five gripping hours dissecting how a catastrophe happened—and the scientists and ordinary people who risked everything to stop it.', imdbQuery: 'Chernobyl HBO 2019' },
    { format: 'Series', title: 'Shōgun', year: '2024–', seasons: '10 Eps · S1', genre: 'Historical · Political Epic', director: 'Rachel Kondo & Justin Marks', note: '1600s feudal Japan chess matches—sumptuous cinematography, ruthless diplomacy, and towering performances.', imdbQuery: 'Shogun TV series 2024' },
    { format: 'Series', title: 'Arcane', year: '2021–2024', seasons: '2 Seasons', genre: 'Animated · Steampunk Fantasy', director: 'Christian Linke & Alex Yee', note: 'Every frame looks hand-painted in oil and charcoal—ferocious action, tragic sibling rivalry, and stellar worldbuilding.', imdbQuery: 'Arcane TV series 2021' },
    { format: 'Series', title: 'Dark', year: '2017–2020', seasons: '3 Seasons · Complete', genre: 'Sci-Fi · Time-Loop Mystery', director: 'Baran bo Odar & Jantje Friese', note: 'A German puzzle-box masterpiece plotted down to the last clue—rewarding if you love untangling wild timelines.', imdbQuery: 'Dark Netflix series 2017' },
    { format: 'Series', title: 'The Bear', year: '2022–', seasons: '3+ Seasons', genre: 'Food & Craft · High-Wire Drama', director: 'Christopher Storer', note: 'Breathless kitchen choreography, culinary obsession, and found-family tenderness in a chaotic Chicago sandwich shop.', imdbQuery: 'The Bear TV series 2022' },
    { format: 'Series', title: 'Ted Lasso', year: '2020–2023', seasons: '3 Seasons · Complete', genre: 'Sports · Feel-Good Comedy', director: 'Jason Sudeikis & Bill Lawrence', note: 'An optimistic American coach takes over an English football club—surprisingly sharp about teamwork, pressure, and kindness.', imdbQuery: 'Ted Lasso TV series' },
    { format: 'Series', title: 'True Detective (Season 1)', year: '2014', seasons: '8-Ep Anthology', genre: 'Noir Mystery · Southern Gothic', director: 'Nic Pizzolatto & Cary Fukunaga', note: 'Two haunted detectives chasing a decades-long Louisiana mystery—iconic dialogue, eerie atmosphere, and legendary tracking shots.', imdbQuery: 'True Detective Season 1' },
    { format: 'Series', title: 'Better Call Saul', year: '2015–2022', seasons: '6 Seasons · Complete', genre: 'Character Drama · Legal Crime', director: 'Vince Gilligan & Peter Gould', note: 'Masterclass in slow-burn visual storytelling, clever con-artist schemes, and deeply human character evolution.', imdbQuery: 'Better Call Saul TV series' },
    { format: 'Series', title: 'Mr. Robot', year: '2015–2019', seasons: '4 Seasons · Complete', genre: 'Cyber Thriller · Psychological', director: 'Sam Esmail', note: 'Authentic hacking details, bold off-center cinematography, and mind-bending plot twists that stick the landing.', imdbQuery: 'Mr Robot TV series' },
    { format: 'Series', title: 'The Queen’s Gambit', year: '2020', seasons: '7-Ep Mini-Series', genre: 'Drama · Chess & Rivalry', director: 'Scott Frank', note: 'Turns silent 1960s chess matches into edge-of-your-seat sports thrillers with gorgeous retro styling.', imdbQuery: 'The Queens Gambit 2020' },
    { format: 'Series', title: 'Silo', year: '2023–', seasons: '2 Seasons', genre: 'Dystopian · Underground Mystery', director: 'Graham Yost', note: 'Ten thousand people live inside a giant underground bunker where asking about the outside is forbidden—pure mystery-hook fuel.', imdbQuery: 'Silo TV series 2023' },
    { format: 'Series', title: 'Slow Horses', year: '2022–', seasons: '4+ Seasons', genre: 'Spy Thriller · British Dark Comedy', director: 'Will Smith', note: 'Gary Oldman leads a squad of disgraced MI5 misfits who keep stumbling into real conspiracies—snappy 6-episode seasons.', imdbQuery: 'Slow Horses TV series' },
    { format: 'Series', title: 'Succession', year: '2018–2023', seasons: '4 Seasons · Complete', genre: 'Dark Comedy · Power Drama', director: 'Jesse Armstrong', note: 'Razor-fast dialogue, handheld camera tension, and an unforgettable orchestral score chronicling a chaotic media empire.', imdbQuery: 'Succession HBO series' },
    { format: 'Series', title: 'The Last Dance', year: '2020', seasons: '10-Ep Docuseries', genre: 'Sports Docuseries · NBA History', director: 'Jason Hehir', note: 'Behind-the-scenes archive gold of Michael Jordan and the 1997–98 Chicago Bulls—electric rivalries, tactics, and 90s soundtrack.', imdbQuery: 'The Last Dance 2020' },
    { format: 'Series', title: 'Welcome to Wrexham', year: '2022–', seasons: '3+ Seasons', genre: 'Sports Docuseries · Underdog Football', director: 'Rob McElhenney & Ryan Reynolds', note: 'Real-life Football Manager come to life—reviving a historic Welsh working-class club from the fifth tier.', imdbQuery: 'Welcome to Wrexham' },
    { format: 'Series', title: 'Formula 1: Drive to Survive', year: '2019–', seasons: '6+ Seasons', genre: 'Sports Docuseries · Motorsport', director: 'Box to Box Films', note: 'Paddock politics, pit-wall strategy gambles, and underdog midfield battles that hook even brand-new F1 viewers.', imdbQuery: 'Formula 1 Drive to Survive' },
    { format: 'Series', title: 'Frieren: Beyond Journey’s End', year: '2023–', seasons: '28 Eps · S1', genre: 'Anime Series · Cozy Fantasy', director: 'Keiichiro Saito', note: 'Starts right AFTER the heroes defeat the Demon King—quiet, funny, deeply moving reflections on memory, friendship, and magic.', imdbQuery: 'Frieren Beyond Journeys End anime' },
    { format: 'Series', title: 'Haikyu!!', year: '2014–2020', seasons: '4 Seasons', genre: 'Anime Series · Sports Tactics', director: 'Susumu Mitsunaka', note: 'Pure adrenaline underdog volleyball where every single match feels like a tactical chess duel with heart.', imdbQuery: 'Haikyuu anime series' },
    { format: 'Series', title: 'Cowboy Bebop', year: '1998', seasons: '26 Eps · Complete', genre: 'Anime Series · Sci-Fi Noir', director: 'Shinichirō Watanabe', note: 'Bounty hunters drifting across the solar system to a jazz soundtrack—stylish episodic stories with a legendary finale.', imdbQuery: 'Cowboy Bebop 1998 anime' },
    { format: 'Series', title: 'Vinland Saga', year: '2019–2023', seasons: '2 Seasons', genre: 'Anime Series · Viking Historical', director: 'Shūhei Yabuta', note: 'Starts as a ferocious 11th-century revenge epic and evolves into one of the most moving redemption arcs in storytelling.', imdbQuery: 'Vinland Saga anime' },
    { format: 'Series', title: 'Blue Eye Samurai', year: '2023–', seasons: '8 Eps · S1', genre: 'Animated Series · Historical Action', director: 'Amber Noizumi & Michael Green', note: 'Edo-period Japan brought to life with ferocious sword choreography, rich craft details, and cinematic framing.', imdbQuery: 'Blue Eye Samurai 2023' },
    { format: 'Series', title: 'Gadis Kretek (Cigarette Girl)', year: '2023', seasons: '5-Ep Mini-Series', genre: 'Indonesian Historical Drama · Romance', director: 'Kamila Andini & Ifa Isfansyah', note: 'Lush 1960s Java cinematography weaving clove-spice craft, lost love, and Indonesian history across two timelines.', imdbQuery: 'Gadis Kretek Cigarette Girl 2023' }
  ];

  const FUN_FACTS = [
    'Octopuses have three hearts, nine brains (one central and one in each arm), and blue copper-based blood.',
    'Honey never spoils—archaeologists have found 3,000-year-old pots of honey in ancient Egyptian tombs that were still edible.',
    'The smell of rain hitting dry soil has a name: petrichor, caused mainly by a compound called geosmin that humans can detect at 5 parts per trillion.',
    'On Venus, a single day (one full rotation on its axis) is longer than a full Venusian year (one orbit around the Sun).',
    'Oxford University is older than the Aztec Empire—teaching began at Oxford around 1096, while Tenochtitlan was founded in 1325.',
    'Sea otters hold hands while sleeping on their backs in the water so they don’t drift apart.',
    'Bananas are botanically classified as berries, while strawberries are not.',
    'Sound travels about four times faster in water than in air, allowing whale songs to carry across entire ocean basins.',
    'The shortest war in recorded history lasted only 38 to 45 minutes (the Anglo-Zanzibar War of 1896).',
    'Cleopatra lived closer in time to the invention of the iPhone and the Moon landing than to the building of the Great Pyramid of Giza.',
    'Sharks have existed longer than trees—fossil records place early sharks over 400 million years ago, while the earliest trees appeared around 350 million years ago.',
    'A day on Earth is slowly getting longer by about 1.7 milliseconds every century due to the Moon’s tidal friction.'
  ];

  const WRITING_PROMPT_CATS = [
    { id: 'daily_journal',    label: '📓 Daily Journal' },
    { id: 'abstract_journal', label: '🌀 Abstract Journal' },
    { id: 'random_genre',     label: '🎲 Random Genre Story' },
    { id: 'surreal_fiction',  label: '✨ Surreal Fiction' },
    { id: 'indonesia',        label: '🇮🇩 Indonesia' },
    { id: 'custom',           label: '✏️ Own Prompt' }
  ];

  const WRITING_PROMPTS = [
    // 1. Daily Journal Prompts (grounded, human, zero cringe)
    { cat: 'daily_journal', tag: 'Daily Journal', prompt: 'What was one small moment today—a sound, meal, conversation, or tiny pause—that actually felt good?' },
    { cat: 'daily_journal', tag: 'Daily Journal', prompt: 'What has been taking up the most rent in your head today, and what would it feel like to set it down for an hour?' },
    { cat: 'daily_journal', tag: 'Daily Journal', prompt: 'Describe your energy today honestly—what drained it, and what gave you even a tiny spark back?' },
    { cat: 'daily_journal', tag: 'Daily Journal', prompt: 'What is one thing you noticed today (a person, a corner of the street, a detail in a game/movie/match) that most people probably walked right past?' },
    { cat: 'daily_journal', tag: 'Daily Journal', prompt: 'If today had a 3-word chapter title in your life story, what would it be—and why?' },
    { cat: 'daily_journal', tag: 'Daily Journal', prompt: 'What’s one small, zero-pressure thing you’re looking forward to tomorrow or this weekend?' },
    { cat: 'daily_journal', tag: 'Daily Journal', prompt: 'Write a quick messy brain-dump of everything floating in your head right now—no grammar rules, no filter.' },
    // 2. Abstract Journal Prompts (surreal / metaphorical self-reflection!)
    { cat: 'abstract_journal', tag: 'Abstract Journal', prompt: 'If your mood today were a strange weather forecast for an imaginary coastal town, what would the sky, wind, and tide look like?' },
    { cat: 'abstract_journal', tag: 'Abstract Journal', prompt: 'Imagine your mind today as a dusty museum wing. What three weird objects are currently sitting inside the glass display cases?' },
    { cat: 'abstract_journal', tag: 'Abstract Journal', prompt: 'If this week were a secret 3-track cassette tape you found in a thrift shop, what are the song titles and what do they sound like?' },
    { cat: 'abstract_journal', tag: 'Abstract Journal', prompt: 'Write a 4-sentence postcard to the version of you from one year ago—without naming any literal events, only describing colors, textures, and strange metaphors.' },
    { cat: 'abstract_journal', tag: 'Abstract Journal', prompt: 'Suppose a habit or worry you carry turned into a small mythical creature following you around town. What does it look like, and what does it want?' },
    { cat: 'abstract_journal', tag: 'Abstract Journal', prompt: 'If today had a hidden trapdoor in the floorboards, where would it lead—and would you climb down or leave it shut?' },
    { cat: 'abstract_journal', tag: 'Abstract Journal', prompt: 'Describe the exact color, temperature, and weight of the quietest thought you had today.' },
    // 3. Random Genre Story Prompts (Sci-Fi, Fantasy, Mystery, Noir, Cozy, Sports Drama, Comedy)
    { cat: 'random_genre', tag: 'Cyberpunk · Sci-Fi', prompt: 'At 3:14 AM, every vending machine in the neon district prints the same set of rooftop coordinates—and only one noodle chef recognizes the handwriting in the code.' },
    { cat: 'random_genre', tag: 'Dark Fantasy', prompt: 'You inherit an old coastal watchtower whose lantern doesn’t warn ships away from the rocks—it keeps something ancient underneath the harbor asleep.' },
    { cat: 'random_genre', tag: 'Space Opera', prompt: 'A salvage crew boards a centuries-old drifting colony ship and finds the coffee machine is still warm and a chess match was paused two minutes ago.' },
    { cat: 'random_genre', tag: 'Locked-Room Mystery', prompt: 'Six people shelter from a monsoon inside an old mountain train station. When the power returns after ten seconds of darkness, there are seven coats hanging by the door.' },
    { cat: 'random_genre', tag: 'Noir Thriller', prompt: 'Someone slips an old cassette tape into your jacket pocket on the crowded metro. The label reads: “Play this before you answer your phone.”' },
    { cat: 'random_genre', tag: 'Sports Underdog Drama', prompt: 'A tiny underdog club pulls off an impossible 90th-minute upset—until a sideline photographer zooms in on the rival coach’s notebook and notices something impossible.' },
    { cat: 'random_genre', tag: 'Cozy Slice of Life', prompt: 'Write a tiny scene set at a late-night street-food stall during sudden rain, where two strangers accidentally swap orders and end up talking for an hour.' },
    { cat: 'random_genre', tag: 'Portal Fantasy', prompt: 'The back door of a 24-hour laundromat opens onto a rainy medieval harbor, but only while the spin cycle on machine #4 is running.' },
    { cat: 'random_genre', tag: 'Comedy Heist', prompt: 'Two hopelessly amateur thieves break into a museum on the exact same night to steal the same cursed statue—and accidentally get locked in the gift shop together.' },
    { cat: 'random_genre', tag: 'Historical Adventure', prompt: 'In 1667, a junior mapmaker aboard a spice-trade ship discovers an island that isn’t on any Dutch or British chart—and its lighthouse is already lit.' },
    { cat: 'random_genre', tag: 'Cozy Whodunit', prompt: 'The town’s prized brass trophy vanishes during a blackout, leaving behind only a warm cup of jasmine tea and a torn ticket stub from a train that stopped running in 1998.' },
    // 4. Surreal & Abstract Fiction
    { cat: 'surreal_fiction', tag: 'Surreal Fiction', prompt: 'Every Tuesday at twilight, gravity loosens by ten percent in the harbor district—just enough for forgotten promises and loose coins to drift up into the streetlamps.' },
    { cat: 'surreal_fiction', tag: 'Borgesian Myth', prompt: 'A cartographer discovers a room inside the city library whose shelves only hold maps of places that no longer exist—and today, a fresh map of her own street appeared, still damp with ink.' },
    { cat: 'surreal_fiction', tag: 'Dream Logic', prompt: 'Someone in your apartment building is quietly buying up everyone else’s secondhand dreams, storing them in labeled glass jars behind the radiator.' },
    { cat: 'surreal_fiction', tag: 'Abstract Sci-Fi', prompt: 'After the ocean stops reflecting the sky and begins reflecting a different century instead, two lighthouse keepers argue over whether to tell the mainland.' },
    { cat: 'surreal_fiction', tag: 'Poetic Noir', prompt: 'Write a scene where silence is a physical substance—heavy as wet snow, piling up in the corners of a late-night diner until two strangers have to shovel through it just to speak.' },
    { cat: 'surreal_fiction', tag: 'Liminal Fiction', prompt: 'You board a train that only stops at stations named after emotions you haven’t felt since childhood. The conductor punches your ticket and warns you not to get off at the third stop.' },
    { cat: 'surreal_fiction', tag: 'Speculative Myth', prompt: 'In a town where names slowly wear thin from overuse, an elderly clockmaker wakes up with only two letters left in his—and must borrow a stranger’s name before midnight.' },
    { cat: 'surreal_fiction', tag: 'Haunted Craft', prompt: 'A musician tunes an old upright piano found in a flooded theater, only to realize each broken key replays a sound from the exact day the theater sank.' },
    { cat: 'surreal_fiction', tag: 'Time Glitch', prompt: 'Every mirror in the house runs four minutes behind reality—until tonight, when your reflection looks up early and shakes its head.' },
    { cat: 'surreal_fiction', tag: 'Strange Artifact', prompt: 'An antique dealer buys a compass whose needle does not point north; it points toward whatever the holder is trying hardest to forget.' },
    { cat: 'surreal_fiction', tag: 'Abstract POV', prompt: 'Write from the perspective of a color that disappeared from the world a century ago, suddenly rediscovered in the glaze of a cracked teacup.' },
    // 5. Bahasa Indonesia (Jurnal & Fiksi)
    { cat: 'indonesia', tag: 'Jurnal Harian', prompt: 'Hal kecil apa hari ini—makanan hangat, obrolan singkat, atau momen sunyi—yang diam-diam bikin hari ini terasa lebih ringan?' },
    { cat: 'indonesia', tag: 'Jurnal Abstrak', prompt: 'Kalau suasana hatimu hari ini adalah sebuah kedai kopi tua di pinggir laut, lagu apa yang sedang diputar dan cuaca apa yang ada di luar jendela?' },
    { cat: 'indonesia', tag: 'Fiksi Surealis', prompt: 'Setiap malam hujan di pelabuhan tua, lampu-lampu jalanan mulai memantulkan bayangan kota dari seratus tahun yang lalu—dan malam ini kamu melihat wajah seseorang yang kamu kenal.' },
    { cat: 'indonesia', tag: 'Misteri Nusantara', prompt: 'Di dalam buku bekas yang kamu beli di pasar loak, terselip selembar kartu pos tahun 1974 dengan pesan singkat yang ternyata menyebut namamu.' },
    { cat: 'indonesia', tag: 'Fantasi Urban', prompt: 'Kereta terakhir malam itu berhenti di satu stasiun kecil yang tidak pernah ada di peta rute, dan kondekturnya berbisik: “Turun di sini cuma boleh bawa satu kenangan.”' }
  ];

  const HISTORY_ARTICLES = [
    {
      era: '1667 · Spice Trade',
      region: 'Banda Islands & New York',
      title: 'When the Dutch Traded Manhattan for a Tiny Nutmeg Island',
      body: 'In the 17th century, nutmeg grew in only one place on Earth: the tiny Banda Islands in present-day Indonesia. Worth more than gold by weight, the Dutch prized the 3-kilometer-wide island of Run so fiercely that in the 1667 Treaty of Breda, they gave up New Amsterdam (modern Manhattan) to the British just to keep a monopoly on Run.',
      url: 'https://en.wikipedia.org/wiki/Run_(island)'
    },
    {
      era: '1816 · Climate History',
      region: 'Indonesia → Global',
      title: 'The Year Without a Summer (and How a Volcano Birthed Frankenstein)',
      body: 'When Mount Tambora in Indonesia erupted in 1815—the largest eruption in recorded history—ash veils cooled the entire planet. In 1816, snow fell in New England in June and Europe endured relentless gloom. Trapped indoors by stormy skies in Geneva, 18-year-old Mary Shelley wrote Frankenstein.',
      url: 'https://en.wikipedia.org/wiki/Year_Without_a_Summer'
    },
    {
      era: '1405–1433 · Maritime Era',
      region: 'Indian Ocean',
      title: 'Zheng He’s Giant Treasure Fleet',
      body: 'Decades before Columbus crossed the Atlantic, Ming admiral Zheng He led seven colossal voyages across Southeast Asia, India, Arabia, and East Africa. His fleet carried hundreds of ships, tens of thousands of sailors, diplomats, and even brought back a giraffe from East Africa to the emperor’s court.',
      url: 'https://en.wikipedia.org/wiki/Ming_treasure_voyages'
    },
    {
      era: 'c. 100 BCE · Ancient Tech',
      region: 'Aegean Sea, Greece',
      title: 'The Antikythera Mechanism: A 2,000-Year-Old Analog Computer',
      body: 'Pulled from a Roman-era shipwreck by sponge divers in 1901, this corroded lump of bronze turned out to contain over 30 precision-cut interlocking gears. Ancient Greek astronomers used it to predict eclipses, track planetary orbits, and even count down the four-year cycle of the Olympic Games.',
      url: 'https://en.wikipedia.org/wiki/Antikythera_mechanism'
    },
    {
      era: '14th–16th c. · Scholarship',
      region: 'Timbuktu, Mali',
      title: 'The Desert Libraries of Timbuktu',
      body: 'Sitting at the crossroads of Saharan salt and gold routes, Timbuktu became a powerhouse of astronomy, law, poetry, and medicine—housing hundreds of thousands of handwritten manuscripts. Families guarded these books for centuries, and in 2012–2013 librarians secretly smuggled them out in metal trunks to save them.',
      url: 'https://en.wikipedia.org/wiki/Timbuktu_Manuscripts'
    },
    {
      era: '1518 · Unsolved Mystery',
      region: 'Strasbourg, Alsace',
      title: 'The Strange Dancing Plague of 1518',
      body: 'In July 1518, a woman named Frau Troffea stepped into a street in Strasbourg and began dancing nonstop for days. Within a month, hundreds of townspeople joined her in an exhausted trance. Authorities even hired musicians hoping they would dance it out—a bizarre episode historians now link to extreme famine and stress-induced mass psychogenic illness.',
      url: 'https://en.wikipedia.org/wiki/Dancing_plague_of_1518'
    },
    {
      era: 'c. 1200 BCE · Ancient World',
      region: 'Eastern Mediterranean',
      title: 'The Late Bronze Age Collapse',
      body: 'Within a single human lifetime around 1200 BCE, a deeply interconnected network of empires—Mycenaean Greece, the Hittites, and trading cities like Ugarit—collapsed almost simultaneously. Clay tablets baked hard by burning palaces preserve frantic final letters begging neighboring kings for grain and ships that never arrived.',
      url: 'https://en.wikipedia.org/wiki/Late_Bronze_Age_collapse'
    },
    {
      era: '14th c. · Silk Road',
      region: 'Central Asia & Persia',
      title: 'Caravanserais: The Ancient Roadside Inns That Wired Eurasia',
      body: 'Spaced roughly one day’s camel walk apart (about 30 km) across deserts and mountain passes, fortified caravanserais offered free lodging, water, bathhouses, and stables for travelers. Inside their courtyards, merchants from China, Persia, India, and Venice swapped not only silk and spices, but languages, chess, paper, and recipes.',
      url: 'https://en.wikipedia.org/wiki/Caravanserai'
    },
    {
      era: '1932 · Absurd History',
      region: 'Western Australia',
      title: 'The Great Emu War of 1932',
      body: 'When 20,000 migrating emus began flattening wheat crops in Western Australia, the government deployed soldiers armed with Lewis machine guns to stop them. The birds proved astonishingly fast, split into tiny guerrilla-like groups, and outmaneuvered the troops—leading the military to withdraw and declare the emus the unofficial winners.',
      url: 'https://en.wikipedia.org/wiki/Emu_War'
    },
    {
      era: '1858 · Urban History',
      region: 'London, England',
      title: 'The Great Stink That Built Modern Underground Sewers',
      body: 'During a sweltering London summer in 1858, the sewage-choked River Thames smelled so unbearable that Parliament soaked its curtains in chloride of lime just to breathe. Within 18 days they funded Joseph Bazalgette’s vast brick sewer embankments—engineering that eradicated cholera outbreaks and still serves London today.',
      url: 'https://en.wikipedia.org/wiki/Great_Stink'
    },
    {
      era: '2015–16 · Sports Miracle',
      region: 'Leicester, England',
      title: 'Leicester City’s 5,000-to-1 Premier League Miracle',
      body: 'Barely escaping relegation the year before, bookmakers gave Leicester City 5,000-to-1 odds—the same odds as Elvis being found alive. Powered by relentless counter-attacking, N’Golo Kanté’s tireless midfield cover, and Jamie Vardy’s record goal streak, the tiny underdog squad shocked world football and lifted the title.',
      url: 'https://en.wikipedia.org/wiki/2015%E2%80%9316_Leicester_City_F.C._season'
    },
    {
      era: '1904 · Wild Sports History',
      region: 'St. Louis, USA',
      title: 'The 1904 Olympic Marathon: The Most Chaotic Race Ever Run',
      body: 'Run in blistering heat on dusty unpaved roads with only one water stop, the 1904 Olympic marathon descended into pure comedy: one runner took a nap in an orchard after eating rotten apples, another was chased a mile off course by wild dogs, one hitched a ride in a car for 11 miles, and the eventual winner was fed raw eggs and brandy along the route.',
      url: 'https://en.wikipedia.org/wiki/Athletics_at_the_1904_Summer_Olympics_%E2%80%93_Men%27s_marathon'
    }
  ];

  const NICHE_FACTS = [
    {
      kind: 'Geography',
      lat: 51.443, lon: 4.931, zoom: 13,
      title: 'The Town Split Across Living Rooms',
      fact: 'In Baarle-Hertog / Baarle-Nassau, the border between Belgium and the Netherlands is a jigsaw of 26 tiny enclaves. White crosses painted on sidewalks run straight through cafés and houses—your nationality depends on which side your front door sits on.',
      url: 'https://en.wikipedia.org/wiki/Baarle'
    },
    {
      kind: 'Geography',
      lat: 65.77, lon: -168.98, zoom: 10,
      title: 'Tomorrow Island & Yesterday Island',
      fact: 'Big Diomede (Russia) and Little Diomede (USA) sit just 3.8 km apart in the Bering Strait—yet the International Date Line runs between them, putting them 21 hours apart. In winter, an ice bridge forms so you could theoretically walk from today into tomorrow.',
      url: 'https://en.wikipedia.org/wiki/Diomede_Islands'
    },
    {
      kind: 'History & Geography',
      lat: 43.343, lon: -1.765, zoom: 15,
      title: 'The Island That Changes Countries Every 6 Months',
      fact: 'Pheasant Island, sitting in the Bidasoa River between France and Spain, is the world’s smallest condominium: it officially belongs to Spain from February to July, and to France from August to January—and has swapped hands over 700 times since 1659.',
      url: 'https://en.wikipedia.org/wiki/Pheasant_Island'
    },
    {
      kind: 'Geography',
      lat: 21.87, lon: 33.74, zoom: 8,
      title: 'Bir Tawil: The Land Nobody Wants',
      fact: 'Between Egypt and Sudan lies a 2,060 km² trapezoid of desert called Bir Tawil that neither country claims, because claiming it would mean giving up rights to the much larger, coastal Halaib Triangle nearby.',
      url: 'https://en.wikipedia.org/wiki/Bir_Tawil'
    },
    {
      kind: 'History',
      lat: 49.916, lon: -6.312, zoom: 10,
      title: 'The 335-Year War With Zero Casualties',
      fact: 'During the English Civil War in 1651, the Dutch Republic declared war on the Isles of Scilly off Cornwall—and then everyone forgot to sign a peace treaty. Historians rediscovered the technical state of war and peace was finally signed in 1986, without a single shot ever fired.',
      url: 'https://en.wikipedia.org/wiki/Three_Hundred_and_Thirty_Five_Years%27_War'
    },
    {
      kind: 'Geography',
      lat: -48.876, lon: -123.393, zoom: 3,
      title: 'Point Nemo: Closer to Astronauts Than Land',
      fact: 'Point Nemo in the South Pacific is the Oceanic Pole of Inaccessibility—2,688 km from the nearest tiny island. Whenever the International Space Station passes overhead (400 km up), astronauts in space are over six times closer than any human on land.',
      url: 'https://en.wikipedia.org/wiki/Pole_of_inaccessibility#Oceanic_pole_of_inaccessibility'
    },
    {
      kind: 'History',
      lat: 49.75, lon: 6.64, zoom: 7,
      title: 'The Mysterious Roman Dodecahedrons',
      fact: 'Over 100 hollow bronze 12-sided objects with circular holes and little knobs on every corner have been unearthed across Roman Northern Europe. Not a single ancient Roman text mentions them, and archaeologists still debate whether they were survey tools, knitting gauges, or ritual items.',
      url: 'https://en.wikipedia.org/wiki/Roman_dodecahedron'
    },
    {
      kind: 'Geography',
      lat: 21.124, lon: -11.402, zoom: 10,
      title: 'The Eye of the Sahara',
      fact: 'In Mauritania’s desert sits the Richat Structure—a 40-kilometer-wide bullseye of concentric rock rings formed by geological uplift and erosion. It’s so vivid from orbit that early Gemini astronauts used it as a visual landmark.',
      url: 'https://en.wikipedia.org/wiki/Richat_Structure'
    },
    {
      kind: 'History & Geography',
      lat: -18.478, lon: -70.312, zoom: 8,
      title: 'Mummies Older Than Egypt in Earth’s Driest Desert',
      fact: 'Parts of Chile’s Atacama Desert haven’t recorded measurable rain in centuries—yet around 5050 BCE, the Chinchorro people living along its coast were already creating artificial mummies roughly 2,000 years before Egypt’s earliest pharaohs.',
      url: 'https://en.wikipedia.org/wiki/Chinchorro_mummies'
    },
    {
      kind: 'Geography',
      lat: 53.55, lon: 108.16, zoom: 6,
      title: 'Lake Baikal’s Freshwater Seals',
      fact: 'Siberia’s Lake Baikal is the oldest (25 million years) and deepest (1,642 m) lake on Earth, holding about 20% of the planet’s unfrozen surface fresh water—and it’s home to the nerpa, the only exclusively freshwater seal species in the world.',
      url: 'https://en.wikipedia.org/wiki/Lake_Baikal'
    },
    {
      kind: 'History',
      lat: 30.962, lon: 46.103, zoom: 12,
      title: 'The Ancient Babylonian Customer Complaint Tablet',
      fact: 'Carved in cuneiform around 1750 BCE in Ur, the complaint tablet to Ea-nāṣir is the oldest known customer review: a buyer named Nanni furiously scolded merchant Ea-nāṣir for delivering sub-standard copper ingots and treating his messenger rudely.',
      url: 'https://en.wikipedia.org/wiki/Complaint_tablet_to_Ea-n%C4%81%E1%B9%A3ir'
    },
    {
      kind: 'Geography',
      lat: 14.009, lon: 120.996, zoom: 13,
      title: 'An Island Inside a Lake on an Island Inside a Lake',
      fact: 'Vulcan Point in the Philippines (and a tiny unnamed islet in Canada’s Victoria Island) are famous "recursive islands"—an island sitting inside a crater lake, which itself sits on an island, inside a larger lake, on a larger island.',
      url: 'https://en.wikipedia.org/wiki/Recursive_islands_and_lakes'
    }
  ];

  const UNIQUE_ARTICLES = [
    {
      topic: 'Biology & Design',
      source: 'Atelier Curated',
      title: 'How a Brainless Slime Mold Redesigned the Tokyo Subway System',
      body: 'In 2010, Japanese researchers placed oat flakes on a map matching Tokyo’s major train stations and let a yellow slime mold (Physarum polycephalum) grow across them. Without a brain or blueprint, the organism pruned inefficient routes and built a nutrient web almost identical in efficiency and resilience to Tokyo’s actual rail network.',
      url: 'https://en.wikipedia.org/wiki/Physarum_polycephalum'
    },
    {
      topic: 'Music & Brain Science',
      source: 'Atelier Curated',
      title: 'Frisson: Why Certain Songs Literally Give You Goosebumps',
      body: 'Only around half to two-thirds of people regularly experience "frisson"—that electric shiver down the spine when a chord resolves unexpectedly or a solo swells. Brain scans show it triggers a tiny flood of dopamine at the exact split-second your brain’s prediction gets lovingly surprised.',
      url: 'https://en.wikipedia.org/wiki/Frisson'
    },
    {
      topic: 'Craft & Philosophy',
      source: 'Atelier Curated',
      title: 'Kintsugi: Treating Breakage as Part of an Object’s Story',
      body: 'Instead of hiding cracks in broken pottery, Japanese kintsugi artisans mend them with tree lacquer dusted in powdered gold or silver. The repaired bowl isn’t pretending it never broke—its golden seams make its survival and history the very thing that makes it priceless.',
      url: 'https://en.wikipedia.org/wiki/Kintsugi'
    },
    {
      topic: 'Psychology & Everyday Life',
      source: 'Atelier Curated',
      title: 'The Coffee Shop Effect: Why Moderate Ambient Chatter Sparks Ideas',
      body: 'Studies show that dead silence can actually make creative brainstorming stiffer, while gentle background noise around 70 decibels (the exact hum of a busy café) adds just enough processing friction to nudge your mind into more abstract, associative thinking.',
      url: 'https://en.wikipedia.org/wiki/Coffeehouse'
    },
    {
      topic: 'Unsolved Mysteries',
      source: 'Atelier Curated',
      title: 'The Voynich Manuscript: A 600-Year-Old Book Nobody Can Read',
      body: 'Carbon-dated to early 1400s Italy, this 240-page illustrated codex is filled with unfamiliar plants, astrological wheels, and flowing handwriting in an unknown script. Even world-class World War II cryptographers and modern AI models haven’t cracked whether it’s an extinct language, an elaborate cipher, or medieval art.',
      url: 'https://en.wikipedia.org/wiki/Voynich_manuscript'
    },
    {
      topic: 'Nature & Senses',
      source: 'Atelier Curated',
      title: 'How Migrating Birds Literally "See" Earth’s Magnetic Field',
      body: 'Scientists have uncovered evidence that cryptochrome proteins inside the eyes of robins and pigeons undergo quantum-level chemical reactions sensitive to magnetism—meaning migrating birds may perceive Earth’s magnetic field as a faint shifting glow layered over the landscape.',
      url: 'https://en.wikipedia.org/wiki/Magnetoreception'
    },
    {
      topic: 'Literature & Math',
      source: 'Atelier Curated',
      title: 'The Library of Babel: A Universe Containing Every Possible Book',
      body: 'In Jorge Luis Borges’ famous 1941 story, the universe is an infinite honeycomb of hexagonal rooms holding every possible 410-page combination of letters. Almost every book is gibberish—yet hidden somewhere inside sits the exact biography of your life and every book that will ever be written.',
      url: 'https://en.wikipedia.org/wiki/The_Library_of_Babel'
    },
    {
      topic: 'Game Design & Space',
      source: 'Atelier Curated',
      title: 'Why Cozy Video Game Towns Feel So Comforting to Explore',
      body: 'Architectural designers point out that beloved game towns (from Pelican Town to Traverse Town) use "human-scale" urban planning: walkable alleys, warm pooled lighting, clear landmarks, distinct ambient audio per corner, and zero car traffic—spaces our brains instinctively read as safe and curious.',
      url: 'https://en.wikipedia.org/wiki/Level_design'
    }
  ];

  const ABSTRACT_SUBJECTS = [
    'An insomniac cartographer', 'A retired clockmaker', 'Two quiet lighthouse keepers', 'A night-shift ferry conductor',
    'A collector of extinct colors', 'A stray translator of bird songs', 'A rain-soaked street photographer', 'An apprentice archivist',
    'A ghost who forgot what century it is', 'A tea brewer who remembers tomorrow'
  ];
  const ABSTRACT_PHENOMENA = [
    'discovers that every shadow in the district arrives five seconds late',
    'finds a staircase behind a vending machine that descends into an upside-down harbor',
    'hears a radio broadcast repeating the exact thoughts of everyone asleep on the block',
    'realizes the rain falling tonight is carrying tiny fragments of unwritten letters',
    'uncovers a brass compass that spins toward lost childhood summers',
    'notices that every clock in the neighborhood skips the same three minutes at dusk',
    'buys a secondhand cassette tape that plays ambient sounds from a city that never existed',
    'watches the ocean horizon briefly reflect a skyline made of stained glass'
  ];
  const ABSTRACT_TWISTS = [
    '—and the only witness insists it has always been this way.',
    '—except one person in the room starts quietly erasing the evidence.',
    '—and someone leaves a warm cup of tea beside it with your name on the saucer.',
    '—until a stranger asks to trade a single memory for the secret.',
    '—forcing them to decide whether to map it or let it vanish by sunrise.',
    '—and the phenomenon only responds when somebody tells an honest confession.'
  ];

  function generateAbstractRemix() {
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    return {
      tag: '🎰 Abstract Remix',
      prompt: `${pick(ABSTRACT_SUBJECTS)} ${pick(ABSTRACT_PHENOMENA)} ${pick(ABSTRACT_TWISTS)}`
    };
  }

  const DAILY_PICKS_KEY = 'atelier_daily_picks_v1';
  const DAILY_WARMUP_KEY = 'atelier_daily_warmup_v1';
  const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

  const WARMUP_GEO = [
    { answer: 'Petra, Jordan', choices: ['Petra, Jordan', 'Luxor, Egypt', 'Persepolis, Iran', 'Palmyra, Syria'], clues: ['An ancient Nabataean trading capital carved directly into rose-red sandstone cliffs.', 'Entered through a narrow 1.2 km canyon called the Siq.', 'Its most famous façade is Al-Khazneh ("The Treasury").'], fact: 'Petra controlled frankincense and spice caravan routes over 2,000 years ago using ingenious flash-flood dams and cisterns.' },
    { answer: 'Lake Toba, Indonesia', choices: ['Lake Toba, Indonesia', 'Lake Taal, Philippines', 'Lake Baikal, Russia', 'Crater Lake, USA'], clues: ['The world’s largest volcanic caldera lake, stretching ~100 km long in northern Sumatra.', 'Contains an island inside the lake (Samosir) that has two smaller lakes of its own.', 'Formed by a supereruption roughly 74,000 years ago.'], fact: 'Lake Toba is the ancestral homeland of the Batak people and one of Earth’s largest known Quaternary eruptions.' },
    { answer: 'Svalbard, Norway', choices: ['Svalbard, Norway', 'Nuuk, Greenland', 'Tromsø, Norway', 'Reykjavik, Iceland'], clues: ['An Arctic archipelago roughly halfway between mainland Norway and the North Pole.', 'Home to the Global Seed Vault buried deep inside permafrost.', 'Outnumbered by polar bears in parts of the islands; midnight sun lasts four months.'], fact: 'The Svalbard Global Seed Vault safeguards over 1.2 million crop seed samples from gene banks worldwide.' },
    { answer: 'Timbuktu, Mali', choices: ['Timbuktu, Mali', 'Fez, Morocco', 'Khartoum, Sudan', 'Zanzibar, Tanzania'], clues: ['Stood near the southern edge of the Sahara along the great bend of the Niger River.', 'Became a medieval crossroads of trans-Saharan gold and salt caravans.', 'Its Sankore mosques and libraries preserved hundreds of thousands of astronomy, law, and poetry manuscripts.'], fact: 'At its 15th–16th century peak under the Songhai Empire, Timbuktu was one of Africa’s premier centers of scholarship.' },
    { answer: 'Socotra, Yemen', choices: ['Socotra, Yemen', 'Galápagos, Ecuador', 'Madagascar', 'Jeju Island, South Korea'], clues: ['An isolated Indian Ocean island off the Horn of Africa.', 'More than a third of its plant species grow nowhere else on Earth.', 'Iconic for umbrella-shaped Dragon’s Blood trees that ooze crimson resin.'], fact: 'Socotra’s long geological isolation earned it the nickname “the Galápagos of the Indian Ocean.”' },
    { answer: 'Kyoto, Japan', choices: ['Kyoto, Japan', 'Nara, Japan', 'Gyeongju, South Korea', 'Luang Prabang, Laos'], clues: ['Served as an imperial capital for over a thousand years until 1868.', 'Home to Fushimi Inari’s thousands of vermilion torii gates and Kinkaku-ji’s golden pavilion.', 'Laid out on a Tang-dynasty-inspired street grid ringed by forested hills.'], fact: 'Kyoto retains over 1,600 Buddhist temples and 400 Shinto shrines, plus centuries-old wooden machiya townhouses.' },
    { answer: 'Machu Picchu, Peru', choices: ['Machu Picchu, Peru', 'Tikal, Guatemala', 'Chichén Itzá, Mexico', 'Tiwanaku, Bolivia'], clues: ['Perched 2,430 meters high on an Andean mountain ridge above the Urubamba River.', 'Built in the 15th century with dry-stone granite blocks fitted without mortar.', 'Left untouched by Spanish conquistadors and brought to global fame in 1911.'], fact: 'Its mortarless ashlar masonry flexes slightly during Andean earthquakes and settles back into place.' },
    { answer: 'Cappadocia, Turkey', choices: ['Cappadocia, Turkey', 'Meteora, Greece', 'Wadi Rum, Jordan', 'Bagan, Myanmar'], clues: ['A central Anatolian region famous for conical “fairy chimney” volcanic rock formations.', 'Ancient inhabitants carved entire multi-story underground cities like Derinkuyu into soft tuff stone.', 'Every sunrise fills the sky with dozens of colorful hot-air balloons.'], fact: 'Derinkuyu’s underground tunnels could shelter up to 20,000 people complete with ventilation shafts and rolling stone doors.' },
    { answer: 'Angkor Wat, Cambodia', choices: ['Angkor Wat, Cambodia', 'Borobudur, Indonesia', 'Bagan, Myanmar', 'Ayutthaya, Thailand'], clues: ['The largest religious monument in the world, surrounded by a vast rectangular moat.', 'Originally built in the early 12th century as a Hindu temple before gradually becoming Buddhist.', 'Its five lotus-bud towers appear on Cambodia’s national flag.'], fact: 'LiDAR scans revealed Angkor was once a sprawling hydraulic metropolis supporting hundreds of thousands of residents.' },
    { answer: 'Atacama Desert, Chile', choices: ['Atacama Desert, Chile', 'Namib Desert, Namibia', 'Gobi Desert, Mongolia', 'Mojave Desert, USA'], clues: ['Sandwiched between the Andes and the Pacific, making it the driest non-polar desert on Earth.', 'Some weather stations here went decades without recording a single drop of rain.', 'NASA tests Mars rovers on its soil, and giant radio telescopes (ALMA) watch the cosmos from its plateau.'], fact: 'High altitude, zero light pollution, and bone-dry air make the Atacama’s night skies among the clearest on the planet.' },
    { answer: 'Samarkand, Uzbekistan', choices: ['Samarkand, Uzbekistan', 'Baku, Azerbaijan', 'Isfahan, Iran', 'Kabul, Afghanistan'], clues: ['One of the oldest continuously inhabited cities in Central Asia and a jewel of the Silk Road.', 'Centered around Registan Square, framed by three turquoise-tiled madrasas.', 'Became the dazzling capital of Timur’s empire in the late 14th century.'], fact: 'Ulugh Beg’s 15th-century observatory in Samarkand calculated the length of the sidereal year to within one minute.' },
    { answer: 'Dubrovnik, Croatia', choices: ['Dubrovnik, Croatia', 'Valletta, Malta', 'Kotor, Montenegro', 'Venice, Italy'], clues: ['A walled limestone port jutting into the Adriatic Sea with terracotta-tiled roofs.', 'Ruled itself for centuries as the maritime Republic of Ragusa, rivaling Venice.', 'Its medieval Stradun boulevard and sea fortifications doubled as King’s Landing on TV.'], fact: 'In 1377, Dubrovnik enacted the world’s earliest known maritime quarantine law (“trentino”) to keep plague at bay.' },
    { answer: 'Komodo Island, Indonesia', choices: ['Komodo Island, Indonesia', 'Raja Ampat, Indonesia', 'Palawan, Philippines', 'Tasmania, Australia'], clues: ['Part of East Nusa Tenggara’s volcanic Lesser Sunda Islands.', 'Famous for rare pink-tinted beaches formed by microscopic red foraminifera mixed with white coral sand.', 'Native home of the world’s largest living lizard.'], fact: 'Komodo National Park spans three major islands and some of the richest coral reef currents in the Coral Triangle.' },
    { answer: 'Reykjavik, Iceland', choices: ['Reykjavik, Iceland', 'Oslo, Norway', 'Helsinki, Finland', 'Tórshavn, Faroe Islands'], clues: ['The world’s northernmost capital of a sovereign state.', 'Its name translates roughly to “Smoky Bay,” inspired by steam rising from geothermal hot springs.', 'Almost all of its homes and sidewalks are heated by underground volcanic water.'], fact: 'Iceland’s first permanent Norse settler, Ingólfur Arnarson, founded Reykjavik around 874 CE.' },
    { answer: 'Zanzibar, Tanzania', choices: ['Zanzibar, Tanzania', 'Mombasa, Kenya', 'Mauritius', 'Muscat, Oman'], clues: ['An East African Indian Ocean archipelago famed historically as the “Spice Islands.”', 'Its UNESCO-listed Stone Town blends Swahili, Arab, Persian, and Indian carved wooden doors.', 'Once the world’s leading producer of cloves and birthplace of Freddie Mercury.'], fact: 'Monsoon trade winds connected Zanzibar to Oman, India, and Southeast Asia for over a millennium.' }
  ];

  const WARMUP_HISTORY = [
    { a: { label: 'Oxford University begins teaching', year: '1096' }, b: { label: 'Tenochtitlán (Aztec capital) founded', year: '1325' }, first: 'a', note: 'Oxford was already teaching scholars more than 200 years before the Aztecs founded Tenochtitlán.' },
    { a: { label: 'Borobudur Temple completed (Java)', year: '~825 CE' }, b: { label: 'Angkor Wat built (Cambodia)', year: '~1150 CE' }, first: 'a', note: 'Borobudur stood in Central Java more than three centuries before Angkor Wat rose in Cambodia.' },
    { a: { label: 'Gutenberg’s movable-type Printing Press', year: '~1440' }, b: { label: 'Majapahit Empire founded in Java', year: '1293' }, first: 'b', note: 'Raden Wijaya founded Majapahit nearly 150 years before Gutenberg printed his first book in Mainz.' },
    { a: { label: 'Fax machine patented (Alexander Bain)', year: '1843' }, b: { label: 'Telephone patented (Alexander Graham Bell)', year: '1876' }, first: 'a', note: 'The electric printing telegraph (early fax) beat the telephone by 33 years!' },
    { a: { label: 'Nintendo founded as a card maker', year: '1889' }, b: { label: 'Wright brothers’ first powered flight', year: '1903' }, first: 'a', note: 'Nintendo started crafting handmade hanafuda playing cards in Kyoto 14 years before the first airplane flew.' },
    { a: { label: 'University of al-Qarawiyyin founded (Fez)', year: '859 CE' }, b: { label: 'Machu Picchu built in the Andes', year: '~1450' }, first: 'a', note: 'Fatima al-Fihri founded al-Qarawiyyin nearly 600 years before Inca stonemasons built Machu Picchu.' },
    { a: { label: 'First modern Olympic Games (Athens)', year: '1896' }, b: { label: 'First FIFA World Cup (Uruguay)', year: '1930' }, first: 'a', note: 'The modern Olympics launched 34 years before Uruguay hosted and won the inaugural 1930 World Cup.' },
    { a: { label: 'Eiffel Tower completed in Paris', year: '1889' }, b: { label: 'Krakatoa’s cataclysmic eruption', year: '1883' }, first: 'b', note: 'Krakatoa erupted six years earlier — its volcanic ash painted vivid crimson sunsets across Europe.' },
    { a: { label: 'Magna Carta signed in England', year: '1215' }, b: { label: 'Kamakura Shogunate begins in Japan', year: '1192' }, first: 'b', note: 'Minamoto no Yoritomo became Japan’s first shogun 23 years before King John sealed Magna Carta.' },
    { a: { label: 'First permanent photograph taken', year: '~1826' }, b: { label: 'First steam passenger railway opens', year: '1830' }, first: 'a', note: 'Nicéphore Niépce captured his courtyard view from a window four years before the Liverpool–Manchester rail line.' },
    { a: { label: 'Apollo 11 Moon landing', year: '1969' }, b: { label: 'Wheeled rolling suitcase patented', year: '1970' }, first: 'a', note: 'Humanity put footprints on the Moon a full year before Bernard Sadow patented rolling luggage!' },
    { a: { label: 'First transatlantic radio signal', year: '1901' }, b: { label: 'Lumière brothers’ first public cinema show', year: '1895' }, first: 'b', note: 'Paying audiences watched cinema in Paris six years before Marconi received a wireless signal across the Atlantic.' },
    { a: { label: 'First email sent over ARPANET', year: '1971' }, b: { label: 'First handheld mobile phone call', year: '1973' }, first: 'a', note: 'Ray Tomlinson sent the first networked @ email two years before Martin Cooper placed the first cellphone call.' },
    { a: { label: 'Stonehenge’s main stone circle built', year: '~2500 BCE' }, b: { label: 'Last woolly mammoths die on Wrangel Island', year: '~2000 BCE' }, first: 'a', note: 'Stonehenge and Egypt’s Great Pyramid were already standing while small populations of woolly mammoths still lived!' },
    { a: { label: 'First Formula 1 World Championship', year: '1950' }, b: { label: 'First NBA season (as BAA)', year: '1946' }, first: 'b', note: 'The NBA tipped off at Maple Leaf Gardens four years before Silverstone hosted the first F1 championship race.' }
  ];

  const WARMUP_MODES = ['geo', 'history', 'trivia'];

  function readWarmupState() {
    const today = S.todayISO();
    const defaultMode = WARMUP_MODES[localDayNumber() % WARMUP_MODES.length];
    try {
      const parsed = JSON.parse(localStorage.getItem(DAILY_WARMUP_KEY) || '{}');
      if (parsed && parsed.day === today) return parsed;
    } catch {}
    return {
      day: today,
      activeMode: defaultMode,
      geo: { cluesShown: 1, chosen: null, correct: false },
      history: { chosen: null, correct: false },
      trivia: { chosen: null, correct: false }
    };
  }

  function writeWarmupState(stObj) {
    try { localStorage.setItem(DAILY_WARMUP_KEY, JSON.stringify(stObj)); } catch {}
  }

  function deterministicOrder(arr, seed) {
    const out = arr.slice();
    let s = (seed >>> 0) || 1;
    for (let i = out.length - 1; i > 0; i--) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const j = s % (i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  let warmupState = readWarmupState();

  function renderDailyWarmupHTML() {
    if (warmupState.day !== S.todayISO()) {
      warmupState = readWarmupState();
    }
    const featuredMode = WARMUP_MODES[localDayNumber() % WARMUP_MODES.length];
    const mode = warmupState.activeMode || featuredMode;
    const solvedAny = Boolean(warmupState.geo?.chosen || warmupState.history?.chosen || warmupState.trivia?.chosen);
    const modeCorrect = Boolean(warmupState[mode]?.correct);

    let bodyHTML = '';
    if (mode === 'geo') {
      const item = WARMUP_GEO[daySeed(41) % WARMUP_GEO.length];
      const orderedChoices = deterministicOrder(item.choices, daySeed(97));
      const shown = Math.min(3, Math.max(1, warmupState.geo.cluesShown || 1));
      const answered = warmupState.geo.chosen !== null;
      const visibleClues = answered ? item.clues : item.clues.slice(0, shown);
      bodyHTML = `
        <ol class="warmup-clue-list">
          ${visibleClues.map((c) => `<li>${esc(c)}</li>`).join('')}
        </ol>
        ${!answered && shown < 3 ? `
          <div><button type="button" class="btn btn-ghost btn-xs" id="btn-warmup-clue">+ Reveal Clue ${shown + 1} / 3</button></div>
        ` : ''}
        <div class="warmup-choices">
          ${orderedChoices.map((ch) => {
            let cls = 'warmup-choice';
            if (answered) {
              if (ch === item.answer) cls += ' is-correct';
              else if (ch === warmupState.geo.chosen) cls += ' is-wrong';
            }
            return `<button type="button" class="${cls}" data-warmup-geo="${esc(ch)}" ${answered ? 'disabled' : ''}>${esc(ch)}</button>`;
          }).join('')}
        </div>
        ${answered ? `<div class="text-muted" style="font-size:12.5px;"><strong>${modeCorrect ? '✓ Spot on!' : `Answer: ${esc(item.answer)}.`}</strong> ${esc(item.fact)}</div>` : ''}
      `;
    } else if (mode === 'history') {
      const pair = WARMUP_HISTORY[daySeed(53) % WARMUP_HISTORY.length];
      const answered = warmupState.history.chosen !== null;
      const clsFor = (side) => {
        let c = 'warmup-choice';
        if (answered) {
          if (side === pair.first) c += ' is-correct';
          else if (side === warmupState.history.chosen) c += ' is-wrong';
        }
        return c;
      };
      bodyHTML = `
        <div style="font-size:13.5px;font-weight:700;">Which happened FIRST in history?</div>
        <div class="warmup-choices">
          <button type="button" class="${clsFor('a')}" data-warmup-hist="a" ${answered ? 'disabled' : ''}>
            <div>${esc(pair.a.label)}</div>
            ${answered ? `<div class="mono" style="font-size:12px;margin-top:4px;">${esc(pair.a.year)}</div>` : ''}
          </button>
          <button type="button" class="${clsFor('b')}" data-warmup-hist="b" ${answered ? 'disabled' : ''}>
            <div>${esc(pair.b.label)}</div>
            ${answered ? `<div class="mono" style="font-size:12px;margin-top:4px;">${esc(pair.b.year)}</div>` : ''}
          </button>
        </div>
        ${answered ? `<div class="text-muted" style="font-size:12.5px;"><strong>${modeCorrect ? '✓ Nailed it!' : 'Close!'}</strong> ${esc(pair.note)}</div>` : ''}
      `;
    } else {
      const q = warmupState.trivia?.snap || feedState.triviaList[daySeed(61) % feedState.triviaList.length] || FALLBACK_TRIVIA[0];
      const answered = warmupState.trivia.chosen !== null;
      bodyHTML = `
        <div style="font-size:14px;font-weight:700;line-height:1.45;">${esc(q.question)}</div>
        <div class="warmup-choices">
          ${q.choices.map((ch) => {
            let cls = 'warmup-choice';
            if (answered) {
              if (ch === q.correct) cls += ' is-correct';
              else if (ch === warmupState.trivia.chosen) cls += ' is-wrong';
            }
            return `<button type="button" class="${cls}" data-warmup-trivia="${esc(ch)}" ${answered ? 'disabled' : ''}>${esc(ch)}</button>`;
          }).join('')}
        </div>
        ${answered ? `<div class="text-muted" style="font-size:12.5px;"><strong>${modeCorrect ? '✓ Correct!' : `Answer: ${esc(q.correct)}`}</strong> · ${esc(q.category)}</div>` : ''}
      `;
    }

    return `
      <div class="item-card editorial-strip" style="margin-top:8px;border-top-color:var(--culture);">
        <div class="item-top" style="align-items:center;flex-wrap:wrap;">
          <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;">
            <span class="pill pill-culture">🧩 30-Second Warmup</span>
            ${solvedAny ? '<span class="pill pill-body">✓ Solved Today</span>' : ''}
          </div>
          <div class="filter-bar">
            <button type="button" class="filter-chip ${mode === 'geo' ? 'active' : ''}" data-warmup-mode="geo" style="padding:2px 8px;font-size:11px;">🌍 Geo${warmupState.geo?.chosen ? ' ✓' : ''}</button>
            <button type="button" class="filter-chip ${mode === 'history' ? 'active' : ''}" data-warmup-mode="history" style="padding:2px 8px;font-size:11px;">⏳ Timeline${warmupState.history?.chosen ? ' ✓' : ''}</button>
            <button type="button" class="filter-chip ${mode === 'trivia' ? 'active' : ''}" data-warmup-mode="trivia" style="padding:2px 8px;font-size:11px;">🧠 Trivia${warmupState.trivia?.chosen ? ' ✓' : ''}</button>
          </div>
        </div>
        ${bodyHTML}
      </div>
    `;
  }

  function bindDailyWarmup(hostEl) {
    hostEl.querySelectorAll('[data-warmup-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        warmupState.activeMode = b.dataset.warmupMode;
        writeWarmupState(warmupState);
        renderDashboardPicksWidget(hostEl);
      });
    });
    hostEl.querySelector('#btn-warmup-clue')?.addEventListener('click', () => {
      warmupState.geo.cluesShown = Math.min(3, (warmupState.geo.cluesShown || 1) + 1);
      writeWarmupState(warmupState);
      renderDashboardPicksWidget(hostEl);
    });
    hostEl.querySelectorAll('[data-warmup-geo]').forEach((b) => {
      b.addEventListener('click', () => {
        if (warmupState.geo.chosen !== null) return;
        const item = WARMUP_GEO[daySeed(41) % WARMUP_GEO.length];
        const pick = b.dataset.warmupGeo;
        warmupState.geo.chosen = pick;
        warmupState.geo.correct = pick === item.answer;
        writeWarmupState(warmupState);
        window.AtelierUI?.toast(warmupState.geo.correct ? '🌍 Spot on! Daily Geo solved ✓' : `It was ${item.answer}!`);
        renderDashboardPicksWidget(hostEl);
      });
    });
    hostEl.querySelectorAll('[data-warmup-hist]').forEach((b) => {
      b.addEventListener('click', () => {
        if (warmupState.history.chosen !== null) return;
        const pair = WARMUP_HISTORY[daySeed(53) % WARMUP_HISTORY.length];
        const pick = b.dataset.warmupHist;
        warmupState.history.chosen = pick;
        warmupState.history.correct = pick === pair.first;
        writeWarmupState(warmupState);
        window.AtelierUI?.toast(warmupState.history.correct ? '⏳ Nailed the timeline ✓' : 'Surprising timeline, right?');
        renderDashboardPicksWidget(hostEl);
      });
    });
    hostEl.querySelectorAll('[data-warmup-trivia]').forEach((b) => {
      b.addEventListener('click', () => {
        if (warmupState.trivia.chosen !== null) return;
        const q = warmupState.trivia?.snap || feedState.triviaList[daySeed(61) % feedState.triviaList.length] || FALLBACK_TRIVIA[0];
        const pick = b.dataset.warmupTrivia;
        warmupState.trivia.chosen = pick;
        warmupState.trivia.correct = pick === q.correct;
        warmupState.trivia.snap = { question: q.question, choices: q.choices, correct: q.correct, category: q.category };
        writeWarmupState(warmupState);
        S.mutate((s) => { s.triviaSolved = (s.triviaSolved || 0) + 1; });
        window.AtelierUI?.toast(warmupState.trivia.correct ? '🧠 Spot on! Daily Trivia solved ✓' : `Answer: ${q.correct}`);
      });
    });
  }

  // Monotonic local calendar day number — advances by strictly +1 every local midnight (zero month/year collisions)
  function localDayNumber() {
    const now = new Date();
    return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / TWENTY_FOUR_HOURS_MS);
  }

  function daySeed(salt = 0) {
    return localDayNumber() + salt;
  }

  function readDailySnapshot() {
    try {
      const parsed = JSON.parse(localStorage.getItem(DAILY_PICKS_KEY) || '{}');
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch { return {}; }
  }

  function writeDailySnapshot(obj) {
    try { localStorage.setItem(DAILY_PICKS_KEY, JSON.stringify(obj)); } catch {}
  }

  // Ensures today's anti-repeat map always knows yesterday's shown picks across reloads and across midnight
  function getYesterdayPicks() {
    const today = S.todayISO();
    const snap = readDailySnapshot();
    if (snap.day === today) return snap.prev || {};
    return snap.picks || {};
  }

  function saveTodayDailyPicks(partialPicks) {
    const today = S.todayISO();
    const snap = readDailySnapshot();
    const prev = snap.day === today ? (snap.prev || {}) : (snap.picks || {});
    const mergedPicks = Object.assign({}, snap.day === today ? (snap.picks || {}) : {}, partialPicks);
    writeDailySnapshot({ day: today, prev, picks: mergedPicks, updatedAt: Date.now() });
  }

  function formatNextRefresh() {
    const now = new Date();
    const nextMid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
    const diffMin = Math.max(1, Math.ceil((nextMid.getTime() - now.getTime()) / 60000));
    const hrs = Math.floor(diffMin / 60);
    const mins = diffMin % 60;
    const isId = S.getState?.()?.lang === 'id';
    if (isId) return hrs > 0 ? `Update baru ${hrs}j ${mins}m lagi` : `Update baru ${mins}m lagi`;
    return hrs > 0 ? `Resets in ${hrs}h ${mins}m` : `Resets in ${mins}m`;
  }

  function getActivePromptPool(catId) {
    const validCatIds = WRITING_PROMPT_CATS.map((c) => c.id);
    const active = validCatIds.includes(catId) ? catId : 'daily_journal';
    const pool = active === 'random_genre'
      ? WRITING_PROMPTS.filter((p) => p.cat === 'random_genre' || p.cat === 'surreal_fiction')
      : WRITING_PROMPTS.filter((p) => p.cat === active);
    return pool.length ? pool : WRITING_PROMPTS;
  }

  // Runtime cache for live API fetches
  const feedState = {
    activeDay: S.todayISO(),
    lastRefreshAt: 0,
    loaded: false,
    loading: false,
    newsLive: false,
    historyLive: false,
    triviaLive: false,
    factLive: false,
    news: FALLBACK_NEWS.slice(),
    history: FALLBACK_HISTORY.slice(),
    triviaList: FALLBACK_TRIVIA.slice(),
    triviaIndex: 0,
    triviaSelected: null,
    triviaCategory: 'any',
    customFeedItems: {}, // feedId -> items[]
    linkCategory: 'All',
    newsFilter: 'Daily',
    newsMode: S.getNavPref ? S.getNavPref('newsMode', 'digest') : 'digest', // 'digest' (Daily Briefing) | 'all'
    newsSubTab: 'headlines', // 'headlines' | 'later' | 'trivia' | 'feeds'
    loadedDesks: {},
    deskLoading: null,
    showNewsAsk: false,
    feedsDrawer: { rss: false, links: false },
    radarTopic: '',
    radarLang: 'en', // 'en' | 'id'
    radarCache: {}, // key -> { loading, items, error }
    listenType: S.getNavPref ? S.getNavPref('listenType', 'All') : 'All', // 'All' | 'Album' | 'Single'
    musicIndex: 0,
    watchType: S.getNavPref ? S.getNavPref('watchType', 'All') : 'All', // 'All' | 'Movie' | 'Series'
    movieIndex: 0,
    factIndex: 0,
    promptIndex: 0,
    promptCat: S.getNavPref ? S.getNavPref('writingCat', 'daily_journal') : 'daily_journal',
    customPromptText: '',
    articleIndex: 0,
    nicheIndex: 0,
    uniqueIndex: 0,
    uniqueUserRolled: false,
    uniquePool: UNIQUE_ARTICLES.slice(),
    showGeoMap: true,
    remixedPrompt: null,
    writingDraft: '',
    liveFactText: null,
    factPrefetch: null,
    factLoading: false,
    factUserRolled: false,
    factLastClickAt: 0,
    // Live Discovery (#2) & Friend Picks (#4) state
    musicLiveMode: false,
    musicLiveLoading: false,
    liveMusicPool: [],
    liveMusicIndex: 0,
    liveMusicSeedIdx: daySeed(5) % 12,
    watchLiveMode: false,
    watchLiveLoading: false,
    liveWatchPool: [],
    liveWatchIndex: 0,
    liveMovieSeedIdx: daySeed(9) % 12,
    liveTvmazePage: daySeed(11) % 25,
    friendPickIndex: daySeed(17) % 100
  };

  function computeDailyPicks(excludeOverride = null) {
    const prev = excludeOverride || getYesterdayPicks();
    const activeMusicPool = feedState.listenType === 'All' ? MUSIC_RECS : MUSIC_RECS.filter((m) => m.format === feedState.listenType);
    const activeWatchPool = feedState.watchType === 'All' ? MOVIE_RECS : MOVIE_RECS.filter((w) => w.format === feedState.watchType);
    const activePromptPool = getActivePromptPool(feedState.promptCat);
    const activeUniquePool = feedState.uniquePool.length ? feedState.uniquePool : UNIQUE_ARTICLES;

    feedState.musicIndex = (T && T.pickBestInitialIndex)
      ? T.pickBestInitialIndex(activeMusicPool, (m) => [m.format, m.vibe, m.artist], (m) => 'music:' + m.title, 'Music', (m) => `${m.title} ${m.note}`, daySeed(3), prev.musicKey || null)
      : daySeed(3) % activeMusicPool.length;

    feedState.movieIndex = (T && T.pickBestInitialIndex)
      ? T.pickBestInitialIndex(activeWatchPool, (m) => [m.format, m.genre, m.director], (m) => 'movie:' + m.title, feedState.watchType === 'All' ? null : feedState.watchType, (m) => `${m.title} ${m.note}`, daySeed(7), prev.watchKey || null)
      : daySeed(7) % activeWatchPool.length;

    let fIdx = daySeed(13);
    if (prev.factText && FUN_FACTS.length > 1 && FUN_FACTS[fIdx % FUN_FACTS.length] === prev.factText) fIdx += 1;
    feedState.factIndex = fIdx;

    let pIdx = daySeed(19);
    if (prev.promptText && activePromptPool.length > 1 && activePromptPool[pIdx % activePromptPool.length]?.prompt === prev.promptText) {
      pIdx += 1;
    }
    feedState.promptIndex = pIdx;

    feedState.articleIndex = (T && T.pickBestInitialIndex)
      ? T.pickBestInitialIndex(HISTORY_ARTICLES, (a) => [a.era, a.region], (a) => 'article:' + a.title, 'History Article', (a) => `${a.title} ${a.body}`, daySeed(23), prev.articleKey || null)
      : daySeed(23) % HISTORY_ARTICLES.length;

    feedState.nicheIndex = (T && T.pickBestInitialIndex)
      ? T.pickBestInitialIndex(NICHE_FACTS, (n) => [n.kind], (n) => 'niche:' + n.title, 'Niche Fact', (n) => `${n.title} ${n.fact}`, daySeed(29), prev.nicheKey || null)
      : daySeed(29) % NICHE_FACTS.length;

    feedState.uniqueIndex = (T && T.pickBestInitialIndex)
      ? T.pickBestInitialIndex(activeUniquePool, (u) => [u.topic, u.source], (u) => 'unique:' + u.title, 'Unique Read', (u) => `${u.title} ${u.body}`, daySeed(31), prev.uniqueKey || null)
      : daySeed(31) % activeUniquePool.length;

    const pickedMusic = activeMusicPool[feedState.musicIndex % activeMusicPool.length];
    const pickedMovie = activeWatchPool[feedState.movieIndex % activeWatchPool.length];
    const pickedPrompt = activePromptPool[feedState.promptIndex % activePromptPool.length];
    const pickedArticle = HISTORY_ARTICLES[feedState.articleIndex % HISTORY_ARTICLES.length];
    const pickedNiche = NICHE_FACTS[feedState.nicheIndex % NICHE_FACTS.length];
    const pickedUnique = activeUniquePool[feedState.uniqueIndex % activeUniquePool.length];

    // If today already locked a live Fun Fact earlier today (e.g. post-midnight WIB), restore it cleanly
    const todaySnap = readDailySnapshot();
    if (todaySnap.day === S.todayISO() && todaySnap.picks?.liveFactText && !feedState.factUserRolled && !feedState.liveFactText) {
      feedState.liveFactText = todaySnap.picks.liveFactText;
      feedState.factLive = true;
    }

    saveTodayDailyPicks({
      musicKey: pickedMusic ? 'music:' + pickedMusic.title : '',
      watchKey: pickedMovie ? 'movie:' + pickedMovie.title : '',
      factText: feedState.liveFactText || FUN_FACTS[feedState.factIndex % FUN_FACTS.length],
      promptText: pickedPrompt ? pickedPrompt.prompt : '',
      articleKey: pickedArticle ? 'article:' + pickedArticle.title : '',
      nicheKey: pickedNiche ? 'niche:' + pickedNiche.title : '',
      uniqueKey: pickedUnique ? 'unique:' + pickedUnique.title : ''
    });
  }

  computeDailyPicks();

  // Shared 30-second audio preview player for Live Singles (stops cleanly on card switch)
  let previewAudio = null;
  let previewUrlPlaying = '';

  function stopPreviewAudio() {
    if (previewAudio) {
      try { previewAudio.pause(); previewAudio.currentTime = 0; } catch {}
    }
    previewUrlPlaying = '';
  }

  function togglePreviewAudio(url, onStateChange) {
    if (!url) return;
    if (previewUrlPlaying === url && previewAudio && !previewAudio.paused) {
      stopPreviewAudio();
      if (onStateChange) onStateChange(false);
      return;
    }
    stopPreviewAudio();
    previewAudio = new Audio(url);
    previewUrlPlaying = url;
    previewAudio.onended = () => { previewUrlPlaying = ''; if (onStateChange) onStateChange(false); };
    previewAudio.onerror = () => {
      previewUrlPlaying = '';
      if (onStateChange) onStateChange(false);
      window.AtelierUI?.toast('Preview unavailable for this track—try YouTube or Spotify!');
    };
    previewAudio.play().then(() => { if (onStateChange) onStateChange(true); }).catch(() => {
      previewUrlPlaying = '';
      if (onStateChange) onStateChange(false);
    });
  }

  async function fetchLiveMusicBatch(listenType = 'All') {
    const seeds = T?.getDiscoverySeeds ? T.getDiscoverySeeds('music') : [{ query: 'jazz hop', label: 'Jazz-Hop' }];
    const seed = seeds[feedState.liveMusicSeedIdx % seeds.length];
    feedState.liveMusicSeedIdx += 1;

    const mapSong = (r) => ({
      format: 'Single',
      title: r.trackName,
      artist: r.artistName || 'Unknown Artist',
      vibe: `${r.primaryGenreName || 'Music'}${r.releaseDate ? ' · ' + r.releaseDate.slice(0, 4) : ''}`,
      note: r.collectionName ? `From "${r.collectionName}" — live pick discovered for ${seed.label}.` : `Live track discovered for ${seed.label}.`,
      query: `${r.artistName || ''} ${r.trackName || ''}`.trim(),
      art: r.artworkUrl100 ? r.artworkUrl100.replace('100x100bb', '300x300bb') : '',
      previewUrl: r.previewUrl || '',
      isLive: true,
      liveSeed: seed.label
    });

    const mapAlbum = (r) => ({
      format: 'Album',
      title: r.collectionName,
      artist: r.artistName || 'Unknown Artist',
      vibe: `${r.primaryGenreName || 'Music'}${r.releaseDate ? ' · ' + r.releaseDate.slice(0, 4) : ''}`,
      note: `${r.trackCount ? r.trackCount + ' tracks · ' : ''}Live album discovered for ${seed.label}.`,
      query: `${r.artistName || ''} ${r.collectionName || ''} album`.trim(),
      art: r.artworkUrl100 ? r.artworkUrl100.replace('100x100bb', '300x300bb') : '',
      previewUrl: '',
      isLive: true,
      liveSeed: seed.label
    });

    const encQ = encodeURIComponent(seed.query);
    const items = [];
    if (listenType === 'Single') {
      const data = await fetchWithTimeout(`https://itunes.apple.com/search?term=${encQ}&country=us&media=music&entity=song&limit=22`, 7500);
      (data?.results || []).filter((r) => r.trackName && r.artistName).forEach((r) => items.push(mapSong(r)));
    } else if (listenType === 'Album') {
      const data = await fetchWithTimeout(`https://itunes.apple.com/search?term=${encQ}&country=us&media=music&entity=album&limit=22`, 7500);
      (data?.results || []).filter((r) => r.collectionName && r.artistName).forEach((r) => items.push(mapAlbum(r)));
    } else {
      const [sRes, aRes] = await Promise.allSettled([
        fetchWithTimeout(`https://itunes.apple.com/search?term=${encQ}&country=us&media=music&entity=song&limit=14`, 7500),
        fetchWithTimeout(`https://itunes.apple.com/search?term=${encQ}&country=us&media=music&entity=album&limit=14`, 7500)
      ]);
      const songs = sRes.status === 'fulfilled' ? (sRes.value?.results || []).filter((r) => r.trackName).map(mapSong) : [];
      const albums = aRes.status === 'fulfilled' ? (aRes.value?.results || []).filter((r) => r.collectionName).map(mapAlbum) : [];
      const maxL = Math.max(songs.length, albums.length);
      for (let i = 0; i < maxL; i++) {
        if (songs[i]) items.push(songs[i]);
        if (albums[i]) items.push(albums[i]);
      }
    }

    // Deduplicate & skip dismissed
    const seen = new Set();
    const clean = items.filter((it) => {
      const k = (it.title + '|' + it.artist).toLowerCase();
      if (seen.has(k) || T?.isDismissed?.('music:' + it.title)) return false;
      seen.add(k);
      return true;
    });
    return { items: clean, seed: seed.label };
  }

  async function fetchLiveWatchBatch(watchType = 'All') {
    const items = [];
    let seedLabel = 'Your Taste';

    const fetchLiveMovies = async () => {
      const seeds = T?.getDiscoverySeeds ? T.getDiscoverySeeds('movie') : [{ query: 'Christopher Nolan', label: 'Christopher Nolan' }];
      for (let attempt = 0; attempt < 3; attempt++) {
        const seed = seeds[feedState.liveMovieSeedIdx % seeds.length];
        feedState.liveMovieSeedIdx += 1;
        seedLabel = seed.label;
        const data = await fetchWithTimeout(`https://itunes.apple.com/search?term=${encodeURIComponent(seed.query)}&media=all&limit=25`, 7500);
        const movies = (data?.results || [])
          .filter((r) => r.kind === 'feature-movie' && r.trackName && !T?.isDismissed?.('movie:' + r.trackName))
          .map((r) => {
            const rawDesc = (r.longDescription || r.shortDescription || '').replace(/\s+/g, ' ').trim();
            return {
              format: 'Movie',
              title: r.trackName,
              year: (r.releaseDate || '').slice(0, 4) || 'Film',
              genre: r.primaryGenreName || 'Cinema',
              director: r.artistName || 'Feature Film',
              note: rawDesc ? (rawDesc.slice(0, 185) + (rawDesc.length > 185 ? '…' : '')) : `Live movie discovered for ${seed.label}.`,
              imdbQuery: `${r.trackName} ${(r.releaseDate || '').slice(0, 4)}`.trim(),
              art: r.artworkUrl100 ? r.artworkUrl100.replace('100x100bb', '300x300bb') : '',
              isLive: true,
              liveSeed: seed.label
            };
          });
        if (movies.length >= 2) return movies;
      }
      return [];
    };

    const fetchLiveSeries = async () => {
      const page = feedState.liveTvmazePage % 25;
      feedState.liveTvmazePage += 1;
      const shows = await fetchWithTimeout(`https://api.tvmaze.com/shows?page=${page}`, 8000);
      if (!Array.isArray(shows)) return [];
      const quality = shows
        .filter((sh) => sh && sh.name && (sh.rating?.average || 0) >= 7.6 && sh.summary && !T?.isDismissed?.('movie:' + sh.name))
        .map((sh) => {
          const cleanDesc = stripHTMLTags(sh.summary);
          const genreStr = (sh.genres || []).slice(0, 3).join(' · ') || 'TV Series';
          const net = sh.network?.name || sh.webChannel?.name || 'TV Series';
          return {
            format: 'Series',
            title: sh.name,
            year: (sh.premiered || '').slice(0, 4) || 'Series',
            seasons: `${net} · ★ ${sh.rating.average}`,
            genre: genreStr,
            director: sh.language || 'Series',
            note: cleanDesc.slice(0, 185) + (cleanDesc.length > 185 ? '…' : ''),
            imdbQuery: `${sh.name} TV series`,
            imdbDirect: sh.externals?.imdb ? `https://www.imdb.com/title/${sh.externals.imdb}/` : '',
            art: sh.image?.medium || '',
            isLive: true,
            liveSeed: `TVMaze ★ ${sh.rating.average}`
          };
        });
      // Rank all ~60+ acclaimed shows from this page against the user's Taste Engine!
      if (T?.scoreItem) {
        quality.sort((a, b) => {
          const sa = T.scoreItem([a.format, a.genre], 'movie:' + a.title, 'Series', `${a.title} ${a.note}`) + Math.random() * 1.8;
          const sb = T.scoreItem([b.format, b.genre], 'movie:' + b.title, 'Series', `${b.title} ${b.note}`) + Math.random() * 1.8;
          return sb - sa;
        });
      }
      return quality.slice(0, 22);
    };

    if (watchType === 'Movie') {
      items.push(...await fetchLiveMovies());
    } else if (watchType === 'Series') {
      items.push(...await fetchLiveSeries());
      seedLabel = 'Top-Rated TVMaze Series';
    } else {
      const [mRes, sRes] = await Promise.allSettled([fetchLiveMovies(), fetchLiveSeries()]);
      const mv = mRes.status === 'fulfilled' ? mRes.value : [];
      const sr = sRes.status === 'fulfilled' ? sRes.value : [];
      const maxL = Math.max(mv.length, sr.length);
      for (let i = 0; i < maxL; i++) {
        if (sr[i]) items.push(sr[i]);
        if (mv[i]) items.push(mv[i]);
      }
    }

    const seen = new Set();
    return {
      items: items.filter((x) => {
        const k = x.title.toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      }),
      seed: seedLabel
    };
  }

  function prefetchNextFact() {
    if (feedState.factPrefetch) return;
    fetchWithTimeout('https://uselessfacts.jsph.pl/api/v2/facts/random?language=en', 4000)
      .then((res) => {
        if (res && res.text && res.text !== feedState.liveFactText) {
          feedState.factPrefetch = res.text;
        }
      })
      .catch(() => {});
  }

  function decodeEntities(str) {
    const el = document.createElement('textarea');
    el.innerHTML = str || '';
    return el.value;
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  async function fetchWithTimeout(url, ms = 6500, opts = null) {
    const ctrl = new AbortController();
    const id = setTimeout(() => ctrl.abort(), ms);
    try {
      const fetchOpts = opts ? Object.assign({}, opts, { signal: ctrl.signal }) : { signal: ctrl.signal };
      const res = await fetch(url, fetchOpts);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(id);
    }
  }

  function stripHTMLTags(html) {
    const doc = new DOMParser().parseFromString(html || '', 'text/html');
    return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  }

  const RSS_CACHE_KEY = 'atelier_rss_cache_v1';
  const RSS_TTL_MS = 2 * 60 * 60 * 1000; // 2-hour shared RSS cache

  function readRssCacheStore() {
    try {
      const obj = JSON.parse(localStorage.getItem(RSS_CACHE_KEY) || '{}');
      return (obj && typeof obj === 'object') ? obj : {};
    } catch { return {}; }
  }

  function writeRssCacheEntry(url, items) {
    try {
      const store = readRssCacheStore();
      store[url] = { day: S.todayISO(), ts: Date.now(), items };
      // Keep cache tidy (max 45 feeds)
      const keys = Object.keys(store);
      if (keys.length > 45) {
        keys.sort((a, b) => (store[a].ts || 0) - (store[b].ts || 0)).slice(0, keys.length - 45).forEach((k) => delete store[k]);
      }
      localStorage.setItem(RSS_CACHE_KEY, JSON.stringify(store));
    } catch {}
  }

  function getCachedRssItems(url, limit = 5) {
    const entry = readRssCacheStore()[url];
    if (!entry || !Array.isArray(entry.items) || !entry.items.length) return null;
    if (entry.day !== S.todayISO() || (Date.now() - (entry.ts || 0)) > RSS_TTL_MS) return null;
    return entry.items.slice(0, limit);
  }

  function clearRssCache() {
    try { localStorage.removeItem(RSS_CACHE_KEY); } catch {}
  }

  function parseRssXml(xmlText, limit = 5) {
    try {
      const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
      const nodes = Array.from(doc.querySelectorAll('item, entry'));
      const out = [];
      for (const n of nodes) {
        if (out.length >= limit) break;
        const title = (n.querySelector('title')?.textContent || '').trim();
        let link = (n.querySelector('link')?.textContent || '').trim();
        if (!link) link = n.querySelector('link[href]')?.getAttribute('href') || '';
        const desc = (n.querySelector('description, summary, content')?.textContent || '').trim();
        if (!title || !link || /reddit\.com/i.test(link)) continue;
        out.push({ title, url: link, snippet: stripHTMLTags(desc).slice(0, 180) });
      }
      return out;
    } catch { return []; }
  }

  async function fetchRssFeed(rssUrl, limit = 5, force = false) {
    if (!force) {
      const cached = getCachedRssItems(rssUrl, limit);
      if (cached) return cached;
    }
    let items = [];
    // 1. Prefer local Python RSS bridge when served via server.py
    if (!S.isStaticHost() && (location.protocol === 'http:' || location.protocol === 'https:')) {
      try {
        const local = await fetchWithTimeout(`/api/rss?url=${encodeURIComponent(rssUrl)}&limit=${limit}`, 7000, { cache: 'no-store' });
        if (local && Array.isArray(local.items) && local.items.length) items = local.items;
      } catch {}
    }
    // 2. Public JSON bridge (GitHub Pages primary)
    if (!items.length) {
      try {
        const pub = await fetchWithTimeout(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}`, 6500);
        if (pub && Array.isArray(pub.items) && pub.items.length) {
          items = pub.items.filter((it) => !/reddit\.com/i.test(it.link || '')).slice(0, limit).map((it) => ({
            title: it.title,
            url: it.link,
            snippet: stripHTMLTags(it.description).slice(0, 180)
          }));
        }
      } catch {}
    }
    // 3. Fallback CORS XML proxy if rss2json rate-limits (429) on public hosts
    if (!items.length) {
      try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 7000);
        const r = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(rssUrl)}`, { signal: ctrl.signal });
        clearTimeout(tid);
        if (r.ok) {
          const xml = await r.text();
          items = parseRssXml(xml, limit);
        }
      } catch {}
    }
    if (items.length) writeRssCacheEntry(rssUrl, items);
    return items;
  }

  // Desk feed registry: 1 fast `core: true` flagship source per desk loads upfront (7 feeds instead of 29!),
  // and extra sources for each desk load lazily on demand (cached for 2h across reloads & Sports!).
  const DESK_FEEDS = {
    '🌐 International': [
      { source: 'BBC World',    url: 'https://feeds.bbci.co.uk/news/world/rss.xml', limit: 3, core: true },
      { source: 'NPR News',     url: 'https://feeds.npr.org/1001/rss.xml', limit: 3 },
      { source: 'The Guardian', url: 'https://www.theguardian.com/world/rss', limit: 3 },
      { source: 'Al Jazeera',   url: 'https://www.aljazeera.com/xml/rss/all.xml', limit: 2 },
      { source: 'DW World',     url: 'https://rss.dw.com/rdf/rss-en-world', limit: 2 }
    ],
    '🏛 Politics': [
      { source: 'BBC Politics',      url: 'https://feeds.bbci.co.uk/news/politics/rss.xml', limit: 3, core: true },
      { source: 'NPR Politics',      url: 'https://feeds.npr.org/1014/rss.xml', limit: 3 },
      { source: 'Guardian Politics', url: 'https://www.theguardian.com/politics/rss', limit: 3 }
    ],
    '⚽ Sport': [
      { source: 'BBC Football',   url: 'https://feeds.bbci.co.uk/sport/football/rss.xml', limit: 3, core: true },
      { source: 'ESPN · NBA',     url: 'https://www.espn.com/espn/rss/nba/news', limit: 2 },
      { source: 'ESPN · MMA',     url: 'https://www.espn.com/espn/rss/mma/news', limit: 2 },
      { source: 'HLTV · Esports', url: 'https://www.hltv.org/rss/news', limit: 2 }
    ],
    '🎬 Pop Culture': [
      { source: 'Variety',            url: 'https://variety.com/feed/', limit: 3, core: true },
      { source: 'Guardian Film',      url: 'https://www.theguardian.com/film/rss', limit: 2 },
      { source: 'Guardian Culture',   url: 'https://www.theguardian.com/culture/rss', limit: 2 },
      { source: 'Pitchfork',          url: 'https://pitchfork.com/feed/feed-news/rss', limit: 2 },
      { source: 'NPR Music',          url: 'https://feeds.npr.org/1039/rss.xml', limit: 2 },
      { source: 'Eurogamer',          url: 'https://www.eurogamer.net/feed', limit: 2 },
      { source: 'Anime News Network', url: 'https://www.animenewsnetwork.com/all/rss.xml', limit: 2 }
    ],
    '🔬 Science & Tech': [
      { source: 'BBC Science',  url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml', limit: 3, core: true },
      { source: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index', limit: 3 },
      { source: 'Spaceflight',  kind: 'spaceflight', limit: 2 },
      { source: 'Hacker News',  kind: 'hn', limit: 3 }
    ],
    '🌍 Features': [
      { source: 'National Geographic', url: 'https://news.google.com/rss/search?q=site:nationalgeographic.com&hl=en-US&gl=US&ceid=US:en', limit: 4, core: true, uniqueTopic: 'Nature & Exploration' },
      { source: 'Smithsonian',         url: 'https://www.smithsonianmag.com/rss/latest_articles/', limit: 4, uniqueTopic: 'History & Science' },
      { source: 'Aeon Essays',         url: 'https://aeon.co/feed.rss', limit: 3, uniqueTopic: 'Big Ideas' },
      { source: 'Atlas Obscura',       url: 'https://www.atlasobscura.com/feeds/latest', limit: 3, uniqueTopic: 'Hidden Wonders' },
      { source: 'Quanta Magazine',     url: 'https://www.quantamagazine.org/feed/', limit: 3, uniqueTopic: 'Deep Science' }
    ],
    '🇮🇩 Indonesia': [
      { source: 'BBC Indonesia', url: 'https://feeds.bbci.co.uk/indonesia/rss.xml', limit: 3, core: true },
      { source: 'Tempo.co',      url: 'https://rss.tempo.co/nasional', limit: 2 },
      { source: 'Antara News',   url: 'https://www.antaranews.com/rss/terkini.xml', limit: 2 }
    ]
  };

  function normalizeNewsEntry(title, summary, source, url, tag) {
    const cleanTitle = decodeEntities(title || '').replace(/\s*-\s*National Geographic$/i, '').trim();
    if (!cleanTitle) return null;
    let cleanSum = String(summary || '').replace(/\s+/g, ' ').trim();
    if (cleanSum.toLowerCase().startsWith(cleanTitle.slice(0, 28).toLowerCase())) cleanSum = '';
    return {
      title: cleanTitle,
      summary: cleanSum.slice(0, 175) + (cleanSum.length > 175 ? '…' : ''),
      source,
      url,
      tag
    };
  }

  function mergeNewsEntries(entries, replaceAll = false) {
    const base = replaceAll ? [] : (feedState.newsLive ? feedState.news.slice() : []);
    const seen = new Set(base.map((x) => x.title.toLowerCase()));
    entries.forEach((e) => {
      if (!e || !e.title) return;
      const k = e.title.toLowerCase();
      if (seen.has(k)) return;
      seen.add(k);
      base.push(e);
    });
    if (base.length) {
      feedState.news = base;
      feedState.newsLive = true;
    }
  }

  function mergeUniqueFeatures(items, topic, source) {
    if (!Array.isArray(items) || !items.length) return;
    const seen = new Set(feedState.uniquePool.map((u) => (u.title || '').toLowerCase()));
    const fresh = [];
    items.forEach((it) => {
      const cleanT = decodeEntities(it.title || '').replace(/\s*-\s*National Geographic$/i, '').trim();
      if (!cleanT || seen.has(cleanT.toLowerCase())) return;
      seen.add(cleanT.toLowerCase());
      let body = String(it.snippet || '').trim();
      if (!body || body.toLowerCase().startsWith(cleanT.slice(0, 28).toLowerCase())) body = `Feature report from ${source}.`;
      fresh.push({ topic: topic || 'Feature', source: `${source} · Live`, title: cleanT, body, url: it.url });
    });
    if (fresh.length) {
      feedState.uniquePool = [...fresh, ...feedState.uniquePool];
      if (!feedState.uniqueUserRolled) {
        const prev = getYesterdayPicks();
        feedState.uniqueIndex = (T && T.pickBestInitialIndex)
          ? T.pickBestInitialIndex(feedState.uniquePool, (u) => [u.topic, u.source], (u) => 'unique:' + u.title, 'Unique Read', (u) => `${u.title} ${u.body}`, daySeed(31), prev.uniqueKey || null)
          : daySeed(31) % feedState.uniquePool.length;
        const pickedU = feedState.uniquePool[feedState.uniqueIndex % feedState.uniquePool.length];
        if (pickedU) saveTodayDailyPicks({ uniqueKey: 'unique:' + pickedU.title });
      }
    }
  }

  async function fetchFeedDescriptor(desc, tag, force = false) {
    const out = [];
    if (desc.kind === 'spaceflight') {
      try {
        const data = await fetchWithTimeout(`https://api.spaceflightnewsapi.net/v4/articles/?limit=${desc.limit || 2}`);
        (data?.results || []).forEach((a) => {
          const e = normalizeNewsEntry(a.title, a.summary, a.news_site || 'Space & Science', a.url, tag);
          if (e) out.push(e);
        });
      } catch {}
      return out;
    }
    if (desc.kind === 'hn') {
      try {
        const ids = await fetchWithTimeout('https://hacker-news.firebaseio.com/v0/topstories.json');
        const items = await Promise.all((ids || []).slice(0, desc.limit || 3).map((id) => fetchWithTimeout(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, 4500).catch(() => null)));
        items.filter((x) => x && x.title).forEach((item) => {
          const link = item.url || `https://news.ycombinator.com/item?id=${item.id}`;
          let host = 'Hacker News';
          try { host = new URL(link).hostname.replace(/^www\./, ''); } catch {}
          const e = normalizeNewsEntry(item.title, `${item.score || 0} pts · ${item.descendants || 0} comments on Hacker News.`, host, link, tag);
          if (e) out.push(e);
        });
      } catch {}
      return out;
    }
    const items = await fetchRssFeed(desc.url, desc.limit || 3, force);
    items.forEach((item) => {
      const e = normalizeNewsEntry(item.title, item.snippet, desc.source, item.url, tag);
      if (e) out.push(e);
    });
    if (desc.uniqueTopic && items.length) mergeUniqueFeatures(items, desc.uniqueTopic, desc.source);
    return out;
  }

  async function loadDeskFeeds(deskName, force = false) {
    const defs = DESK_FEEDS[deskName];
    if (!defs || (!force && feedState.loadedDesks[deskName])) return;
    feedState.deskLoading = deskName;
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
    const toFetch = force ? defs : defs.filter((d) => !d.core);
    const results = await Promise.allSettled(toFetch.map((d) => fetchFeedDescriptor(d, deskName, force)));
    const batch = [];
    results.forEach((r) => { if (r.status === 'fulfilled' && Array.isArray(r.value)) batch.push(...r.value); });
    mergeNewsEntries(batch, false);
    feedState.loadedDesks[deskName] = true;
    if (feedState.deskLoading === deskName) feedState.deskLoading = null;
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
  }

  async function expandAllDesksGently() {
    const pending = Object.keys(DESK_FEEDS).filter((d) => !feedState.loadedDesks[d]);
    for (let i = 0; i < pending.length; i += 2) {
      await Promise.allSettled(pending.slice(i, i + 2).map((d) => loadDeskFeeds(d, false)));
    }
  }

  async function loadLiveFeeds(force = false) {
    if (feedState.loading) return;
    if (feedState.loaded && !force) return;
    feedState.loading = true;
    feedState.activeDay = S.todayISO();
    if (force) {
      clearRssCache();
      feedState.loadedDesks = {};
      feedState.radarCache = {};
      feedState.customFeedItems = {};
    }

    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');

    // Only fetch the 7 fast core flagship feeds upfront (1 per desk) — avoids GitHub Pages 429 burst throttling!
    const coreSpecs = [];
    Object.entries(DESK_FEEDS).forEach(([desk, list]) => {
      list.forEach((d) => { if (d.core) coreSpecs.push({ desk, d }); });
    });

    const [coreResList, histRes, triviaRes, factRes] = await Promise.all([
      Promise.allSettled(coreSpecs.map(({ desk, d }) => fetchFeedDescriptor(d, desk, force))),
      fetchWithTimeout(`https://en.wikipedia.org/api/rest_v1/feed/onthisday/selected/${mm}/${dd}`).then((v) => ({ status: 'fulfilled', value: v }), (e) => ({ status: 'rejected', reason: e })),
      fetchWithTimeout('https://opentdb.com/api.php?amount=6&type=multiple').then((v) => ({ status: 'fulfilled', value: v }), (e) => ({ status: 'rejected', reason: e })),
      fetchWithTimeout('https://uselessfacts.jsph.pl/api/v2/facts/today?language=en').then((v) => ({ status: 'fulfilled', value: v }), (e) => ({ status: 'rejected', reason: e }))
    ]);

    const combinedNews = [];
    coreResList.forEach((r) => {
      if (r.status === 'fulfilled' && Array.isArray(r.value)) combinedNews.push(...r.value);
    });

    // Instantly hydrate any secondary desk feeds already warm in our 2-hour localStorage cache (0 extra HTTP calls!)
    if (!force) {
      Object.entries(DESK_FEEDS).forEach(([desk, list]) => {
        let allWarm = true;
        list.forEach((d) => {
          if (d.core) return;
          if (!d.url) { allWarm = false; return; }
          const cached = getCachedRssItems(d.url, d.limit || 3);
          if (cached && cached.length) {
            cached.forEach((it) => {
              const e = normalizeNewsEntry(it.title, it.snippet, d.source, it.url, desk);
              if (e) combinedNews.push(e);
            });
            if (d.uniqueTopic) mergeUniqueFeatures(cached, d.uniqueTopic, d.source);
          } else {
            allWarm = false;
          }
        });
        if (allWarm) feedState.loadedDesks[desk] = true;
      });
    }

    if (combinedNews.length > 0) {
      mergeNewsEntries(combinedNews, true);
    }

    // 2. On This Day in History (Wikipedia REST API)
    if (histRes.status === 'fulfilled' && Array.isArray(histRes.value?.selected) && histRes.value.selected.length) {
      const picks = histRes.value.selected.slice(0, 6).map((ev) => {
        const page = ev.pages && ev.pages[0];
        return {
          year: String(ev.year),
          text: ev.text,
          url: page?.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${mm}_${dd}`,
          label: page?.titles?.normalized || 'Read on Wikipedia'
        };
      });
      feedState.history = picks;
      feedState.historyLive = true;
    }

    // 3. Daily Trivia (Open Trivia DB)
    if (triviaRes.status === 'fulfilled' && Array.isArray(triviaRes.value?.results) && triviaRes.value.results.length) {
      const liveTrivia = triviaRes.value.results.map((q) => {
        const correct = decodeEntities(q.correct_answer);
        const choices = shuffle([correct, ...q.incorrect_answers.map(decodeEntities)]);
        return {
          category: decodeEntities(q.category),
          difficulty: q.difficulty || 'medium',
          question: decodeEntities(q.question),
          correct,
          choices
        };
      });
      feedState.triviaList = liveTrivia;
      feedState.triviaIndex = 0;
      feedState.triviaSelected = null;
      feedState.triviaLive = true;
    }

    // 4. Daily Fun Fact (Useless Facts API — handles UTC-vs-local midnight offset so you always get a fresh fact!)
    if (!feedState.factUserRolled) {
      const prev = getYesterdayPicks();
      const todaySnap = readDailySnapshot();
      const lockedTodayFact = (todaySnap.day === S.todayISO() && todaySnap.picks?.liveFactText) ? todaySnap.picks.liveFactText : '';
      let chosenFact = lockedTodayFact;
      if (!chosenFact && factRes.status === 'fulfilled' && factRes.value?.text) {
        const apiFact = factRes.value.text;
        // If local midnight passed before UTC midnight, facts/today can still return yesterday's fact — pull a fresh one!
        if (prev.factText && apiFact === prev.factText) {
          try {
            const alt = await fetchWithTimeout('https://uselessfacts.jsph.pl/api/v2/facts/random?language=en', 3500);
            chosenFact = (alt && alt.text && alt.text !== prev.factText) ? alt.text : '';
          } catch {}
        } else {
          chosenFact = apiFact;
        }
      }
      if (chosenFact) {
        feedState.liveFactText = chosenFact;
        feedState.factLive = true;
        saveTodayDailyPicks({ factText: chosenFact, liveFactText: chosenFact });
      }
    }
    prefetchNextFact();

    feedState.loaded = true;
    feedState.loading = false;
    feedState.lastRefreshAt = Date.now();

    // Re-render current active view cleanly
    if (window.AtelierUI && typeof window.AtelierUI.refreshCurrentView === 'function') {
      window.AtelierUI.refreshCurrentView();
    }
  }

  function sendToSparks(text, source, medium = 'Writing') {
    S.mutate((s) => {
      s.sparks.unshift({
        id: S.uid('spk'),
        text,
        medium,
        source,
        date: S.todayISO()
      });
    });
    if (window.AtelierUI) {
      window.AtelierUI.toast(`Saved to Creative Studio Sparks!`);
    }
  }

  function getRandomVibeCombo() {
    return {
      music: MUSIC_RECS[Math.floor(Math.random() * MUSIC_RECS.length)],
      movie: MOVIE_RECS[Math.floor(Math.random() * MOVIE_RECS.length)]
    };
  }

  function heartBtnHTML(key, id) {
    const saved = S.isScrapbooked(key);
    return `<button class="btn btn-xs heart-btn ${saved ? 'is-saved' : ''}" id="${id}" title="${saved ? 'Saved in Scrapbook' : 'Save to Scrapbook'}">${saved ? '♥ Saved' : '♡ Save'}</button>`;
  }

  function shareSnippet(title, text, url = '') {
    const shareUrl = url || (location.protocol.startsWith('http') ? location.href.split('#')[0] : 'https://mizqt.github.io/2do/');
    const fullText = `${title}\n${text}${url ? `\n${url}` : ''}\n— via My Atelier (${location.hostname.endsWith('github.io') ? location.href.split('#')[0] : 'https://mizqt.github.io/2do/'})`;
    if (navigator.share) {
      navigator.share({ title, text, url: shareUrl }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(fullText)
        .then(() => window.AtelierUI?.toast('Copied to share! 📤'))
        .catch(() => prompt('Copy to share:', fullText));
    }
  }

  function osmEmbedUrl(lat, lon, zoom = 8) {
    const delta = 180 / Math.pow(2, zoom);
    const left = Math.max(-180, lon - delta);
    const right = Math.min(180, lon + delta);
    const bottom = Math.max(-85, lat - delta * 0.55);
    const top = Math.min(85, lat + delta * 0.55);
    return `https://www.openstreetmap.org/export/embed.html?bbox=${left.toFixed(4)},${bottom.toFixed(4)},${right.toFixed(4)},${top.toFixed(4)}&layer=mapnik&marker=${lat.toFixed(4)},${lon.toFixed(4)}`;
  }

  function renderUniqueArticleCard(prefix = 'dash') {
    const pool = feedState.uniquePool.length ? feedState.uniquePool : UNIQUE_ARTICLES;
    const u = pool[feedState.uniqueIndex % pool.length];
    return `
      <article class="item-card pick-unique">
        <span class="washi-tape tape-mind" aria-hidden="true"></span>
        <div class="item-top" style="align-items:center;">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <span class="pill pill-mind">🌀 Unique Read About Anything</span>
            <span class="pill pill-culture">${esc(u.topic)}</span>
            <span class="pill">${esc(u.source)}</span>
          </div>
          <button type="button" class="btn btn-xs" id="${prefix}-roll-unique">🎲 Surprise Me</button>
        </div>
        <h3 class="item-title" style="font-size:18.5px;">${esc(u.title)}</h3>
        <p class="item-note" style="color:var(--text);font-size:14px;line-height:1.65;">${esc(u.body)}</p>
        <div class="item-footer">
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-xs" id="${prefix}-read-unique">📖 Read Here</button>
            <a class="ext-link-sm" href="${esc(u.url)}" target="_blank" rel="noopener noreferrer">Original ↗</a>
            ${T ? T.renderStarsHTML({ key: 'unique:' + u.title, kind: 'Unique Read', title: u.title, tags: [u.topic, u.source], url: u.url }) : ''}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${heartBtnHTML('unique:' + u.title, `${prefix}-heart-unique`)}
            <button type="button" class="btn btn-ghost btn-xs" id="${prefix}-share-unique" title="Share with a friend">📤</button>
            <button type="button" class="btn btn-xs" id="${prefix}-discuss-unique">💬 Discuss</button>
          </div>
        </div>
      </article>
    `;
  }

  function bindUniqueArticleCard(scopeEl, prefix, rerenderFn) {
    const pool = feedState.uniquePool.length ? feedState.uniquePool : UNIQUE_ARTICLES;
    const u = pool[feedState.uniqueIndex % pool.length];
    const readBtn = scopeEl.querySelector(`#${prefix}-read-unique`);
    if (readBtn) {
      readBtn.addEventListener('click', () => {
        if (window.AtelierReader) window.AtelierReader.open(u.url, u.title, u.body);
      });
    }
    const rollBtn = scopeEl.querySelector(`#${prefix}-roll-unique`);
    if (rollBtn) {
      rollBtn.addEventListener('click', () => {
        feedState.uniqueUserRolled = true;
        feedState.uniqueIndex = T
          ? T.pickSmartNextIndex(pool, feedState.uniqueIndex, (x) => [x.topic, x.source], (x) => 'unique:' + x.title, 'Unique Read')
          : (feedState.uniqueIndex + 1) % pool.length;
        rerenderFn();
      });
    }
    const heartBtn = scopeEl.querySelector(`#${prefix}-heart-unique`);
    if (heartBtn) {
      heartBtn.addEventListener('click', () => {
        const added = S.toggleScrapbook({ key: 'unique:' + u.title, kind: 'Unique Read', title: u.title, subtitle: `${u.topic} · ${u.source}`, body: u.body, url: u.url });
        window.AtelierUI.toast(added ? 'Saved to Scrapbook ♥' : 'Removed from Scrapbook');
      });
    }
    const shareBtn = scopeEl.querySelector(`#${prefix}-share-unique`);
    if (shareBtn) {
      shareBtn.addEventListener('click', () => shareSnippet(`🌀 ${u.title}`, u.body, u.url));
    }
    const discBtn = scopeEl.querySelector(`#${prefix}-discuss-unique`);
    if (discBtn) {
      discBtn.addEventListener('click', () => {
        if (window.AtelierBubble) {
          window.AtelierBubble.openWithPrompt(`Let's discuss this fascinating article: "${u.title}" (${u.topic}). ${u.body}`);
        }
      });
    }
  }

  function getAvailableNewsDesks() {
    const present = new Set(feedState.news.map((n) => n.tag || '🌐 International'));
    const extras = Array.from(present).filter((tg) => !NEWS_DESK_ORDER.includes(tg));
    return [...NEWS_DESK_ORDER.filter((tg) => tg === 'Daily' || tg === 'For You' || present.has(tg)), ...extras];
  }

  function getFilteredNews(limit = null) {
    const list = feedState.news.slice();
    let out;
    if (feedState.newsFilter === 'For You') {
      out = list.sort((a, b) => (T ? T.scoreNewsItem(b) - T.scoreNewsItem(a) : 0));
    } else if (feedState.newsFilter === 'Daily' || feedState.newsFilter === 'All') {
      out = list;
    } else {
      out = list.filter((n) => n.tag === feedState.newsFilter);
    }
    return limit ? out.slice(0, limit) : out;
  }

  /* -------------------------------------------------------
     COMPACT DAILY NEWS HEADLINE STRIP + DISCUSS NEWS BAR
     ------------------------------------------------------- */
  function renderDailyNewsStrip(hostEl) {
    if (!hostEl) return;
    if (!feedState.loaded && !feedState.loading) loadLiveFeeds(false);

    const tags = getAvailableNewsDesks();
    const filtered = getFilteredNews(4);

    hostEl.innerHTML = `
      <div class="news-strip-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="pill pill-wealth">🗞 Daily News · ${S.prettyDate()}</span>
            ${tags.map((tg) => `<button type="button" class="filter-chip ${feedState.newsFilter === tg ? 'active' : ''}" data-strip-tag="${esc(tg)}" style="padding:3px 10px;font-size:11.5px;">${tg === 'Daily' ? '📰 Daily' : tg === 'For You' ? '★ For You' : esc(tg)}</button>`).join('')}
          </div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-ghost btn-xs" id="strip-refresh-news" ${feedState.loading ? 'disabled' : ''}>${feedState.loading ? 'Syncing…' : '↻ Refresh'}</button>
            <button type="button" class="btn btn-xs" id="strip-open-paper">Full Paper →</button>
          </div>
        </div>
        <div class="grid-2" style="gap:10px;">
          ${filtered.map((n, i) => {
            const matchScore = T ? T.scoreNewsItem(n) : 0;
            return `
              <div class="news-mini-row">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                  <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
                    <span class="pill ${newsPillClass(n.tag)}" style="font-size:10.5px;padding:1px 8px;">${esc(n.tag)} · ${esc(n.source)}</span>
                    ${matchScore >= 1.5 ? '<span class="pill pill-craft" style="font-size:10px;padding:1px 7px;">★ Matches your taste</span>' : ''}
                  </div>
                  <div style="display:flex;gap:4px;">
                    <button type="button" class="btn btn-ghost btn-xs" data-strip-read="${i}" title="Read ad-free right here">📖 Read</button>
                    <button type="button" class="btn btn-ghost btn-xs" data-strip-discuss="${i}" title="Discuss this story in the Bubble">💬 Discuss</button>
                  </div>
                </div>
                <a class="ext-link" href="${esc(n.url)}" target="_blank" rel="noopener noreferrer" style="font-size:14px;">${esc(n.title)} ↗</a>
                <p class="item-note" style="font-size:12px;">${esc(n.summary)}</p>
                <div style="margin-top:auto;padding-top:4px;">
                  ${T ? T.renderStarsHTML({ key: 'news:' + n.title, kind: 'News', title: n.title, tags: [n.tag, n.source], url: n.url }) : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <!-- Direct Ask & Discuss Today's News Bar -->
        <form id="form-discuss-news" class="news-discuss-bar">
          <input class="input" name="q" placeholder="💬 Ask a question or discuss today’s news (e.g., Explain the AI chip news simply, what’s the context?)..." style="flex:1;padding:7px 12px;" required />
          <button class="btn btn-primary btn-xs" type="submit">Ask &amp; Discuss</button>
        </form>
      </div>
    `;

    if (T) {
      T.bindStarBars(hostEl);
      T.bindThumbsBars?.(hostEl);
    }

    hostEl.querySelectorAll('[data-strip-tag]').forEach((b) => {
      b.addEventListener('click', () => {
        feedState.newsFilter = b.dataset.stripTag;
        renderDailyNewsStrip(hostEl);
      });
    });
    hostEl.querySelectorAll('[data-strip-read]').forEach((b) => {
      b.addEventListener('click', () => {
        const story = filtered[Number(b.dataset.stripRead)];
        if (story && window.AtelierReader) window.AtelierReader.open(story.url, story.title, story.summary);
      });
    });
    hostEl.querySelectorAll('[data-strip-discuss]').forEach((b) => {
      b.addEventListener('click', () => {
        const story = filtered[Number(b.dataset.stripDiscuss)];
        if (story && window.AtelierBubble) {
          window.AtelierBubble.openWithPrompt(`Let's discuss this news story (${story.source}): "${story.title}". Summary: ${story.summary}. Break down the background, why it matters, and key angles.`);
        }
      });
    });
    hostEl.querySelector('#form-discuss-news').addEventListener('submit', (e) => {
      e.preventDefault();
      const q = new FormData(e.target).get('q').trim();
      if (!q) return;
      const headlines = filtered.map((n) => `• ${n.title} (${n.source})`).join('\n');
      if (window.AtelierBubble) {
        window.AtelierBubble.openWithPrompt(`Question about today’s news: ${q}\n\nToday’s headlines for context:\n${headlines}`);
      }
      e.target.reset();
    });
    hostEl.querySelector('#strip-refresh-news').addEventListener('click', () => {
      loadLiveFeeds(true).then(() => window.AtelierUI.toast('Daily News refreshed!'));
    });
    hostEl.querySelector('#strip-open-paper').addEventListener('click', () => {
      window.AtelierUI.navigate('discover');
    });
  }

  /* -------------------------------------------------------
     COMPACT DASHBOARD WIDGET (Command Center)
     ------------------------------------------------------- */
  function renderDashboardBriefWidget(hostEl) {
    if (!hostEl) return;
    if (!feedState.loaded && !feedState.loading) {
      loadLiveFeeds(false);
    }

    const topHist = feedState.history[0];
    const article = HISTORY_ARTICLES[feedState.articleIndex % HISTORY_ARTICLES.length];
    const niche = NICHE_FACTS[feedState.nicheIndex % NICHE_FACTS.length];

    hostEl.innerHTML = `
      <div class="open-section">
        <!-- Daily History Article + Niche History & Geography Fact -->
        <div class="grid-dashboard">
          <article class="item-card pick-article">
            <span class="washi-tape tape-craft" aria-hidden="true"></span>
            <div class="item-top" style="align-items:center;">
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <span class="pill pill-craft">📜 Daily History</span>
                <span class="pill">${esc(article.era)}</span>
              </div>
              <button class="btn btn-ghost btn-xs" id="btn-roll-article" title="Read another history article">Next ↻</button>
            </div>
            <h3 class="item-title" style="font-size:18px;">${esc(article.title)}</h3>
            <p class="item-note" style="color:var(--text);font-size:14px;line-height:1.65;">${esc(article.body)}</p>
            <div class="item-footer">
              <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
                <a class="ext-link-sm" href="${esc(article.url)}" target="_blank" rel="noopener noreferrer">Wikipedia ↗</a>
                ${T ? T.renderStarsHTML({ key: 'article:' + article.title, kind: 'History Article', title: article.title, tags: [article.era, article.region], url: article.url }) : ''}
              </div>
              <div style="display:flex;gap:6px;">
                ${heartBtnHTML('article:' + article.title, 'btn-heart-article')}
                <button class="btn btn-ghost btn-xs" id="btn-share-article" title="Share with a friend">📤</button>
                <button class="btn btn-ghost btn-xs" id="btn-spark-article" title="Save story idea to Creative Studio">→ Spark</button>
              </div>
            </div>
          </article>

          <aside class="item-card pick-niche">
            <span class="washi-tape tape-body" aria-hidden="true"></span>
            <div class="item-top" style="align-items:center;">
              <span class="pill pill-body">🧭 Niche ${esc(niche.kind)}</span>
              <div style="display:flex;gap:4px;">
                <button class="btn btn-ghost btn-xs" id="btn-toggle-geomap">${feedState.showGeoMap ? '🗺 Hide Map' : '🗺 Map'}</button>
                <button class="btn btn-ghost btn-xs" id="btn-roll-niche">Another ↻</button>
              </div>
            </div>
            <h3 class="item-title">${esc(niche.title)}</h3>
            <p class="item-note" style="color:var(--text);font-size:13.5px;line-height:1.6;">${esc(niche.fact)}</p>
            ${feedState.showGeoMap && niche.lat != null ? `
              <div class="geo-map-wrap">
                <iframe class="geo-map-frame" loading="lazy" title="Map pin for ${esc(niche.title)}" src="${osmEmbedUrl(niche.lat, niche.lon, niche.zoom || 8)}"></iframe>
              </div>
            ` : ''}
            <div class="item-footer">
              <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
                <a class="ext-link-sm" href="${esc(niche.url)}" target="_blank" rel="noopener noreferrer">Rabbit hole ↗</a>
                ${T ? T.renderStarsHTML({ key: 'niche:' + niche.title, kind: 'Niche Fact', title: niche.title, tags: [niche.kind], url: niche.url }) : ''}
              </div>
              <div style="display:flex;gap:6px;">
                ${heartBtnHTML('niche:' + niche.title, 'btn-heart-niche')}
                <button class="btn btn-ghost btn-xs" id="btn-spark-niche">→ Spark</button>
              </div>
            </div>
          </aside>
        </div>

        <!-- Unique Read About Anything -->
        ${renderUniqueArticleCard('dash')}

        <!-- Compact On This Day Strip -->
        <div class="card" style="padding:14px 18px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <span class="pill pill-culture">⏳ On This Day · ${esc(topHist.year)}</span>
            <a class="ext-link-sm" href="${esc(topHist.url)}" target="_blank" rel="noopener noreferrer">${esc(topHist.label)} ↗</a>
          </div>
          <p class="item-note" style="color:var(--text);font-size:13.5px;">${esc(topHist.text)}</p>
        </div>
      </div>
    `;

    if (T) {
      T.bindStarBars(hostEl);
      T.bindThumbsBars?.(hostEl);
    }

    hostEl.querySelector('#btn-toggle-geomap').addEventListener('click', () => {
      feedState.showGeoMap = !feedState.showGeoMap;
      renderDashboardBriefWidget(hostEl);
    });
    bindUniqueArticleCard(hostEl, 'dash', () => renderDashboardBriefWidget(hostEl));

    hostEl.querySelector('#btn-roll-article').addEventListener('click', () => {
      feedState.articleIndex = T
        ? T.pickSmartNextIndex(HISTORY_ARTICLES, feedState.articleIndex, (a) => [a.era, a.region], (a) => 'article:' + a.title, 'History Article')
        : (feedState.articleIndex + 1) % HISTORY_ARTICLES.length;
      renderDashboardBriefWidget(hostEl);
    });
    hostEl.querySelector('#btn-heart-article').addEventListener('click', () => {
      const added = S.toggleScrapbook({ key: 'article:' + article.title, kind: 'History Article', title: article.title, subtitle: `${article.era} · ${article.region}`, body: article.body, url: article.url });
      window.AtelierUI.toast(added ? 'Saved to your Scrapbook ♥' : 'Removed from Scrapbook');
    });
    hostEl.querySelector('#btn-share-article')?.addEventListener('click', () => {
      shareSnippet(`📜 ${article.title} (${article.era})`, article.body, article.url);
    });
    hostEl.querySelector('#btn-spark-article').addEventListener('click', () => {
      sendToSparks(`${article.title} (${article.era}): ${article.body}`, 'Daily History Article', 'Writing');
    });

    hostEl.querySelector('#btn-roll-niche').addEventListener('click', () => {
      feedState.nicheIndex = T
        ? T.pickSmartNextIndex(NICHE_FACTS, feedState.nicheIndex, (x) => [x.kind], (x) => 'niche:' + x.title, 'Niche Fact')
        : (feedState.nicheIndex + 1) % NICHE_FACTS.length;
      renderDashboardBriefWidget(hostEl);
    });
    hostEl.querySelector('#btn-heart-niche').addEventListener('click', () => {
      const added = S.toggleScrapbook({ key: 'niche:' + niche.title, kind: `Niche ${niche.kind}`, title: niche.title, subtitle: niche.kind, body: niche.fact, url: niche.url });
      window.AtelierUI.toast(added ? 'Saved to your Scrapbook ♥' : 'Removed from Scrapbook');
    });
    hostEl.querySelector('#btn-spark-niche').addEventListener('click', () => {
      sendToSparks(`[${niche.kind}] ${niche.title} — ${niche.fact}`, 'Niche History & Geography', 'Writing');
    });
  }

  const TRIVIA_CATS = [
    { id: 'any', label: 'Any Topic' },
    { id: '23',  label: 'History' },
    { id: '22',  label: 'Geography' },
    { id: '15',  label: 'Video Games' },
    { id: '11',  label: 'Film' },
    { id: '12',  label: 'Music' },
    { id: '17',  label: 'Science & Nature' }
  ];

  async function fetchTriviaBatch(catId) {
    feedState.triviaCategory = catId;
    const catParam = catId && catId !== 'any' ? `&category=${catId}` : '';
    try {
      const res = await fetchWithTimeout(`https://opentdb.com/api.php?amount=6&type=multiple${catParam}`, 6500);
      if (Array.isArray(res?.results) && res.results.length) {
        feedState.triviaList = res.results.map((q) => {
          const correct = decodeEntities(q.correct_answer);
          return {
            category: decodeEntities(q.category),
            difficulty: q.difficulty || 'medium',
            question: decodeEntities(q.question),
            correct,
            choices: shuffle([correct, ...q.incorrect_answers.map(decodeEntities)])
          };
        });
        feedState.triviaIndex = 0;
        feedState.triviaSelected = null;
        feedState.triviaLive = true;
      }
    } catch {}
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
  }

  async function loadRadarTopic(topic, lang = 'en') {
    const t = (topic || '').trim();
    if (!t) return;
    const key = `${lang}:${t.toLowerCase()}`;
    feedState.radarTopic = t;
    feedState.radarCache[key] = { loading: true, items: [] };
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
    try {
      let items = [];
      if (!S.isStaticHost() && (location.protocol === 'http:' || location.protocol === 'https:')) {
        try {
          const res = await fetchWithTimeout(`/api/websearch?q=${encodeURIComponent(t)}&lang=${lang}&limit=8`, 7500);
          if (Array.isArray(res?.results) && res.results.length) items = res.results;
        } catch {}
      }
      if (!items.length) {
        const loc = lang === 'id' ? 'hl=id&gl=ID&ceid=ID:id' : 'hl=en-US&gl=US&ceid=US:en';
        const gRss = `https://news.google.com/rss/search?q=${encodeURIComponent(t)}&${loc}`;
        const pub = await fetchWithTimeout(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(gRss)}`, 8000);
        items = (pub?.items || []).filter((it) => !/reddit\.com/i.test(it.link || '')).slice(0, 8).map((it) => {
          let host = 'News';
          try { host = new URL(it.link).hostname.replace(/^www\./, ''); } catch {}
          return { title: it.title, url: it.link, host, snippet: stripHTMLTags(it.description).slice(0, 180) };
        });
      }
      feedState.radarCache[key] = { loading: false, items };
    } catch {
      feedState.radarCache[key] = { loading: false, items: [], error: 'Could not reach live topic radar right now.' };
    }
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
  }

  function turnHeadlineIntoHook(title, source) {
    const twists = [
      'except nobody in town admits it happened twice.',
      'and a secret faction is quietly profiting from the chaos.',
      'leaving a single coded clue at the harbor tavern.',
      'while an unlikely underdog prepares the comeback of the century.'
    ];
    const tw = twists[Math.floor(Math.random() * twists.length)];
    const hookText = `Story Hook (from "${title}"): What if this real headline happened in a hidden world — ${tw}`;
    S.mutate((s) => {
      const camp = Array.isArray(s.ttrpg?.campaigns)
        ? (s.ttrpg.campaigns.find((c) => c.id === s.ttrpg.activeCampaignId) || s.ttrpg.campaigns[0])
        : s.ttrpg;
      if (camp && Array.isArray(camp.journal)) {
        camp.journal.push({ id: S.uid('jrn'), kind: 'gen', time: '🎲 News Hook', text: hookText });
      }
      s.sparks.unshift({ id: S.uid('spk'), text: hookText, medium: 'Writing', source: source || 'Daily News', date: S.todayISO() });
    });
    if (window.AtelierUI) window.AtelierUI.toast('Turned into a Story Hook → TTRPG Journal & Studio Sparks 🎲');
  }

  async function loadCustomFeed(feedObj) {
    feedState.customFeedItems[feedObj.id] = { loading: true, items: [] };
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
    try {
      const items = await fetchRssFeed(feedObj.url, 5);
      feedState.customFeedItems[feedObj.id] = { loading: false, items };
    } catch {
      feedState.customFeedItems[feedObj.id] = { loading: false, items: [], error: 'Could not load feed.' };
    }
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
  }

  /* -------------------------------------------------------
     FULL VIEW: NEWSSTAND, CUSTOM RSS & ENDLESS TRIVIA DESK
     (Zero duplication with Home's Daily Paper highlights!)
     ------------------------------------------------------- */
  function renderDiscover(container) {
    if (!feedState.loaded && !feedState.loading) {
      loadLiveFeeds(false);
    }

    const st = S.getState();
    const nowLabel = new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric' });
    const trivia = feedState.triviaList[feedState.triviaIndex % feedState.triviaList.length];
    const links = st.newsLinks || [];
    const customFeeds = st.customFeeds || [];
    const categories = ['All', ...Array.from(new Set(links.map((l) => l.category)))];
    const filteredLinks = links.filter((l) => feedState.linkCategory === 'All' || l.category === feedState.linkCategory);

    // News Section Desks — Daily Briefing front page + dedicated Politics, International, Sport, Pop Culture, Science & Tech, Features, Indonesia
    const newsTags = getAvailableNewsDesks();
    if (!newsTags.includes(feedState.newsFilter)) feedState.newsFilter = 'Daily';
    const deskCounts = {};
    feedState.news.forEach((n) => {
      const k = n.tag || '🌐 International';
      deskCounts[k] = (deskCounts[k] || 0) + 1;
    });

    const isFrontPage = feedState.newsFilter === 'Daily' || feedState.newsFilter === 'For You';
    const allFilteredNews = getFilteredNews();
    const buildDigestTop = (list, count = 6) => {
      const scored = list.map((it) => ({ it, sc: (T ? T.scoreNewsItem(it) : 0) }));
      scored.sort((a, b) => b.sc - a.sc);
      const picked = [];
      const tagCount = {};
      // First pass: 1 top headline per desk so Daily Briefing spans International, Politics, Sport, Pop Culture, Science & Tech, Features & Indonesia
      scored.forEach(({ it }) => {
        if (picked.length >= count) return;
        const tg = it.tag || '🌐 International';
        if ((tagCount[tg] || 0) < 1) {
          picked.push(it);
          tagCount[tg] = (tagCount[tg] || 0) + 1;
        }
      });
      scored.forEach(({ it }) => {
        if (picked.length >= count) return;
        if (!picked.includes(it)) picked.push(it);
      });
      return picked;
    };

    const isDigestMode = isFrontPage && feedState.newsMode !== 'all';
    const filteredNews = isDigestMode ? buildDigestTop(allFilteredNews, 6) : allFilteredNews;
    const readInList = filteredNews.filter((n) => S.isNewsRead?.(n.title)).length;
    const allCaughtUp = filteredNews.length > 0 && readInList === filteredNews.length;
    const readLaterList = st.readLater || [];
    const unreadLaterCount = readLaterList.filter((x) => !x.done).length;

    const deskHeading = feedState.newsFilter === 'Daily'
      ? (isDigestMode ? `🗞 Daily Briefing · ${nowLabel}` : `🗞 All Daily Headlines · ${nowLabel}`)
      : feedState.newsFilter === 'For You'
        ? `★ For You · ${nowLabel}`
        : `${feedState.newsFilter} · ${nowLabel}`;

    const newsHTML = filteredNews.map((item, idx) => {
      const matchScore = T ? T.scoreNewsItem(item) : 0;
      const isRead = S.isNewsRead?.(item.title);
      const inLater = S.isInReadLater?.(item.url || item.title);
      return `
        <article class="news-item ${isRead ? 'is-read' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <span class="pill ${newsPillClass(item.tag)}">${esc(item.tag || 'Brief')}</span>
              ${matchScore >= 1.5 ? '<span class="pill pill-craft" style="font-size:10.5px;">★ For You</span>' : ''}
              <span class="text-muted" style="font-size:11.5px;">${esc(item.source)}</span>
            </div>
            <div style="display:flex;gap:4px;align-items:center;">
              <button type="button" class="btn btn-ghost btn-xs ${inLater ? 'is-bookmarked' : ''}" data-news-later="${idx}" title="${inLater ? 'Remove from Read Later' : 'Save to Read Later'}">${inLater ? '🔖 Saved' : '🔖 Later'}</button>
              <button type="button" class="btn btn-ghost btn-xs ${isRead ? 'is-read-btn' : ''}" data-news-done="${idx}" title="${isRead ? 'Mark unread' : 'Mark as read'}">${isRead ? '✓ Read' : '○ Read'}</button>
            </div>
          </div>
          <a class="ext-link news-headline-link" href="${esc(item.url)}" data-news-open="${idx}" target="_blank" rel="noopener noreferrer">${esc(item.title)} ↗</a>
          <p class="item-note">${esc(item.summary)}</p>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;flex-wrap:wrap;gap:8px;">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <button type="button" class="btn btn-xs" data-news-read="${idx}">📖 Read</button>
              ${T ? T.renderStarsHTML({ key: 'news:' + item.title, kind: 'News', title: item.title, tags: [item.tag, item.source], url: item.url }) : ''}
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              <button class="btn btn-ghost btn-xs" data-news-tldr="${idx}" title="3-bullet TL;DR">⚡ TL;DR</button>
              <button class="btn btn-ghost btn-xs" data-news-discuss="${idx}" title="Discuss">💬 Discuss</button>
              <button class="btn btn-ghost btn-xs" data-news-hook="${idx}" title="Story hook">🎲 Hook</button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    // Trivia choices
    const answered = feedState.triviaSelected !== null;
    const choicesHTML = trivia.choices.map((ch, idx) => {
      let cls = 'trivia-choice';
      if (answered) {
        if (ch === trivia.correct) cls += ' is-correct';
        else if (ch === feedState.triviaSelected) cls += ' is-wrong';
      }
      return `<button class="${cls}" data-trivia-choice="${idx}" ${answered ? 'disabled' : ''}>${esc(ch)}</button>`;
    }).join('');

    // History timeline
    const historyHTML = feedState.history.map((ev, idx) => `
      <div class="history-row">
        <div class="history-year">${esc(ev.year)}</div>
        <div class="history-body">
          <div style="font-size:13.5px;">${esc(ev.text)}</div>
          <div style="display:flex;gap:10px;align-items:center;margin-top:5px;flex-wrap:wrap;">
            <a class="ext-link-sm" href="${esc(ev.url)}" target="_blank" rel="noopener noreferrer">${esc(ev.label)} ↗</a>
            <button class="btn btn-ghost btn-xs" data-hist-spark="${idx}" title="Save historical moment as inspiration">→ Spark</button>
          </div>
        </div>
      </div>
    `).join('');

    // Custom RSS Feeds section
    const customFeedsHTML = customFeeds.length ? customFeeds.map((f) => {
      const slot = feedState.customFeedItems[f.id];
      const itemsHTML = slot?.loading
        ? '<div class="text-muted" style="font-size:12px;">Loading feed…</div>'
        : (slot?.items?.length
            ? slot.items.map((it, idx) => `
                <div class="log-row" style="padding:8px 11px;">
                  <div class="log-left" style="flex:1;">
                    <a class="ext-link-sm" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer" style="font-size:13.5px;">${esc(it.title)} ↗</a>
                    ${it.snippet ? `<div class="text-muted" style="font-size:11.5px;">${esc(it.snippet.slice(0, 120))}…</div>` : ''}
                  </div>
                  <button type="button" class="btn btn-xs" data-cf-read="${f.id}|${idx}">📖 Read</button>
                </div>
              `).join('')
            : `<div class="text-muted" style="font-size:12px;">${esc(slot?.error || 'Click Load to fetch latest posts.')}</div>`);

      return `
        <div class="item-card" style="gap:8px;">
          <div class="item-top" style="align-items:center;">
            <strong>📡 ${esc(f.name)}</strong>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-xs" data-cf-load="${f.id}">↻ Load</button>
              <button type="button" class="btn btn-ghost btn-xs text-danger" data-cf-del="${f.id}">✕</button>
            </div>
          </div>
          <div class="stack" style="gap:6px;">${itemsHTML}</div>
        </div>
      `;
    }).join('') : '<div class="text-muted" style="font-size:13px;">No custom RSS feeds yet—add any blog, gaming site, or magazine RSS URL below (or click a 1-click starter)!</div>';

    // Curated Hyperlinks Directory
    const linksHTML = filteredLinks.map((l) => `
      <div class="link-tile">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
          <span class="pill pill-craft">${esc(l.category)}</span>
          <button class="btn btn-ghost btn-xs text-danger" data-del-link="${l.id}" title="Remove link">✕</button>
        </div>
        <a class="ext-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.title)} ↗</a>
        <p class="item-note">${esc(l.desc || l.url)}</p>
      </div>
    `).join('') || '<div class="empty-state">No links in this category yet. Add one below!</div>';

    const rawSub = feedState.newsSubTab || 'headlines';
    const sub = ['radar', 'rss', 'links'].includes(rawSub) ? 'feeds' : rawSub;
    const radarTopics = st.newsRadar || ['Premier League', 'NBA', 'Indie Games', 'History'];
    const activeRadar = feedState.radarTopic || radarTopics[0] || '';
    const radarKey = `${feedState.radarLang}:${activeRadar.toLowerCase()}`;
    if (sub === 'feeds' && activeRadar && !feedState.radarCache[radarKey]) {
      loadRadarTopic(activeRadar, feedState.radarLang);
    }
    const radarSlot = feedState.radarCache[radarKey] || { loading: false, items: [] };

    container.innerHTML = `
      <!-- Focused 4-Tab Newsstand Switcher -->
      <div class="filter-bar" style="justify-content:space-between;">
        <div class="filter-bar">
          <button type="button" class="filter-chip ${sub === 'headlines' ? 'active' : ''}" data-news-sub="headlines">🗞 Paper (${readInList}/${filteredNews.length})</button>
          <button type="button" class="filter-chip ${sub === 'later' ? 'active' : ''}" data-news-sub="later">🔖 Read Later (${unreadLaterCount})</button>
          <button type="button" class="filter-chip ${sub === 'trivia' ? 'active' : ''}" data-news-sub="trivia">❓ Trivia &amp; History</button>
          <button type="button" class="filter-chip ${sub === 'feeds' ? 'active' : ''}" data-news-sub="feeds">📡 Feeds &amp; Radar</button>
        </div>
        <button class="btn btn-ghost btn-xs" id="btn-refresh-feeds" ${feedState.loading ? 'disabled' : ''}>
          ${feedState.loading ? 'Refreshing…' : '↻ Refresh'}
        </button>
      </div>

      ${sub === 'feeds' ? `
        <section class="card" style="border-color:var(--craft);">
          <div class="card-header" style="flex-wrap:wrap;">
            <h2 class="card-title">📡 Custom Topic Radar</h2>
            <div style="display:flex;gap:6px;align-items:center;">
              <button type="button" class="btn btn-xs" id="btn-radar-lang">${feedState.radarLang === 'id' ? '🇮🇩 Indonesia' : '🇬🇧 English First'}</button>
              ${activeRadar ? `<button type="button" class="btn btn-ghost btn-xs" id="btn-radar-reload">↻</button>` : ''}
            </div>
          </div>
          <div class="filter-bar" style="margin-bottom:10px;">
            ${radarTopics.map((tp) => `
              <span class="filter-chip ${tp === activeRadar ? 'active' : ''}" style="display:inline-flex;align-items:center;gap:5px;padding-right:7px;">
                <button type="button" data-pick-radar="${esc(tp)}" style="background:none;border:none;color:inherit;font:inherit;cursor:pointer;padding:0;">${esc(tp)}</button>
                <button type="button" class="tag-x" data-del-radar="${esc(tp)}" title="Remove topic">×</button>
              </span>
            `).join('')}
          </div>
          <details class="atelier-drawer" style="margin-bottom:14px;">
            <summary>+ Pin a new radar topic</summary>
            <form id="form-add-radar" class="inline-form" style="margin-top:10px;">
              <input class="input" name="topic" placeholder="Pin any topic (e.g., F1, Bouldering, Jakarta Food, Elden Ring, MMA)..." style="flex:1;padding:7px 12px;" required />
              <button class="btn btn-primary btn-xs" type="submit">+ Pin Topic</button>
            </form>
          </details>
          ${radarSlot.loading
            ? `<div class="empty-state">Scanning live headlines for “${esc(activeRadar)}”…</div>`
            : (radarSlot.items?.length
                ? `<div class="grid-2" style="gap:10px;">
                    ${radarSlot.items.map((it, idx) => `
                      <div class="news-mini-row">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                          <span class="pill pill-craft" style="font-size:10.5px;padding:1px 8px;">${esc(it.host || 'Web')}</span>
                          <div style="display:flex;gap:4px;">
                            <button type="button" class="btn btn-ghost btn-xs" data-radar-later="${idx}" title="Save to Read Later">🔖</button>
                            <button type="button" class="btn btn-ghost btn-xs" data-radar-read="${idx}">📖 Read</button>
                            <button type="button" class="btn btn-ghost btn-xs" data-radar-tldr="${idx}">⚡ TL;DR</button>
                            <button type="button" class="btn btn-ghost btn-xs" data-radar-hook="${idx}">🎲 Hook</button>
                          </div>
                        </div>
                        <a class="ext-link" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer" style="font-size:14px;">${esc(it.title)} ↗</a>
                        ${it.snippet ? `<p class="item-note" style="font-size:12px;">${esc(it.snippet)}</p>` : ''}
                      </div>
                    `).join('')}
                  </div>`
                : `<div class="empty-state">${esc(radarSlot.error || 'Pick or pin a topic above to scan live headlines!')}</div>`)}
        </section>

        <details class="atelier-drawer-card" data-feeds-drawer="rss" ${feedState.feedsDrawer?.rss ? 'open' : ''}>
          <summary>
            <span>📻 Custom RSS Feeds</span>
            <span class="drawer-meta">${customFeeds.length} saved · 1-click starters inside</span>
          </summary>
          <div class="drawer-card-body">
            <div class="filter-bar" style="margin-bottom:12px;">
              <span class="text-muted" style="font-size:11.5px;">1-click add:</span>
              <button type="button" class="btn btn-ghost btn-xs" data-quick-rss="National Geographic|https://news.google.com/rss/search?q=site:nationalgeographic.com&hl=en-US&gl=US&ceid=US:en">+ 🌍 NatGeo</button>
              <button type="button" class="btn btn-ghost btn-xs" data-quick-rss="Smithsonian|https://www.smithsonianmag.com/rss/latest_articles/">+ 🏛 Smithsonian</button>
              <button type="button" class="btn btn-ghost btn-xs" data-quick-rss="Aeon Essays|https://aeon.co/feed.rss">+ 🧠 Aeon</button>
              <button type="button" class="btn btn-ghost btn-xs" data-quick-rss="The Guardian|https://www.theguardian.com/world/rss">+ 📰 Guardian</button>
              <button type="button" class="btn btn-ghost btn-xs" data-quick-rss="NPR News|https://feeds.npr.org/1001/rss.xml">+ 📻 NPR</button>
              <button type="button" class="btn btn-ghost btn-xs" data-quick-rss="BBC Football|https://feeds.bbci.co.uk/sport/football/rss.xml">+ ⚽ Football</button>
              <button type="button" class="btn btn-ghost btn-xs" data-quick-rss="ESPN NBA|https://www.espn.com/espn/rss/nba/news">+ 🏀 NBA</button>
              <button type="button" class="btn btn-ghost btn-xs" data-quick-rss="BBC Indonesia|https://feeds.bbci.co.uk/indonesia/rss.xml">+ 🇮🇩 BBC ID</button>
            </div>
            <div class="stack" style="gap:12px;margin-bottom:14px;">${customFeedsHTML}</div>
            <form id="form-add-rss" class="inline-form">
              <input class="input" name="name" placeholder="Feed name (e.g., GameSpot, Aeon)" style="width:200px;" required />
              <input class="input" type="url" name="url" placeholder="https://example.com/rss.xml" style="flex:1;min-width:220px;" required />
              <button class="btn btn-primary btn-sm" type="submit">+ Add RSS Feed</button>
            </form>
          </div>
        </details>

        <details class="atelier-drawer-card" data-feeds-drawer="links" ${feedState.feedsDrawer?.links ? 'open' : ''}>
          <summary>
            <span>🔗 Curated News &amp; Curiosity Links</span>
            <span class="drawer-meta">${links.length} sites</span>
          </summary>
          <div class="drawer-card-body">
            <div class="filter-bar" style="margin-bottom:12px;">
              ${categories.map((c) => `<button class="filter-chip ${feedState.linkCategory === c ? 'active' : ''}" data-link-cat="${esc(c)}">${esc(c)}</button>`).join('')}
            </div>
            <div class="grid-2" style="margin-bottom:14px;">${linksHTML}</div>
            <details class="atelier-drawer">
              <summary>+ Add a website or publication link</summary>
              <form id="form-add-link" class="form-grid" style="margin-top:10px;">
                <div class="field-group"><label class="field-label">Site / News Name</label><input class="input" name="title" placeholder="e.g., Quanta Magazine, Ars Technica" required /></div>
                <div class="field-group"><label class="field-label">URL</label><input class="input" type="url" name="url" placeholder="https://..." required /></div>
                <div class="field-group">
                  <label class="field-label">Category</label>
                  <select class="select" name="category">
                    <option>Short News</option>
                    <option>Science &amp; Tech</option>
                    <option>History &amp; Deep Reads</option>
                    <option>Creative &amp; Art</option>
                    <option>Culture &amp; Games</option>
                    <option>🇮🇩 Indonesia</option>
                  </select>
                </div>
                <div class="field-group"><label class="field-label">Short Note</label><input class="input" name="desc" placeholder="Why it's worth reading..." /></div>
                <div class="field-group" style="justify-content:flex-end;"><button class="btn btn-primary" type="submit">+ Add Link</button></div>
              </form>
            </details>
          </div>
        </details>
      ` : ''}

      ${sub === 'later' ? `
        <section class="card">
          <div class="card-header" style="flex-wrap:wrap;">
            <h2 class="card-title">🔖 Read Later (${unreadLaterCount} unread)</h2>
          </div>
          <details class="atelier-drawer" style="margin-bottom:14px;">
            <summary>+ Save an article URL manually</summary>
            <form id="form-add-later" class="inline-form" style="margin-top:10px;">
              <input class="input" name="title" placeholder="Article title..." style="flex:1;min-width:160px;" required />
              <input class="input" name="url" type="url" placeholder="https://..." style="flex:1;min-width:180px;" required />
              <button class="btn btn-primary btn-sm" type="submit">+ Save</button>
            </form>
          </details>
          ${readLaterList.length ? `
            <div class="stack" style="gap:0;">
              ${readLaterList.map((it) => `
                <div class="log-row ${it.done ? 'is-read' : ''}">
                  <button type="button" class="check-box ${it.done ? 'checked' : ''}" data-later-done="${esc(it.id)}" title="Mark done">${it.done ? '✓' : ''}</button>
                  <div class="log-left" style="flex:1;">
                    <a class="ext-link news-headline-link" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer" style="font-size:14.5px;">${esc(it.title)} ↗</a>
                    <div class="text-muted" style="font-size:12px;">${it.source ? esc(it.source) + ' · ' : ''}${esc(it.addedAt || '')}</div>
                    ${it.summary ? `<div class="text-muted" style="font-size:12.5px;margin-top:2px;">${esc(it.summary)}</div>` : ''}
                  </div>
                  <div class="log-right">
                    ${it.url ? `<button type="button" class="btn btn-xs" data-later-read="${esc(it.id)}">📖 Read</button>` : ''}
                    <button type="button" class="btn btn-ghost btn-xs text-danger" data-later-del="${esc(it.id)}" title="Remove">✕</button>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : '<div class="empty-state">No saved articles yet. Tap 🔖 Later on any news story or web guide.</div>'}
        </section>
      ` : ''}

      ${sub === 'headlines' ? `
        <section class="card">
          <div class="card-header" style="flex-wrap:wrap;">
            <div>
              <h2 class="card-title">${esc(deskHeading)}</h2>
              <div class="text-muted" style="font-size:12px;margin-top:3px;">
                ${feedState.deskLoading === feedState.newsFilter ? 'Loading extra sources for this desk…' : (allCaughtUp ? '✓ Caught up in this section.' : `${readInList} of ${filteredNews.length} read`)} · <span data-daily-countdown>${esc(formatNextRefresh())}</span>
              </div>
            </div>
            <div class="filter-bar">
              ${isFrontPage ? `
                <button type="button" class="filter-chip ${isDigestMode ? 'active' : ''}" data-news-mode="digest">📰 Top 6 Briefing</button>
                <button type="button" class="filter-chip ${!isDigestMode ? 'active' : ''}" data-news-mode="all">All (${allFilteredNews.length})</button>
              ` : `
                <button type="button" class="btn btn-ghost btn-xs" data-disc-news-tag="Daily">↩ Daily Briefing</button>
              `}
              <button type="button" class="btn btn-ghost btn-xs ${feedState.showNewsAsk ? 'is-open' : ''}" id="btn-toggle-news-ask" title="Ask a question about today's headlines">💬 Ask</button>
            </div>
          </div>
          <div class="filter-bar" style="margin-bottom:14px;">
            ${newsTags.map((tg) => {
              const label = tg === 'Daily' ? '📰 Daily' : tg === 'For You' ? '★ For You' : `${tg} (${deskCounts[tg] || 0})`;
              return `<button type="button" class="filter-chip ${feedState.newsFilter === tg ? 'active' : ''}" data-disc-news-tag="${esc(tg)}" style="padding:4px 10px;font-size:11.5px;">${esc(label)}</button>`;
            }).join('')}
          </div>
          ${feedState.showNewsAsk ? `
            <form id="disc-discuss-news" class="news-discuss-bar" style="margin:0 0 14px;padding-top:0;border-top:none;">
              <input class="input" name="q" placeholder="Ask a question about ${esc(feedState.newsFilter === 'Daily' ? 'today’s news' : feedState.newsFilter)}..." style="flex:1;padding:7px 12px;" required autofocus />
              <button class="btn btn-primary btn-xs" type="submit">Discuss</button>
            </form>
          ` : ''}
          ${allCaughtUp && isDigestMode ? `
            <div class="oracle-answer-box" style="margin:0 0 14px;border-left-color:var(--body);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <strong style="font-size:14px;color:var(--body);">✓ You finished today’s 6-story Daily Briefing.</strong>
              <button type="button" class="btn btn-xs" data-news-mode="all">Browse All ${allFilteredNews.length} Headlines →</button>
            </div>
          ` : ''}
          <div class="grid-2" style="gap:10px 36px;">${newsHTML}</div>
        </section>
      ` : ''}

      ${sub === 'trivia' ? `
        <section class="grid-2">
          <div class="card" style="border-color:var(--mind);">
            <div class="card-header" style="flex-wrap:wrap;">
              <h2 class="card-title">🧠 Endless Trivia</h2>
              <select class="select" id="sel-trivia-cat" style="width:155px;padding:4px 8px;font-size:12px;">
                ${TRIVIA_CATS.map((tc) => `<option value="${tc.id}" ${feedState.triviaCategory === tc.id ? 'selected' : ''}>${tc.label}</option>`).join('')}
              </select>
            </div>
            <div style="margin-bottom:8px;"><span class="pill pill-mind">${esc(trivia.category)} · ${esc(trivia.difficulty)}</span></div>
            <div style="font-size:15px;font-weight:700;margin-bottom:12px;line-height:1.45;">
              ${esc(trivia.question)}
            </div>
            <div class="stack" style="gap:8px;margin-bottom:12px;">${choicesHTML}</div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="text-muted" style="font-size:12px;">
                ${answered
                  ? (feedState.triviaSelected === trivia.correct ? 'Nice! Spot on!' : `Correct answer: ${esc(trivia.correct)}`)
                  : `Total solved: ${st.triviaSolved || 0}`}
              </span>
              <button class="btn btn-primary btn-sm" id="btn-next-trivia">Next Trivia →</button>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h2 class="card-title">⏳ On This Day (${esc(nowLabel)})</h2>
              <span class="pill pill-culture">${feedState.history.length} moments</span>
            </div>
            <div class="stack" style="gap:10px;max-height:380px;overflow-y:auto;">${historyHTML}</div>
          </div>
        </section>
      ` : ''}
    `;

    // Events (guarded cleanly per active sub-tab)
    if (T) T.bindStarBars(container);

    container.querySelectorAll('[data-news-sub]').forEach((b) => {
      b.addEventListener('click', () => { feedState.newsSubTab = b.dataset.newsSub; renderDiscover(container); });
    });

    container.querySelector('#btn-toggle-news-ask')?.addEventListener('click', () => {
      feedState.showNewsAsk = !feedState.showNewsAsk;
      renderDiscover(container);
    });

    container.querySelectorAll('[data-feeds-drawer]').forEach((det) => {
      det.addEventListener('toggle', () => {
        if (!feedState.feedsDrawer) feedState.feedsDrawer = {};
        feedState.feedsDrawer[det.dataset.feedsDrawer] = det.open;
      });
    });

    const triviaSel = container.querySelector('#sel-trivia-cat');
    if (triviaSel) triviaSel.addEventListener('change', (e) => fetchTriviaBatch(e.target.value));

    const discForm = container.querySelector('#disc-discuss-news');
    if (discForm) {
      discForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const q = new FormData(e.target).get('q').trim();
        if (!q) return;
        const headlines = filteredNews.slice(0, 5).map((n) => `• ${n.title} (${n.source})`).join('\n');
        if (window.AtelierBubble) window.AtelierBubble.openWithPrompt(`Question about today’s news: ${q}\n\nToday’s headlines:\n${headlines}`);
        e.target.reset();
      });
    }

    container.querySelectorAll('[data-news-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        feedState.newsMode = b.dataset.newsMode;
        S.saveNavPref?.('newsMode', feedState.newsMode);
        renderDiscover(container);
        if (feedState.newsMode === 'all') expandAllDesksGently();
      });
    });

    container.querySelectorAll('[data-news-done]').forEach((b) => {
      b.addEventListener('click', () => {
        const story = filteredNews[Number(b.dataset.newsDone)];
        if (story) S.toggleReadNews?.(story.title);
      });
    });

    container.querySelectorAll('[data-news-open]').forEach((a) => {
      a.addEventListener('click', () => {
        const story = filteredNews[Number(a.dataset.newsOpen)];
        if (story) S.toggleReadNews?.(story.title, true);
      });
    });

    container.querySelectorAll('[data-news-later]').forEach((b) => {
      b.addEventListener('click', () => {
        const story = filteredNews[Number(b.dataset.newsLater)];
        if (!story) return;
        const added = S.toggleReadLater?.({ title: story.title, url: story.url, source: story.source, summary: story.summary });
        window.AtelierUI?.toast(added ? 'Saved to 🔖 Read Later' : 'Removed from Read Later');
      });
    });

    container.querySelectorAll('[data-radar-later]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = radarSlot.items?.[Number(b.dataset.radarLater)];
        if (!it) return;
        const added = S.toggleReadLater?.({ title: it.title, url: it.url, source: it.host || activeRadar, summary: it.snippet || '' });
        window.AtelierUI?.toast(added ? 'Saved to 🔖 Read Later' : 'Removed from Read Later');
      });
    });

    const addLaterForm = container.querySelector('#form-add-later');
    if (addLaterForm) {
      addLaterForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const url = fd.get('url').trim();
        let host = '';
        try { host = new URL(url).hostname.replace(/^www\./, ''); } catch {}
        S.toggleReadLater?.({ title: fd.get('title').trim(), url, source: host });
        window.AtelierUI?.toast('Added to 🔖 Read Later');
      });
    }
    container.querySelectorAll('[data-later-done]').forEach((b) => {
      b.addEventListener('click', () => S.toggleReadLaterDone?.(b.dataset.laterDone));
    });
    container.querySelectorAll('[data-later-del]').forEach((b) => {
      b.addEventListener('click', () => S.removeReadLater?.(b.dataset.laterDel));
    });
    container.querySelectorAll('[data-later-read]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = readLaterList.find((x) => x.id === b.dataset.laterRead);
        if (it && window.AtelierReader) window.AtelierReader.open(it.url, it.title, it.summary || '');
      });
    });

    container.querySelectorAll('[data-news-read]').forEach((b) => {
      b.addEventListener('click', () => {
        const story = filteredNews[Number(b.dataset.newsRead)];
        if (story && window.AtelierReader) {
          S.toggleReadNews?.(story.title, true);
          T?.recordSignal?.([story.tag, story.source], 0.7);
          window.AtelierReader.open(story.url, story.title, story.summary);
        }
      });
    });

    container.querySelectorAll('[data-news-tldr]').forEach((b) => {
      b.addEventListener('click', () => {
        const story = filteredNews[Number(b.dataset.newsTldr)];
        if (story && window.AtelierBubble) {
          T?.recordSignal?.([story.tag, story.source], 0.7);
          window.AtelierBubble.openWithPrompt(`Give me a crisp 3-bullet TL;DR in plain language for (${story.source}): "${story.title}". Summary: ${story.summary}`);
        }
      });
    });

    container.querySelectorAll('[data-news-hook]').forEach((b) => {
      b.addEventListener('click', () => {
        const story = filteredNews[Number(b.dataset.newsHook)];
        if (story) turnHeadlineIntoHook(story.title, story.source);
      });
    });

    // Custom Topic Radar handlers
    container.querySelectorAll('[data-pick-radar]').forEach((b) => {
      b.addEventListener('click', () => loadRadarTopic(b.dataset.pickRadar, feedState.radarLang));
    });
    container.querySelectorAll('[data-del-radar]').forEach((b) => {
      b.addEventListener('click', () => {
        const rm = b.dataset.delRadar;
        if (feedState.radarTopic === rm) feedState.radarTopic = '';
        S.mutate((s) => { s.newsRadar = (s.newsRadar || radarTopics).filter((x) => x !== rm); });
      });
    });
    const radarLangBtn = container.querySelector('#btn-radar-lang');
    if (radarLangBtn) {
      radarLangBtn.addEventListener('click', () => {
        feedState.radarLang = feedState.radarLang === 'en' ? 'id' : 'en';
        if (activeRadar) loadRadarTopic(activeRadar, feedState.radarLang);
        else renderDiscover(container);
      });
    }
    const radarReloadBtn = container.querySelector('#btn-radar-reload');
    if (radarReloadBtn) radarReloadBtn.addEventListener('click', () => loadRadarTopic(activeRadar, feedState.radarLang));
    const radarForm = container.querySelector('#form-add-radar');
    if (radarForm) {
      radarForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const topic = new FormData(e.target).get('topic').trim();
        if (!topic) return;
        S.mutate((s) => {
          if (!Array.isArray(s.newsRadar)) s.newsRadar = radarTopics.slice();
          if (!s.newsRadar.includes(topic)) s.newsRadar.unshift(topic);
        });
        loadRadarTopic(topic, feedState.radarLang);
      });
    }
    container.querySelectorAll('[data-radar-read]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = radarSlot.items?.[Number(b.dataset.radarRead)];
        if (it && window.AtelierReader) window.AtelierReader.open(it.url, it.title, it.snippet || '');
      });
    });
    container.querySelectorAll('[data-radar-tldr]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = radarSlot.items?.[Number(b.dataset.radarTldr)];
        if (it && window.AtelierBubble) window.AtelierBubble.openWithPrompt(`Give me a crisp 3-bullet TL;DR on "${it.title}" (${it.host || 'Web'}). ${it.snippet || ''}`);
      });
    });
    container.querySelectorAll('[data-radar-hook]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = radarSlot.items?.[Number(b.dataset.radarHook)];
        if (it) turnHeadlineIntoHook(it.title, it.host || 'Radar');
      });
    });

    container.querySelectorAll('[data-news-discuss]').forEach((b) => {
      b.addEventListener('click', () => {
        const story = filteredNews[Number(b.dataset.newsDiscuss)];
        if (story && window.AtelierBubble) {
          window.AtelierBubble.openWithPrompt(`Let's discuss this news story (${story.source}): "${story.title}". Summary: ${story.summary}. Break down the context, why it matters, and key perspectives.`);
        }
      });
    });

    const addFeed = (name, url) => {
      const fObj = { id: S.uid('rss'), name, url };
      S.mutate((s) => {
        if (!s.customFeeds) s.customFeeds = [];
        s.customFeeds.unshift(fObj);
      });
      loadCustomFeed(fObj);
    };
    const rssForm = container.querySelector('#form-add-rss');
    if (rssForm) {
      rssForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        addFeed(fd.get('name').trim(), fd.get('url').trim());
        window.AtelierUI.toast('Custom RSS feed added!');
      });
    }
    container.querySelectorAll('[data-quick-rss]').forEach((b) => {
      b.addEventListener('click', () => {
        const [name, url] = b.dataset.quickRss.split('|');
        addFeed(name, url);
        window.AtelierUI.toast(`Added ${name} RSS feed!`);
      });
    });
    container.querySelectorAll('[data-cf-load]').forEach((b) => {
      b.addEventListener('click', () => {
        const f = customFeeds.find((x) => x.id === b.dataset.cfLoad);
        if (f) loadCustomFeed(f);
      });
    });
    container.querySelectorAll('[data-cf-del]').forEach((b) => {
      b.addEventListener('click', () => {
        S.mutate((s) => { s.customFeeds = (s.customFeeds || []).filter((x) => x.id !== b.dataset.cfDel); });
      });
    });
    container.querySelectorAll('[data-cf-read]').forEach((b) => {
      b.addEventListener('click', () => {
        const [fid, idx] = b.dataset.cfRead.split('|');
        const it = feedState.customFeedItems[fid]?.items?.[Number(idx)];
        if (it && window.AtelierReader) window.AtelierReader.open(it.url, it.title, it.snippet);
      });
    });

    container.querySelector('#btn-refresh-feeds').addEventListener('click', () => {
      const activeDesk = DESK_FEEDS[feedState.newsFilter] ? feedState.newsFilter : null;
      loadLiveFeeds(true).then(() => {
        if (activeDesk) loadDeskFeeds(activeDesk, true);
        window.AtelierUI.toast('Newsstand feeds refreshed!');
      });
    });

    container.querySelectorAll('[data-disc-news-tag]').forEach((b) => {
      b.addEventListener('click', () => {
        feedState.newsFilter = b.dataset.discNewsTag;
        renderDiscover(container);
        if (DESK_FEEDS[feedState.newsFilter] && !feedState.loadedDesks[feedState.newsFilter]) {
          loadDeskFeeds(feedState.newsFilter, false);
        }
      });
    });

    container.querySelectorAll('[data-news-spark]').forEach((b) => {
      b.addEventListener('click', () => {
        const item = filteredNews[Number(b.dataset.newsSpark)];
        if (item) sendToSparks(`${item.title} — ${item.summary}`, item.source, 'Writing');
      });
    });

    container.querySelectorAll('[data-hist-spark]').forEach((b) => {
      b.addEventListener('click', () => {
        const ev = feedState.history[Number(b.dataset.histSpark)];
        if (ev) sendToSparks(`[${ev.year}] ${ev.text}`, 'On This Day in History', 'Writing');
      });
    });

    container.querySelectorAll('[data-trivia-choice]').forEach((b) => {
      b.addEventListener('click', () => {
        if (feedState.triviaSelected !== null) return;
        const chosen = trivia.choices[Number(b.dataset.triviaChoice)];
        feedState.triviaSelected = chosen;
        const isCorrect = chosen === trivia.correct;
        S.mutate((s) => { s.triviaSolved = (s.triviaSolved || 0) + 1; });
        window.AtelierUI.toast(isCorrect ? 'Spot on! Nicely done!' : `Good try! Answer: ${trivia.correct}`);
      });
    });

    const nextTriviaBtn = container.querySelector('#btn-next-trivia');
    if (nextTriviaBtn) {
      nextTriviaBtn.addEventListener('click', () => {
        feedState.triviaIndex += 1;
        feedState.triviaSelected = null;
        if (feedState.triviaIndex >= feedState.triviaList.length) {
          fetchTriviaBatch(feedState.triviaCategory);
        } else {
          renderDiscover(container);
        }
      });
    }

    container.querySelectorAll('[data-link-cat]').forEach((b) => {
      b.addEventListener('click', () => { feedState.linkCategory = b.dataset.linkCat; renderDiscover(container); });
    });

    container.querySelectorAll('[data-del-link]').forEach((b) => {
      b.addEventListener('click', () => {
        S.mutate((s) => { s.newsLinks = (s.newsLinks || []).filter((x) => x.id !== b.dataset.delLink); });
      });
    });

    const addLinkForm = container.querySelector('#form-add-link');
    if (addLinkForm) {
      addLinkForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        S.mutate((s) => {
          if (!s.newsLinks) s.newsLinks = [];
          s.newsLinks.unshift({ id: S.uid('lnk'), title: fd.get('title').trim(), url: fd.get('url').trim(), category: fd.get('category'), desc: fd.get('desc').trim() });
        });
        window.AtelierUI.toast('Link added to your Newsstand!');
      });
    }
  }

  /* -------------------------------------------------------
     DAILY PICKS WIDGET FOR HOME (Music · Movie · Fun Fact)
     ------------------------------------------------------- */
  function renderDashboardPicksWidget(hostEl) {
    if (!hostEl) return;
    if (!feedState.loaded && !feedState.loading) {
      loadLiveFeeds(false);
    }

    const listenType = ['All', 'Album', 'Single'].includes(feedState.listenType) ? feedState.listenType : 'All';
    const curatedMusicPool = listenType === 'All' ? MUSIC_RECS : MUSIC_RECS.filter((m) => m.format === listenType);
    const liveMusicFiltered = listenType === 'All' ? feedState.liveMusicPool : feedState.liveMusicPool.filter((m) => m.format === listenType);
    const useLiveMusic = feedState.musicLiveMode && liveMusicFiltered.length > 0;
    const musicPool = useLiveMusic ? liveMusicFiltered : curatedMusicPool;
    const music = useLiveMusic
      ? (musicPool[feedState.liveMusicIndex % musicPool.length] || curatedMusicPool[0])
      : (musicPool[feedState.musicIndex % musicPool.length] || MUSIC_RECS[0]);
    const isSingle = music.format === 'Single';
    const musicReason = music.isLive
      ? `🌐 Live pick for “${music.liveSeed}”`
      : (T?.explainPick ? T.explainPick([music.format, music.vibe, music.artist], 'music:' + music.title, 'Music', `${music.title} ${music.note}`) : '');

    const watchType = ['All', 'Movie', 'Series'].includes(feedState.watchType) ? feedState.watchType : 'All';
    const curatedWatchPool = watchType === 'All' ? MOVIE_RECS : MOVIE_RECS.filter((w) => w.format === watchType);
    const liveWatchFiltered = watchType === 'All' ? feedState.liveWatchPool : feedState.liveWatchPool.filter((w) => w.format === watchType);
    const useLiveWatch = feedState.watchLiveMode && liveWatchFiltered.length > 0;
    const watchPool = useLiveWatch ? liveWatchFiltered : curatedWatchPool;
    const movie = useLiveWatch
      ? (watchPool[feedState.liveWatchIndex % watchPool.length] || curatedWatchPool[0])
      : (watchPool[feedState.movieIndex % watchPool.length] || MOVIE_RECS[0]);
    const isSeries = movie.format === 'Series';
    const watchReason = movie.isLive
      ? `🌐 Live pick · ${movie.liveSeed}`
      : (T?.explainPick ? T.explainPick([movie.format, movie.genre, movie.director], 'movie:' + movie.title, watchType === 'All' ? null : watchType, `${movie.title} ${movie.note}`) : '');

    const friendPicks = T?.getFriendPicks ? T.getFriendPicks() : [];
    const activeFriendPick = friendPicks.length ? friendPicks[feedState.friendPickIndex % friendPicks.length] : null;
    const factText = feedState.liveFactText || FUN_FACTS[feedState.factIndex % FUN_FACTS.length];
    const validCatIds = WRITING_PROMPT_CATS.map((c) => c.id);
    const activePromptCat = validCatIds.includes(feedState.promptCat) ? feedState.promptCat : 'daily_journal';
    const catPool = activePromptCat === 'random_genre'
      ? WRITING_PROMPTS.filter((p) => p.cat === 'random_genre' || p.cat === 'surreal_fiction')
      : WRITING_PROMPTS.filter((p) => p.cat === activePromptCat);
    const activePool = catPool.length ? catPool : WRITING_PROMPTS;
    const writing = activePromptCat === 'custom'
      ? { tag: 'Own Prompt', prompt: feedState.customPromptText || 'Write your own custom prompt or story title below…' }
      : (feedState.remixedPrompt || activePool[feedState.promptIndex % activePool.length]);
    const wordCount = (feedState.writingDraft.trim() ? feedState.writingDraft.trim().split(/\s+/).length : 0);

    const ytMusicUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(music.query)}`;
    const spMusicUrl = `https://open.spotify.com/search/${encodeURIComponent(music.query)}`;
    const lbMovieUrl = isSeries
      ? `https://www.themoviedb.org/search/tv?query=${encodeURIComponent(movie.title)}`
      : `https://letterboxd.com/search/${encodeURIComponent(movie.title)}/`;
    const imdbMovieUrl = movie.imdbDirect || `https://www.imdb.com/find/?q=${encodeURIComponent(movie.imdbQuery)}`;
    const isPlayingPreview = Boolean(music.previewUrl && previewUrlPlaying === music.previewUrl && previewAudio && !previewAudio.paused);

    hostEl.innerHTML = `
      <div class="open-section">
        <div class="section-head">
          <h2 class="section-heading">Today’s Picks</h2>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span class="text-muted" style="font-size:12px;" data-daily-countdown>${esc(formatNextRefresh())}</span>
            <span class="pill pill-craft">${S.prettyDate()}</span>
          </div>
        </div>
        <div class="editorial-pair" style="padding-top:6px;">
          <!-- Daily Music Recommendation (Albums & Singles + Live Discovery) -->
          <div class="item-card pick-music">
            <div class="pick-head-row">
              <span class="pill pill-craft">${isSingle ? '🎵 Single' : '💿 Album'}</span>
              <div style="display:flex;gap:4px;align-items:center;">
                <button class="btn btn-xs ${useLiveMusic ? 'btn-live-active' : 'btn-ghost'}" id="btn-live-music" title="Discover fresh live music from iTunes based on your taste" ${feedState.musicLiveLoading ? 'disabled' : ''}>${feedState.musicLiveLoading ? '⏳' : (useLiveMusic ? '🌐 More' : '🌐 Live')}</button>
                ${useLiveMusic ? '<button class="btn btn-ghost btn-xs" id="btn-curated-music" title="Back to curated picks">↩</button>' : ''}
                <button class="btn btn-ghost btn-xs" id="btn-skip-music" title="Not my vibe — skip & show less like this">👎</button>
                <button class="btn btn-ghost btn-xs" id="btn-roll-music" title="Next music pick (${musicPool.length} in deck)">Next ↻</button>
              </div>
            </div>
            <div class="pick-filter-row">
              <button type="button" class="filter-chip ${listenType === 'All' ? 'active' : ''}" data-listen-type="All" style="padding:2px 8px;font-size:11px;">All</button>
              <button type="button" class="filter-chip ${listenType === 'Album' ? 'active' : ''}" data-listen-type="Album" style="padding:2px 8px;font-size:11px;">Albums</button>
              <button type="button" class="filter-chip ${listenType === 'Single' ? 'active' : ''}" data-listen-type="Single" style="padding:2px 8px;font-size:11px;">Singles</button>
            </div>
            <div class="pick-media-row">
              ${music.art ? `<img class="pick-cover-art" src="${esc(music.art)}" alt="${esc(music.title)}" loading="lazy" />` : ''}
              <div style="min-width:0;flex:1;">
                <h3 class="item-title">${esc(music.title)}</h3>
                <div class="text-muted" style="font-size:12.5px;">${esc(music.artist)} · ${esc(music.vibe)}</div>
                ${musicReason ? `<div class="pick-reason">${esc(musicReason)}</div>` : ''}
              </div>
            </div>
            <p class="item-note">${esc(music.note)}</p>
            ${music.previewUrl ? `
              <div>
                <button type="button" class="btn btn-xs ${isPlayingPreview ? 'btn-primary' : ''}" id="btn-preview-music">
                  ${isPlayingPreview ? '⏸ Stop 30s Preview' : '▶ Play 30s Preview'}
                </button>
              </div>
            ` : ''}
            ${T ? T.renderStarsHTML({ key: 'music:' + music.title, kind: 'Music', title: `${music.title} — ${music.artist}`, tags: [music.format, music.vibe, music.artist], url: ytMusicUrl }) : ''}
            <div class="item-footer">
              <div style="display:flex;gap:10px;">
                <a class="ext-link-sm" href="${ytMusicUrl}" target="_blank" rel="noopener noreferrer">YouTube ↗</a>
                <a class="ext-link-sm" href="${spMusicUrl}" target="_blank" rel="noopener noreferrer">Spotify ↗</a>
              </div>
              <div style="display:flex;gap:5px;">
                ${heartBtnHTML('music:' + music.title, 'btn-heart-music')}
                <button class="btn btn-ghost btn-xs" id="btn-pin-music" title="Pin to Currently Into (Listening)">📌</button>
                <button class="btn btn-ghost btn-xs" id="btn-share-music" title="Share ${isSingle ? 'single' : 'album'} with a friend">📤</button>
                <button class="btn btn-xs" id="btn-spark-music" title="Save music vibe to Creative Studio">→ Spark</button>
              </div>
            </div>
          </div>

          <!-- Daily Watch Recommendation (Movies & TV Series + Live Discovery) -->
          <div class="item-card pick-movie">
            <div class="pick-head-row">
              <span class="pill pill-culture">${isSeries ? '📺 Series' : '🎬 Movie'}</span>
              <div style="display:flex;gap:4px;align-items:center;">
                <button class="btn btn-xs ${useLiveWatch ? 'btn-live-active' : 'btn-ghost'}" id="btn-live-watch" title="Discover fresh live movies & TV series based on your taste" ${feedState.watchLiveLoading ? 'disabled' : ''}>${feedState.watchLiveLoading ? '⏳' : (useLiveWatch ? '🌐 More' : '🌐 Live')}</button>
                ${useLiveWatch ? '<button class="btn btn-ghost btn-xs" id="btn-curated-watch" title="Back to curated picks">↩</button>' : ''}
                <button class="btn btn-ghost btn-xs" id="btn-skip-movie" title="Not my vibe — skip & show less like this">👎</button>
                <button class="btn btn-ghost btn-xs" id="btn-roll-movie" title="Next watch pick (${watchPool.length} in deck)">Next ↻</button>
              </div>
            </div>
            <div class="pick-filter-row">
              <button type="button" class="filter-chip ${watchType === 'All' ? 'active' : ''}" data-watch-type="All" style="padding:2px 8px;font-size:11px;">All</button>
              <button type="button" class="filter-chip ${watchType === 'Movie' ? 'active' : ''}" data-watch-type="Movie" style="padding:2px 8px;font-size:11px;">Movies</button>
              <button type="button" class="filter-chip ${watchType === 'Series' ? 'active' : ''}" data-watch-type="Series" style="padding:2px 8px;font-size:11px;">Series</button>
            </div>
            <div class="pick-media-row">
              ${movie.art ? `<img class="pick-poster-art" src="${esc(movie.art)}" alt="${esc(movie.title)}" loading="lazy" />` : ''}
              <div style="min-width:0;flex:1;">
                <h3 class="item-title">${esc(movie.title)} <span class="text-muted" style="font-size:13px;font-weight:500;">(${esc(movie.year)})</span></h3>
                <div class="text-muted" style="font-size:12.5px;">${isSeries && movie.seasons ? `${esc(movie.seasons)} · ` : ''}${esc(movie.director)} · ${esc(movie.genre)}</div>
                ${watchReason ? `<div class="pick-reason">${esc(watchReason)}</div>` : ''}
              </div>
            </div>
            <p class="item-note">${esc(movie.note)}</p>
            ${T ? T.renderStarsHTML({ key: 'movie:' + movie.title, kind: isSeries ? 'Series' : 'Movie', title: `${movie.title} (${movie.year})`, tags: [movie.format, movie.genre, movie.director], url: lbMovieUrl }) : ''}
            <div class="item-footer">
              <div style="display:flex;gap:10px;">
                <a class="ext-link-sm" href="${lbMovieUrl}" target="_blank" rel="noopener noreferrer">${isSeries ? 'TMDB ↗' : 'Letterboxd ↗'}</a>
                <a class="ext-link-sm" href="${imdbMovieUrl}" target="_blank" rel="noopener noreferrer">IMDb ↗</a>
              </div>
              <div style="display:flex;gap:5px;">
                ${heartBtnHTML('movie:' + movie.title, 'btn-heart-movie')}
                <button class="btn btn-ghost btn-xs" id="btn-pin-movie" title="Pin to Currently Into (Watching)">📌</button>
                <button class="btn btn-ghost btn-xs" id="btn-share-movie" title="Share pick with a friend">📤</button>
                <button class="btn btn-primary btn-xs" id="btn-vault-movie">+ List</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Daily Fun Fact (Full-width Editorial Strip) -->
        <div class="item-card pick-fact editorial-strip" style="margin-top:8px;">
          <span class="washi-tape tape-body" aria-hidden="true"></span>
          <div class="item-top">
            <span class="pill pill-body">✦ Fun Fact${feedState.factLive && feedState.liveFactText ? ' · Live' : ''}</span>
            <button class="btn btn-ghost btn-xs" id="btn-roll-fact" title="Show another fun fact" ${feedState.factLoading ? 'disabled' : ''}>${feedState.factLoading ? '⏳' : 'Another ↻'}</button>
          </div>
          <p class="item-note" style="color:var(--text);font-size:14px;line-height:1.6;margin:0;">${esc(factText)}</p>
          <div class="item-footer">
            ${T && T.renderThumbsHTML ? T.renderThumbsHTML({ key: 'fact:' + factText.slice(0, 48), kind: 'Fun Fact', title: factText.slice(0, 72) + (factText.length > 72 ? '…' : ''), tags: ['Curiosity', 'Fun Fact'] }) : '<span></span>'}
            <div style="display:flex;gap:5px;">
              ${heartBtnHTML('fact:' + factText.slice(0, 48), 'btn-heart-fact')}
              <button class="btn btn-ghost btn-xs" id="btn-share-fact" title="Share fun fact with a friend">📤</button>
              <button class="btn btn-xs" id="btn-spark-fact" title="Save fact as a Creative Spark">→ Spark</button>
            </div>
          </div>
        </div>

        <!-- Daily 30-Second Brain Warmup (Rotates Every Midnight) -->
        ${renderDailyWarmupHTML()}

        ${activeFriendPick ? `
          <div class="item-card friend-pick-strip" style="margin-top:8px;border-color:var(--mind);">
            <span class="washi-tape tape-mind" aria-hidden="true"></span>
            <div class="item-top" style="align-items:center;flex-wrap:wrap;">
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                <span class="pill pill-mind">🎁 Picked by ${esc(activeFriendPick.from)}</span>
                <span class="pill pill-craft">${esc(activeFriendPick.kind)}</span>
                <span class="text-muted" style="font-size:12px;">(${(feedState.friendPickIndex % friendPicks.length) + 1}/${friendPicks.length})</span>
              </div>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                ${friendPicks.length > 1 ? '<button class="btn btn-ghost btn-xs" id="btn-next-friend-pick">Next ↻</button>' : ''}
                <button class="btn btn-ghost btn-xs" id="btn-pin-friend-pick" title="Pin to Currently Into">📌</button>
                <button class="btn btn-ghost btn-xs" id="btn-search-friend-pick" title="Look up in Search">🔍 Look Up</button>
                ${activeFriendPick.url ? `<a class="btn btn-xs" href="${esc(activeFriendPick.url)}" target="_blank" rel="noopener noreferrer">Open ↗</a>` : ''}
                <button class="btn btn-ghost btn-xs text-danger" id="btn-done-friend-pick" title="Remove from friend queue">✕</button>
              </div>
            </div>
            <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:15.5px;">${esc(activeFriendPick.title)}</strong>
              ${activeFriendPick.sub ? `<span class="text-muted" style="font-size:12.5px;">· ${esc(activeFriendPick.sub)}</span>` : ''}
            </div>
          </div>
        ` : ''}

        <!-- Daily Writing Prompt (Lined Notebook Card) -->
        <div class="item-card pick-writing" style="margin-top:8px;">
          <span class="washi-tape tape-mind" aria-hidden="true"></span>
          <div class="item-top" style="align-items:center;">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <span class="pill pill-mind">✎ Daily Writing Prompt</span>
              <span class="pill pill-craft">${esc(writing.tag)}</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${(activePromptCat === 'surreal_fiction' || activePromptCat === 'random_genre') ? '<button class="btn btn-xs" id="btn-remix-prompt" title="Generate a brand-new procedural surreal premise">🎰 Remix Wild</button>' : ''}
              ${activePromptCat !== 'custom' ? `<button class="btn btn-ghost btn-xs" id="btn-roll-prompt" title="Roll another prompt">${activePromptCat === 'random_genre' ? '🎲 Roll Random Genre' : 'New Prompt ↻'}</button>` : ''}
            </div>
          </div>
          <!-- Prompt Style / Mood Options -->
          <div class="filter-bar" style="margin:2px 0 4px;">
            ${WRITING_PROMPT_CATS.map((c) => `
              <button type="button" class="filter-chip ${activePromptCat === c.id ? 'active' : ''}" data-prompt-cat="${c.id}" style="padding:3px 10px;font-size:11.5px;">${c.label}</button>
            `).join('')}
          </div>
          ${activePromptCat === 'custom'
            ? `<input class="input" id="custom-prompt-input" value="${esc(feedState.customPromptText)}" placeholder="Type your own prompt, scene title, or question..." style="font-weight:700;" />`
            : `<div class="writing-prompt-text">“${esc(writing.prompt)}”</div>`}
          <textarea class="textarea writing-pad" id="daily-writing-input" placeholder="Start writing...">${esc(feedState.writingDraft)}</textarea>
          <div class="item-footer" style="border-top:none;padding-top:2px;">
            <span class="text-muted" id="writing-word-count" style="font-size:12px;">${wordCount} ${wordCount === 1 ? 'word' : 'words'}</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="btn btn-ghost btn-xs" id="btn-clear-writing">Clear</button>
              <button class="btn btn-xs" id="btn-writing-ttrpg" title="Send this prompt or scene to your Solo TTRPG Journal">🎲 → TTRPG</button>
              <button class="btn btn-primary btn-xs" id="btn-save-writing">Save to Studio</button>
            </div>
          </div>
        </div>

        <!-- Food Recommendation Near Me (+ Why!) -->
        <div id="home-food-host"></div>
      </div>
    `;

    if (T) {
      T.bindStarBars(hostEl);
      T.bindThumbsBars?.(hostEl);
    }

    hostEl.querySelector('#btn-pin-music')?.addEventListener('click', () => {
      S.pinCurrentlyInto?.('listening', `${music.artist} — ${music.title}`);
      window.AtelierUI?.toast(`Pinned "${music.title}" to ♫ Listening! 📌`);
    });
    hostEl.querySelector('#btn-pin-movie')?.addEventListener('click', () => {
      S.pinCurrentlyInto?.('watching', `${movie.title} (${movie.year})`);
      window.AtelierUI?.toast(`Pinned "${movie.title}" to 🎬 Watching! 📌`);
    });
    hostEl.querySelector('#btn-share-music')?.addEventListener('click', () => shareSnippet(`${isSingle ? '🎵 Listen Single' : '💿 Listen Album'}: ${music.title} — ${music.artist}`, music.note, ytMusicUrl));
    hostEl.querySelector('#btn-share-movie')?.addEventListener('click', () => shareSnippet(`${isSeries ? '📺 Watch Series' : '🎬 Watch'}: ${movie.title} (${movie.year})`, movie.note, lbMovieUrl));
    hostEl.querySelector('#btn-share-fact')?.addEventListener('click', () => shareSnippet('✦ Fun Fact', factText));

    hostEl.querySelector('#btn-preview-music')?.addEventListener('click', () => {
      togglePreviewAudio(music.previewUrl, () => renderDashboardPicksWidget(hostEl));
    });

    hostEl.querySelector('#btn-live-music')?.addEventListener('click', async () => {
      stopPreviewAudio();
      feedState.musicLiveLoading = true;
      renderDashboardPicksWidget(hostEl);
      try {
        const res = await fetchLiveMusicBatch(listenType);
        if (res.items.length) {
          feedState.liveMusicPool = res.items;
          feedState.liveMusicIndex = 0;
          feedState.musicLiveMode = true;
          window.AtelierUI?.toast(`🌐 Found ${res.items.length} live picks for “${res.seed}”!`);
        } else {
          window.AtelierUI?.toast('No live tracks found for that seed—trying another next click!');
        }
      } catch {
        window.AtelierUI?.toast('Live music fetch timed out—showing curated picks.');
      } finally {
        feedState.musicLiveLoading = false;
        renderDashboardPicksWidget(hostEl);
      }
    });

    hostEl.querySelector('#btn-curated-music')?.addEventListener('click', () => {
      stopPreviewAudio();
      feedState.musicLiveMode = false;
      renderDashboardPicksWidget(hostEl);
    });

    const advanceMusic = () => {
      stopPreviewAudio();
      if (useLiveMusic) {
        feedState.liveMusicIndex = (feedState.liveMusicIndex + 1) % musicPool.length;
      } else {
        feedState.musicIndex = T
          ? T.pickSmartNextIndex(musicPool, feedState.musicIndex, (m) => [m.format, m.vibe, m.artist], (m) => 'music:' + m.title, 'Music', (m) => `${m.title} ${m.note}`, 'Music:' + listenType)
          : (feedState.musicIndex + 1) % musicPool.length;
      }
      renderDashboardPicksWidget(hostEl);
    };

    hostEl.querySelector('#btn-skip-music')?.addEventListener('click', () => {
      T?.dismissItem?.({ key: 'music:' + music.title, tags: [music.format, music.vibe, music.artist] });
      window.AtelierUI?.toast('Skipped — dialing down similar music picks 👎');
      advanceMusic();
    });

    hostEl.querySelectorAll('[data-listen-type]').forEach((b) => {
      b.addEventListener('click', () => {
        stopPreviewAudio();
        const nextType = b.dataset.listenType;
        if (nextType === feedState.listenType) return;
        feedState.listenType = nextType;
        if (S.saveNavPref) S.saveNavPref('listenType', nextType);
        if (feedState.musicLiveMode) {
          const liveNext = nextType === 'All' ? feedState.liveMusicPool : feedState.liveMusicPool.filter((m) => m.format === nextType);
          if (!liveNext.length) feedState.musicLiveMode = false;
          feedState.liveMusicIndex = 0;
        }
        const nextPool = nextType === 'All' ? MUSIC_RECS : MUSIC_RECS.filter((m) => m.format === nextType);
        feedState.musicIndex = (T && T.pickBestInitialIndex)
          ? T.pickBestInitialIndex(nextPool, (m) => [m.format, m.vibe, m.artist], (m) => 'music:' + m.title, 'Music', (m) => `${m.title} ${m.note}`, daySeed(3), getYesterdayPicks().musicKey || null)
          : daySeed(3) % nextPool.length;
        renderDashboardPicksWidget(hostEl);
      });
    });

    hostEl.querySelector('#btn-roll-music').addEventListener('click', advanceMusic);

    hostEl.querySelector('#btn-heart-music').addEventListener('click', () => {
      const added = S.toggleScrapbook({ key: 'music:' + music.title, kind: isSingle ? 'Single' : 'Music', title: music.title, subtitle: `${music.artist} · ${music.vibe}`, body: music.note, url: ytMusicUrl });
      if (added) T?.recordSignal?.([music.format, music.vibe, music.artist], 1.2);
      window.AtelierUI.toast(added ? `Saved ${isSingle ? 'single' : 'album'} to Scrapbook ♥` : 'Removed from Scrapbook');
    });

    hostEl.querySelector('#btn-spark-music').addEventListener('click', () => {
      sendToSparks(`Listening inspiration: "${music.title}" by ${music.artist} (${music.vibe}) — ${music.note}`, 'Daily Music Pick', 'Music');
    });

    hostEl.querySelector('#btn-heart-movie').addEventListener('click', () => {
      const added = S.toggleScrapbook({ key: 'movie:' + movie.title, kind: isSeries ? 'Series' : 'Movie', title: `${movie.title} (${movie.year})`, subtitle: `${isSeries && movie.seasons ? movie.seasons + ' · ' : ''}${movie.director} · ${movie.genre}`, body: movie.note, url: lbMovieUrl });
      if (added) T?.recordSignal?.([movie.format, movie.genre, movie.director], 1.2);
      window.AtelierUI.toast(added ? `Saved ${isSeries ? 'series' : 'movie'} to Scrapbook ♥` : 'Removed from Scrapbook');
    });

    hostEl.querySelector('#btn-live-watch')?.addEventListener('click', async () => {
      feedState.watchLiveLoading = true;
      renderDashboardPicksWidget(hostEl);
      try {
        const res = await fetchLiveWatchBatch(watchType);
        if (res.items.length) {
          feedState.liveWatchPool = res.items;
          feedState.liveWatchIndex = 0;
          feedState.watchLiveMode = true;
          window.AtelierUI?.toast(`🌐 Discovered ${res.items.length} live watch picks (${res.seed})!`);
        } else {
          window.AtelierUI?.toast('No live watch picks found—tap Live again for another topic!');
        }
      } catch {
        window.AtelierUI?.toast('Live watch fetch timed out—showing curated picks.');
      } finally {
        feedState.watchLiveLoading = false;
        renderDashboardPicksWidget(hostEl);
      }
    });

    hostEl.querySelector('#btn-curated-watch')?.addEventListener('click', () => {
      feedState.watchLiveMode = false;
      renderDashboardPicksWidget(hostEl);
    });

    const advanceWatch = () => {
      if (useLiveWatch) {
        feedState.liveWatchIndex = (feedState.liveWatchIndex + 1) % watchPool.length;
      } else {
        feedState.movieIndex = T
          ? T.pickSmartNextIndex(watchPool, feedState.movieIndex, (m) => [m.format, m.genre, m.director], (m) => 'movie:' + m.title, watchType === 'All' ? null : watchType, (m) => `${m.title} ${m.note}`, 'Watch:' + watchType)
          : (feedState.movieIndex + 1) % watchPool.length;
      }
      renderDashboardPicksWidget(hostEl);
    };

    hostEl.querySelector('#btn-skip-movie')?.addEventListener('click', () => {
      T?.dismissItem?.({ key: 'movie:' + movie.title, tags: [movie.format, movie.genre, movie.director] });
      window.AtelierUI?.toast('Skipped — dialing down similar watch picks 👎');
      advanceWatch();
    });

    hostEl.querySelectorAll('[data-watch-type]').forEach((b) => {
      b.addEventListener('click', () => {
        const nextType = b.dataset.watchType;
        if (nextType === feedState.watchType) return;
        feedState.watchType = nextType;
        if (S.saveNavPref) S.saveNavPref('watchType', nextType);
        if (feedState.watchLiveMode) {
          const liveNext = nextType === 'All' ? feedState.liveWatchPool : feedState.liveWatchPool.filter((w) => w.format === nextType);
          if (!liveNext.length) feedState.watchLiveMode = false;
          feedState.liveWatchIndex = 0;
        }
        const nextPool = nextType === 'All' ? MOVIE_RECS : MOVIE_RECS.filter((w) => w.format === nextType);
        feedState.movieIndex = (T && T.pickBestInitialIndex)
          ? T.pickBestInitialIndex(nextPool, (m) => [m.format, m.genre, m.director], (m) => 'movie:' + m.title, nextType === 'All' ? null : nextType, (m) => `${m.title} ${m.note}`, daySeed(7), getYesterdayPicks().watchKey || null)
          : daySeed(7) % nextPool.length;
        renderDashboardPicksWidget(hostEl);
      });
    });

    hostEl.querySelector('#btn-roll-movie').addEventListener('click', advanceWatch);

    // Friend Picks Strip controls (#4)
    if (activeFriendPick) {
      hostEl.querySelector('#btn-next-friend-pick')?.addEventListener('click', () => {
        feedState.friendPickIndex = (feedState.friendPickIndex + 1) % friendPicks.length;
        renderDashboardPicksWidget(hostEl);
      });
      hostEl.querySelector('#btn-pin-friend-pick')?.addEventListener('click', () => {
        const k = (activeFriendPick.kind || '').toLowerCase();
        const slot = (k === 'music' || k === 'single') ? 'listening' : (k === 'game' ? 'playing' : (k === 'book' ? 'reading' : 'watching'));
        S.pinCurrentlyInto?.(slot, activeFriendPick.title);
        window.AtelierUI?.toast(`Pinned ${activeFriendPick.from}’s pick to Currently Into! 📌`);
      });
      hostEl.querySelector('#btn-search-friend-pick')?.addEventListener('click', () => {
        window.AtelierUI?.navigate('search');
        window.AtelierSearchView?.runSearch(activeFriendPick.title);
      });
      hostEl.querySelector('#btn-done-friend-pick')?.addEventListener('click', () => {
        T?.removeFriendPick?.(activeFriendPick.id);
        renderDashboardPicksWidget(hostEl);
      });
    }

    hostEl.querySelector('#btn-vault-movie').addEventListener('click', () => {
      const st = S.getState();
      const exists = st.vault.some((v) => v.title.toLowerCase() === movie.title.toLowerCase());
      if (exists) {
        window.AtelierUI.toast(`"${movie.title}" is already in your Books, Film & Games list!`);
        return;
      }
      const vaultType = /anime/i.test(movie.genre) ? 'Anime' : (isSeries ? 'Series' : 'Movie');
      S.mutate((s) => {
        s.vault.unshift({
          id: S.uid('vlt'),
          type: vaultType,
          pillar: 'culture',
          title: movie.title,
          status: 'Backlog',
          progress: `${movie.year}${movie.seasons ? ' · ' + movie.seasons : ''} · ${movie.director}`,
          rating: 0,
          takeaway: movie.note
        });
      });
      window.AtelierUI.toast(`Added "${movie.title}" (${vaultType}) to your list!`);
    });

    hostEl.querySelector('#btn-roll-fact').addEventListener('click', async () => {
      const now = Date.now();
      // Guard against accidental double-taps & overlapping fetches
      if (feedState.factLoading || (now - feedState.factLastClickAt) < 450) return;
      feedState.factLastClickAt = now;
      feedState.factUserRolled = true;

      // If a live fact is already pre-fetched, swap ONCE instantly (zero double-switch!)
      if (feedState.factPrefetch) {
        feedState.liveFactText = feedState.factPrefetch;
        feedState.factPrefetch = null;
        feedState.factLive = true;
        renderDashboardPicksWidget(hostEl);
        prefetchNextFact();
        return;
      }

      // Otherwise await one clean fetch (or fall back once to local deck)
      feedState.factLoading = true;
      renderDashboardPicksWidget(hostEl);
      try {
        const res = await fetchWithTimeout('https://uselessfacts.jsph.pl/api/v2/facts/random?language=en', 3000);
        if (res && res.text && res.text !== feedState.liveFactText) {
          feedState.liveFactText = res.text;
          feedState.factLive = true;
        } else {
          feedState.liveFactText = null;
          feedState.factLive = false;
          feedState.factIndex = (feedState.factIndex + 1) % FUN_FACTS.length;
        }
      } catch {
        feedState.liveFactText = null;
        feedState.factLive = false;
        feedState.factIndex = (feedState.factIndex + 1) % FUN_FACTS.length;
      } finally {
        feedState.factLoading = false;
        renderDashboardPicksWidget(hostEl);
        prefetchNextFact();
      }
    });

    hostEl.querySelector('#btn-heart-fact').addEventListener('click', () => {
      const added = S.toggleScrapbook({ key: 'fact:' + factText.slice(0, 48), kind: 'Fun Fact', title: 'Daily Fun Fact', subtitle: S.prettyDate(), body: factText });
      window.AtelierUI.toast(added ? 'Saved fun fact to Scrapbook ♥' : 'Removed from Scrapbook');
    });

    hostEl.querySelector('#btn-spark-fact').addEventListener('click', () => {
      sendToSparks(`Fun Fact: ${factText}`, 'Daily Fun Fact', 'Writing');
    });

    // Daily Writing Prompt interactions
    const writingInput = hostEl.querySelector('#daily-writing-input');
    const countEl = hostEl.querySelector('#writing-word-count');
    writingInput.addEventListener('input', () => {
      feedState.writingDraft = writingInput.value;
      const wc = feedState.writingDraft.trim() ? feedState.writingDraft.trim().split(/\s+/).length : 0;
      countEl.textContent = `${wc} ${wc === 1 ? 'word' : 'words'} · saves straight to Creative Studio`;
    });

    hostEl.querySelectorAll('[data-prompt-cat]').forEach((b) => {
      b.addEventListener('click', () => {
        feedState.promptCat = b.dataset.promptCat;
        feedState.remixedPrompt = null;
        S.saveNavPref?.('writingCat', feedState.promptCat);
        renderDashboardPicksWidget(hostEl);
      });
    });

    const customPromptInp = hostEl.querySelector('#custom-prompt-input');
    if (customPromptInp) {
      customPromptInp.addEventListener('input', () => { feedState.customPromptText = customPromptInp.value; });
    }

    hostEl.querySelector('#btn-remix-prompt')?.addEventListener('click', () => {
      feedState.remixedPrompt = generateAbstractRemix();
      renderDashboardPicksWidget(hostEl);
    });

    hostEl.querySelector('#btn-roll-prompt')?.addEventListener('click', () => {
      feedState.remixedPrompt = null;
      if (activePromptCat === 'random_genre' && activePool.length > 1) {
        let next = Math.floor(Math.random() * activePool.length);
        if (next === feedState.promptIndex % activePool.length) next = (next + 1) % activePool.length;
        feedState.promptIndex = next;
      } else {
        feedState.promptIndex = (feedState.promptIndex + 1) % activePool.length;
      }
      renderDashboardPicksWidget(hostEl);
    });

    hostEl.querySelector('#btn-writing-ttrpg')?.addEventListener('click', () => {
      const txt = writingInput.value.trim() || writing.prompt;
      let pushed = false;
      S.mutate((s) => {
        const camp = Array.isArray(s.ttrpg?.campaigns)
          ? (s.ttrpg.campaigns.find((c) => c.id === s.ttrpg.activeCampaignId) || s.ttrpg.campaigns[0])
          : s.ttrpg;
        if (camp && Array.isArray(camp.journal)) {
          camp.journal.push({ id: S.uid('jrn'), kind: 'scene', time: '✎ Writing Prompt', text: txt });
          pushed = true;
        }
      });
      if (pushed) {
        window.AtelierUI.toast('Sent to your Solo TTRPG Journal! 🎲');
      } else {
        window.AtelierTtrpgDraftHook = txt;
        window.AtelierUI.navigate('play');
        window.AtelierUI.toast('Loaded prompt into your new Solo TTRPG starter! 🎭');
      }
    });

    hostEl.querySelector('#btn-clear-writing').addEventListener('click', () => {
      feedState.writingDraft = '';
      writingInput.value = '';
      countEl.textContent = '0 words · saves straight to Creative Studio';
    });

    hostEl.querySelector('#btn-save-writing').addEventListener('click', () => {
      const text = writingInput.value.trim();
      if (!text) {
        window.AtelierUI.toast('Write a sentence or two first, then save!');
        writingInput.focus();
        return;
      }
      S.mutate((s) => {
        s.sparks.unshift({
          id: S.uid('spk'),
          text,
          medium: 'Writing',
          source: `Prompt (${writing.tag}): ${writing.prompt.slice(0, 64)}${writing.prompt.length > 64 ? '…' : ''}`,
          date: S.todayISO()
        });
      });
      feedState.writingDraft = '';
      window.AtelierUI.toast('Saved your writing to Creative Studio! ✍');
    });

    // Bind Daily 30-Second Brain Warmup
    bindDailyWarmup(hostEl);

    // Mount Food Near Me card inside Today's Picks
    if (window.AtelierFoodView) {
      window.AtelierFoodView.renderFoodWidget(hostEl.querySelector('#home-food-host'));
    }
  }

  function applyPersonalTasteToPicks() {
    if (!T || !T.pickBestInitialIndex) return;
    computeDailyPicks();
    if (T.hasAnyTasteData()) feedState.newsFilter = 'For You';
    feedState.radarTopic = '';
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
  }

  /* -------------------------------------------------------
     AUTOMATIC DAILY (MIDNIGHT / 24-HOUR) ROLLOVER ENGINE
     Rotates all Today's Picks, History/Reads, Food & Live News
     both on reopen and automatically when left open overnight!
     ------------------------------------------------------- */
  let pendingDailyRollover = false;
  let midnightTimerId = null;

  function updateCountdownsInPlace() {
    const label = formatNextRefresh();
    document.querySelectorAll('[data-daily-countdown]').forEach((el) => {
      if (el.textContent !== label) el.textContent = label;
    });
    window.AtelierUI?.refreshHeader?.();
  }

  function executeDailyRollover() {
    const today = S.todayISO();
    const prevPicks = readDailySnapshot().picks || {};

    pendingDailyRollover = false;
    stopPreviewAudio();
    // Promote previous picks to `prev` and clear `picks` so today's live Fun Fact & Unique Read fetch fresh
    writeDailySnapshot({ day: today, prev: prevPicks, picks: {}, updatedAt: Date.now() });

    feedState.activeDay = today;
    feedState.musicLiveMode = false;
    feedState.watchLiveMode = false;
    feedState.liveMusicPool = [];
    feedState.liveWatchPool = [];
    feedState.liveMusicIndex = 0;
    feedState.liveWatchIndex = 0;
    feedState.liveMusicSeedIdx = daySeed(5) % 12;
    feedState.liveMovieSeedIdx = daySeed(9) % 12;
    feedState.liveTvmazePage = daySeed(11) % 25;
    feedState.friendPickIndex = daySeed(17) % 100;
    feedState.liveFactText = null;
    feedState.factPrefetch = null;
    feedState.factLive = false;
    feedState.factUserRolled = false;
    feedState.uniqueUserRolled = false;
    feedState.remixedPrompt = null;
    feedState.triviaSelected = null;
    feedState.radarCache = {};
    feedState.customFeedItems = {};

    T?.resetAllSeenDecks?.();
    warmupState = {
      day: today,
      activeMode: WARMUP_MODES[localDayNumber() % WARMUP_MODES.length],
      geo: { cluesShown: 1, chosen: null, correct: false },
      history: { chosen: null, correct: false },
      trivia: { chosen: null, correct: false }
    };
    writeWarmupState(warmupState);
    computeDailyPicks(prevPicks);
    window.AtelierFoodView?.syncDailyFood?.();
    window.AtelierWorldcraftView?.syncDailyMiniGames?.(true);
    window.AtelierModuleViews?.resetSportsScoreCache?.();
    window.AtelierUI?.refreshHeader?.();

    loadLiveFeeds(true).then(() => {
      window.AtelierUI?.toast?.('☀️ Fresh daily picks & news loaded!');
    });
    if (window.AtelierUI) window.AtelierUI.refreshCurrentView();
  }

  function checkDailyRollover() {
    updateCountdownsInPlace();
    const dayChanged = S.todayISO() !== feedState.activeDay;
    const ageExpired = feedState.lastRefreshAt > 0 && (Date.now() - feedState.lastRefreshAt) >= TWENTY_FOUR_HOURS_MS;
    if (!dayChanged && !ageExpired && !pendingDailyRollover) return false;

    // Never yank the page out from under someone mid-sentence at 00:00 — wait until focus leaves the input!
    const activeTag = document.activeElement?.tagName;
    const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || document.activeElement?.isContentEditable;
    if (isTyping) {
      pendingDailyRollover = true;
      return false;
    }

    executeDailyRollover();
    return true;
  }

  function scheduleMidnightRollover() {
    clearTimeout(midnightTimerId);
    const now = new Date();
    const nextMid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2, 0);
    const delay = Math.max(5000, nextMid.getTime() - now.getTime());
    midnightTimerId = setTimeout(() => {
      checkDailyRollover();
      scheduleMidnightRollover();
    }, delay);
  }

  scheduleMidnightRollover();
  setInterval(checkDailyRollover, 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkDailyRollover();
      scheduleMidnightRollover();
    }
  });
  window.addEventListener('focus', () => checkDailyRollover());
  document.addEventListener('focusout', () => {
    if (pendingDailyRollover) {
      setTimeout(() => { if (pendingDailyRollover) checkDailyRollover(); }, 150);
    }
  });

  window.AtelierDiscoverView = {
    renderDiscover,
    renderDashboardBriefWidget,
    renderDashboardPicksWidget,
    renderDailyNewsStrip,
    loadLiveFeeds,
    fetchRssCached: fetchRssFeed,
    clearRssCache,
    getRandomVibeCombo,
    applyPersonalTasteToPicks,
    checkDailyRollover,
    getCatalogs: () => ({ music: MUSIC_RECS, movies: MOVIE_RECS, history: HISTORY_ARTICLES }),
    setNewsSubTab: (t) => {
      if (t === 'rss' || t === 'links') {
        feedState.newsSubTab = 'feeds';
        if (!feedState.feedsDrawer) feedState.feedsDrawer = {};
        feedState.feedsDrawer[t] = true;
      } else if (t === 'radar') {
        feedState.newsSubTab = 'feeds';
      } else {
        feedState.newsSubTab = t;
      }
    }
  };
})();
