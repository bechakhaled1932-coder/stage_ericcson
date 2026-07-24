package com.ericsson.radiostock.controller;

import org.apache.poi.ss.usermodel.*;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import com.ericsson.radiostock.dto.RetourManuelRequest;
import com.ericsson.radiostock.dto.StockManuelRequest;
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

    @PreAuthorize("hasAnyRole('ADMIN', 'RESPONSABLE_STOCK')")
    @PostMapping("/stock-template")
    public ResponseEntity<Map<String, Object>> importStockTemplate(
            @RequestParam("file") MultipartFile file,
            @RequestParam("depotId") Integer depotId,
            @RequestParam("utilisateurId") Integer utilisateurId) {

        try (InputStream is = file.getInputStream(); Workbook wb = WorkbookFactory.create(is)) {
            Sheet sheet = getSheet(wb, "Stock");
            Map<String, Integer> idx = headerIndex(sheet);

            Map<String, Integer> pnToId = new HashMap<>();
            jdbcTemplate.query("SELECT id, pn FROM carte", (RowCallbackHandler) rs -> {
                pnToId.put(rs.getString("pn"), rs.getInt("id"));
            });

            Map<String, Integer> siteNomToId = new HashMap<>();
            jdbcTemplate.query("SELECT id, nom FROM site", (RowCallbackHandler) rs -> {
                siteNomToId.put(rs.getString("nom"), rs.getInt("id"));
            });

            int cartesAjoutees = 0;
            Map<String, Integer> snSiteId = new HashMap<>();
            List<Object[]> instanceArgs = new ArrayList<>();
            int sitesNonTrouves = 0;
            int counter = 0;

            for (int r = 1; r <= sheet.getLastRowNum(); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;

                String pn = getStringValue(cellAt(row, idx, "PN"));
                if (pn == null) continue;

                Integer carteId = pnToId.get(pn);
                if (carteId == null) {
                    String designation = getStringValue(cellAt(row, idx, "Designation"));
                    if (designation == null) designation = pn;
                    jdbcTemplate.update("INSERT INTO carte (pn, designation) VALUES (?, ?)", pn, designation);
                    carteId = jdbcTemplate.queryForObject("SELECT id FROM carte WHERE pn = ?", Integer.class, pn);
                    pnToId.put(pn, carteId);
                    cartesAjoutees++;
                }

                boolean defectueuse = parseBool(getStringValue(cellAt(row, idx, "Defectueuse")));
                boolean enReparation = parseBool(getStringValue(cellAt(row, idx, "En reparation")));
                boolean retour = parseBool(getStringValue(cellAt(row, idx, "Retour")));
                String siteOrigine = getStringValue(cellAt(row, idx, "Site origine"));

                String statut = !defectueuse ? "EN_STOCK" : (enReparation ? "EN_REPARATION" : "DEFECTUEUSE");

                String sn = getStringValue(cellAt(row, idx, "SN"));
                Integer qty = getIntValue(cellAt(row, idx, "Quantite"));

                List<String> snsForRow = new ArrayList<>();
                if (sn != null) {
                    snsForRow.add(sn);
                } else {
                    int n = (qty != null && qty > 0) ? qty : 1;
                    for (int i = 0; i < n; i++) {
                        counter++;
                        snsForRow.add("AUTO-" + pn + "-" + counter);
                    }
                }

                Integer siteId = null;
                if (retour && siteOrigine != null) {
                    siteId = siteNomToId.get(siteOrigine);
                    if (siteId == null) sitesNonTrouves++;
                }

                for (String s : snsForRow) {
                    instanceArgs.add(new Object[]{s, carteId, depotId, statut});
                    if (retour && siteId != null) {
                        snSiteId.put(s, siteId);
                    }
                }
            }

            if (!instanceArgs.isEmpty()) {
                jdbcTemplate.batchUpdate(
                        "INSERT INTO carte_instance (sn, carte_id, depot_actuel_id, statut) VALUES (?, ?, ?, ?::statut_carte)",
                        instanceArgs);
            }

            int mouvementsCrees = 0;
            if (!snSiteId.isEmpty()) {
                Map<String, Integer> snToInstanceId = new HashMap<>();
                for (String sn : snSiteId.keySet()) {
                    Integer id = jdbcTemplate.queryForObject(
                            "SELECT id FROM carte_instance WHERE sn = ?", Integer.class, sn);
                    snToInstanceId.put(sn, id);
                }

                List<Object[]> mouvementArgs = new ArrayList<>();
                for (Map.Entry<String, Integer> e : snSiteId.entrySet()) {
                    mouvementArgs.add(new Object[]{
                            snToInstanceId.get(e.getKey()), "RETOUR_REPARATION",
                            e.getValue(), depotId, utilisateurId
                    });
                }
                jdbcTemplate.batchUpdate(
                        "INSERT INTO mouvement (carte_instance_id, type_mouvement, site_id, depot_destination_id, utilisateur_id) " +
                                "VALUES (?, ?::type_mouvement, ?, ?, ?)",
                        mouvementArgs);
                mouvementsCrees = mouvementArgs.size();
            }

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("cartesAjoutees", cartesAjoutees);
            result.put("instancesCreees", instanceArgs.size());
            result.put("mouvementsCrees", mouvementsCrees);
            result.put("sitesNonTrouves", sitesNonTrouves);
            return ResponseEntity.ok(result);

        } catch (Exception e) {
            Map<String, Object> error = new LinkedHashMap<>();
            error.put("erreur", "Import échoué : " + e.getMessage());
            return ResponseEntity.status(500).body(error);
        }
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'RESPONSABLE_STOCK')")
    @PostMapping("/retours/manuel")
    public ResponseEntity<Map<String, Object>> importRetourManuel(@RequestBody RetourManuelRequest req) {
        try {
            List<Integer> carteIds = jdbcTemplate.query(
                    "SELECT id FROM carte WHERE pn = ?", (rs, n) -> rs.getInt("id"), req.getPn());
            Integer carteId = carteIds.isEmpty() ? null : carteIds.get(0);

            boolean carteCreee = false;
            if (carteId == null) {
                jdbcTemplate.update("INSERT INTO carte (pn, designation) VALUES (?, ?)", req.getPn(), req.getPn());
                carteId = jdbcTemplate.queryForObject("SELECT id FROM carte WHERE pn = ?", Integer.class, req.getPn());
                carteCreee = true;
            }

            Integer siteId = null;
            boolean siteNonTrouve = false;
            if (req.getSiteOrigine() != null && !req.getSiteOrigine().isBlank()) {
                List<Integer> siteIds = jdbcTemplate.query(
                        "SELECT id FROM site WHERE nom = ?", (rs, n) -> rs.getInt("id"), req.getSiteOrigine());
                if (!siteIds.isEmpty()) siteId = siteIds.get(0);
                else siteNonTrouve = true;
            }

            String statut = Boolean.TRUE.equals(req.getFaulty()) ? "DEFECTUEUSE" : "EN_STOCK";

            List<Integer> existing = jdbcTemplate.query(
                    "SELECT id FROM carte_instance WHERE sn = ?", (rs, n) -> rs.getInt("id"), req.getSn());

            Integer instanceId;
            boolean instanceCreee;
            if (!existing.isEmpty()) {
                instanceId = existing.get(0);
                jdbcTemplate.update(
                        "UPDATE carte_instance SET depot_actuel_id = ?, site_actuel_id = NULL, statut = ?::statut_carte, version = version + 1, date_derniere_maj = now() WHERE id = ?",
                        req.getDepotId(), statut, instanceId);
                instanceCreee = false;
            } else {
                jdbcTemplate.update(
                        "INSERT INTO carte_instance (sn, carte_id, depot_actuel_id, statut) VALUES (?, ?, ?, ?::statut_carte)",
                        req.getSn(), carteId, req.getDepotId(), statut);
                instanceId = jdbcTemplate.queryForObject("SELECT id FROM carte_instance WHERE sn = ?", Integer.class, req.getSn());
                instanceCreee = true;
            }

            java.sql.Date dateMouvement = req.getDateRetour() != null && !req.getDateRetour().isBlank()
                    ? java.sql.Date.valueOf(req.getDateRetour())
                    : new java.sql.Date(System.currentTimeMillis());

            jdbcTemplate.update(
                    "INSERT INTO mouvement (carte_instance_id, type_mouvement, site_id, depot_destination_id, utilisateur_id, date_mouvement) " +
                            "VALUES (?, 'RETOUR_REPARATION'::type_mouvement, ?, ?, ?, ?)",
                    instanceId, siteId, req.getDepotId(), req.getUtilisateurId(), dateMouvement);

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("carteCreee", carteCreee);
            result.put("instanceCreee", instanceCreee);
            result.put("siteNonTrouve", siteNonTrouve);
            return ResponseEntity.ok(result);

        } catch (Exception e) {
            Map<String, Object> error = new LinkedHashMap<>();
            error.put("erreur", "Échec : " + e.getMessage());
            return ResponseEntity.status(500).body(error);
        }
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'RESPONSABLE_STOCK')")
    @PostMapping("/stock-simple/manuel")
    public ResponseEntity<Map<String, Object>> importStockManuel(@RequestBody StockManuelRequest req) {
        try {
            List<Integer> carteIds = jdbcTemplate.query(
                    "SELECT id FROM carte WHERE pn = ?", (rs, n) -> rs.getInt("id"), req.getPn());
            Integer carteId = carteIds.isEmpty() ? null : carteIds.get(0);

            boolean carteCreee = false;
            if (carteId == null) {
                jdbcTemplate.update("INSERT INTO carte (pn, designation) VALUES (?, ?)", req.getPn(), req.getPn());
                carteId = jdbcTemplate.queryForObject("SELECT id FROM carte WHERE pn = ?", Integer.class, req.getPn());
                carteCreee = true;
            }

            int nbCreees;
            if (req.getSn() != null && !req.getSn().isBlank()) {
                jdbcTemplate.update(
                        "INSERT INTO carte_instance (sn, carte_id, depot_actuel_id, statut) VALUES (?, ?, ?, 'EN_STOCK'::statut_carte)",
                        req.getSn(), carteId, req.getDepotId());
                nbCreees = 1;
            } else {
                int n = (req.getQuantite() != null && req.getQuantite() > 0) ? req.getQuantite() : 1;
                for (int i = 1; i <= n; i++) {
                    String sn = "AUTO-" + req.getPn() + "-" + System.currentTimeMillis() + "-" + i;
                    jdbcTemplate.update(
                            "INSERT INTO carte_instance (sn, carte_id, depot_actuel_id, statut) VALUES (?, ?, ?, 'EN_STOCK'::statut_carte)",
                            sn, carteId, req.getDepotId());
                }
                nbCreees = n;
            }

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("carteCreee", carteCreee);
            result.put("instancesCreees", nbCreees);
            return ResponseEntity.ok(result);

        } catch (Exception e) {
            Map<String, Object> error = new LinkedHashMap<>();
            error.put("erreur", "Échec : " + e.getMessage());
            return ResponseEntity.status(500).body(error);
        }
    }

    // ---------- Helpers ----------

    private Sheet getSheet(Workbook wb, String name) {
        Sheet s = wb.getSheet(name);
        if (s == null) throw new IllegalArgumentException("Feuille introuvable : " + name);
        return s;
    }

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
            existing.add(ref);
        }

        if (!batchArgs.isEmpty()) {
            jdbcTemplate.batchUpdate(sql, batchArgs);
        }
        return batchArgs.size();
    }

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

    private int generateCarteInstancesFromStock(Workbook wb, String sheetName, String statutValue, Integer depotId) {
        Sheet sheet = getSheet(wb, sheetName);
        Map<String, Integer> idx = headerIndex(sheet);

        Map<String, Integer> pnToId = new HashMap<>();
        jdbcTemplate.query("SELECT id, pn FROM carte", (RowCallbackHandler) rs -> {
            pnToId.put(rs.getString("pn"), rs.getInt("id"));
        });

        String sql = "INSERT INTO carte_instance (sn, carte_id, depot_actuel_id, statut) VALUES (?, ?, ?, ?::statut_carte)";
        List<Object[]> batchArgs = new ArrayList<>();
        Map<String, Integer> snCounters = new HashMap<>();

        for (int r = 1; r <= sheet.getLastRowNum(); r++) {
            Row row = sheet.getRow(r);
            if (row == null) continue;
            String ref = getStringValue(cellAt(row, idx, "Reference"));
            if (ref == null) continue;

            Integer carteId = pnToId.get(ref);
            if (carteId == null) continue;

            Integer qty = getIntValue(cellAt(row, idx, "Actual Stock"));
            if (qty == null || qty <= 0) continue;

            String position = getStringValue(cellAt(row, idx, "Position"));
            String key = ref + "-" + (position != null ? position : "NA");

            for (int i = 0; i < qty; i++) {
                int counter = snCounters.merge(key, 1, Integer::sum);
                String sn = key + "-" + counter;
                batchArgs.add(new Object[]{sn, carteId, depotId, statutValue});
            }
        }

        if (!batchArgs.isEmpty()) {
            jdbcTemplate.batchUpdate(sql, batchArgs);
        }
        return batchArgs.size();
    }

    private boolean parseBool(String s) {
        if (s == null) return false;
        String v = s.trim().toLowerCase();
        return v.equals("oui") || v.equals("yes") || v.equals("1") || v.equals("true");
    }
}