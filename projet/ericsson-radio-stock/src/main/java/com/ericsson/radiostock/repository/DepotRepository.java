package com.ericsson.radiostock.repository;

import com.ericsson.radiostock.model.Depot;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DepotRepository extends JpaRepository<Depot, Integer> {
}