package com.ericsson.radiostock.repository;

import com.ericsson.radiostock.model.Carte;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CarteRepository extends JpaRepository<Carte, Integer> {
}