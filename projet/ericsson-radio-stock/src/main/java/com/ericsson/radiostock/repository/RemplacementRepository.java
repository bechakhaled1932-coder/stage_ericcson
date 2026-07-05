package com.ericsson.radiostock.repository;

import com.ericsson.radiostock.model.Remplacement;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RemplacementRepository extends JpaRepository<Remplacement, Integer> {
}