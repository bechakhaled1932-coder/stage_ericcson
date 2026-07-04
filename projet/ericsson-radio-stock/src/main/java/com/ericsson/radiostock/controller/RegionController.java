package com.ericsson.radiostock.controller;

import com.ericsson.radiostock.model.Region;
import com.ericsson.radiostock.repository.RegionRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class RegionController {

    private final RegionRepository regionRepository;

    public RegionController(RegionRepository regionRepository) {
        this.regionRepository = regionRepository;
    }

    @GetMapping("/api/regions")
    public List<Region> getAllRegions() {
        return regionRepository.findAll();
    }
}