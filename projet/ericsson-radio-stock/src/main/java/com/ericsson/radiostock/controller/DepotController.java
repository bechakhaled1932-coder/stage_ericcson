package com.ericsson.radiostock.controller;

import com.ericsson.radiostock.model.Depot;
import com.ericsson.radiostock.repository.DepotRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/depots")
public class DepotController {

    private final DepotRepository depotRepository;

    public DepotController(DepotRepository depotRepository) {
        this.depotRepository = depotRepository;
    }

    @GetMapping
    public List<Depot> getAllDepots() {
        return depotRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Depot> getDepotById(@PathVariable Integer id) {
        return depotRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<Depot> createDepot(@RequestBody Depot depot) {
        Depot saved = depotRepository.save(depot);
        return ResponseEntity.status(201).body(saved);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<Depot> updateDepot(@PathVariable Integer id, @RequestBody Depot updatedDepot) {
        return depotRepository.findById(id)
                .map(existing -> {
                    existing.setNom(updatedDepot.getNom());
                    existing.setAdresse(updatedDepot.getAdresse());
                    existing.setLatitude(updatedDepot.getLatitude());
                    existing.setLongitude(updatedDepot.getLongitude());
                    existing.setRegion(updatedDepot.getRegion());
                    Depot saved = depotRepository.save(existing);
                    return ResponseEntity.ok(saved);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDepot(@PathVariable Integer id) {
        if (!depotRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        depotRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}