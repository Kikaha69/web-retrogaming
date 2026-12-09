-- Migration optionnelle (à exécuter à la main dans le shell Turso).

-- 1. Uniformiser les régions : l'ancien formulaire d'édition enregistrait "PAL (Europe)".
UPDATE games    SET region = 'PAL' WHERE region LIKE 'PAL%';
UPDATE hardware SET region = 'PAL' WHERE region LIKE 'PAL%';

-- 2. Index pour accélérer les jointures, tris et filtres.
CREATE INDEX IF NOT EXISTS idx_platforms_brand    ON platforms(brand_id);
CREATE INDEX IF NOT EXISTS idx_hardware_platform  ON hardware(platform_id);
CREATE INDEX IF NOT EXISTS idx_games_platform     ON games(platform_id);
CREATE INDEX IF NOT EXISTS idx_hardware_created   ON hardware(created_at);
CREATE INDEX IF NOT EXISTS idx_games_created      ON games(created_at);
