package com.ericsson.radiostock.repository;

import com.ericsson.radiostock.model.Mouvement;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MouvementRepository extends JpaRepository<Mouvement, Integer> {
}