package com.ericsson.radiostock.controller;

import com.ericsson.radiostock.model.Panne;
import com.ericsson.radiostock.model.StatutCarte;
import com.ericsson.radiostock.repository.PanneRepository;
import com.ericsson.radiostock.repository.CarteInstanceRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/pannes")
public class PanneController {
    private final PanneRepository panneRepository;
    private final CarteInstanceRepository carteInstanceRepository;

    public PanneController(PanneRepository panneRepository,
                           CarteInstanceRepository carteInstanceRepository) {
        this.panneRepository = panneRepository;
        this.carteInstanceRepository = carteInstanceRepository;
    }

    @GetMapping
    public List<Panne> getAllPannes() {
        return panneRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Panne> getPanneById(@PathVariable Integer id) {
        return panneRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPPORT_TECHNIQUE', 'TECHNICIEN_TERRAIN')")
    @PostMapping
    @Transactional
    public ResponseEntity<Panne> createPanne(@RequestBody Panne panne) {
        if (panne.getCarteInstance() == null || panne.getCarteInstance().getId() == null) {
            return ResponseEntity.badRequest().build();
        }

        var carteOpt = carteInstanceRepository.findById(panne.getCarteInstance().getId());
        if (carteOpt.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }

        var instance = carteOpt.get();
        panne.setCarteInstance(instance);
        instance.setStatut(StatutCarte.DEFECTUEUSE);
        carteInstanceRepository.save(instance);

        Panne saved = panneRepository.save(panne);
        return ResponseEntity.status(201).body(saved);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPPORT_TECHNIQUE', 'TECHNICIEN_TERRAIN')")
    @PutMapping("/{id}")
    public ResponseEntity<Panne> updatePanne(@PathVariable Integer id, @RequestBody Panne updated) {
        return panneRepository.findById(id)
                .map(existing -> {
                    if (updated.getCarteInstance() != null && updated.getCarteInstance().getId() != null) {
                        carteInstanceRepository.findById(updated.getCarteInstance().getId())
                                .ifPresent(existing::setCarteInstance);
                    }
                    existing.setCause(updated.getCause());
                    existing.setStatut(updated.getStatut());
                    existing.setDeclarePar(updated.getDeclarePar());
                    Panne saved = panneRepository.save(existing);
                    return ResponseEntity.ok(saved);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePanne(@PathVariable Integer id) {
        if (!panneRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        panneRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}