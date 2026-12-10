const AWARDS_2026 = [
  {
    id: 'game-of-the-year',
    name: 'Game of the Year',
    group: 'Principales',
    description: 'El máximo galardón al juego que ofrece la mejor experiencia creativa y técnica del año.',
    nominees: [
      { id: 'goty-007', name: '007 First Light', subtitle: 'IO Interactive', searchQuery: '007 First Light' },
      { id: 'goty-control', name: 'Control Resonant', subtitle: 'Remedy Entertainment', searchQuery: 'CONTROL Resonant' },
      { id: 'goty-gtavi', name: 'Grand Theft Auto VI', subtitle: 'Rockstar Games', searchQuery: 'Grand Theft Auto VI' },
      { id: 'goty-pbz', name: 'Phantom Blade Zero', subtitle: 'S-GAME', searchQuery: 'Phantom Blade Zero' },
      { id: 'goty-re-requiem', name: 'Resident Evil Requiem', subtitle: 'Capcom', searchQuery: 'Resident Evil Requiem' },
      { id: 'goty-zelda-oot', name: 'The Legend of Zelda: Ocarina of Time', subtitle: 'Nintendo', searchQuery: 'The Legend of Zelda: Ocarina of Time' }
    ]
  },
  {
    id: 'best-game-direction',
    name: 'Best Game Direction',
    group: 'Principales',
    description: 'Excelencia creativa e innovación en la dirección y el diseño del juego.',
    nominees: [
      { id: 'dir-007', name: '007 First Light', subtitle: 'IO Interactive', searchQuery: '007 First Light' },
      { id: 'dir-control', name: 'Control Resonant', subtitle: 'Remedy Entertainment', searchQuery: 'CONTROL Resonant' },
      { id: 'dir-gtavi', name: 'Grand Theft Auto VI', subtitle: 'Rockstar Games', searchQuery: 'Grand Theft Auto VI' },
      { id: 'dir-pbz', name: 'Phantom Blade Zero', subtitle: 'S-GAME', searchQuery: 'Phantom Blade Zero' },
      { id: 'dir-re-requiem', name: 'Resident Evil Requiem', subtitle: 'Capcom', searchQuery: 'Resident Evil Requiem' }
    ]
  },
  {
    id: 'best-narrative',
    name: 'Best Narrative',
    group: 'Principales',
    description: 'Sobresaliente desarrollo narrativo e historia dentro de un videojuego.',
    nominees: [
      { id: 'nar-007', name: '007 First Light', subtitle: 'IO Interactive', searchQuery: '007 First Light' },
      { id: 'nar-control', name: 'Control Resonant', subtitle: 'Remedy / Annapurna', searchQuery: 'CONTROL Resonant' },
      { id: 'nar-gtavi', name: 'Grand Theft Auto VI', subtitle: 'Rockstar Games', searchQuery: 'Grand Theft Auto VI' },
      { id: 'nar-re-requiem', name: 'Resident Evil Requiem', subtitle: 'Capcom', searchQuery: 'Resident Evil Requiem' },
      { id: 'nar-dawnwalker', name: 'The Blood of Dawnwalker', subtitle: 'Rebel Wolves / Bandai Namco', searchQuery: 'The Blood of Dawnwalker' }
    ]
  },
  {
    id: 'best-art-direction',
    name: 'Best Art Direction',
    group: 'Principales',
    description: 'Logro técnico y creativo sobresaliente en diseño visual y dirección artística.',
    nominees: [
      { id: 'art-control', name: 'Control Resonant', subtitle: 'Remedy / Annapurna', searchQuery: 'CONTROL Resonant' },
      { id: 'art-gtavi', name: 'Grand Theft Auto VI', subtitle: 'Rockstar Games', searchQuery: 'Grand Theft Auto VI' },
      { id: 'art-mouse', name: 'Mouse: P.I. For Hire', subtitle: 'Fumi / PlaySide', searchQuery: 'Mouse: P.I. For Hire' },
      { id: 'art-pbz', name: 'Phantom Blade Zero', subtitle: 'S-GAME', searchQuery: 'Phantom Blade Zero' },
      { id: 'art-zelda-oot', name: 'The Legend of Zelda: Ocarina of Time', subtitle: 'Nintendo', searchQuery: 'The Legend of Zelda: Ocarina of Time' }
    ]
  },
  {
    id: 'best-score-music',
    name: 'Best Score and Music',
    group: 'Principales',
    description: 'Banda sonora original, composición musical y ambientación sonora excepcional.',
    nominees: [
      { id: 'mus-ace8', name: 'Ace Combat 8: Wings of Theve', subtitle: 'Bandai Namco Aces', searchQuery: 'Ace Combat 8' },
      { id: 'mus-gtavi', name: 'Grand Theft Auto VI', subtitle: 'Rockstar Games', searchQuery: 'Grand Theft Auto VI' },
      { id: 'mus-mixtape', name: 'Mixtape', subtitle: 'Beethoven & Dinosaur / Annapurna', searchQuery: 'Mixtape' },
      { id: 'mus-pbz', name: 'Phantom Blade Zero', subtitle: 'S-GAME', searchQuery: 'Phantom Blade Zero' },
      { id: 'mus-zelda-oot', name: 'The Legend of Zelda: Ocarina of Time', subtitle: 'Nintendo', searchQuery: 'The Legend of Zelda: Ocarina of Time' }
    ]
  },
  {
    id: 'best-audio-design',
    name: 'Best Audio Design',
    group: 'Principales',
    description: 'Reconocimiento al mejor diseño de audio y paisajes sonoros en el juego.',
    nominees: [
      { id: 'aud-ace8', name: 'Ace Combat 8: Wings of Theve', subtitle: 'Bandai Namco Aces', searchQuery: 'Ace Combat 8' },
      { id: 'aud-control', name: 'Control Resonant', subtitle: 'Remedy Entertainment', searchQuery: 'CONTROL Resonant' },
      { id: 'aud-gtavi', name: 'Grand Theft Auto VI', subtitle: 'Rockstar Games', searchQuery: 'Grand Theft Auto VI' },
      { id: 'aud-re-requiem', name: 'Resident Evil Requiem', subtitle: 'Capcom', searchQuery: 'Resident Evil Requiem' },
      { id: 'aud-sw-racer', name: 'Star Wars: Galactic Racer', subtitle: 'Fuse Games / Secret Mode', searchQuery: 'Star Wars: Galactic Racer' }
    ]
  },
  {
    id: 'best-performance',
    name: 'Best Performance',
    group: 'Principales',
    description: 'Mejor actuación de voz, captura de movimiento o interpretación.',
    nominees: [
      { id: 'perf-angela', name: "Angela Sant'Albano", subtitle: 'Grace Ashcroft — Resident Evil Requiem', searchQuery: 'Resident Evil Requiem' },
      { id: 'perf-liam', name: 'Liam McIntyre', subtitle: "Logan — Marvel's Wolverine", searchQuery: "Marvel's Wolverine" },
      { id: 'perf-manni', name: 'Manni L. Perez', subtitle: 'Lucia Caminos — Grand Theft Auto VI', searchQuery: 'Grand Theft Auto VI' },
      { id: 'perf-patrick', name: 'Patrick Gibson', subtitle: 'James Bond — 007 First Light', searchQuery: '007 First Light' },
      { id: 'perf-rahul', name: 'Rahul Kohli', subtitle: 'Arjun Devraj — Saros', searchQuery: 'Saros' }
    ]
  },
  {
    id: 'most-anticipated',
    name: 'Most Anticipated Game',
    group: 'Principales',
    description: 'El título próximo más esperado por la comunidad global.',
    nominees: [
      { id: 'ant-fable', name: 'Fable', subtitle: 'Playground Games / Xbox', searchQuery: 'Fable' },
      { id: 'ant-ff7rev', name: 'Final Fantasy VII Revelation', subtitle: 'Square Enix', searchQuery: 'Final Fantasy VII Revelation' },
      { id: 'ant-gow', name: 'God of War Laufey', subtitle: 'Santa Monica Studio / Sony', searchQuery: 'God of War' },
      { id: 'ant-re-veronica', name: 'Resident Evil: Veronica', subtitle: 'Capcom', searchQuery: 'Resident Evil Code: Veronica' },
      { id: 'ant-witcher4', name: 'The Witcher 4', subtitle: 'CD Projekt Red', searchQuery: 'The Witcher IV' }
    ]
  },
  {
    id: 'best-action',
    name: 'Best Action Game',
    group: 'Géneros',
    description: 'El mejor juego centrado principalmente en combates intensos y acción.',
    nominees: [
      { id: 'act-ace8', name: 'Ace Combat 8: Wings of Theve', subtitle: 'Bandai Namco Aces', searchQuery: 'Ace Combat 8' },
      { id: 'act-gears', name: 'Gears of War: E-Day', subtitle: 'The Coalition / Xbox', searchQuery: 'Gears of War: E-Day' },
      { id: 'act-onimusha', name: 'Onimusha: Way of the Sword', subtitle: 'Capcom', searchQuery: 'Onimusha: Way of the Sword' },
      { id: 'act-pbz', name: 'Phantom Blade Zero', subtitle: 'S-GAME', searchQuery: 'Phantom Blade Zero' },
      { id: 'act-saros', name: 'Saros', subtitle: 'Housemarque / Sony', searchQuery: 'Saros' }
    ]
  },
  {
    id: 'best-action-adventure',
    name: 'Best Action / Adventure',
    group: 'Géneros',
    description: 'Mejor combinación de combate, exploración, desplazamiento y acertijos.',
    nominees: [
      { id: 'aa-007', name: '007 First Light', subtitle: 'IO Interactive', searchQuery: '007 First Light' },
      { id: 'aa-control', name: 'Control Resonant', subtitle: 'Remedy / Annapurna', searchQuery: 'CONTROL Resonant' },
      { id: 'aa-gtavi', name: 'Grand Theft Auto VI', subtitle: 'Rockstar Games', searchQuery: 'Grand Theft Auto VI' },
      { id: 'aa-pragmata', name: 'Pragmata', subtitle: 'Capcom', searchQuery: 'Pragmata' },
      { id: 'aa-re-requiem', name: 'Resident Evil Requiem', subtitle: 'Capcom', searchQuery: 'Resident Evil Requiem' },
      { id: 'aa-zelda-oot', name: 'The Legend of Zelda: Ocarina of Time', subtitle: 'Nintendo', searchQuery: 'The Legend of Zelda: Ocarina of Time' }
    ]
  },
  {
    id: 'best-rpg',
    name: 'Best Role-Playing Game',
    group: 'Géneros',
    description: 'El mejor RPG con progresión profunda, narrativa y sistemas de rol.',
    nominees: [
      { id: 'rpg-ffres', name: 'Final Fantasy Resonance', subtitle: 'Lancarse / Square Enix', searchQuery: 'Final Fantasy Resonance' },
      { id: 'rpg-fe', name: "Fire Emblem: Fortune's Weave", subtitle: 'Intelligent Systems / Nintendo', searchQuery: "Fire Emblem: Fortune's Weave" },
      { id: 'rpg-mhs3', name: 'Monster Hunter Stories 3: Twisted Reflection', subtitle: 'Capcom', searchQuery: 'Monster Hunter Stories 3' },
      { id: 'rpg-dawnwalker', name: 'The Blood of Dawnwalker', subtitle: 'Rebel Wolves / Bandai Namco', searchQuery: 'The Blood of Dawnwalker' },
      { id: 'rpg-trails2', name: 'Trails in the Sky 2nd Chapter', subtitle: 'Nihon Falcom / GungHo', searchQuery: 'Trails in the Sky 2nd Chapter' }
    ]
  },
  {
    id: 'best-independent',
    name: 'Best Independent Game',
    group: 'Géneros',
    description: 'Logro creativo y técnico sobresaliente fuera del sistema tradicional de grandes editoras.',
    nominees: [
      { id: 'ind-bigwalk', name: 'Big Walk', subtitle: 'House House / Panic', searchQuery: 'Big Walk' },
      { id: 'ind-cairn', name: 'Cairn', subtitle: 'The Game Bakers', searchQuery: 'Cairn' },
      { id: 'ind-denshattack', name: 'Denshattack!', subtitle: 'Undercoders / Fireshine', searchQuery: 'Denshattack' },
      { id: 'ind-mewgenics', name: 'Mewgenics', subtitle: 'Edmund McMillen & Tyler Glaiel', searchQuery: 'Mewgenics' },
      { id: 'ind-mina', name: 'Mina the Hollower', subtitle: 'Yacht Club Games', searchQuery: 'Mina the Hollower' }
    ]
  },
  {
    id: 'best-debut-indie',
    name: 'Best Debut Indie Game',
    group: 'Géneros',
    description: 'El mejor juego debut creado por un estudio independiente nuevo.',
    nominees: [
      { id: 'deb-dressmaker', name: 'Dressmaker', subtitle: 'Cozy Lives / Free Lives', searchQuery: 'Dressmaker' },
      { id: 'deb-esoteric', name: 'Esoteric Ebb', subtitle: 'Christoffer Bodegård / Raw Fury', searchQuery: 'Esoteric Ebb' },
      { id: 'deb-orbitals', name: 'Orbitals', subtitle: 'Shapefarm / Kepler Interactive', searchQuery: 'Orbitals' },
      { id: 'deb-replaced', name: 'Replaced', subtitle: 'Sad Cat Studios / Thunderful', searchQuery: 'Replaced' },
      { id: 'deb-silverpines', name: 'Silver Pines', subtitle: 'Wych Elm / Team17', searchQuery: 'Silver Pines' }
    ]
  },
  {
    id: 'best-fighting',
    name: 'Best Fighting Game',
    group: 'Géneros',
    description: 'El mejor juego diseñado principalmente para combate uno contra uno.',
    nominees: [
      { id: 'fig-2xko', name: '2XKO', subtitle: 'Riot Games', searchQuery: '2XKO' },
      { id: 'fig-avatar', name: 'Avatar Legends: The Fighting Game', subtitle: 'Gameplay Group / Paramount', searchQuery: 'Avatar Legends' },
      { id: 'fig-invincible', name: 'Invincible VS', subtitle: 'Quarter Up / Skybound', searchQuery: 'Invincible VS' },
      { id: 'fig-tokon', name: 'Marvel Tōkon: Fighting Souls', subtitle: 'Arc System Works / Sony', searchQuery: 'Marvel Tokon' },
      { id: 'fig-mha', name: "My Hero Academia: All's Justice", subtitle: 'Byking / Bandai Namco', searchQuery: 'My Hero Academia' }
    ]
  },
  {
    id: 'best-family',
    name: 'Best Family Game',
    group: 'Géneros',
    description: 'La mejor experiencia para disfrutar en familia sin importar el género.',
    nominees: [
      { id: 'fam-bigwalk', name: 'Big Walk', subtitle: 'House House / Panic', searchQuery: 'Big Walk' },
      { id: 'fam-legobatman', name: 'Lego Batman: Legacy of the Dark Knight', subtitle: 'TT Games / Warner Bros.', searchQuery: 'Lego Batman' },
      { id: 'fam-switchsports', name: 'Nintendo Switch Sports Resort', subtitle: 'Nintendo', searchQuery: 'Nintendo Switch Sports' },
      { id: 'fam-pokopia', name: 'Pokémon Pokopia', subtitle: 'Game Freak / Nintendo', searchQuery: 'Pokemon Pokopia' },
      { id: 'fam-yoshi', name: 'Yoshi and the Mysterious Book', subtitle: 'Good-Feel / Nintendo', searchQuery: 'Yoshi' }
    ]
  },
  {
    id: 'best-sim-strategy',
    name: 'Best Sim / Strategy',
    group: 'Géneros',
    description: 'El mejor juego de simulación o estrategia en tiempo real o por turnos.',
    nominees: [
      { id: 'sim-mewgenics', name: 'Mewgenics', subtitle: 'Edmund McMillen & Tyler Glaiel', searchQuery: 'Mewgenics' },
      { id: 'sim-planetzoo2', name: 'Planet Zoo 2', subtitle: 'Frontier Developments', searchQuery: 'Planet Zoo 2' },
      { id: 'sim-pokopia', name: 'Pokémon Pokopia', subtitle: 'Game Freak / Nintendo', searchQuery: 'Pokemon Pokopia' },
      { id: 'sim-sts2', name: 'Slay the Spire 2', subtitle: 'Mega Crit', searchQuery: 'Slay the Spire 2' },
      { id: 'sim-swzero', name: 'Star Wars Zero Company', subtitle: 'Bit Reactor / EA', searchQuery: 'Star Wars Zero Company' }
    ]
  },
  {
    id: 'best-sports-racing',
    name: 'Best Sports / Racing',
    group: 'Géneros',
    description: 'El mejor título deportivo o de carreras arcade/simulación.',
    nominees: [
      { id: 'spr-eafc27', name: 'EA Sports FC 27', subtitle: 'EA Sports', searchQuery: 'EA Sports FC 27' },
      { id: 'spr-fh6', name: 'Forza Horizon 6', subtitle: 'Playground Games / Xbox', searchQuery: 'Forza Horizon 6' },
      { id: 'spr-switchsports', name: 'Nintendo Switch Sports Resort', subtitle: 'Nintendo', searchQuery: 'Nintendo Switch Sports' },
      { id: 'spr-screamer', name: 'Screamer', subtitle: 'Milestone', searchQuery: 'Screamer' },
      { id: 'spr-swracer', name: 'Star Wars: Galactic Racer', subtitle: 'Fuse Games / Secret Mode', searchQuery: 'Star Wars: Galactic Racer' }
    ]
  },
  {
    id: 'best-multiplayer',
    name: 'Best Multiplayer',
    group: 'Géneros',
    description: 'Sobresaliente experiencia multijugador en línea, cooperativa o competitiva.',
    nominees: [
      { id: 'mp-bigwalk', name: 'Big Walk', subtitle: 'House House / Panic', searchQuery: 'Big Walk' },
      { id: 'mp-codmw4', name: 'Call of Duty: Modern Warfare 4', subtitle: 'Infinity Ward / Activision', searchQuery: 'Call of Duty' },
      { id: 'mp-gears', name: 'Gears of War: E-Day', subtitle: 'The Coalition / Xbox', searchQuery: 'Gears of War: E-Day' },
      { id: 'mp-marathon', name: 'Marathon', subtitle: 'Bungie', searchQuery: 'Marathon' },
      { id: 'mp-chameleon', name: 'Meccha Chameleon', subtitle: 'Studio Chameleon', searchQuery: 'Meccha Chameleon' },
      { id: 'mp-orbitals', name: 'Orbitals', subtitle: 'Shapefarm / Kepler Interactive', searchQuery: 'Orbitals' }
    ]
  },
  {
    id: 'best-mobile',
    name: 'Best Mobile Game',
    group: 'Géneros',
    description: 'El mejor juego diseñado para dispositivos móviles.',
    nominees: [
      { id: 'mob-endfield', name: 'Arknights: Endfield', subtitle: 'Hypergryph / Gryphline', searchQuery: 'Arknights: Endfield' },
      { id: 'mob-mhoutlanders', name: 'Monster Hunter Outlanders', subtitle: 'TiMi / Capcom', searchQuery: 'Monster Hunter Outlanders' },
      { id: 'mob-nte', name: 'NTE: Neverness to Everness', subtitle: 'Hotta Studio', searchQuery: 'Neverness to Everness' },
      { id: 'mob-pokechamp', name: 'Pokémon Champions', subtitle: 'The Pokémon Works', searchQuery: 'Pokemon Champions' },
      { id: 'mob-wwm', name: 'Where Winds Meet', subtitle: 'Everstone Studio / NetEase', searchQuery: 'Where Winds Meet' }
    ]
  },
  {
    id: 'best-vr-ar',
    name: 'Best VR / AR Game',
    group: 'Géneros',
    description: 'La mejor experiencia inmersiva en realidad virtual o aumentada.',
    nominees: [
      { id: 'vr-forefront', name: 'Forefront', subtitle: 'Triangle Factory', searchQuery: 'Forefront' },
      { id: 'vr-itr2', name: 'Into the Radius 2', subtitle: 'CM Immersive', searchQuery: 'Into the Radius 2' },
      { id: 'vr-lnvr', name: 'Little Nightmares VR: Altered Echoes', subtitle: 'ICONIK / Bandai Namco', searchQuery: 'Little Nightmares' },
      { id: 'vr-tmnt', name: 'TMNT: Empire City', subtitle: 'Cortopia / Beyond Frames', searchQuery: 'Teenage Mutant Ninja Turtles' },
      { id: 'vr-thief', name: 'Thief VR: Legacy of Shadow', subtitle: 'Maze Theory / Vertigo Games', searchQuery: 'Thief VR' }
    ]
  },
  {
    id: 'games-for-impact',
    name: 'Games for Impact',
    group: 'Comunidad & Media',
    description: 'Juegos con un mensaje social profundo y capacidad de inspirar reflexión.',
    nominees: [
      { id: 'imp-bigwalk', name: 'Big Walk', subtitle: 'House House / Panic', searchQuery: 'Big Walk' },
      { id: 'imp-cairn', name: 'Cairn', subtitle: 'The Game Bakers', searchQuery: 'Cairn' },
      { id: 'imp-foreverago', name: 'Forever Ago', subtitle: 'Third Shift / Annapurna', searchQuery: 'Forever Ago' },
      { id: 'imp-lis', name: 'Life is Strange: Reunion', subtitle: 'Deck Nine / Square Enix', searchQuery: 'Life is Strange' },
      { id: 'imp-lily', name: "Lily's World XD", subtitle: 'SonderingEmily / Kwalee', searchQuery: "Lily's World" },
      { id: 'imp-mixtape', name: 'Mixtape', subtitle: 'Beethoven & Dinosaur / Annapurna', searchQuery: 'Mixtape' }
    ]
  },
  {
    id: 'best-ongoing',
    name: 'Best Ongoing Game',
    group: 'Comunidad & Media',
    description: 'Desarrollo continuo sobresaliente que evoluciona la experiencia con el tiempo.',
    nominees: [
      { id: 'ong-arc', name: 'Arc Raiders', subtitle: 'Embark Studios', searchQuery: 'ARC Raiders' },
      { id: 'ong-ffxiv', name: 'Final Fantasy XIV', subtitle: 'Square Enix', searchQuery: 'Final Fantasy XIV' },
      { id: 'ong-fortnite', name: 'Fortnite', subtitle: 'Epic Games', searchQuery: 'Fortnite' },
      { id: 'ong-nms', name: "No Man's Sky", subtitle: 'Hello Games', searchQuery: "No Man's Sky" },
      { id: 'ong-witcher3', name: 'The Witcher 3: Wild Hunt', subtitle: 'CD Projekt Red', searchQuery: 'The Witcher 3: Wild Hunt' }
    ]
  },
  {
    id: 'best-community-support',
    name: 'Best Community Support',
    group: 'Comunidad & Media',
    description: 'Atención ejemplar a la comunidad, transparencia y actualizaciones constantes.',
    nominees: [
      { id: 'com-crimson', name: 'Crimson Desert', subtitle: 'Pearl Abyss', searchQuery: 'Crimson Desert' },
      { id: 'com-hd2', name: 'Helldivers 2', subtitle: 'Arrowhead / Sony', searchQuery: 'Helldivers 2' },
      { id: 'com-nms', name: "No Man's Sky", subtitle: 'Hello Games', searchQuery: "No Man's Sky" },
      { id: 'com-witcher3', name: 'The Witcher 3: Wild Hunt', subtitle: 'CD Projekt Red', searchQuery: 'The Witcher 3: Wild Hunt' },
      { id: 'com-warframe', name: 'Warframe', subtitle: 'Digital Extremes', searchQuery: 'Warframe' }
    ]
  },
  {
    id: 'innovation-accessibility',
    name: 'Innovation in Accessibility',
    group: 'Comunidad & Media',
    description: 'Innovación en funciones que permiten que más personas disfruten los videojuegos.',
    nominees: [
      { id: 'acc-acbf', name: "Assassin's Creed Black Flag Resynced", subtitle: 'Ubisoft Singapore / Ubisoft', searchQuery: "Assassin's Creed IV: Black Flag" },
      { id: 'acc-fh6', name: 'Forza Horizon 6', subtitle: 'Playground Games / Xbox', searchQuery: 'Forza Horizon 6' },
      { id: 'acc-gears', name: 'Gears of War: E-Day', subtitle: 'The Coalition / Xbox', searchQuery: 'Gears of War: E-Day' },
      { id: 'acc-wolverine', name: "Marvel's Wolverine", subtitle: 'Insomniac Games / Sony', searchQuery: "Marvel's Wolverine" },
      { id: 'acc-rhythm', name: 'Rhythm Heaven Groove', subtitle: 'Nintendo', searchQuery: 'Rhythm Heaven Groove' }
    ]
  },
  {
    id: 'best-adaptation',
    name: 'Best Adaptation',
    group: 'Comunidad & Media',
    description: 'Mejor adaptación de una franquicia de videojuegos a cine o televisión.',
    nominees: [
      { id: 'adp-edgerunners2', name: 'Cyberpunk: Edgerunners (S2)', subtitle: 'Studio Trigger / Netflix', searchQuery: 'Cyberpunk 2077' },
      { id: 'adp-fallout2', name: 'Fallout (Season 2)', subtitle: 'Prime Video / Bethesda', searchQuery: 'Fallout 4' },
      { id: 'adp-mk2', name: 'Mortal Kombat II', subtitle: 'New Line Cinema / Warner Bros.', searchQuery: 'Mortal Kombat 1' },
      { id: 'adp-re', name: 'Resident Evil', subtitle: 'Screen Gems / Capcom', searchQuery: 'Resident Evil Requiem' },
      { id: 'adp-mario', name: 'The Super Mario Galaxy Movie', subtitle: 'Illumination / Nintendo', searchQuery: 'Super Mario Galaxy' }
    ]
  },
  {
    id: 'best-user-creation',
    name: 'Best User Creation',
    group: 'Comunidad & Media',
    description: 'Mejor mod, mapa o experiencia creada por la comunidad.',
    nominees: [
      { id: 'uc-bg3', name: 'A Dream of Silence: Revamped', subtitle: "lizardphunk — Baldur's Gate 3", searchQuery: "Baldur's Gate 3" },
      { id: 'uc-mc', name: 'Create Aeronautics', subtitle: 'Simulated Team — Minecraft', searchQuery: 'Minecraft' },
      { id: 'uc-nopixel', name: 'NoPixel 5', subtitle: 'NoPixel Studios — GTA Online', searchQuery: 'Grand Theft Auto V' },
      { id: 'uc-swdroid', name: 'Star Wars: Droid Tycoon', subtitle: 'FOAD — Fortnite', searchQuery: 'Fortnite' },
      { id: 'uc-ttk', name: 'TTK Testing', subtitle: 'Sable Digital — Roblox', searchQuery: 'Roblox' }
    ]
  },
  {
    id: 'content-creator',
    name: 'Content Creator of the Year',
    group: 'Comunidad & Media',
    description: 'Streamer o creador con mayor impacto positivo en la comunidad en 2026.',
    nominees: [
      { id: 'cc-cdawg', name: 'CDawg', subtitle: 'Content Creator' },
      { id: 'cc-cellbit', name: 'Cellbit', subtitle: 'Content Creator' },
      { id: 'cc-speed', name: 'iShowSpeed', subtitle: 'Content Creator' },
      { id: 'cc-lilsimsie', name: 'LilSimsie', subtitle: 'Content Creator' },
      { id: 'cc-ohnepixel', name: 'OhnePixel', subtitle: 'Content Creator' }
    ]
  },
  {
    id: 'best-esports-game',
    name: 'Best Esports Game',
    group: 'Esports',
    description: 'El juego competitivo con la mejor escena de esports del año.',
    nominees: [
      { id: 'esg-cs2', name: 'Counter-Strike 2', subtitle: 'Valve', searchQuery: 'Counter-Strike 2' },
      { id: 'esg-dota2', name: 'Dota 2', subtitle: 'Valve', searchQuery: 'Dota 2' },
      { id: 'esg-lol', name: 'League of Legends', subtitle: 'Riot Games', searchQuery: 'League of Legends' },
      { id: 'esg-mlbb', name: 'Mobile Legends: Bang Bang', subtitle: 'Moonton', searchQuery: 'Mobile Legends' },
      { id: 'esg-val', name: 'VALORANT', subtitle: 'Riot Games', searchQuery: 'VALORANT' }
    ]
  },
  {
    id: 'best-esports-team',
    name: 'Best Esports Team',
    group: 'Esports',
    description: 'El equipo competitivo más dominante de la temporada 2026.',
    nominees: [
      { id: 'est-geng', name: 'Gen.G', subtitle: 'League of Legends', searchQuery: 'League of Legends' },
      { id: 'est-loud', name: 'LOUD', subtitle: 'VALORANT', searchQuery: 'VALORANT' },
      { id: 'est-falcons-cs', name: 'Team Falcons (CS2)', subtitle: 'Counter-Strike 2', searchQuery: 'Counter-Strike 2' },
      { id: 'est-falcons-rl', name: 'Team Falcons (RL)', subtitle: 'Rocket League', searchQuery: 'Rocket League' },
      { id: 'est-spirit', name: 'Team Spirit', subtitle: 'Dota 2', searchQuery: 'Dota 2' },
      { id: 'est-vitality', name: 'Team Vitality', subtitle: 'Counter-Strike 2', searchQuery: 'Counter-Strike 2' }
    ]
  },
  {
    id: 'best-esports-athlete',
    name: 'Best Esports Athlete',
    group: 'Esports',
    description: 'El jugador profesional más destacado en competencias de esports.',
    nominees: [
      { id: 'esa-chovy', name: 'Chovy', subtitle: 'Gen.G — League of Legends', searchQuery: 'League of Legends' },
      { id: 'esa-donk', name: 'donk', subtitle: 'Team Spirit — Counter-Strike 2', searchQuery: 'Counter-Strike 2' },
      { id: 'esa-erde', name: 'erde', subtitle: 'LOUD — VALORANT', searchQuery: 'VALORANT' },
      { id: 'esa-yatoro', name: 'Yatoro', subtitle: 'Team Spirit — Dota 2', searchQuery: 'Dota 2' },
      { id: 'esa-zywoo', name: 'ZywOo', subtitle: 'Team Vitality — Counter-Strike 2', searchQuery: 'Counter-Strike 2' }
    ]
  }
];

module.exports = AWARDS_2026;
