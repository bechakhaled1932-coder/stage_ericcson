package com.ericsson.radiostock.controller;

import com.ericsson.radiostock.model.Mouvement;
import com.ericsson.radiostock.repository.MouvementRepository;
import com.ericsson.radiostock.repository.CarteInstanceRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/mouvements")
public class MouvementController {

    private final MouvementRepository mouvementRepository;
    private final CarteInstanceRepository carteInstanceRepository;

    public MouvementController(MouvementRepository mouvementRepository,
                               CarteInstanceRepository carteInstanceRepository) {
        this.mouvementRepository = mouvementRepository;
        this.carteInstanceRepository = carteInstanceRepository;
    }

    @GetMapping
    public List<Mouvement> getAllMouvements() {
        return mouvementRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Mouvement> getMouvementById(@PathVariable Integer id) {
        return mouvementRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'RESPONSABLE_STOCK')")
    @PostMapping
    public ResponseEntity<Mouvement> createMouvement(@RequestBody Mouvement mouvement) {
        if (mouvement.getCarteInstance() != null && mouvement.getCarteInstance().getId() != null) {
            carteInstanceRepository.findById(mouvement.getCarteInstance().getId())
                    .ifPresent(mouvement::setCarteInstance);
        }
        Mouvement saved = mouvementRepository.save(mouvement);
        return ResponseEntity.status(201).body(saved);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'RESPONSABLE_STOCK')")
    @PutMapping("/{id}")
    public ResponseEntity<Mouvement> updateMouvement(@PathVariable Integer id, @RequestBody Mouvement updated) {
        return mouvementRepository.findById(id)
                .map(existing -> {
                    if (updated.getCarteInstance() != null && updated.getCarteInstance().getId() != null) {
                        carteInstanceRepository.findById(updated.getCarteInstance().getId())
                                .ifPresent(existing::setCarteInstance);
                    }
                    existing.setTypeMouvement(updated.getTypeMouvement());
                    existing.setDepotSource(updated.getDepotSource());
                    existing.setDepotDestination(updated.getDepotDestination());
                    existing.setSite(updated.getSite());
                    existing.setUtilisateur(updated.getUtilisateur());
                    existing.setCommentaire(updated.getCommentaire());
                    Mouvement saved = mouvementRepository.save(existing);
                    return ResponseEntity.ok(saved);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMouvement(@PathVariable Integer id) {
        if (!mouvementRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        mouvementRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}