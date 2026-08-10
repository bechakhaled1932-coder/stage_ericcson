package com.ericsson.radiostock.controller;

import com.ericsson.radiostock.dto.RemplacementRequest;
import com.ericsson.radiostock.model.Remplacement;
import com.ericsson.radiostock.model.Site;
import com.ericsson.radiostock.repository.RemplacementRepository;
import com.ericsson.radiostock.repository.CarteInstanceRepository;
import com.ericsson.radiostock.repository.PanneRepository;
import com.ericsson.radiostock.repository.SiteRepository;
import com.ericsson.radiostock.repository.UtilisateurRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/remplacements")
public class RemplacementController {

    private final RemplacementRepository remplacementRepository;
    private final CarteInstanceRepository carteInstanceRepository;
    private final PanneRepository panneRepository;
    private final SiteRepository siteRepository;
    private final UtilisateurRepository utilisateurRepository;

    public RemplacementController(RemplacementRepository remplacementRepository,
                                  CarteInstanceRepository carteInstanceRepository,
                                  PanneRepository panneRepository,
                                  SiteRepository siteRepository,
                                  UtilisateurRepository utilisateurRepository) {
        this.remplacementRepository = remplacementRepository;
        this.carteInstanceRepository = carteInstanceRepository;
        this.panneRepository = panneRepository;
        this.siteRepository = siteRepository;
        this.utilisateurRepository = utilisateurRepository;
    }

    @GetMapping
    public List<Remplacement> getAllRemplacements() {
        return remplacementRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Remplacement> getRemplacementById(@PathVariable Integer id) {
        return remplacementRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'TECHNICIEN_TERRAIN')")
    @PostMapping
    public ResponseEntity<?> createRemplacement(@RequestBody RemplacementRequest request) {
        Remplacement remplacement = new Remplacement();

        if (request.getPanne() != null && request.getPanne().getId() != null) {
            panneRepository.findById(request.getPanne().getId())
                    .ifPresent(remplacement::setPanne);
        }
        if (request.getAncienneCarteInstance() != null && request.getAncienneCarteInstance().getId() != null) {
            carteInstanceRepository.findById(request.getAncienneCarteInstance().getId())
                    .ifPresent(remplacement::setAncienneCarteInstance);
        }
        if (request.getNouvelleCarteInstance() != null && request.getNouvelleCarteInstance().getId() != null) {
            carteInstanceRepository.findById(request.getNouvelleCarteInstance().getId())
                    .ifPresent(remplacement::setNouvelleCarteInstance);
        }
        if (request.getTechnicien() != null && request.getTechnicien().getId() != null) {
            utilisateurRepository.findById(request.getTechnicien().getId())
                    .ifPresent(remplacement::setTechnicien);
        }

        if (request.getSiteNom() == null || request.getSiteNom().isBlank()) {
            return ResponseEntity.badRequest().body("Le nom du site est requis");
        }
        String nomSite = request.getSiteNom().trim();
        Site site = siteRepository.findByNom(nomSite)
                .orElseGet(() -> {
                    Site nouveauSite = new Site();
                    nouveauSite.setNom(nomSite);
                    return siteRepository.save(nouveauSite);
                });
        remplacement.setSite(site);

        remplacement.setCommentaire(request.getCommentaire());
        remplacement.setDateRemplacement(LocalDateTime.now());

        Remplacement saved = remplacementRepository.save(remplacement);
        return ResponseEntity.status(201).body(saved);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'TECHNICIEN_TERRAIN')")
    @PutMapping("/{id}")
    public ResponseEntity<Remplacement> updateRemplacement(@PathVariable Integer id, @RequestBody Remplacement updated) {
        return remplacementRepository.findById(id)
                .map(existing -> {
                    if (updated.getAncienneCarteInstance() != null && updated.getAncienneCarteInstance().getId() != null) {
                        carteInstanceRepository.findById(updated.getAncienneCarteInstance().getId())
                                .ifPresent(existing::setAncienneCarteInstance);
                    }
                    if (updated.getNouvelleCarteInstance() != null && updated.getNouvelleCarteInstance().getId() != null) {
                        carteInstanceRepository.findById(updated.getNouvelleCarteInstance().getId())
                                .ifPresent(existing::setNouvelleCarteInstance);
                    }
                    existing.setPanne(updated.getPanne());
                    existing.setSite(updated.getSite());
                    existing.setTechnicien(updated.getTechnicien());
                    existing.setCommentaire(updated.getCommentaire());
                    Remplacement saved = remplacementRepository.save(existing);
                    return ResponseEntity.ok(saved);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRemplacement(@PathVariable Integer id) {
        if (!remplacementRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        remplacementRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}