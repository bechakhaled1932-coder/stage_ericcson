package com.ericsson.radiostock.repository;

import com.ericsson.radiostock.model.CarteInstance;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CarteInstanceRepository extends JpaRepository<CarteInstance, Integer> {
}