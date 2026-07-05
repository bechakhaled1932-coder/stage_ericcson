package com.ericsson.radiostock.controller;

import com.ericsson.radiostock.model.Mouvement;
import com.ericsson.radiostock.repository.MouvementRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/mouvements")
public class MouvementController {

    private final MouvementRepository mouvementRepository;

    public MouvementController(MouvementRepository mouvementRepository) {
        this.mouvementRepository = mouvementRepository;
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

    @PostMapping
    public ResponseEntity<Mouvement> createMouvement(@RequestBody Mouvement mouvement) {
        Mouvement saved = mouvementRepository.save(mouvement);
        return ResponseEntity.status(201).body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Mouvement> updateMouvement(@PathVariable Integer id, @RequestBody Mouvement updated) {
        return mouvementRepository.findById(id)
                .map(existing -> {
                    existing.setCarteInstance(updated.getCarteInstance());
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

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMouvement(@PathVariable Integer id) {
        if (!mouvementRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        mouvementRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}