package com.ericsson.radiostock.repository;

import com.ericsson.radiostock.model.Panne;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PanneRepository extends JpaRepository<Panne, Integer> {
}