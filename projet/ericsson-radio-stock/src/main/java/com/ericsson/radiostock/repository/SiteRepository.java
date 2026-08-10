package com.ericsson.radiostock.repository;

import com.ericsson.radiostock.model.Site;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SiteRepository extends JpaRepository<Site, Integer> {
    Optional<Site> findByNom(String nom);
}