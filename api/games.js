const { neon } = require('@neondatabase/serverless');

const INITIAL_GAMES = [
    {
        slug: 'blur',
        title: 'BLUR',
        description: "Jeu de course arcade nerveux, avec power-ups et courses en équipe. Pied au plancher !",
        image_url: 'https://i.ibb.co/jPXyMJdZ/images-2.webp',
        download_url: 'https://datanodes.to/12z6zgh95bsg/Blur-PC.rar',
        icon_class: 'fas fa-flag-checkered',
        page_url: 'jeu.html?g=blur',
        sort_order: 1
    },
    {
        slug: 'codmw4',
        title: 'Call of Duty: Modern Warfare 4',
        description: "Le nouvel opus de la saga Call of Duty : de l'action militaire intense et un gameplay nerveux, à installer étape par étape.",
        image_url: 'https://i.ibb.co/SDYWkGn5/images.webp',
        download_url: 'https://gofile.io/d/Tjk8ZR',
        icon_class: 'fas fa-gamepad',
        page_url: 'jeu.html?g=codmw4',
        sort_order: 2
    },
    {
        slug: 'fifa23',
        title: 'EA SPORTS FIFA 23',
        description: "Le FIFA culte sur PC (direct en .exe sur Windows, ou via GameHub sur macOS). Constitue ton équipe et joue dès maintenant.",
        image_url: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1811260/header.jpg',
        download_url: 'https://bzzhr.to/zmasjuexf733',
        icon_class: 'fas fa-futbol',
        page_url: 'jeu.html?g=fifa23',
        sort_order: 3
    },
    {
        slug: 'gta4',
        title: 'Grand Theft Auto IV',
        description: "Niko Bellic débarque à Liberty City pour tout recommencer, avant d'être rattrapé par son passé. Une histoire sombre et intense.",
        image_url: 'https://cdn.cloudflare.steamstatic.com/steam/apps/12210/header.jpg',
        download_url: 'https://gofile.io/d/OAyo80',
        icon_class: 'fas fa-gamepad',
        page_url: 'jeu.html?g=gta4',
        sort_order: 4
    },
    {
        slug: 'gta5',
        title: 'Grand Theft Auto V',
        description: "Los Santos vous appartient. Suivez Michael, Franklin et Trevor dans une intrigue de braquages et de trahisons, en monde ouvert.",
        image_url: 'https://cdn.cloudflare.steamstatic.com/steam/apps/271590/header.jpg',
        download_url: 'https://gofile.io/d/QVTf2B',
        icon_class: 'fas fa-gamepad',
        page_url: 'jeu.html?g=gta5',
        sort_order: 5
    },
    {
        slug: 'narutostorm',
        title: 'NARUTO X BORUTO: Ultimate Ninja STORM CONNECTIONS',
        description: "Affrontez les plus grands ninjas de l'univers Naruto et Boruto dans des combats spectaculaires.",
        image_url: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1020790/header.jpg',
        download_url: 'https://gofile.io/d/h7cnhfD8',
        icon_class: 'fas fa-gamepad',
        page_url: 'jeu.html?g=narutostorm',
        sort_order: 6
    },
    {
        slug: 'ppsspp',
        title: 'PPSSPP — PC (Windows / macOS / Linux)',
        description: "L'émulateur PSP le plus populaire sur PC, plus tes ROMs PSP préférées, réunis au même endroit.",
        image_url: 'https://i.ibb.co/q39SGNtk/images-4.webp',
        download_url: 'https://www.ppsspp.org/download/',
        icon_class: 'fas fa-compact-disc',
        page_url: 'jeu.html?g=ppsspp',
        sort_order: 7
    },
    {
        slug: 'tombraider',
        title: 'Tomb Raider: Definitive Edition',
        description: "Incarnez Lara Croft dans une aventure d'action et de survie intense sur PC (direct en .exe sur Windows, ou via GameHub sur macOS).",
        image_url: 'https://steamrip.com/wp-content/uploads/2024/09/tomb-raider-definitive-edition-preinstalled-steamrip.jpg',
        download_url: 'https://gofile.io/d/WVU0jB',
        icon_class: 'fas fa-gamepad',
        page_url: 'jeu.html?g=tombraider',
        sort_order: 8
    }
];

let schemaReady = false;

async function ensureSchema(sql) {
    if (schemaReady) return;
    await sql`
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
        )
    `;
    await sql`
        ALTER TABLE games
        ADD COLUMN IF NOT EXISTS download_url TEXT NOT NULL DEFAULT ''
    `;
    await sql`
        CREATE TABLE IF NOT EXISTS game_votes (
            id             SERIAL PRIMARY KEY,
            game_name      TEXT NOT NULL,
            game_name_norm TEXT UNIQUE NOT NULL,
            votes          INTEGER NOT NULL DEFAULT 1,
            last_voted_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `;
    for (const g of INITIAL_GAMES) {
        await sql`
            INSERT INTO games (slug, title, description, image_url, download_url, icon_class, page_url, sort_order)
            VALUES (${g.slug}, ${g.title}, ${g.description}, ${g.image_url}, ${g.download_url}, ${g.icon_class}, ${g.page_url}, ${g.sort_order})
            ON CONFLICT (slug) DO UPDATE
            SET download_url = CASE
                WHEN games.download_url IS NULL OR games.download_url = '' THEN EXCLUDED.download_url
                ELSE games.download_url
            END
        `;
    }
    await sql`
        UPDATE games
        SET title = 'EA SPORTS FIFA 23',
            description = 'Le FIFA culte sur PC (direct en .exe sur Windows, ou via GameHub sur macOS). Constitue ton équipe et joue dès maintenant.'
        WHERE slug = 'fifa23' AND title LIKE '%Switch%'
    `;
    await sql`
        UPDATE games
        SET page_url = 'jeu.html?g=' || slug
        WHERE page_url = slug || '.html'
    `;
    await sql`
        UPDATE games
        SET download_url = 'https://gofile.io/d/h7cnhfD8'
        WHERE slug = 'narutostorm' AND download_url LIKE '%datanodes.to%'
    `;
    schemaReady = true;
}

module.exports = async function handler(req, res) {
    if (!process.env.DATABASE_URL) {
        return res.status(500).json({ ok: false, error: 'DATABASE_URL manquante' });
    }

    const sql = neon(process.env.DATABASE_URL);

    try {
        await ensureSchema(sql);

        if (req.method === 'GET') {
            res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=5, stale-while-revalidate=15');
            const games = await sql`
                SELECT slug, title, description, image_url, download_url, icon_class, page_url, download_count, sort_order
                FROM games
                WHERE active = TRUE
                ORDER BY sort_order ASC, id ASC
            `;
            const topVotes = await sql`
                SELECT game_name, votes
                FROM game_votes
                ORDER BY votes DESC, last_voted_at DESC
                LIMIT 5
            `;
            return res.status(200).json({ ok: true, games, topVotes });
        }

        if (req.method === 'POST') {
            let body = req.body;
            if (typeof body === 'string') {
                try { body = JSON.parse(body); } catch (e) { body = {}; }
            }
            body = body || {};

            if (body.action === 'hit') {
                const slug = String(body.slug || '').trim().toLowerCase().slice(0, 64);
                if (!slug) return res.status(400).json({ ok: false, error: 'slug requis' });
                const rows = await sql`
                    UPDATE games
                    SET download_count = download_count + 1
                    WHERE slug = ${slug}
                    RETURNING slug, download_count
                `;
                return res.status(200).json({ ok: true, updated: rows[0] || null });
            }

            if (body.action === 'vote') {
                const rawName = String(body.game_name || '').replace(/\s+/g, ' ').trim();
                if (rawName.length < 2 || rawName.length > 80) {
                    return res.status(400).json({ ok: false, error: 'Nom du jeu invalide (2 à 80 caractères)' });
                }
                const norm = rawName.toLowerCase();
                const rows = await sql`
                    INSERT INTO game_votes (game_name, game_name_norm, votes, last_voted_at)
                    VALUES (${rawName}, ${norm}, 1, NOW())
                    ON CONFLICT (game_name_norm)
                    DO UPDATE SET votes = game_votes.votes + 1, last_voted_at = NOW()
                    RETURNING game_name, votes
                `;
                return res.status(200).json({ ok: true, vote: rows[0] });
            }

            return res.status(400).json({ ok: false, error: 'Action inconnue' });
        }

        res.setHeader('Allow', 'GET, POST');
        return res.status(405).json({ ok: false, error: 'Méthode non autorisée' });
    } catch (err) {
        return res.status(500).json({ ok: false, error: 'Erreur base de données' });
    }
};
