import sqlite3

con = sqlite3.connect('resort.db')
cur = con.cursor()

cols = [
    ('logoUrl', 'TEXT'),
    ('gstNumber', "TEXT DEFAULT '30AABCC1234D1Z5'"),
    ('panNumber', "TEXT DEFAULT 'AABCC1234D'"),
    ('fssaiNumber', "TEXT DEFAULT '10020021000123'"),
    ('legalEntityName', "TEXT DEFAULT 'Grand Paradise Hospitality Pvt Ltd'"),
    ('sacCode', "TEXT DEFAULT '996311'"),
    ('sacCodeDining', "TEXT DEFAULT '996331'"),
    ('invoicePrefix', "TEXT DEFAULT 'INV-2026-'"),
    ('website', "TEXT DEFAULT 'https://grandparadise.resort'")
]

existing = [r[1] for r in cur.execute('PRAGMA table_info(resortsettings)').fetchall()]
for col, ctype in cols:
    if col not in existing:
        print(f"Adding {col} to resortsettings...")
        cur.execute(f"ALTER TABLE resortsettings ADD COLUMN {col} {ctype}")

con.commit()
print("Migration completed. Current columns:", [r[1] for r in cur.execute('PRAGMA table_info(resortsettings)').fetchall()])
