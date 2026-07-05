package com.ericsson.radiostock.controller;

import com.ericsson.radiostock.model.Carte;
import com.ericsson.radiostock.repository.CarteRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/cartes")
public class CarteController {

    private final CarteRepository carteRepository;

    public CarteController(CarteRepository carteRepository) {
        this.carteRepository = carteRepository;
    }

    @GetMapping
    public List<Carte> getAllCartes() {
        return carteRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Carte> getCarteById(@PathVariable Integer id) {
        return carteRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'RESPONSABLE_STOCK')")
    @PostMapping
    public ResponseEntity<Carte> createCarte(@RequestBody Carte carte) {
        Carte saved = carteRepository.save(carte);
        return ResponseEntity.status(201).body(saved);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'RESPONSABLE_STOCK')")
    @PutMapping("/{id}")
    public ResponseEntity<Carte> updateCarte(@PathVariable Integer id, @RequestBody Carte updated) {
        return carteRepository.findById(id)
                .map(existing -> {
                    existing.setPn(updated.getPn());
                    existing.setDesignation(updated.getDesignation());
                    existing.setTypeTechnologie(updated.getTypeTechnologie());
                    existing.setDescription(updated.getDescription());
                    Carte saved = carteRepository.save(existing);
                    return ResponseEntity.ok(saved);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCarte(@PathVariable Integer id) {
        if (!carteRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        carteRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}