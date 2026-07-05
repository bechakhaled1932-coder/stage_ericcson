package com.ericsson.radiostock.repository;

import com.ericsson.radiostock.model.Site;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SiteRepository extends JpaRepository<Site, Integer> {
}