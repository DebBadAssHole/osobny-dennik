from __future__ import annotations

from sqlalchemy import select

from database import AsyncSessionLocal
from models.category import Category
from models.template import Template


SYSTEM_TEMPLATES = [
    {
        "name": "Denná reflexia",
        "content_template": """Dátum: [DÁTUM]

Čo sa mi dnes darilo:


Čo by som mohol zlepšiť:


Ciele na zajtra:


Nálada dnes (1-10):
""",
    },
    {
        "name": "Zápisník zo stretnutia",
        "content_template": """Stretnutie: [NÁZOV]
Dátum: [DÁTUM]
Účastníci:

Agenda:
1.
2.
3.

Rozhodnutia:

Úlohy a zodpovední:

Ďalší termín:
""",
    },
    {
        "name": "Nápad na projekt",
        "content_template": """Názov projektu: [NÁZOV]

Cieľ projektu:


Kľúčové kroky:
1.
2.
3.

Potrebné zdroje:


Deadline:

Poznámky:
""",
    },
]

SYSTEM_CATEGORIES = [
    {"name": "Osobné", "color": "#6366f1"},
    {"name": "Práca", "color": "#0ea5e9"},
    {"name": "Nápady", "color": "#f59e0b"},
    {"name": "Zdravie", "color": "#10b981"},
    {"name": "Cestovanie", "color": "#ec4899"},
]


async def seed_database():
    async with AsyncSessionLocal() as db:
        # Templates
        for tpl in SYSTEM_TEMPLATES:
            existing = await db.execute(
                select(Template).where(Template.is_system == True, Template.name == tpl["name"])
            )
            if existing.scalar_one_or_none() is None:
                db.add(
                    Template(
                        name=tpl["name"],
                        content_template=tpl["content_template"],
                        is_system=True,
                        user_id=None,
                    )
                )

        # Categories
        for cat in SYSTEM_CATEGORIES:
            existing = await db.execute(
                select(Category).where(Category.user_id == None, Category.name == cat["name"])
            )
            if existing.scalar_one_or_none() is None:
                db.add(Category(name=cat["name"], color=cat["color"], user_id=None))

        await db.commit()

