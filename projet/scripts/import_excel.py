"""
Script d'import du fichier Excel de suivi de stock vers PostgreSQL.

Usage :
    python3 import_excel.py chemin/vers/Stock_SPMS_XXXXXXXX.xlsx

Prérequis :
    pip install pandas openpyxl psycopg2-binary --break-system-packages
"""

import sys
import pandas as pd
import psycopg2
from psycopg2.extras import execute_values

# --- Configuration à adapter si besoin ---
DB_CONFIG = {
    "host": "localhost",
    "port": 5433,
    "dbname": "stock_ericsson",
    "user": "postgres",
    "password": "motdepasse",
}
DEPOT_ID = 2  # id du dépôt unique existant (Dépôt Central Tunis)


def clean_str(val):
    """Nettoie une valeur texte : supprime espaces insécables, trim, gère les vides."""
    if val is None:
        return None
    s = str(val).replace("\xa0", " ").strip()
    return s if s else None


def clean_int(val):
    """Convertit en entier si possible, sinon None."""
    if val is None or val == "":
        return None
    try:
        return int(val)
    except (ValueError, TypeError):
        return None


def upsert_cartes(conn, references_designations):
    """Crée les entrées manquantes dans le catalogue `carte`, à partir de (reference, designation)."""
    cur = conn.cursor()
    cur.execute("SELECT pn FROM carte")
    existing = {row[0] for row in cur.fetchall()}

    to_insert = []
    seen = set()
    for ref, designation in references_designations:
        if not ref or ref in existing or ref in seen:
            continue
        seen.add(ref)
        to_insert.append((ref, designation or ref, None, None))

    if to_insert:
        execute_values(
            cur,
            "INSERT INTO carte (pn, designation, type_technologie, description) VALUES %s",
            to_insert,
        )
        print(f"  -> {len(to_insert)} nouvelles références ajoutées au catalogue `carte`")
    cur.close()


def import_good_faulty(conn, xlsx_path):
    print("Import Good Module + Faulty Module...")
    references = []
    rows = []

    df_good = pd.read_excel(xlsx_path, sheet_name="Good Module")
    for _, r in df_good.iterrows():
        ref = clean_str(r.get("Reference"))
        if not ref:
            continue
        name = clean_str(r.get("Product Name"))
        references.append((ref, name))
        rows.append((
            "GOOD", name, ref,
            clean_str(r.get("Position")),
            clean_int(r.get("Actual Stock")),
            DEPOT_ID,
        ))

    df_faulty = pd.read_excel(xlsx_path, sheet_name="Faulty Module")
    for _, r in df_faulty.iterrows():
        ref = clean_str(r.get("Reference"))
        if not ref:
            continue
        name = clean_str(r.get("Product Name"))
        references.append((ref, name))
        rows.append((
            "FAULTY", name, ref,
            clean_str(r.get("Position")),
            clean_int(r.get("Actual Stock")),
            DEPOT_ID,
        ))

    upsert_cartes(conn, references)

    cur = conn.cursor()
    execute_values(
        cur,
        """INSERT INTO stock_legacy_snapshot
           (source_sheet, product_name, reference, position_code, actual_stock, depot_id)
           VALUES %s""",
        rows,
    )
    conn.commit()
    cur.close()
    print(f"  -> {len(rows)} lignes insérées dans stock_legacy_snapshot")


def import_mouvements(conn, xlsx_path, sheet_name, source_label, column_map):
    print(f"Import {sheet_name}...")
    df = pd.read_excel(xlsx_path, sheet_name=sheet_name)

    references = []
    rows = []
    for _, r in df.iterrows():
        ref = clean_str(r.get("Item"))
        if not ref:
            continue
        references.append((ref, None))

        date_val = r.get("Date")
        date_val = date_val.date() if pd.notna(date_val) and hasattr(date_val, "date") else None

        rows.append((
            source_label,
            date_val,
            clean_str(r.get("BL")),
            ref,
            clean_str(r.get("SITE")),
            clean_str(r.get("DRT")),
            clean_int(r.get(column_map.get("site_delivery"))) if column_map.get("site_delivery") else None,
            clean_int(r.get(column_map.get("site_return_ok"))) if column_map.get("site_return_ok") else None,
            clean_int(r.get(column_map.get("rma_received"))) if column_map.get("rma_received") else None,
            clean_int(r.get(column_map.get("site_return_faulty"))) if column_map.get("site_return_faulty") else None,
            clean_int(r.get(column_map.get("rma_export"))) if column_map.get("rma_export") else None,
            clean_int(r.get(column_map.get("livraison_tt"))) if column_map.get("livraison_tt") else None,
            clean_int(r.get(column_map.get("projet_to_spms"))) if column_map.get("projet_to_spms") else None,
            clean_int(r.get(column_map.get("spms_to_projet"))) if column_map.get("spms_to_projet") else None,
            clean_int(r.get(column_map.get("projet_to_spms_faulty"))) if column_map.get("projet_to_spms_faulty") else None,
            DEPOT_ID,
        ))

    upsert_cartes(conn, references)

    cur = conn.cursor()
    execute_values(
        cur,
        """INSERT INTO mouvement_legacy
           (source_sheet, date_mouvement, bl, reference, site, drt_brut,
            site_delivery, site_return_ok, rma_received, site_return_faulty,
            rma_export, livraison_tt, projet_to_spms, spms_to_projet,
            projet_to_spms_faulty, depot_id)
           VALUES %s""",
        rows,
    )
    conn.commit()
    cur.close()
    print(f"  -> {len(rows)} lignes insérées dans mouvement_legacy (source={source_label})")


def main():
    if len(sys.argv) < 2:
        print("Usage: python3 import_excel.py chemin/vers/fichier.xlsx")
        sys.exit(1)

    xlsx_path = sys.argv[1]
    conn = psycopg2.connect(**DB_CONFIG)

    try:
        import_good_faulty(conn, xlsx_path)

        import_mouvements(
            conn, xlsx_path, "Suivie Retour", "SUIVI_RETOUR",
            {
                "site_delivery": "Site Delivery",
                "site_return_ok": "Site return (OK)",
                "rma_received": "RMA Recieved",
                "site_return_faulty": "Site return (Faulty)",
                "rma_export": "RMA Export",
                "livraison_tt": "Livraison TT",
            },
        )

        import_mouvements(
            conn, xlsx_path, "Feuil1", "FEUIL1",
            {
                "projet_to_spms": "Projet To SPMS",
                "spms_to_projet": "SPMS To Projet",
                "projet_to_spms_faulty": "Projet To SPMS (Faulty)",
                "rma_export": "RMA Export",
            },
        )

        print("\nImport terminé avec succès.")
    except Exception as e:
        conn.rollback()
        print(f"Erreur pendant l'import : {e}")
        raise
    finally:
        conn.close()


if __name__ == "__main__":
    main()
