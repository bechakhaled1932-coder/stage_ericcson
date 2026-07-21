package com.ericsson.radiostock.controller;

import org.apache.poi.ss.usermodel.*;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.sql.Date;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/import")
public class ImportController {

    private final JdbcTemplate jdbcTemplate;

    public ImportController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'RESPONSABLE_STOCK')")
    @PostMapping("/excel")
    public ResponseEntity<Map<String, Object>> importExcel(
            @RequestParam("file") MultipartFile file,
            @RequestParam("depotId") Integer depotId) {

        try (InputStream is = file.getInputStream(); Workbook wb = WorkbookFactory.create(is)) {

            int cartesAjoutees = 0;
            int stockLignes = 0;
            int mouvementLignes = 0;

            cartesAjoutees += upsertCartesFromSheet(wb, "Good Module", "Reference", "Product Name");
            cartesAjoutees += upsertCartesFromSheet(wb, "Faulty Module", "Reference", "Product Name");
            stockLignes += importStockSheet(wb, "Good Module", "GOOD", depotId);
            stockLignes += importStockSheet(wb, "Faulty Module", "FAULTY", depotId);

            // Génère les vraies cartes physiques (carte_instance) pour que Stock/Dashboard/Carte se mettent à jour
            int instancesCreees = 0;
            instancesCreees += generateCarteInstancesFromStock(wb, "Good Module", "EN_STOCK", depotId);
            instancesCreees += generateCarteInstancesFromStock(wb, "Faulty Module", "DEFECTUEUSE", depotId);

            cartesAjoutees += upsertCartesFromSheet(wb, "Suivie Retour", "Item", null);
            cartesAjoutees += upsertCartesFromSheet(wb, "Feuil1", "Item", null);
            mouvementLignes += importMouvementSheet(wb, "Suivie Retour", "SUIVI_RETOUR", depotId);
            mouvementLignes += importMouvementSheet(wb, "Feuil1", "FEUIL1", depotId);

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("cartesAjoutees", cartesAjoutees);
            result.put("stockLignes", stockLignes);
            result.put("carteInstancesCreees", instancesCreees);
            result.put("mouvementLignes", mouvementLignes);
            return ResponseEntity.ok(result);

        } catch (Exception e) {
            Map<String, Object> error = new LinkedHashMap<>();
            error.put("erreur", "Import échoué : " + e.getMessage());
            return ResponseEntity.status(500).body(error);
        }
    }

    // ---------- Helpers ----------

    private Sheet getSheet(Workbook wb, String name) {
        Sheet s = wb.getSheet(name);
        if (s == null) throw new IllegalArgumentException("Feuille introuvable : " + name);
        return s;
    }

    /** Construit un index {en-tête -> numéro de colonne} depuis la première ligne. */
    private Map<String, Integer> headerIndex(Sheet sheet) {
        Map<String, Integer> map = new HashMap<>();
        Row header = sheet.getRow(0);
        for (Cell cell : header) {
            String val = getStringValue(cell);
            if (val != null) map.put(val.trim(), cell.getColumnIndex());
        }
        return map;
    }

    private String getStringValue(Cell cell) {
        if (cell == null) return null;
        switch (cell.getCellType()) {
            case STRING: return clean(cell.getStringCellValue());
            case NUMERIC: return String.valueOf((long) cell.getNumericCellValue());
            default: return null;
        }
    }

    private Integer getIntValue(Cell cell) {
        if (cell == null) return null;
        try {
            CellType type = cell.getCellType();
            if (type == CellType.FORMULA) {
                type = cell.getCachedFormulaResultType();
                if (type == CellType.NUMERIC) return (int) cell.getNumericCellValue();
                if (type == CellType.STRING) {
                    String s = cell.getStringCellValue().trim();
                    return s.isEmpty() ? null : Integer.parseInt(s);
                }
                return null;
            }
            if (type == CellType.NUMERIC) return (int) cell.getNumericCellValue();
            if (type == CellType.STRING) {
                String s = cell.getStringCellValue().trim();
                return s.isEmpty() ? null : Integer.parseInt(s);
            }
        } catch (Exception ignored) {}
        return null;
    }

    private LocalDate getDateValue(Cell cell) {
        if (cell == null) return null;
        try {
            if (DateUtil.isCellDateFormatted(cell)) {
                return cell.getLocalDateTimeCellValue().toLocalDate();
            }
        } catch (Exception ignored) {}
        return null;
    }

    private String clean(String s) {
        if (s == null) return null;
        String cleaned = s.replace("\u00A0", " ").trim();
        return cleaned.isEmpty() ? null : cleaned;
    }

    private Cell cellAt(Row row, Map<String, Integer> idx, String header) {
        if (row == null || header == null || !idx.containsKey(header)) return null;
        return row.getCell(idx.get(header));
    }

    /** Ajoute au catalogue `carte` les références absentes trouvées dans une feuille (traitement par lot). */
    private int upsertCartesFromSheet(Workbook wb, String sheetName, String refHeader, String nameHeader) {
        Sheet sheet = getSheet(wb, sheetName);
        Map<String, Integer> idx = headerIndex(sheet);
        if (!idx.containsKey(refHeader)) return 0;

        Set<String> existing = new HashSet<>(
                jdbcTemplate.queryForList("SELECT pn FROM carte", String.class));

        String sql = "INSERT INTO carte (pn, designation) VALUES (?, ?)";
        List<Object[]> batchArgs = new ArrayList<>();

        for (int r = 1; r <= sheet.getLastRowNum(); r++) {
            Row row = sheet.getRow(r);
            if (row == null) continue;
            String ref = getStringValue(cellAt(row, idx, refHeader));
            if (ref == null || existing.contains(ref)) continue;

            String designation = nameHeader != null ? getStringValue(cellAt(row, idx, nameHeader)) : null;
            if (designation == null) designation = ref;

            batchArgs.add(new Object[]{ref, designation});
            existing.add(ref); // évite les doublons si la référence apparaît plusieurs fois dans la feuille
        }

        if (!batchArgs.isEmpty()) {
            jdbcTemplate.batchUpdate(sql, batchArgs);
        }
        return batchArgs.size();
    }

    /** Import du stock (Good Module / Faulty Module), traitement par lot. */
    private int importStockSheet(Workbook wb, String sheetName, String sourceLabel, Integer depotId) {
        Sheet sheet = getSheet(wb, sheetName);
        Map<String, Integer> idx = headerIndex(sheet);

        String sql = "INSERT INTO stock_legacy_snapshot " +
                "(source_sheet, product_name, reference, position_code, actual_stock, depot_id) " +
                "VALUES (?, ?, ?, ?, ?, ?)";
        List<Object[]> batchArgs = new ArrayList<>();

        for (int r = 1; r <= sheet.getLastRowNum(); r++) {
            Row row = sheet.getRow(r);
            if (row == null) continue;
            String ref = getStringValue(cellAt(row, idx, "Reference"));
            if (ref == null) continue;

            batchArgs.add(new Object[]{
                    sourceLabel,
                    getStringValue(cellAt(row, idx, "Product Name")),
                    ref,
                    getStringValue(cellAt(row, idx, "Position")),
                    getIntValue(cellAt(row, idx, "Actual Stock")),
                    depotId
            });
        }

        if (!batchArgs.isEmpty()) {
            jdbcTemplate.batchUpdate(sql, batchArgs);
        }
        return batchArgs.size();
    }

    /** Import des mouvements (Suivie Retour / Feuil1), traitement par lot. */
    private int importMouvementSheet(Workbook wb, String sheetName, String sourceLabel, Integer depotId) {
        Sheet sheet = getSheet(wb, sheetName);
        Map<String, Integer> idx = headerIndex(sheet);

        String sql = "INSERT INTO mouvement_legacy " +
                "(source_sheet, date_mouvement, bl, reference, site, drt_brut, " +
                "site_delivery, site_return_ok, rma_received, site_return_faulty, rma_export, livraison_tt, " +
                "projet_to_spms, spms_to_projet, projet_to_spms_faulty, depot_id) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        List<Object[]> batchArgs = new ArrayList<>();

        for (int r = 1; r <= sheet.getLastRowNum(); r++) {
            Row row = sheet.getRow(r);
            if (row == null) continue;
            String ref = getStringValue(cellAt(row, idx, "Item"));
            if (ref == null) continue;

            LocalDate date = getDateValue(cellAt(row, idx, "Date"));

            batchArgs.add(new Object[]{
                    sourceLabel,
                    date != null ? Date.valueOf(date) : null,
                    getStringValue(cellAt(row, idx, "BL")),
                    ref,
                    getStringValue(cellAt(row, idx, "SITE")),
                    getStringValue(cellAt(row, idx, "DRT")),
                    getIntValue(cellAt(row, idx, "Site Delivery")),
                    getIntValue(cellAt(row, idx, "Site return (OK)")),
                    getIntValue(cellAt(row, idx, "RMA Recieved")),
                    getIntValue(cellAt(row, idx, "Site return (Faulty)")),
                    getIntValue(cellAt(row, idx, "RMA Export")),
                    getIntValue(cellAt(row, idx, "Livraison TT")),
                    getIntValue(cellAt(row, idx, "Projet To SPMS")),
                    getIntValue(cellAt(row, idx, "SPMS To Projet")),
                    getIntValue(cellAt(row, idx, "Projet To SPMS (Faulty)")),
                    depotId
            });
        }

        if (!batchArgs.isEmpty()) {
            jdbcTemplate.batchUpdate(sql, batchArgs);
        }
        return batchArgs.size();
    }

    /**
     * Génère de vraies cartes physiques (carte_instance) à partir d'une feuille de stock,
     * en créant `Actual Stock` exemplaires par référence, avec un SN synthétique mais traçable
     * (Reference-Position-numéro). C'est ce qui fait apparaître le stock dans Stock/Dashboard/Carte.
     */
    private int generateCarteInstancesFromStock(Workbook wb, String sheetName, String statutValue, Integer depotId) {
        Sheet sheet = getSheet(wb, sheetName);
        Map<String, Integer> idx = headerIndex(sheet);

        Map<String, Integer> pnToId = new HashMap<>();
        jdbcTemplate.query("SELECT id, pn FROM carte", rs -> {
            pnToId.put(rs.getString("pn"), rs.getInt("id"));
        });

        String sql = "INSERT INTO carte_instance (sn, carte_id, depot_actuel_id, statut) VALUES (?, ?, ?, ?::statut_carte)";
        List<Object[]> batchArgs = new ArrayList<>();
        Map<String, Integer> snCounters = new HashMap<>();

        int refNullCount = 0;
        int carteIdNullCount = 0;
        int qtyNullCount = 0;
        String firstRef = null;
        Integer firstQty = null;

        for (int r = 1; r <= sheet.getLastRowNum(); r++) {
            Row row = sheet.getRow(r);
            if (row == null) continue;
            String ref = getStringValue(cellAt(row, idx, "Reference"));
            if (ref == null) { refNullCount++; continue; }
            if (firstRef == null) firstRef = ref;

            Integer carteId = pnToId.get(ref);
            if (carteId == null) { carteIdNullCount++; continue; }

            Integer qty = getIntValue(cellAt(row, idx, "Actual Stock"));
            if (firstQty == null) firstQty = qty;
            if (qty == null || qty <= 0) { qtyNullCount++; continue; }

            String position = getStringValue(cellAt(row, idx, "Position"));
            String key = ref + "-" + (position != null ? position : "NA");

            for (int i = 0; i < qty; i++) {
                int counter = snCounters.merge(key, 1, Integer::sum);
                String sn = key + "-" + counter;
                batchArgs.add(new Object[]{sn, carteId, depotId, statutValue});
            }
        }

        System.out.println("[IMPORT DEBUG] feuille=" + sheetName
                + " idxKeys=" + idx.keySet()
                + " pnToIdSize=" + pnToId.size()
                + " refNull=" + refNullCount
                + " carteIdNull=" + carteIdNullCount
                + " qtyNull=" + qtyNullCount
                + " firstRef=[" + firstRef + "]"
                + " firstQty=" + firstQty
                + " toInsert=" + batchArgs.size());

        if (!batchArgs.isEmpty()) {
            jdbcTemplate.batchUpdate(sql, batchArgs);
        }
        return batchArgs.size();
    }
}