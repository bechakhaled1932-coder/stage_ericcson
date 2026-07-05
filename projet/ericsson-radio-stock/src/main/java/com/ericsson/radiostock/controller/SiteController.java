package com.ericsson.radiostock.controller;

import com.ericsson.radiostock.model.Site;
import com.ericsson.radiostock.repository.SiteRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sites")
public class SiteController {

    private final SiteRepository siteRepository;

    public SiteController(SiteRepository siteRepository) {
        this.siteRepository = siteRepository;
    }

    @GetMapping
    public List<Site> getAllSites() {
        return siteRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Site> getSiteById(@PathVariable Integer id) {
        return siteRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Site> createSite(@RequestBody Site site) {
        Site saved = siteRepository.save(site);
        return ResponseEntity.status(201).body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Site> updateSite(@PathVariable Integer id, @RequestBody Site updatedSite) {
        return siteRepository.findById(id)
                .map(existing -> {
                    existing.setNom(updatedSite.getNom());
                    existing.setCodeSite(updatedSite.getCodeSite());
                    existing.setLatitude(updatedSite.getLatitude());
                    existing.setLongitude(updatedSite.getLongitude());
                    existing.setRegion(updatedSite.getRegion());
                    Site saved = siteRepository.save(existing);
                    return ResponseEntity.ok(saved);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSite(@PathVariable Integer id) {
        if (!siteRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        siteRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}