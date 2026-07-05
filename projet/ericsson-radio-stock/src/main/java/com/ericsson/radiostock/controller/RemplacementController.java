package com.ericsson.radiostock.controller;

import com.ericsson.radiostock.model.Remplacement;
import com.ericsson.radiostock.repository.RemplacementRepository;
import com.ericsson.radiostock.repository.CarteInstanceRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/remplacements")
public class RemplacementController {

    private final RemplacementRepository remplacementRepository;
    private final CarteInstanceRepository carteInstanceRepository;

    public RemplacementController(RemplacementRepository remplacementRepository,
                                  CarteInstanceRepository carteInstanceRepository) {
        this.remplacementRepository = remplacementRepository;
        this.carteInstanceRepository = carteInstanceRepository;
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
    public ResponseEntity<Remplacement> createRemplacement(@RequestBody Remplacement remplacement) {
        if (remplacement.getAncienneCarteInstance() != null && remplacement.getAncienneCarteInstance().getId() != null) {
            carteInstanceRepository.findById(remplacement.getAncienneCarteInstance().getId())
                    .ifPresent(remplacement::setAncienneCarteInstance);
        }
        if (remplacement.getNouvelleCarteInstance() != null && remplacement.getNouvelleCarteInstance().getId() != null) {
            carteInstanceRepository.findById(remplacement.getNouvelleCarteInstance().getId())
                    .ifPresent(remplacement::setNouvelleCarteInstance);
        }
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