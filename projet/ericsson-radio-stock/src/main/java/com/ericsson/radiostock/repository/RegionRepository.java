package com.ericsson.radiostock.repository;

import com.ericsson.radiostock.model.Region;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RegionRepository extends JpaRepository<Region, Integer> {
}