package com.ericsson.radiostock.controller;

import com.ericsson.radiostock.model.CarteInstance;
import com.ericsson.radiostock.repository.CarteInstanceRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/carte-instances")
public class CarteInstanceController {

    private final CarteInstanceRepository carteInstanceRepository;

    public CarteInstanceController(CarteInstanceRepository carteInstanceRepository) {
        this.carteInstanceRepository = carteInstanceRepository;
    }

    @GetMapping
    public List<CarteInstance> getAllCarteInstances() {
        return carteInstanceRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<CarteInstance> getCarteInstanceById(@PathVariable Integer id) {
        return carteInstanceRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'RESPONSABLE_STOCK')")
    @PostMapping
    public ResponseEntity<CarteInstance> createCarteInstance(@RequestBody CarteInstance carteInstance) {
        CarteInstance saved = carteInstanceRepository.save(carteInstance);
        return ResponseEntity.status(201).body(saved);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'RESPONSABLE_STOCK')")
    @PutMapping("/{id}")
    public ResponseEntity<CarteInstance> updateCarteInstance(@PathVariable Integer id, @RequestBody CarteInstance updated) {
        return carteInstanceRepository.findById(id)
                .map(existing -> {
                    existing.setSn(updated.getSn());
                    existing.setCarte(updated.getCarte());
                    existing.setDepotActuel(updated.getDepotActuel());
                    existing.setSiteActuel(updated.getSiteActuel());
                    existing.setStatut(updated.getStatut());
                    CarteInstance saved = carteInstanceRepository.save(existing);
                    return ResponseEntity.ok(saved);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCarteInstance(@PathVariable Integer id) {
        if (!carteInstanceRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        carteInstanceRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}