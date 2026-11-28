-- Schéma Neon PostgreSQL — Base de données des jeux PC (Kiddo)
-- Exécuté automatiquement par /api/games au premier appel, ou manuellement dans Neon SQL Editor.

CREATE TABLE IF NOT EXISTS games (
    id             SERIAL PRIMARY KEY,
    slug           TEXT UNIQUE NOT NULL,
    title          TEXT NOT NULL,
    description    TEXT NOT NULL,
    image_url      TEXT NOT NULL,
    download_url   TEXT NOT NULL DEFAULT '',
    icon_class     TEXT NOT NULL DEFAULT 'fas fa-gamepad',
    page_url       TEXT NOT NULL,
    download_count INTEGER NOT NULL DEFAULT 0,
    sort_order     INTEGER NOT NULL DEFAULT 0,
    active         BOOLEAN NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS game_votes (
    id             SERIAL PRIMARY KEY,
    game_name      TEXT NOT NULL,
    game_name_norm TEXT UNIQUE NOT NULL,
    votes          INTEGER NOT NULL DEFAULT 1,
    last_voted_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO games (slug, title, description, image_url, download_url, icon_class, page_url, sort_order) VALUES
('blur',        'BLUR',                                          'Jeu de course arcade nerveux, avec power-ups et courses en équipe. Pied au plancher !',                                                     'https://i.ibb.co/jPXyMJdZ/images-2.webp',                          'https://datanodes.to/12z6zgh95bsg/Blur-PC.rar',                                                                     'fas fa-flag-checkered', 'jeu.html?g=blur',        1),
('codmw4',      'Call of Duty: Modern Warfare 4',                'Le nouvel opus de la saga Call of Duty : de l''action militaire intense et un gameplay nerveux, à installer étape par étape.',             'https://i.ibb.co/SDYWkGn5/images.webp',                            'https://gofile.io/d/Tjk8ZR',                                                                                        'fas fa-gamepad',        'jeu.html?g=codmw4',      2),
('fifa23',      'EA SPORTS FIFA 23',                             'Le FIFA culte sur PC (direct en .exe sur Windows, ou via GameHub sur macOS). Constitue ton équipe et joue dès maintenant.',                     'https://cdn.cloudflare.steamstatic.com/steam/apps/1811260/header.jpg', 'https://bzzhr.to/zmasjuexf733',                                                                                  'fas fa-futbol',         'jeu.html?g=fifa23',      3),
('gta4',        'Grand Theft Auto IV',                           'Niko Bellic débarque à Liberty City pour tout recommencer, avant d''être rattrapé par son passé. Une histoire sombre et intense.',          'https://cdn.cloudflare.steamstatic.com/steam/apps/12210/header.jpg',   'https://gofile.io/d/OAyo80',                                                                                     'fas fa-gamepad',        'jeu.html?g=gta4',        4),
('gta5',        'Grand Theft Auto V',                            'Los Santos vous appartient. Suivez Michael, Franklin et Trevor dans une intrigue de braquages et de trahisons, en monde ouvert.',        'https://cdn.cloudflare.steamstatic.com/steam/apps/271590/header.jpg',  'https://gofile.io/d/QVTf2B',                                                                                     'fas fa-gamepad',        'jeu.html?g=gta5',        5),
('narutostorm', 'NARUTO X BORUTO: Ultimate Ninja STORM CONNECTIONS', 'Affrontez les plus grands ninjas de l''univers Naruto et Boruto dans des combats spectaculaires.',                                     'https://cdn.cloudflare.steamstatic.com/steam/apps/1020790/header.jpg', 'https://gofile.io/d/h7cnhfD8',                                                                                      'fas fa-gamepad',        'jeu.html?g=narutostorm', 6),
('ppsspp',      'PPSSPP — PC (Windows / macOS / Linux)',         'L''émulateur PSP le plus populaire sur PC, plus tes ROMs PSP préférées, réunis au même endroit.',                                         'https://i.ibb.co/q39SGNtk/images-4.webp',                          'https://www.ppsspp.org/download/',                                                                                  'fas fa-compact-disc',   'jeu.html?g=ppsspp',      7),
('tombraider',  'Tomb Raider: Definitive Edition',               'Incarnez Lara Croft dans une aventure d''action et de survie intense sur PC (direct en .exe sur Windows, ou via GameHub sur macOS).',     'https://steamrip.com/wp-content/uploads/2024/09/tomb-raider-definitive-edition-preinstalled-steamrip.jpg', 'https://gofile.io/d/WVU0jB',                                                              'fas fa-gamepad',        'jeu.html?g=tombraider',  8)
ON CONFLICT (slug) DO NOTHING;
